import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { componentFacts, unknownComponentMessage } from "./component-facts.js";
import { type DocsFiles, findDoc, loadDocs } from "./docs-build.js";
import { mcpPackageName, publicText } from "./package-name.js";
import { defaultLoadComponent, defaultLoadIndex } from "./registry-loader.js";
import type { RegistryComponentSchema, RegistryIndex } from "./registry-types.js";
import type { TokenTable } from "./tokens.js";
import { checkUsageFiles, renderUsage } from "./tools/check-usage.js";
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
}

/** What the server says about itself when a client connects: where to start and what not to do. */
export const SERVER_INSTRUCTIONS = [
  "WeiUI component library. Look a component up before writing it: never guess a name, a part or a prop.",
  "Start with search_components or list_components, then get_component. Write the code, then run check_usage on it.",
  "Use design tokens (get_tokens), never raw colors or physical sides; get_diagnostic explains a WUI code; get_migration maps an old name to the new one.",
  "Offline docs are also resources: weiui://docs/index.",
].join(" ");

/** Every answer names the published packages, never the internal units. */
const text = (value: string) => ({ content: [{ type: "text" as const, text: publicText(value) }] });

export function createServer(options: CreateServerOptions = {}): McpServer {
  const loadIndex = options.loadIndex ?? defaultLoadIndex(options.registryDir);
  const loadComponent = options.loadComponent ?? defaultLoadComponent(options.registryDir);
  const server = new McpServer(
    { name: mcpPackageName, version: "0.1.0" },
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
        "Check TSX code that uses WeiUI against the usage rules, without a browser: unknown parts and props, parts outside their parent, icon-only buttons without a name, dialogs without a title, owner-held values without a change handler, raw colors and physical sides, Tailwind utilities, heavy imports. Call it on every file you write before you say you are done. Pass `code` for a snippet or `files` for several files at once. Each finding has a stable WUI code, its line and the fix.",
      inputSchema: {
        code: z.string().optional().describe("One snippet of TSX."),
        files: z
          .array(z.object({ path: z.string().min(1), code: z.string() }))
          .optional()
          .describe("Several files: [{ path, code }]."),
      },
      annotations: readOnly,
    },
    async ({ code, files }) => {
      if (code === undefined && (files === undefined || files.length === 0))
        throw new Error("Give `code` (one snippet) or `files` ([{ path, code }]).");
      const all = [...(code === undefined ? [] : [{ path: "snippet", code }]), ...(files ?? [])];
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
  const server = createServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`[${mcpPackageName}] ready — awaiting stdio messages`);
}
