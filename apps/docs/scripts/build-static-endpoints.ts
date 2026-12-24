import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The files the site serves for machines, beside its pages: the stylesheet to load from a CDN or a
 * plain `<link>`, the JSON Schema of the registry and the specification, the Custom Elements
 * Manifest, and the design tokens in the Design Tokens format. Each is a build product of a
 * package (the stylesheet of `@weiui/css`, the tokens of `@weiui/tokens`, the manifest of
 * `@weiui/elements`) copied here, so the site cannot serve something the package does not ship;
 * the schema is written here, from the shapes Core declares, and a test validates the real data
 * against it.
 *
 * Needs the packages built (`pnpm build`): a missing file stops the build and names itself.
 */
export interface StaticEndpoint {
  /** The path under the site root: `/weiui.min.css`. */
  url: string;
  /** What it is, for the site's own indexes. */
  about: string;
  /** The build product it is copied from, relative to the repository root. */
  from?: string;
}

/** Every file, in the order the site lists them. */
export const STATIC_ENDPOINTS: readonly StaticEndpoint[] = [
  {
    url: "/weiui.min.css",
    about: "The minified stylesheet: every component's styles (@weiui/css). Load tokens.css first.",
    from: "packages/css/dist/weiui.min.css",
  },
  {
    url: "/tokens.css",
    about: "The design tokens as CSS custom properties, light and dark (@weiui/tokens).",
    from: "packages/tokens/dist/tokens.css",
  },
  {
    url: "/tokens.json",
    about:
      "The design tokens as one flat table, name to value (color.primary is --wui-color-primary): what the MCP server's get_tokens answers from.",
    from: "packages/tokens/dist/tokens.json",
  },
  {
    url: "/tokens.dtcg.json",
    about: "The design tokens, light scheme, in the Design Tokens Community Group format.",
    from: "packages/tokens/dist/tokens.dtcg.json",
  },
  {
    url: "/custom-elements.json",
    about: "The Custom Elements Manifest: every wui-* tag's attributes, properties and events.",
    from: "packages/elements/dist/custom-elements.json",
  },
  {
    url: "/schema.json",
    about: "JSON Schema of the registry, the component specification and the registry records.",
  },
];

const strings = { type: "string" } as const;
const boolean = { type: "boolean" } as const;
const stringList = { type: "array", items: strings } as const;

/**
 * The JSON Schema (2020-12) of what WeiUI states about a component. `$defs` holds one definition
 * per shape; the root accepts any of them, so a validator can be pointed at
 * `schema.json#/$defs/ComponentSpec` for a specification, `…/RegistryEntry` for a registry entry
 * (`@weiui/core/registry`) or `…/RegistryRecord` for a file under `/registry/`.
 */
export function buildSchema(siteUrl: string): Record<string, unknown> {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: `${siteUrl}/schema.json`,
    title: "WeiUI component metadata",
    description:
      "The machine-readable description of WeiUI's components: the registry entry (class, runtimes, status, parts), the component specification derived from Core's controllers (options, methods, parts with roles and attributes), and the per-component registry record the docs publish under /registry/.",
    anyOf: [
      { $ref: "#/$defs/RegistryEntry" },
      { $ref: "#/$defs/ComponentSpec" },
      { $ref: "#/$defs/RegistryRecord" },
      { $ref: "#/$defs/ProjectConfig" },
    ],
    $defs: {
      ProjectConfig: {
        title: "Project configuration",
        description:
          "A project's weiui.config.json, as `weiui init` writes it (its `$schema` points here, so editors check the file against this definition).",
        type: "object",
        required: ["framework"],
        properties: {
          $schema: strings,
          framework: { enum: ["react", "vue", "svelte", "elements"] },
          tokens: { ...strings, description: "The folder of the project's token overrides." },
          output: {
            type: "object",
            description: "Where the token build writes its files.",
            properties: { css: strings, ts: strings },
          },
        },
      },
      RegistryEntry: {
        title: "Registry entry",
        description:
          "One component in @weiui/core/registry: what no code can tell (category, class, runtimes, status) and its parts.",
        type: "object",
        required: ["name", "category", "portability", "parts", "frameworks", "status"],
        additionalProperties: false,
        properties: {
          name: { ...strings, description: "PascalCase component name." },
          category: { enum: ["visual", "interactive", "composite", "integration"] },
          portability: {
            enum: ["A", "B", "C", "D"],
            description:
              "A visual primitive, B interactive primitive, C complex composite, D ecosystem integration.",
          },
          parts: { ...stringList, description: "The component's parts (its data-part values)." },
          frameworks: {
            type: "object",
            description: "Whether each runtime implements the component.",
            required: ["react", "vue", "svelte", "elements"],
            additionalProperties: false,
            properties: { react: boolean, vue: boolean, svelte: boolean, elements: boolean },
          },
          status: { enum: ["stable", "preview", "ecosystem"] },
          notes: strings,
          component: {
            ...strings,
            description:
              "The data-wui-component of the Core controller behind it, if there is one.",
          },
        },
      },
      ComponentSpec: {
        title: "Component specification",
        description:
          "One Core controller as generated from its code: options, methods and the parts its prop getters produce.",
        type: "object",
        required: [
          "name",
          "factory",
          "component",
          "stability",
          "options",
          "methods",
          "parts",
          "facts",
        ],
        additionalProperties: false,
        properties: {
          name: strings,
          factory: { ...strings, description: "The factory function: createXController." },
          component: { type: ["string", "null"], description: "Its data-wui-component." },
          stability: { enum: ["stable", "preview"] },
          options: { type: "array", items: { $ref: "#/$defs/SpecOption" } },
          methods: { type: "array", items: { $ref: "#/$defs/SpecMethod" } },
          parts: { type: "array", items: { $ref: "#/$defs/SpecPart" } },
          facts: { $ref: "#/$defs/ComponentFacts" },
        },
      },
      SpecOption: {
        type: "object",
        required: ["name", "type", "optional"],
        additionalProperties: false,
        properties: {
          name: strings,
          type: { ...strings, description: "The type as the declaration writes it." },
          optional: boolean,
          default: strings,
          description: strings,
        },
      },
      SpecMethod: {
        type: "object",
        required: ["name"],
        additionalProperties: false,
        properties: { name: strings, description: strings },
      },
      SpecPart: {
        type: "object",
        required: ["name", "methods", "roles", "attributes", "listeners", "style"],
        additionalProperties: false,
        properties: {
          name: strings,
          parent: { type: ["string", "null"] },
          via: {
            ...stringList,
            description:
              "Optional wrapper parts that may sit between this part and its parent, one at a time.",
          },
          methods: stringList,
          unmarked: { const: true },
          roles: stringList,
          attributes: {
            type: "array",
            items: {
              type: "object",
              required: ["name"],
              additionalProperties: false,
              properties: { name: strings, values: stringList },
            },
          },
          listeners: stringList,
          style: stringList,
        },
      },
      ComponentFacts: {
        type: "object",
        additionalProperties: false,
        properties: {
          keyboard: {
            type: "array",
            items: {
              type: "object",
              required: ["part", "keys", "effect"],
              additionalProperties: false,
              properties: { part: strings, keys: stringList, effect: strings },
            },
          },
          scenarios: {
            ...stringList,
            description: "Ids of the behavior scenarios every runtime runs for the component.",
          },
          serverRendering: {
            type: "object",
            required: ["safe"],
            additionalProperties: false,
            properties: { safe: boolean, note: strings },
          },
        },
      },
      RegistryRecord: {
        title: "Registry record",
        description:
          "A file under /registry/<Name>.json: every React prop the component declares, with the examples and accessibility notes of its docs page. Parts, roles, states and runtimes are not in it: take them from the registry and the specification.",
        type: "object",
        required: [
          "name",
          "category",
          "description",
          "importPath",
          "subpathImport",
          "dependencies",
          "props",
          "compound",
          "examples",
          "accessibility",
        ],
        additionalProperties: false,
        properties: {
          name: strings,
          category: strings,
          description: strings,
          importPath: strings,
          subpathImport: { type: ["string", "null"] },
          dependencies: stringList,
          props: {
            type: "array",
            items: {
              type: "object",
              required: ["name", "type", "description"],
              additionalProperties: false,
              properties: {
                name: strings,
                type: strings,
                default: strings,
                required: boolean,
                description: strings,
              },
            },
          },
          compound: stringList,
          exports: stringList,
          childrenIn: {
            type: "object",
            description:
              "For a part that renders parts of its own around the content written in it: those parts, outermost first (SpeedDial → SpeedDialMenu).",
            additionalProperties: stringList,
          },
          examples: {
            type: "array",
            items: {
              type: "object",
              required: ["label", "code"],
              additionalProperties: false,
              properties: { label: strings, code: strings },
            },
          },
          accessibility: stringList,
          docs: strings,
        },
      },
    },
  };
}

export interface BuildStaticEndpointsOptions {
  /** Where the files are written; created if missing. */
  outDir: string;
  siteUrl: string;
  /** The repository root, where each endpoint's `from` is read. Default: two levels above `apps/docs`. */
  repoRoot?: string;
}

/** Writes every static endpoint into `outDir`; returns their URLs. Throws, naming the file, when a package is not built. */
export function buildStaticEndpoints(options: BuildStaticEndpointsOptions): string[] {
  const { outDir, siteUrl, repoRoot = join(process.cwd(), "..", "..") } = options;
  mkdirSync(outDir, { recursive: true });
  const written: string[] = [];
  for (const endpoint of STATIC_ENDPOINTS) {
    const target = join(outDir, endpoint.url.slice(1));
    if (endpoint.from === undefined) {
      writeFileSync(target, `${JSON.stringify(buildSchema(siteUrl), null, 2)}\n`, "utf-8");
    } else {
      const source = join(repoRoot, endpoint.from);
      if (!existsSync(source))
        throw new Error(
          `${endpoint.url}: ${endpoint.from} is missing; build the package first (pnpm build).`,
        );
      copyFileSync(source, target);
    }
    written.push(endpoint.url);
  }
  return written;
}

// CLI entry point, invoked by the docs build pipeline.
const isMain =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].replace(/\\/g, "/").endsWith("scripts/build-static-endpoints.ts");

if (isMain) {
  const siteUrl = process.env.SITE_URL ?? "https://ui.wei-dev.com";
  const outDir = join(process.cwd(), "public");
  const written = buildStaticEndpoints({ outDir, siteUrl });
  console.log(`Wrote ${written.join(", ")} to ${outDir}`);
}
