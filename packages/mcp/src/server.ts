import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { templateList, templateNames } from "@weiui/composer-engine";
import { workflowCatalog } from "@weiui/core/registry/workflows";
import { DEFAULT_LIMITS } from "@weiui/genui";
import { z } from "zod";
import ui from "../../ui/package.json" with { type: "json" };
import { componentFacts, unknownComponentMessage } from "./component-facts.js";
import { type DocsFiles, findDoc, loadDocs } from "./docs-build.js";
import { mcpPackageName, publicText } from "./package-name.js";
import { defaultLoadComponent, defaultLoadIndex } from "./registry-loader.js";
import type { RegistryComponentSchema, RegistryIndex } from "./registry-types.js";
import type { TokenTable } from "./tokens.js";
import { checkUsageFiles, renderUsage } from "./tools/check-usage.js";
import {
  COMPOSER_URL,
  describeDesign,
  editDesign,
  exportDesign,
  openInComposer,
  readDesign,
  startDesign,
} from "./tools/design.js";
import { getComponent } from "./tools/get-component.js";
import { getDiagnostic } from "./tools/get-diagnostic.js";
import { getExample } from "./tools/get-example.js";
import { getMigration } from "./tools/get-migration.js";
import { getTokens } from "./tools/get-tokens.js";
import { listCategories, listComponents, renderComponentList } from "./tools/list-components.js";
import { inspectProjection, invalidMode, proposeFromProjection } from "./tools/projection.js";
import { renderSearchResults, searchComponents } from "./tools/search-components.js";
import { documentWarnings } from "./tools/view.js";

const runtime = z.enum(["react", "vue", "svelte", "elements"]);
const NAME_HINT = "Component name as written in JSX, any case: Dialog, DataTable, PromptInput.";

export interface CreateServerOptions {
  registryDir?: string;
  /** A built docs bundle; without one the server generates it from Core and the registry. */
  docsDir?: string;
  /**
   * Where the data comes from when there is no file system to read it from (a server on a
   * platform such as Cloudflare Workers): each replaces the file reading the option names, and
   * the tools and resources stay the same code. Without them the server reads its files.
   */
  loadIndex?: () => Promise<RegistryIndex>;
  loadComponent?: (name: string) => Promise<RegistryComponentSchema>;
  /** The docs bundle: files by path (`components/Button.md`), as `buildDocs` makes them. */
  loadDocs?: () => Promise<DocsFiles>;
  /** The flat token table `get_tokens` answers from. */
  loadTokens?: () => Promise<TokenTable>;
  /**
   * Lets the design tools read and write the JSON file a caller names. Only for a server that
   * runs on the caller's own machine (`run()` turns it on); elsewhere a design is passed as
   * `document` and nothing is read or written.
   */
  designFiles?: boolean;
  /**
   * The Composer page `open_in_composer` links to: a local docs server's
   * (`http://localhost:3000/composer`) while developing. The published site's by default; `run()`
   * takes it from `WEIUI_COMPOSER_URL`.
   */
  composerUrl?: string;
}

/** What the server says about itself when a client connects: where to start and what not to do. */
export const SERVER_INSTRUCTIONS = [
  "WeiUI. Never guess component APIs.",
  "Use search_components or list_components, get_component, then check_usage on your code.",
  "Use get_tokens for styles, get_diagnostic for WUI codes and get_migration for renames.",
  "Composer JSON workflow: start_design, describe_design, read_design, edit_design, export_design.",
  "For host edits use only the public projection with read_design and edit_design. Never share the private original.",
  "Share via open_in_composer. Pass Copy for agent text to read_design as link.",
  "Offline docs are also resources: weiui://docs/index.",
].join(" ");

/** Said by the tools that write a design: diagnostics go with it only while its revision is theirs. */
const UNCHECKED =
  "Edits invalidate accessibility diagnostics. Refresh via open_in_composer, Copy for agent, then read_design.";

/** Every answer names the published packages, never the internal units. */
const text = (value: string) => ({ content: [{ type: "text" as const, text: publicText(value) }] });

export function createServer(options: CreateServerOptions = {}): McpServer {
  const loadIndex = options.loadIndex ?? defaultLoadIndex(options.registryDir);
  const loadComponent = options.loadComponent ?? defaultLoadComponent(options.registryDir);
  const server = new McpServer(
    { name: mcpPackageName, version: ui.version },
    { capabilities: { tools: {}, resources: {} }, instructions: SERVER_INSTRUCTIONS },
  );
  const readOnly = { readOnlyHint: true, idempotentHint: true, openWorldHint: false } as const;
  /** A name Core does not know fails here, with the nearest names, before any file is read. */
  const known = (name: string): string => {
    const facts = componentFacts(name);
    if (!facts) throw new Error(unknownComponentMessage(name));
    return facts.name;
  };

  server.registerTool(
    "list_components",
    {
      title: "List components",
      description:
        "Call to list components by category, runtime or stability. Each row gives name, category, stability and runtimes.",
      inputSchema: {
        category: z.string().optional().describe("A category such as form, overlay, data."),
        runtime: runtime.optional().describe("Only components this runtime implements natively."),
        stability: z
          .enum(["stable", "preview", "ecosystem"])
          .optional()
          .describe("Only components of this stability."),
      },
      annotations: readOnly,
    },
    async ({ category, runtime: framework, stability }) => {
      const input = {
        ...(category ? { category } : {}),
        ...(framework ? { framework } : {}),
        ...(stability ? { stability } : {}),
      };
      const result = await listComponents({ loadIndex }, input);
      if (category && result.components.length === 0) {
        const valid = await listCategories({ loadIndex });
        if (!valid.includes(category))
          throw new Error(`Unknown category: ${category}. Categories: ${valid.join(", ")}.`);
      }
      return text(renderComponentList(result, input));
    },
  );

  server.registerTool(
    "search_components",
    {
      title: "Search components",
      description:
        "Find components by purpose or alias (e.g. modal). Call get_component on the best match.",
      inputSchema: {
        query: z.string().min(1).describe("One or two words."),
        limit: z.number().int().positive().max(50).optional().describe("Default 10."),
      },
      annotations: readOnly,
    },
    async ({ query, limit }) =>
      text(
        renderSearchResults(
          query,
          await searchComponents({ loadIndex }, { query, ...(limit ? { limit } : {}) }),
        ),
      ),
  );

  server.registerTool(
    "get_component",
    {
      title: "Describe a component",
      description:
        "Call before using a component for imports, parts, roles, state, props, defaults, keyboard behavior and an example. Unknown names return suggestions.",
      inputSchema: { name: z.string().min(1).describe(NAME_HINT) },
      annotations: readOnly,
    },
    async ({ name }) => text(await getComponent({ loadComponent }, { name: known(name) })),
  );

  server.registerTool(
    "get_example",
    {
      title: "Get a code example",
      description:
        "Call for a working example by runtime (default React) and variant. Unknown variants return available labels.",
      inputSchema: {
        name: z.string().min(1).describe(NAME_HINT),
        variant: z.string().optional().describe('An example label, e.g. "Basic".'),
        runtime: runtime.optional().describe("Default react."),
      },
      annotations: readOnly,
    },
    async ({ name, variant, runtime: framework }) => {
      const canonical = known(name);
      const result = await getExample(
        { loadComponent },
        { name: canonical, ...(variant ? { variant } : {}), ...(framework ? { framework } : {}) },
      );
      if (!result.example) {
        const record = await loadComponent(canonical).catch(() => undefined);
        const labels = record?.examples.map((example) => example.label) ?? [];
        if (framework && framework !== "react")
          throw new Error(
            `${canonical} has no ${framework} implementation. Runtimes: ${componentFacts(canonical)?.runtimes.join(", ")}.`,
          );
        throw new Error(
          `${canonical} has no example${variant ? ` labelled "${variant}"` : ""}.${labels.length > 0 ? ` Labels: ${labels.join(", ")}.` : " get_component still lists its parts and options."}`,
        );
      }
      return text(
        [
          `${canonical} | ${result.example.label}`,
          "```tsx",
          result.example.code.replace(/\r\n?/g, "\n").trim(),
          "```",
        ].join("\n"),
      );
    },
  );

  server.registerTool(
    "check_usage",
    {
      title: "Check usage",
      description:
        "Call on every file before delivery. Check code or files (JSX/TSX, Vue, Svelte, Elements HTML, a view's or design's .json) for API, accessibility, styling and import issues. Returns WUI codes, lines and fixes.",
      inputSchema: {
        code: z.string().optional().describe("One UI source snippet."),
        syntax: z
          .enum(["jsx", "vue", "svelte", "html"])
          .optional()
          .describe("Override syntax detection for the snippet."),
        files: z
          .array(
            z.object({
              path: z.string().min(1),
              code: z.string(),
              syntax: z.enum(["jsx", "vue", "svelte", "html"]).optional(),
            }),
          )
          .optional()
          .describe("Several files: [{ path, code }]."),
      },
      annotations: readOnly,
    },
    async ({ code, syntax, files }) => {
      if (code === undefined && (files === undefined || files.length === 0))
        throw new Error("Give `code` (one snippet) or `files` ([{ path, code }]).");
      const all = [
        ...(code === undefined ? [] : [{ path: "snippet", code, syntax }]),
        ...(files ?? []),
      ];
      // A design or a view is checked as the document it is, by its catalog.
      const documents = all.flatMap((file) => {
        const warnings = documentWarnings(file.code);
        return warnings === undefined ? [] : [{ path: file.path, warnings }];
      });
      const sources = all.filter((file) => !documents.some(({ path }) => path === file.path));
      const checked = await checkUsageFiles({ loadIndex, loadComponent }, { files: sources });
      return text(renderUsage({ files: [...documents, ...checked.files] }));
    },
  );

  server.registerTool(
    "get_diagnostic",
    {
      title: "Explain a WUI code",
      description: "Call to explain and fix a WUI code from check_usage or the console.",
      inputSchema: { code: z.string().min(1).describe("For example WUI102 (any case).") },
      annotations: readOnly,
    },
    async ({ code }) => text(getDiagnostic({ code })),
  );

  server.registerTool(
    "get_migration",
    {
      title: "Map an old name to the new one",
      description:
        "Call before renaming an obsolete prop, option or member. Filter by component or hook.",
      inputSchema: {
        old: z.string().min(1).describe("The old name: onChange, defaultExpanded, toast.error."),
        component: z.string().optional().describe("Slider, Tooltip, useCalendar…"),
      },
      annotations: readOnly,
    },
    async ({ old, component }) => text(getMigration({ old, ...(component ? { component } : {}) })),
  );

  server.registerTool(
    "get_tokens",
    {
      title: "Design tokens",
      description:
        "Call before styling for CSS variables and values by group or prefix (e.g. color.primary). Omit group for the list.",
      inputSchema: {
        group: z.string().optional().describe("color, spacing, font.size, shape.radius…"),
      },
      annotations: readOnly,
    },
    async ({ group }) =>
      text(
        getTokens(
          group === undefined ? {} : { group },
          options.loadTokens ? await options.loadTokens() : undefined,
        ),
      ),
  );

  // A design answers as JSON, as it is: it holds the caller's own text.
  const json = (value: { ok: boolean }) => ({
    content: [{ type: "text" as const, text: JSON.stringify(value) }],
    ...(value.ok ? {} : { isError: true }),
  });
  const exchange = (value: { ok: boolean } & Record<string, unknown>) => ({
    ...json(value),
    structuredContent: value,
  });
  // Pass unaltered exchange inputs through the shared, bounded v1 decoder.
  const projection = z
    .unknown()
    .optional()
    .meta({ type: "object" })
    .describe(
      "The complete public weiui-projection v1 JSON object exported by the host. Use this instead of file, document or link.",
    );
  const access = { files: options.designFiles === true };
  const source = {
    file: z
      .string()
      .optional()
      .describe(
        access.files
          ? "Path of the design's .json file. Give this or `document`."
          : "Not available on this server: pass `document`.",
      ),
    document: z
      .union([z.string(), z.record(z.string(), z.unknown())])
      .optional()
      .describe("The design itself, as an object or as JSON text."),
    link: z
      .string()
      .optional()
      .describe(
        "Composer link, #design fragment or Copy for agent text. Size limited and never fetched.",
      ),
  };

  const view = z
    .boolean()
    .optional()
    .describe(
      "A view: an application's own screen, with data, lists, conditions, actions and motion. A document that says any of these is read as one without it.",
    );

  server.registerTool(
    "describe_design",
    {
      title: "What a design may hold",
      description:
        "Call before editing for commands, fields, valid children, optIn risks and layout rules. Omit components for motion adapters and host exchange. Lengths use spacing units (0–480) or percentages.",
      inputSchema: {
        components: z.array(z.string()).optional().describe("Stack, Button… All when left out."),
        view,
      },
      annotations: readOnly,
    },
    async ({ components, view }) => {
      const design = describeDesign({
        ...(components ? { components } : {}),
        ...(view ? { view } : {}),
      });
      const result =
        design.ok && !components?.length && !view
          ? { ...design, workflows: workflowCatalog(ui.version) }
          : design;
      return json(result);
    },
  );

  /** The Composer page open_in_composer links to; read_design makes diagnostics' docs whole on its site. */
  const composer = options.composerUrl ?? COMPOSER_URL;
  server.registerTool(
    "read_design",
    {
      title: "Read a design",
      description:
        "Call with projection alone for editable fields, choices and movable children. For a design, read a subtree and revision (edit base). Read cut nodes separately. `diagnostics` covers this revision or is null.",
      inputSchema: z.looseObject({
        ...source,
        view,
        projection,
        id: z.string().optional().describe("A node id. The root when left out."),
        depth: z
          .number()
          .int()
          .min(0)
          .optional()
          .describe("Levels under the node. All by default."),
      }),
      annotations: readOnly,
    },
    async (input) => {
      if (input.projection !== undefined)
        return exchange(
          Object.keys(input).length === 1 ? inspectProjection(input.projection) : invalidMode(),
        );
      // Keep the original design tools tolerant of unrelated client arguments.
      // Projection mode above requires exactly one source.
      const { file, document, link, id, depth, view } = input;
      return json(await readDesign({ file, document, link, id, depth, view }, access, composer));
    },
  );

  server.registerTool(
    "edit_design",
    {
      title: "Edit a design",
      description: `Call with projection, changes and optional selected for a diff and weiui-proposal. Only the host can save it. For regular designs, send atomic commands with base from read_design. Re-read on conflict. Use layout for box patches (null removes a key), prop for container flow. replace keeps id and children. ${
        access.files
          ? "File mode writes the design and returns revision and changes."
          : "Returns document, revision and changes without saving."
      } ${UNCHECKED}`,
      inputSchema: z.looseObject({
        ...source,
        view,
        projection,
        changes: z
          .array(z.unknown().meta({ type: "object" }))
          .max(DEFAULT_LIMITS.maxNodes)
          .optional()
          .describe(
            "Projection only. Operations in order: {op:'set',node,path,value}, {op:'unset',node,path}, {op:'move',node,parent,before?}, {op:'remove',node,parent}, {op:'insert',node:{id,component,props?},parent,before?}. Use IDs and exact editable paths. Omit before to append.",
          ),
        selected: z
          .array(z.number().int().nonnegative())
          .max(DEFAULT_LIMITS.maxNodes)
          .optional()
          .describe(
            "Projection only. Distinct zero-based indices to keep, replayed in original order. Omit to review all.",
          ),
        commands: z
          .array(z.object({ type: z.string().optional(), op: z.string().optional() }).passthrough())
          .min(1)
          .optional()
          .describe(
            "See describe_design for each command's shape: { type, … } for a design, { op, … } for a view.",
          ),
        base: z.string().optional().describe("The revision the commands were written against."),
      }),
      annotations: access.files
        ? {
            readOnlyHint: false,
            destructiveHint: false,
            idempotentHint: false,
            openWorldHint: false,
          }
        : readOnly,
    },
    async ({ projection, changes, selected, commands, ...input }) => {
      if (projection !== undefined || changes !== undefined || selected !== undefined) {
        if (projection === undefined || commands || Object.keys(input).length)
          return exchange(invalidMode());
        return exchange(proposeFromProjection(projection, changes, selected));
      }
      if (!commands) return exchange(invalidMode());
      const { file, document, link, base, view } = input;
      return json(await editDesign({ file, document, link, base, commands, view }, access));
    },
  );

  server.registerTool(
    "start_design",
    {
      title: "Start a design",
      description: `Call to start a blank design, import a link or use a template (${templateList()
        .map(({ name, description }) => `${name}: ${description}`)
        .join(" ")}) in English or Chinese. ${
        access.files
          ? "File mode creates a new file only."
          : "Returns document and revision without saving."
      } ${UNCHECKED}`,
      inputSchema: {
        file: source.file,
        template: z
          .string()
          .optional()
          .describe(`${templateNames.join(", ")}. A blank design when left out.`),
        locale: z
          .enum(["en", "zh"])
          .optional()
          .describe("The language of its text. en by default."),
        name: z.string().max(120).optional().describe("The template's title by default."),
        link: source.link,
      },
      annotations: access.files
        ? {
            readOnlyHint: false,
            destructiveHint: false,
            idempotentHint: false,
            openWorldHint: false,
          }
        : readOnly,
    },
    async (input) => json(await startDesign(input, access)),
  );

  server.registerTool(
    "export_design",
    {
      title: "Export a design",
      description:
        "Call to export React, Vue, Svelte, Elements HTML or canonical JSON. target view compiles an application's screen: a typed component of runtime, with its data, actions and motion.",
      inputSchema: {
        ...source,
        target: z.enum(["react", "vue", "svelte", "elements", "json", "view"]),
        name: z
          .string()
          .regex(/^[A-Z][A-Za-z0-9]*$/)
          .optional()
          .describe("View only. The component's name, e.g. OverviewTiles."),
        runtime: runtime.optional().describe("View only. Default react."),
        model: z
          .object({ from: z.string(), data: z.string().optional(), actions: z.string().optional() })
          .optional()
          .describe("View only. The module of the host's Data and Actions types."),
        blocks: z
          .record(z.string(), z.object({ from: z.string(), export: z.string().optional() }))
          .optional()
          .describe("View only. Block name → the module and export that draw it."),
      },
      annotations: readOnly,
    },
    async (input) => json(await exportDesign(input, access)),
  );

  server.registerTool(
    "open_in_composer",
    {
      title: "Open a design in the Composer",
      description: `Call to share an unsaved copy via the URL fragment at ${composer} or base. Share only with trusted recipients. Return edits via Copy for agent and read_design.`,
      inputSchema: {
        ...source,
        base: z
          .string()
          .optional()
          .describe("The Composer page to open, e.g. http://localhost:3000/composer."),
      },
      annotations: readOnly,
    },
    async (input) => json(await openInComposer(input, access, composer)),
  );

  // Resources: the bundled offline docs, the same files `weiui docs <Name>` prints.
  let docs: DocsFiles | undefined;
  const files = async (): Promise<DocsFiles> => {
    docs ??= options.loadDocs
      ? await options.loadDocs()
      : loadDocs({
          ...(options.registryDir ? { registryDir: options.registryDir } : {}),
          ...(options.docsDir ? { docsDir: options.docsDir } : {}),
        });
    return docs;
  };
  const read = async (uri: URL, name: string) => {
    const found = findDoc(await files(), name);
    if (!found) throw new Error(`No documentation for "${name}". Read weiui://docs/index.`);
    return { contents: [{ uri: uri.href, mimeType: "text/markdown", text: found.text }] };
  };
  for (const page of ["index", "migration", "diagnostics", "tokens"])
    server.registerResource(
      `docs-${page}`,
      `weiui://docs/${page}`,
      { title: `WeiUI docs: ${page}`, mimeType: "text/markdown" },
      async (uri) => read(uri, page),
    );
  server.registerResource(
    "docs-component",
    new ResourceTemplate("weiui://docs/components/{name}", {
      list: async () => ({
        resources: [...(await files()).keys()]
          .filter((path) => path.startsWith("components/"))
          .map((path) => {
            const name = path.slice("components/".length, -".md".length);
            return {
              uri: `weiui://docs/components/${name}`,
              name: `docs-${name}`,
              title: name,
              mimeType: "text/markdown",
            };
          }),
      }),
    }),
    { title: "WeiUI component docs", mimeType: "text/markdown" },
    async (uri, variables) => read(uri, String(variables.name)),
  );
  return server;
}

export async function run(): Promise<void> {
  const composerUrl = process.env.WEIUI_COMPOSER_URL;
  const server = createServer({ designFiles: true, ...(composerUrl ? { composerUrl } : {}) });
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`[${mcpPackageName}] ready — awaiting stdio messages`);
}
