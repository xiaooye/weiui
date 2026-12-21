import assert from "node:assert/strict";
import { test } from "node:test";
import ts from "typescript";
import {
  apiCompilerOptions,
  describeChange,
  diffSignatures,
  signaturesOf,
  weakTypesIn,
} from "../lib/api-signatures.mjs";

/** The signature lines of `/pkg/index.d.ts`, given the package's files in memory. */
function signatures(files) {
  const options = {
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    strict: true,
    types: [],
    noLib: true,
  };
  const host = ts.createCompilerHost(options);
  host.fileExists = (name) => name in files;
  host.directoryExists = (dir) => Object.keys(files).some((name) => name.startsWith(`${dir}/`));
  host.realpath = (name) => name;
  host.readFile = (name) => files[name];
  host.getSourceFile = (name, version) =>
    name in files ? ts.createSourceFile(name, files[name], version, true) : undefined;
  const program = ts.createProgram(["/pkg/index.d.ts"], options, host);
  const checker = program.getTypeChecker();
  return signaturesOf(
    checker,
    program.getSourceFile("/pkg/index.d.ts"),
    (file) => file.fileName.startsWith("/pkg/"),
    () => "elsewhere",
  );
}

/** Like `signatures`, with the options the real check uses and the real TypeScript libraries. */
function signaturesWithLibs(files, options = apiCompilerOptions) {
  const host = ts.createCompilerHost(options);
  const { fileExists, readFile, getSourceFile, directoryExists } = host;
  const own = (name) => name in files;
  host.fileExists = (name) => (name.startsWith("/pkg/") ? own(name) : fileExists(name));
  host.directoryExists = (dir) =>
    dir.startsWith("/pkg")
      ? Object.keys(files).some((n) => n.startsWith(`${dir}/`))
      : (directoryExists?.(dir) ?? false);
  host.readFile = (name) => (name.startsWith("/pkg/") ? files[name] : readFile(name));
  host.getSourceFile = (name, version, ...rest) =>
    name.startsWith("/pkg/")
      ? own(name)
        ? ts.createSourceFile(name, files[name], version, true)
        : undefined
      : getSourceFile(name, version, ...rest);
  const program = ts.createProgram(["/pkg/index.d.ts"], options, host);
  return signaturesOf(
    program.getTypeChecker(),
    program.getSourceFile("/pkg/index.d.ts"),
    (file) => file.fileName.startsWith("/pkg/"),
    () => "elsewhere",
  );
}

const VUE_PACKAGE = {
  "/pkg/index.d.ts": `
    export declare const C: import("./vue.js").DefineComponent<{}>;
  `,
  "/pkg/vue.d.ts": `
    export interface DefineComponent<P> {
      new (): {
        $props: {
          numbers?: ReadonlyMap<string, number>;
          host?: HTMLElement | null;
          onPick?: (event: Event) => void;
          value?: unknown;
          loose?: any;
          size?: "sm" | "md";
        };
        $slots: {};
      };
    }
  `,
};

const PACKAGE = {
  "/pkg/index.d.ts": `
    import type { Live } from "./live.js";
    /** A doc comment is not part of a signature. */
    export interface ButtonProps<T = string> extends Base {
      readonly size?: "sm" | "md";
      onPress(event: T): void;
      onPress(event: T, extra: number): void;
      live: Live<T>;
    }
    interface Base { id: string }
    export declare function press(target: string): void;
    export declare function press(target: string, times: number): void;
    export type Props = Omit<Base, "id"> & { open?: boolean; onOpenChange?: (open: boolean) => void };
    export declare const Button: (props: ButtonProps) => unknown;
    export declare enum Tone { Calm = 1, Loud = 2 }
    export declare class Thing extends Base2 {
      private secret;
      #hidden;
      protected kept: number;
      static readonly family: string;
      constructor(name: string);
    }
    declare class Base2 {}
    export { press as pressAlias };
  `,
  "/pkg/live.d.ts": `
    export interface Live<T> { get(): T }
    export interface Unreached { never: string }
  `,
};

test("prints each export, its members one per line, without comments", () => {
  const lines = signatures(PACKAGE);
  const byKey = new Map(lines.map((line) => line.split("\t")));
  assert.equal(byKey.get("ButtonProps"), "interface ButtonProps<T = string> extends Base");
  assert.equal(byKey.get("ButtonProps.size"), 'readonly size?: "sm" | "md"');
  assert.equal(byKey.get("ButtonProps.onPress"), "onPress(event: T): void");
  assert.equal(byKey.get("ButtonProps.onPress#2"), "onPress(event: T, extra: number): void");
  assert.equal(byKey.get("press"), "function press(target: string): void");
  assert.equal(byKey.get("press#2"), "function press(target: string, times: number): void");
  assert.equal(byKey.get("pressAlias"), "function press(target: string): void");
  assert.equal(byKey.get("Props"), 'type Props = Omit<Base, "id"> & {…}');
  assert.equal(byKey.get("Props.onOpenChange"), "onOpenChange?: (open: boolean) => void");
  assert.equal(byKey.get("Button"), "const Button: (props: ButtonProps) => unknown");
  assert.equal(byKey.get("Tone.Loud"), "Loud = 2");
  assert.equal(byKey.get("Thing"), "class Thing extends Base2");
  assert.equal(byKey.get("Thing.family"), "static readonly family: string");
  assert.equal(byKey.get("Thing.constructor"), "constructor(name: string)");
  assert.ok(byKey.has("Thing.kept"));
  assert.ok(
    !byKey.has("Thing.secret") && !byKey.has("Thing.#hidden"),
    "private members are not API",
  );
  assert.ok(!lines.some((line) => line.includes("doc comment")));
});

test("lists the unexported types a signature reaches, and only those", () => {
  const lines = signatures(PACKAGE);
  const keys = lines.map((line) => line.split("\t")[0]);
  assert.ok(keys.includes("internal:Base.id"), "Base is reached through `extends`");
  assert.ok(keys.includes("internal:Live.get"), "Live is reached through a member's type");
  assert.ok(keys.includes("internal:Base2"), "a class's base is reached");
  assert.ok(!keys.some((key) => key.includes("Unreached")));

  const reachedChanged = signatures({
    ...PACKAGE,
    "/pkg/live.d.ts": PACKAGE["/pkg/live.d.ts"].replace("get(): T", "get(): T | undefined"),
  });
  assert.deepEqual(diffSignatures(lines.join("\n"), reachedChanged.join("\n")), [
    {
      key: "internal:Live.get",
      change: "changed",
      before: "get(): T",
      after: "get(): T | undefined",
    },
  ]);
  const unreachedChanged = signatures({
    ...PACKAGE,
    "/pkg/live.d.ts": PACKAGE["/pkg/live.d.ts"].replace("never: string", "never: number"),
  });
  assert.deepEqual(unreachedChanged, lines);
});

test("is the same text however often it is made, and names no path", () => {
  assert.deepEqual(signatures(PACKAGE), signatures(PACKAGE));
  assert.ok(!signatures(PACKAGE).some((line) => line.includes("/pkg/")));
});

test("diffs by key: a member made required, a parameter added, a member gone", () => {
  const before = "P.a\ta?: string\nP.b\tb(x: number): void\nP.c\tc: boolean\n";
  const after = "P.a\ta: string\nP.b\tb(x: number, y: string): void\nP.d\td: boolean\n";
  const changes = diffSignatures(before, after);
  assert.deepEqual(
    changes.map((change) => [change.key, change.change]),
    [
      ["P.a", "changed"],
      ["P.b", "changed"],
      ["P.c", "removed"],
      ["P.d", "added"],
    ],
  );
  assert.equal(describeChange(changes[0]), "P.a: was `a?: string`, is `a: string`");
  assert.equal(describeChange(changes[2]), "P.c: removed (was `c: boolean`)");
});

test("a Vue prop's library and DOM types are resolved, not printed as `any`", () => {
  const byKey = new Map(signaturesWithLibs(VUE_PACKAGE).map((line) => line.split("\t")));
  assert.equal(byKey.get("C.$props.numbers"), "numbers?: ReadonlyMap<string, number>");
  assert.equal(byKey.get("C.$props.host"), "host?: HTMLElement");
  assert.equal(byKey.get("C.$props.onPick"), "onPick?: (event: Event) => void");
});

test("a Vue prop typed `unknown` or `any` keeps that type; a union loses only `undefined`", () => {
  const byKey = new Map(signaturesWithLibs(VUE_PACKAGE).map((line) => line.split("\t")));
  assert.equal(byKey.get("C.$props.value"), "value?: unknown");
  assert.equal(byKey.get("C.$props.loose"), "loose?: any");
  assert.equal(byKey.get("C.$props.size"), 'size?: "md" | "sm"');
});

test("finds the weak types a signature names, not members or strings so named", () => {
  assert.deepEqual(weakTypesIn("value?: any"), ["any"]);
  assert.deepEqual(weakTypesIn("f(object: Thing): unknown"), ["unknown"]);
  assert.deepEqual(weakTypesIn('kind: "any" | "object"'), []);
  assert.deepEqual(weakTypesIn("values?: {}"), ["{}"]);
  assert.deepEqual(weakTypesIn("run: Function"), ["Function"]);
  assert.deepEqual(weakTypesIn("anyOf: string[]"), []);
});
