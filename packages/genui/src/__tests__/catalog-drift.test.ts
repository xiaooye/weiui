import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { componentRegistry } from "@weiui/core/registry";
import { componentSpecs } from "@weiui/core/spec";
import { describe, expect, it } from "vitest";
import { catalogData } from "../catalog/catalog.generated";
import { extendedCatalogData } from "../catalog/catalog-extended.generated";
import { hostCatalogData } from "../catalog/catalog-host.generated";
import {
  accessorType,
  aliasesFromDeclarations,
  deriveCatalog,
  deriveProps,
  isNarrowing,
  parseSpecType,
  type ReactProp,
  type ReactPropTable,
  reactExportsOf,
  undecidedComponents,
} from "../catalog/derive";
import { hostProfiles, hostRegistry } from "../catalog/host-profiles";
import { componentProfiles, notExposed } from "../catalog/profiles";
import { readReactProps } from "../catalog/react-props";
import type { CatalogData, PropType } from "../catalog/types";
import { emitOf, exportOf } from "../compile/table";

/*
 * The catalog is derived from Core's specification and registry and from the React components'
 * declared prop types. This test derives it again from Core's built `dist` and React's source (its
 * prop types as written, whether or not React has been built since) and fails
 * when the committed `catalog.generated.ts` differs: a change to a controller's options, a
 * component's props, a part's parent or a component's status shows here, as `pnpm check:spec`
 * shows a change to a controller. `pnpm catalog:update` (vitest --mode update) writes the file.
 */

const coreDist = fileURLToPath(new URL("../../../core/dist", import.meta.url));
const reactSrc = fileURLToPath(new URL("../../../react/src", import.meta.url));
const generatedFile = fileURLToPath(new URL("../catalog/catalog.generated.ts", import.meta.url));
const extendedFile = fileURLToPath(
  new URL("../catalog/catalog-extended.generated.ts", import.meta.url),
);

function declarations(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...declarations(path));
    else if (entry.name.endsWith(".d.ts")) out.push(readFileSync(path, "utf8"));
  }
  return out;
}

const aliases = aliasesFromDeclarations(declarations(coreDist));
const react = readReactProps({
  entries: [
    join(reactSrc, "index.ts"),
    join(reactSrc, "ai-entry.ts"),
    join(reactSrc, "data-table-entry.ts"),
    join(reactSrc, "chart-entry.ts"),
    join(reactSrc, "editor-entry.ts"),
  ],
  coreDist,
  names: [...new Set([...reactExportsOf(), ...reactExportsOf(hostProfiles)])],
});
const derived = deriveCatalog({
  specs: componentSpecs,
  registry: componentRegistry,
  aliases,
  react,
});

// A view's catalog: the application's own documents (`@weiui/genui/host`).
const host = deriveCatalog({
  specs: componentSpecs,
  registry: [...componentRegistry, ...hostRegistry],
  aliases,
  react,
  profiles: hostProfiles,
  host: true,
});
const hostFile = fileURLToPath(new URL("../catalog/catalog-host.generated.ts", import.meta.url));

/* What the compiler knows of the other runtimes, from their sources and Elements' own markup. */
const packages = fileURLToPath(new URL("../../../", import.meta.url));
const sourceOf = (path: string) =>
  readFileSync(join(packages, path), "utf8").replace(/\r\n/g, "\n");
const exportsOf = (runtime: string) =>
  new Set(
    ["index.ts", "ai.ts"].flatMap((file) =>
      sourceOf(join(runtime, "src", file)).match(/\b[A-Z]\w+/g),
    ),
  );
const anatomySource = sourceOf("elements/scripts/anatomy.generated.ts");
const elementNames = new Set(
  [...anatomySource.matchAll(/^ {2}(\w+): \{|\bname: "(\w+)"/gm)].map(
    (found) => found[1] ?? found[2],
  ),
);
// A shell's parts sit in its own element: a view that is only one of them has nowhere to put it.
const shellParts = /^AppShell(Pane|Index)/;
const missingIn = (has: (name: string) => boolean) =>
  host.data.components
    .map((entry) => entry.name)
    .filter((name) => emitOf(name).items === undefined && !has(exportOf(name)))
    .filter((name) => !host.data.components.some((c) => c.name === name && itemPart(c.name)));
/** A part its owner takes as data is never drawn: it needs no export. */
const itemPart = (name: string) => {
  const [owner = "", part] = name.split(".");
  return (
    part !== undefined &&
    (emitOf(owner).items?.part === part || owner === "Confirmation" || name === "Stepper.step")
  );
};
const typed = readdirSync(join(packages, "svelte/src/components"))
  .map((dir) => join(packages, "svelte/src/components", dir, "types.ts"))
  .filter((path) => existsSync(path))
  .map((path) => readFileSync(path, "utf8").replace(/\r\n/g, "\n"))
  .join("\n");
const svelteNames = new Set([
  "Portal",
  ...[...typed.matchAll(/export (?:interface|type) (\w+)Props\b/g)].map((found) => found[1] ?? ""),
]);
/** Props that take elements only, by export: text given to one is its slot's. */
const slots = Object.fromEntries(
  [...typed.matchAll(/export (?:interface|type) (\w+)Props\b([\s\S]*?)\n\}/g)].flatMap(
    ([, name, body]) => {
      const own = [...(body ?? "").matchAll(/^ {2}(\w+)\?: Snippet;/gm)].map((found) => found[1]);
      const named = own.filter((slot) => slot !== "children");
      return named.length === 0 ? [] : [[name, named]];
    },
  ),
);
const missing = {
  vue: missingIn((name) => exportsOf("vue").has(name)),
  svelte: missingIn((name) => svelteNames.has(name)),
  elements: missingIn(
    (name) => (elementNames.has(name) || name === "Stepper") && !shellParts.test(name),
  ),
};
const compilerFiles: Readonly<Record<string, string>> = {
  "runtimes.generated.ts": `// Generated by \`pnpm catalog:update\` from the runtimes' exports: do not edit.
type Other = "vue" | "svelte" | "elements";

/** Components of a view a runtime does not have, by catalog name. */
export const MISSING: Readonly<Record<Other, readonly string[]>> = ${JSON.stringify(missing, null, 2)};

/** Props of Vue and Svelte components that take elements only, by export. */
export const SLOTS: Readonly<Record<string, readonly string[]>> = ${JSON.stringify(slots, null, 2)};
`,
  "anatomy.generated.ts": anatomySource
    .replace(
      /^.*\n.*\n/,
      "// Generated by `pnpm catalog:update` from packages/elements/scripts/anatomy.generated.ts: do not edit.\n",
    )
    .replace('from "./markup"', 'from "./markup.generated"'),
  "markup.generated.ts": `// Generated by \`pnpm catalog:update\` from packages/elements/scripts/markup.ts: do not edit.\n${sourceOf("elements/scripts/markup.ts").replace(/^\/\*[\s\S]*?\*\/\n/, "")}`,
};
const compilerFile = (name: string) =>
  fileURLToPath(new URL(`../compile/${name}`, import.meta.url));

// The opt-in roots and all their parts go to their own file, which the root entry never imports.
const optInRoots = new Set(
  derived.data.components.filter((c) => c.optIn !== undefined).map((c) => c.name),
);
const split = (extended: boolean): CatalogData => ({
  version: 1,
  components: derived.data.components.filter((c) => optInRoots.has(c.component) === extended),
});

const header = (what: string) =>
  `// Generated by the catalog drift test (\`pnpm catalog:update\`) from @weiui/core/spec,\n// @weiui/core/registry, @weiui/react's prop types and src/catalog/profiles.ts: do not edit.\n${what}`;

describe("catalog derivation", () => {
  it("matches the committed catalog", () => {
    // `vitest --mode update` (pnpm catalog:update) rewrites the committed file.
    if ((import.meta as unknown as { env: { MODE: string } }).env.MODE === "update") {
      writeFileSync(
        generatedFile,
        `${header('import type { CatalogData } from "./types";')}\n\nexport const catalogData: CatalogData = ${JSON.stringify(split(false), null, 2)};\n`,
      );
      writeFileSync(
        extendedFile,
        `${header('import type { CatalogData } from "./types";')}\n\nexport const extendedCatalogData: CatalogData = ${JSON.stringify(split(true), null, 2)};\n`,
      );
      writeFileSync(
        hostFile,
        `${header('import type { CatalogData } from "./types";')}\n\nexport const hostCatalogData: CatalogData = ${JSON.stringify(host.data, null, 1)};\n`,
      );
      for (const [name, text] of Object.entries(compilerFiles))
        writeFileSync(compilerFile(name), text);
      return;
    }
    // Compared without the formatter's hand in them.
    const bare = (text: string) => text.replace(/[\s,"']/g, "");
    for (const [name, text] of Object.entries(compilerFiles))
      expect(bare(readFileSync(compilerFile(name), "utf8")), name).toBe(bare(text));
    expect(hostCatalogData).toEqual(host.data);
    expect(catalogData).toEqual(split(false));
    expect(extendedCatalogData).toEqual(split(true));
  });

  it("lists every prop and specification option it leaves out, with the reason", async () => {
    await expect(`${derived.skipped.join("\n")}\n`).toMatchFileSnapshot(
      "./__snapshots__/left-out-props.txt",
    );
  });

  it("decides every component of the registry", () => {
    expect(undecidedComponents(componentRegistry)).toEqual([]);
    for (const name of Object.keys(notExposed)) {
      expect(componentRegistry.some((entry) => entry.name === name)).toBe(true);
      expect(componentProfiles[name]).toBeUndefined();
    }
  });

  it("types a prop by the specification where it holds the option, else by the component", () => {
    for (const component of derived.data.components) {
      const entry = componentRegistry.find((candidate) => candidate.name === component.component);
      const candidates = componentSpecs.filter(
        (candidate) => candidate.component === entry?.component,
      );
      const spec =
        candidates.find(
          (candidate) => candidate.name.toLowerCase() === entry?.name.toLowerCase(),
        ) ?? candidates[0];
      for (const [name, prop] of Object.entries(component.props)) {
        // The adapter's own prop: no component declares it, its profile does.
        if (prop.source === "adapter") {
          expect(componentProfiles[component.component]?.adapterProps?.[name], name).toBeDefined();
          continue;
        }
        if (prop.source === "runtime") {
          const declared = [...react.values()].some((props) =>
            props.some((p) => p.name === name || (name === "label" && p.name === "aria-label")),
          );
          expect(declared, `${component.name}.${name}`).toBe(true);
          continue;
        }
        const optionName =
          name === component.state ? `default${name[0]?.toUpperCase()}${name.slice(1)}` : name;
        // A state with no default (`open` alone) is typed by what its accessor returns.
        const option =
          spec?.options.find((candidate) => candidate.name === optionName) ??
          spec?.options.find((candidate) => candidate.name === name);
        expect(option, `${component.name}.${name}`).toBeDefined();
        const parsed =
          option?.name === name && name === component.state
            ? accessorType(option.type, aliases)
            : parseSpecType(option?.type ?? "", aliases);
        expect(typeof parsed === "object" && parsed !== null, `${component.name}.${name}`).toBe(
          true,
        );
        if (prop.type.type === "dateOrRange") {
          // A date state that holds a range in range mode: its option is the date.
          expect(parsed).toEqual({ type: "string", format: "date" });
        } else if (typeof parsed === "object" && parsed !== null) {
          expect(isNarrowing(prop.type, parsed), `${component.name}.${name}`).toBe(true);
        }
      }
    }
  });

  it("checks every URL a prop holds", () => {
    const link = derived.data.components.find((c) => c.name === "Link");
    expect(link?.props.href?.type).toEqual({ type: "string", format: "url" });
    const avatar = derived.data.components.find((c) => c.name === "Avatar");
    expect(avatar?.props.src?.type).toEqual({ type: "string", format: "image" });
  });

  it("places each part where the specification puts it", () => {
    const tabs = derived.data.components.find((component) => component.name === "Tabs.trigger");
    expect(tabs?.parent).toBe("Tabs.list");
    const select = derived.data.components.find((component) => component.name === "Select.item");
    // Select's `content` is not exposed: its item sits in the nearest exposed ancestor.
    expect(select?.parent).toBe("Select");
    const accordion = derived.data.components.find((c) => c.name === "Accordion.content");
    expect(accordion?.parent).toBe("Accordion.item");
  });

  it("reads TypeScript types as the specification writes them", () => {
    const none = new Map<string, string>();
    expect(parseSpecType("Live<boolean | undefined>", none)).toEqual({ type: "boolean" });
    expect(parseSpecType("boolean | (() => boolean)", none)).toEqual({ type: "boolean" });
    expect(parseSpecType("() => readonly string[] | undefined", none)).toBe("function");
    expect(parseSpecType("readonly number[]", none)).toEqual({
      type: "array",
      items: { type: "number" },
    });
    expect(parseSpecType('"hidden" | "inert"', none)).toEqual({
      type: "string",
      enum: ["hidden", "inert"],
    });
    expect(parseSpecType("Date | null", none)).toEqual({ type: "string", format: "date" });
    expect(parseSpecType("Map<string, number>", none)).toBeNull();
    expect(parseSpecType("Live<Partial<AiStrings>>", none)).toBeNull();
    expect(parseSpecType("Kind", new Map([["Kind", '"a" | "b"']]))).toEqual({
      type: "string",
      enum: ["a", "b"],
    });
  });
});

describe("deriveProps", () => {
  const json = (...alternatives: PropType[]) => ({ kind: "json" as const, alternatives });
  const own = (name: string, shape: ReactProp["shape"], optional = true): ReactProp => ({
    name,
    optional,
    inherited: false,
    shape,
  });
  const platform = (name: string, shape: ReactProp["shape"]): ReactProp => ({
    name,
    optional: true,
    inherited: true,
    shape,
  });
  const text = json({ type: "string" });
  const flag = json({ type: "boolean" });
  const derive = (
    props: readonly ReactProp[],
    options: {
      kind?: "control" | "action" | "content" | "part";
      narrow?: Record<string, PropType>;
      omit?: Record<string, string>;
      stateType?: PropType;
    } = {},
  ) => {
    const skipped: string[] = [];
    const table: ReactPropTable = new Map([["Widget", props]]);
    const result = deriveProps({
      name: "Widget",
      kind: options.kind ?? "content",
      decisions: {
        ...(options.narrow === undefined ? {} : { narrow: options.narrow }),
        ...(options.omit === undefined ? {} : { omit: options.omit }),
      },
      table,
      spec: undefined,
      ...(options.stateType === undefined ? {} : { state: "value", stateType: options.stateType }),
      slots: [],
      aliases: new Map(),
      skipped,
    });
    return { props: result.props, skipped };
  };

  it("takes the component's own JSON props, required where it requires them", () => {
    const { props } = derive([
      own("tone", json({ type: "string", enum: ["a", "b"] })),
      own("title", text, false),
    ]);
    expect(props).toEqual({
      tone: { type: { type: "string", enum: ["a", "b"] }, source: "runtime" },
      title: { type: { type: "string" }, required: true, source: "runtime" },
    });
  });

  it("gives a ReactNode prop as text, and leaves out functions, objects and mixed unions", () => {
    const { props, skipped } = derive([
      own("hint", { kind: "node" }),
      own("onPick", { kind: "function" }),
      own("marks", { kind: "other", text: "Mark[]" }),
      own("error", json({ type: "string" }, { type: "boolean" })),
    ]);
    expect(Object.keys(props)).toEqual(["hint"]);
    expect(props.hint?.type).toEqual({ type: "string" });
    expect(skipped).toEqual([
      "Widget.onPick: a function",
      "Widget.marks: no JSON form (Mark[])",
      "Widget.error: a union of types a document cannot tell apart",
    ]);
  });

  it("refuses the host's props: styling, ids, forms, child cloning", () => {
    const { props, skipped } = derive([
      own("asChild", flag),
      own("className", text),
      own("form", text),
      own("locale", text),
    ]);
    expect(props).toEqual({});
    expect(skipped).toHaveLength(4);
  });

  it("takes a platform attribute only where it means something to the component", () => {
    const attributes = [
      platform("disabled", flag),
      platform("required", flag),
      platform("name", text),
      platform("placeholder", text),
      platform("type", json({ type: "string", enum: ["button", "submit", "reset"] })),
      platform("aria-label", text),
      platform("title", text),
      platform("onClick", { kind: "function" }),
    ];
    expect(Object.keys(derive(attributes, { kind: "content" }).props)).toEqual(["disabled"]);
    expect(Object.keys(derive(attributes, { kind: "action" }).props)).toEqual([
      "disabled",
      "name",
      "type",
    ]);
    const control = derive(attributes, { kind: "control", stateType: { type: "boolean" } });
    expect(Object.keys(control.props)).toEqual(["disabled", "required", "name", "label"]);
    const textEntry = derive(attributes, { kind: "control", stateType: { type: "string" } });
    expect(Object.keys(textEntry.props)).toEqual([
      "disabled",
      "required",
      "name",
      "placeholder",
      "label",
    ]);
    // A control with a visible label of its own keeps it; aria-label is not a second one.
    const labelled = derive([own("label", text), ...attributes], { kind: "control" });
    expect(labelled.props.label?.source).toBe("runtime");
    expect(labelled.props.label?.description).toBeUndefined();
  });

  it("checks every URL: href and src get a format, any other URL-named string throws", () => {
    const { props } = derive([platform("href", text), own("src", text)]);
    expect(props.href?.type).toEqual({ type: "string", format: "url" });
    expect(props.src?.type).toEqual({ type: "string", format: "image" });
    expect(() => derive([own("imageUrl", text)])).toThrow(/no format/);
    expect(() => derive([own("formAction", text)])).toThrow(/no format/);
    // An enum named like a URL holds no URL.
    expect(() => derive([own("action", json({ type: "string", enum: ["a"] }))])).not.toThrow();
  });

  it("narrows only to a subset of the declared type, and only a prop that exists", () => {
    const gap = own("gap", json({ type: "string" }, { type: "number" }));
    expect(
      derive([gap], { narrow: { gap: { type: "integer", minimum: 0, maximum: 8 } } }).props.gap
        ?.type,
    ).toEqual({ type: "integer", minimum: 0, maximum: 8 });
    expect(() => derive([gap], { narrow: { gap: { type: "boolean" } } })).toThrow(/admits more/);
    expect(() =>
      derive([own("tone", json({ type: "string", enum: ["a"] }))], {
        narrow: { tone: { type: "string", enum: ["a", "b"] } },
      }),
    ).toThrow(/admits more/);
    expect(() => derive([gap], { narrow: { other: { type: "boolean" } } })).toThrow(/not a prop/);
    expect(() => derive([gap], { omit: { other: "why" } })).toThrow(/not a prop/);
    expect(derive([gap], { omit: { gap: "why" } }).skipped).toEqual(["Widget.gap: why"]);
  });

  it("leaves the state and its default to the state prop", () => {
    const { props, skipped } = derive(
      [own("value", text), own("defaultValue", text), own("size", text)],
      { kind: "control", stateType: { type: "string" } },
    );
    expect(Object.keys(props)).toEqual(["size"]);
    expect(skipped).toHaveLength(2);
  });
});
