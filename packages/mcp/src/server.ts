import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { templateList, templateNames } from "@weiui/composer-engine";
import { workflowCatalog } from "@weiui/core/registry/workflows";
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
import { renderSearchResults, searchComponents } from "./tools/search-components.js";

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
  "WeiUI component library. Look a component up before writing it: never guess a name, a part or a prop.",
  "Start with search_components or list_components, then get_component. Write the code, then run check_usage on it.",
  "Use design tokens (get_tokens), never raw colors or physical sides; get_diagnostic explains a WUI code; get_migration maps an old name to the new one.",
  "A Composer design is a JSON file: start_design makes one (blank or from a template), describe_design says what it may hold, read_design reads it, edit_design changes it with commands, export_design gives the code for a runtime.",
  "To show a person a design, open_in_composer gives a link that opens it in the Composer; a Composer link a person gives you is read as `link` by read_design (with Copy for agent's text, also the accessibility diagnostics of what they see), or saved to a file with start_design.",
  "Offline docs are also resources: weiui://docs/index.",
].join(" ");

/** Said by the tools that write a design: diagnostics go with it only while its revision is theirs. */
const UNCHECKED =
  "Accessibility diagnostics given with the design are written only while it keeps their revision (an edit drops them); for current ones, open_in_composer, have the person use Copy for agent, then read_design that.";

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
        "List WeiUI components, one line each (name | category | stability | runtimes). Call it to see what exists or to narrow by need: category (form, overlay, data, …), runtime (which of react, vue, svelte, elements implements it) or stability (stable is promised, preview may change). To find a component by what it does, use search_components instead.",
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
        'Find components by what they do or what another library calls them ("modal", "date", "toast", "table"). Call it when you know the need but not the WeiUI name. Returns best matches first, one line each; then call get_component.',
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
        "The facts to write a component correctly: import line, parts as a tree with roles and state attributes, every option with type and default, keyboard and accessibility notes, one example. Call it BEFORE using any component you have not just looked up, and whenever check_usage reports an unknown part or prop. An unknown name returns the nearest names.",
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
        "A working example for a component, for React (default), Vue, Svelte or Elements. Call it when you need code to start from, or the example of another runtime or variant than the one get_component shows. A variant that does not exist lists the ones that do.",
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
        "Check JSX/TSX, Vue, Svelte or Elements HTML that uses WeiUI against the usage rules, without a browser: unknown parts and props, parts outside their parent, icon-only buttons without a name, dialogs without a title, owner-held values without a change handler, raw colors and physical sides, Tailwind utilities, heavy imports, positive tabindex and removed focus indicators. Call it on every file you write before you say you are done. Pass `code` for a snippet or `files` for several files at once. Each finding has a stable WUI code, its line and the fix.",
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
      return text(renderUsage(await checkUsageFiles({ loadIndex, loadComponent }, { files: all })));
    },
  );

  server.registerTool(
    "get_diagnostic",
    {
      title: "Explain a WUI code",
      description:
        "What a WUI code means and how to fix it: WUI001-009 from check_usage, WUI1xx and WUI2xx from the console of a running app. Call it when you meet a code you do not know.",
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
        "What replaces an old prop, option or member name (onChange -> onValueChange, defaultExpanded -> defaultValue, toast.error -> toast.destructive). Call it when code uses a WeiUI name that no longer exists, or before renaming anything. Pass `component` to limit it to one component or hook. To rewrite a whole project use `npx weiui migrate`.",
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
        "The design tokens as CSS variables with their values, by group (color, spacing, font, shape, size, shadow, motion, zIndex, breakpoint) or a longer prefix (color.primary, font.size). Call it whenever you are about to write a color, a size, a radius or a duration: use the token, never a raw value. Without a group it lists the groups.",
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
        "A Composer link that carries the design (…/composer#design=…), its #design=… part, or the whole text the Composer's Copy for agent gives. Read as untrusted: capped, never fetched.",
      ),
  };

  server.registerTool(
    "describe_design",
    {
      title: "What a design may hold",
      description:
        'The components a Composer design may use, each with its fields (type, allowed values, default), whether it holds text or child nodes (`node`: exactly one) and which children it accepts, the parts a part requires, for an opt-in component the risk its host takes on (`optIn`), `flow` for a Stack or Grid (what its children\'s layout resolves against), `noLayout` where a node takes no layout, and the commands edit_design takes: `layout` among them, which sizes and places a node, its lengths a whole number of spacing units (0–480, 4px each by default) or a percentage ("0%"–"100%"), never px. With no filter, also describes motion adapters and the separate preview file exchange protocol. Call it before writing commands; pass `components` to get only the ones you need.',
      inputSchema: {
        components: z.array(z.string()).optional().describe("Stack, Button… All when left out."),
      },
      annotations: readOnly,
    },
    async ({ components }) => {
      const design = describeDesign(components ? { components } : {});
      const result =
        design.ok && !components?.length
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
        "A Composer design, or one node of it with `depth` levels under it, and its revision. Call it before edit_design: the revision is what an edit names as `base`. `cut` lists the nodes whose children were left out; read them by their own id. `diagnostics`: the accessibility problems the Composer found as drawn ({ code, nodeId, message, fix, docs }; [] none), when Copy for agent's text or the file carries them for this revision (part of it read: its nodes' only, `diagnosticsTotal` all); otherwise null, and `note` says why.",
      inputSchema: {
        ...source,
        id: z.string().optional().describe("A node id. The root when left out."),
        depth: z
          .number()
          .int()
          .min(0)
          .optional()
          .describe("Levels under the node. All by default."),
      },
      annotations: readOnly,
    },
    async (input) => json(await readDesign(input, access, composer)),
  );

  server.registerTool(
    "edit_design",
    {
      title: "Edit a design",
      description: `Change a Composer design with a batch of commands, all or nothing: one refused command changes nothing, and each issue names the command, the node and what may be written instead. Call it with the revision read_design gave as \`base\`; when the design changed since, nothing is applied and you read again. A \`layout\` command sets a node's box (size, its own alignment, grid span, absolute placement) as a patch, a key set to null removed; how a Stack or a Grid places its children (alignItems, justifyContent, gap…) is its props, set with \`prop\` commands, never its layout; a move, a wrap, a replace or a prop that leaves part of a layout wrong removes that part, and the changes say so. A \`replace\` command turns a node into another component in place (a Stack into a Grid, the root too), its id and children kept; the changes say \`replaced\`. ${
        access.files
          ? "With `file` the file is written and the answer holds the new revision and what changed; a file that does not exist is made."
          : "The answer holds the new document, its revision and what changed; nothing is stored here."
      } ${UNCHECKED}`,
      inputSchema: {
        ...source,
        commands: z
          .array(z.object({ type: z.string() }).passthrough())
          .min(1)
          .describe("See describe_design for each command's shape."),
        base: z.string().optional().describe("The revision the commands were written against."),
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
    async (input) => json(await editDesign(input, access)),
  );

  server.registerTool(
    "start_design",
    {
      title: "Start a design",
      description: `A new Composer design, blank, from a Composer link a person gave you (\`link\`: the design it carries, as it is) or built from a template (${templateList()
        .map(({ name, description }) => `${name}: ${description}`)
        .join(
          " ",
        )}), with its text in English or Chinese. Call it to begin a design instead of writing every node; then edit it with edit_design. ${
        access.files
          ? "With `file` the design file is written there; a file that exists is never overwritten."
          : "The answer holds the design file and its revision; nothing is stored here."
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
        "A Composer design as code that runs: a React component, a Vue or Svelte single-file component, HTML with WeiUI's custom elements, or the document's canonical JSON. Call it when the design is ready to go into a project.",
      inputSchema: { ...source, target: z.enum(["react", "vue", "svelte", "elements", "json"]) },
      annotations: readOnly,
    },
    async (input) => json(await exportDesign(input, access)),
  );

  server.registerTool(
    "open_in_composer",
    {
      title: "Open a design in the Composer",
      description: `A link that opens a Composer design in the browser, for a person to see and change: the design itself rides in the link after #, which no browser sends to a server, and opens as an unsaved copy. Call it when a design is ready to show. Answers { url, bytes (the link's length), compressed, revision, note (what to tell the person) }; a design too large for a link is refused with what to do instead. The person hands changes back with the Composer's Copy for agent: read that with read_design's \`link\`. The page is ${composer} unless \`base\` names another.`,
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
