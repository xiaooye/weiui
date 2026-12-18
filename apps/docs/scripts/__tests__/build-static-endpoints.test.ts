import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { componentRegistry } from "@weiui/core/registry";
import { componentSpecs } from "@weiui/core/spec";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildRegistry } from "../build-registry";
import { buildSchema, buildStaticEndpoints, STATIC_ENDPOINTS } from "../build-static-endpoints";

const SITE = "https://ui.wei-dev.com";
const REPO = join(process.cwd(), "..", "..");

type Json = Record<string, unknown>;

/** The part of JSON Schema the generated schema uses: enough to check real data against it. */
function validate(root: Json, schema: Json, value: unknown, at: string, errors: string[]): void {
  if (typeof schema.$ref === "string") {
    const target = (schema.$ref as string)
      .replace(/^#\//, "")
      .split("/")
      .reduce<unknown>((node, key) => (node as Json)[key], root);
    validate(root, target as Json, value, at, errors);
    return;
  }
  if (Array.isArray(schema.anyOf)) {
    const attempts = (schema.anyOf as Json[]).map((option) => {
      const found: string[] = [];
      validate(root, option, value, at, found);
      return found;
    });
    if (!attempts.some((found) => found.length === 0)) errors.push(`${at}: matches none of anyOf`);
    return;
  }
  if ("const" in schema && value !== schema.const) errors.push(`${at}: not ${schema.const}`);
  if (Array.isArray(schema.enum) && !schema.enum.includes(value))
    errors.push(`${at}: ${JSON.stringify(value)} is not one of ${schema.enum.join("|")}`);
  if (schema.type !== undefined) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    const actual = value === null ? "null" : Array.isArray(value) ? "array" : typeof value;
    if (!types.includes(actual)) {
      errors.push(`${at}: ${actual} is not ${types.join("|")}`);
      return;
    }
  }
  if (Array.isArray(value) && schema.items)
    value.forEach((item, i) => {
      validate(root, schema.items as Json, item, `${at}[${i}]`, errors);
    });
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    const object = value as Json;
    const properties = (schema.properties ?? {}) as Record<string, Json>;
    for (const key of (schema.required ?? []) as string[])
      if (!(key in object)) errors.push(`${at}: missing ${key}`);
    for (const [key, item] of Object.entries(object)) {
      if (key in properties) validate(root, properties[key] as Json, item, `${at}.${key}`, errors);
      else if (schema.additionalProperties === false) errors.push(`${at}: unexpected ${key}`);
    }
  }
}

function check(schema: Json, definition: string, value: unknown, at: string): string[] {
  const errors: string[] = [];
  validate(schema, { $ref: `#/$defs/${definition}` }, value, at, errors);
  return errors;
}

describe("static endpoints", () => {
  let out: string;
  let registryOut: string;
  beforeAll(() => {
    out = mkdtempSync(join(tmpdir(), "wui-endpoints-"));
    registryOut = mkdtempSync(join(tmpdir(), "wui-endpoints-reg-"));
    buildStaticEndpoints({ outDir: out, siteUrl: SITE });
    buildRegistry({ outDir: registryOut });
  });
  afterAll(() => {
    rmSync(out, { recursive: true, force: true });
    rmSync(registryOut, { recursive: true, force: true });
  });

  it("writes each endpoint the site lists", () => {
    expect(STATIC_ENDPOINTS.map((e) => e.url)).toEqual([
      "/weiui.min.css",
      "/tokens.css",
      "/tokens.json",
      "/tokens.dtcg.json",
      "/custom-elements.json",
      "/schema.json",
    ]);
    expect(readdirSync(out).sort()).toEqual(STATIC_ENDPOINTS.map((e) => e.url.slice(1)).sort());
  });

  it("serves the stylesheet the CSS package built, byte for byte", () => {
    const served = readFileSync(join(out, "weiui.min.css"));
    expect(served.equals(readFileSync(join(REPO, "packages/css/dist/weiui.min.css")))).toBe(true);
    const text = served.toString("utf8");
    expect(text.length).toBeGreaterThan(50_000);
    expect(text).not.toMatch(/\n {2}\S/); // minified: no indented rules
    expect(text).toContain("@layer wui-reset");
  });

  it("serves the tokens as CSS and in the Design Tokens format", () => {
    expect(readFileSync(join(out, "tokens.css"), "utf8")).toContain("--wui-color-primary:");
    const dtcg = JSON.parse(readFileSync(join(out, "tokens.dtcg.json"), "utf8")) as Json;
    expect(Object.keys(dtcg)).toContain("color");
    expect(JSON.stringify(dtcg)).toContain('"$type":"color"');
  });

  it("serves the Custom Elements Manifest with every tag", () => {
    const manifest = JSON.parse(readFileSync(join(out, "custom-elements.json"), "utf8")) as {
      schemaVersion: string;
      modules: { declarations?: { tagName?: string }[] }[];
    };
    expect(manifest.schemaVersion).toBe("1.0.0");
    const tags = manifest.modules.flatMap((m) => (m.declarations ?? []).map((d) => d.tagName));
    expect(tags).toEqual(
      expect.arrayContaining(["wui-dialog", "wui-tabs", "wui-select", "wui-button"]),
    );
  });

  it("names the file and the fix when a package is not built", () => {
    const empty = mkdtempSync(join(tmpdir(), "wui-endpoints-empty-"));
    try {
      expect(() =>
        buildStaticEndpoints({ outDir: join(empty, "out"), siteUrl: SITE, repoRoot: empty }),
      ).toThrow(/weiui\.min\.css.*packages\/css\/dist\/weiui\.min\.css.*pnpm build/);
    } finally {
      rmSync(empty, { recursive: true, force: true });
    }
  });
});

describe("schema.json", () => {
  const schema = buildSchema(SITE) as Json;
  let registryOut: string;
  beforeAll(() => {
    registryOut = mkdtempSync(join(tmpdir(), "wui-schema-reg-"));
    buildRegistry({ outDir: registryOut });
  });
  afterAll(() => rmSync(registryOut, { recursive: true, force: true }));

  it("identifies itself by the address it is served at", () => {
    expect(schema.$id).toBe(`${SITE}/schema.json`);
    expect(schema.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
  });

  it("accepts every entry of Core's registry", () => {
    const errors = componentRegistry.flatMap((entry) =>
      check(schema, "RegistryEntry", JSON.parse(JSON.stringify(entry)), entry.name),
    );
    expect(errors).toEqual([]);
  });

  it("accepts every component specification", () => {
    expect(componentSpecs.length).toBeGreaterThan(40);
    const errors = componentSpecs.flatMap((spec) =>
      check(schema, "ComponentSpec", JSON.parse(JSON.stringify(spec)), spec.name),
    );
    expect(errors).toEqual([]);
  });

  it("accepts every registry record the docs publish", () => {
    const files = readdirSync(registryOut).filter((f) => f.endsWith(".json") && f !== "index.json");
    expect(files.length).toBeGreaterThan(60);
    const errors = files.flatMap((file) =>
      check(
        schema,
        "RegistryRecord",
        JSON.parse(readFileSync(join(registryOut, file), "utf8")),
        file,
      ),
    );
    expect(errors).toEqual([]);
  });

  it("accepts the config `weiui init` writes, which names this schema", () => {
    const config = {
      $schema: `${SITE}/schema.json`,
      framework: "react",
      tokens: "./tokens",
      output: { css: "./styles/weiui-tokens.css", ts: "./lib/weiui-tokens.ts" },
    };
    expect(check(schema, "ProjectConfig", config, "weiui.config.json")).toEqual([]);
    expect(check(schema, "ProjectConfig", { ...config, framework: "solid" }, "x")).not.toEqual([]);
  });

  it("rejects what is not a component description (the validator is not vacuous)", () => {
    const first = componentRegistry[0];
    expect(check(schema, "RegistryEntry", { ...first, status: "beta" }, "x")).not.toEqual([]);
    expect(
      check(schema, "RegistryEntry", { ...first, frameworks: { react: true } }, "x"),
    ).not.toEqual([]);
    expect(check(schema, "ComponentSpec", { name: "X" }, "x")).not.toEqual([]);
  });
});
