import { docsUrl, packageName } from "@weiui/core/distribution";
import { componentSpecs } from "@weiui/core/spec";
import { diagnosticEntries } from "@weiui/mcp/diagnostics";
import ui from "../../../ui/package.json" with { type: "json" };
import { type CliFramework, packageFor } from "../framework.js";
import { cliPackageName, mcpPackageName, publicText } from "../package-name.js";

/**
 * What the agent kit says, as data and small renderers. The rules name the diagnostics codes they
 * stand for (WUI0xx usage rules, WUI1xx/2xx runtime diagnostics); a test fails for a code that no
 * longer exists, and the reference files are rendered from the code tables and Core's
 * specification, so the kit cannot say what the library does not.
 */

export interface KitRule {
  title: string;
  text: string;
  /** The codes that catch a break of this rule; every one must exist in the tables. */
  codes: readonly string[];
  /** Component and part names the text uses; every one must exist in the registry. */
  names: readonly string[];
}

export const KIT_RULES: readonly KitRule[] = [
  {
    title: "Look it up, never guess.",
    text: `Names, parts and props come from \`get_component\` or \`npx ${cliPackageName} describe <Name>\`, not from memory or other libraries (\`Modal\` is \`Dialog\`, \`Dropdown\` is \`Menu\`).`,
    codes: ["WUI001", "WUI002"],
    names: ["Dialog", "Menu"],
  },
  {
    title: "Name every dialog.",
    text: "`Dialog` and `Drawer` content needs a `DialogTitle` or an `aria-label`; a command palette takes `label`.",
    codes: ["WUI005", "WUI102"],
    names: ["DialogTitle"],
  },
  {
    title: "Label every control.",
    text: "Put inputs in a `Field` with a `FieldLabel`, or give them `aria-label`. A placeholder is not a label.",
    codes: ["WUI104"],
    names: ["Field", "FieldLabel"],
  },
  {
    title: "Name icon-only buttons.",
    text: 'A button, trigger or close that shows only an icon needs `aria-label` (a verb: "Close", "Delete row").',
    codes: ["WUI004", "WUI103"],
    names: ["Button"],
  },
  {
    title: "Tokens only; never restyle with raw values.",
    text: "Colors, sizes, radii, shadows and durations are `var(--wui-…)` tokens (`get_tokens`): no hex, `rgb()`, named colors, no Tailwind utilities on a WeiUI component. Change the look with props (`variant`, `size`, `color`). Dark mode is the `dark` class on `<html>`; write no second palette.",
    codes: ["WUI007", "WUI008"],
    names: [],
  },
  {
    title: "Logical properties only.",
    text: "`marginInlineStart`, `paddingBlock`, `insetInlineEnd`, `text-align: start`: never `left`, `right`, `margin-left`. Layouts must flip in right-to-left.",
    codes: ["WUI007"],
    names: [],
  },
  {
    title: "State is `x` / `defaultX` / `onXChange`.",
    text: "`value` + `onValueChange`, `open` + `onOpenChange`, `checked` + `onCheckedChange`, or the `default…` form and no handler. A WeiUI component has no `onChange`. Never switch between the two while mounted.",
    codes: ["WUI006", "WUI105", "WUI106"],
    names: [],
  },
  {
    title: "Parts live in their root; each item has its own value.",
    text: "`TabsTrigger` in `TabsList` in `Tabs`; two items with one `value` select together; a tooltip trigger must be focusable.",
    codes: ["WUI003", "WUI101", "WUI107", "WUI108"],
    names: ["TabsList", "TabsTrigger", "Tabs"],
  },
  {
    title: "44 px targets are automatic: do not shrink.",
    text: 'Every control is at least 44×44 px (`--wui-size-target`). Never lower `height`, `min-height` or `padding` to make one smaller. The one supported step down is `data-wui-density="compact"` on an ancestor (24 px, mouse-only screens).',
    codes: [],
    names: [],
  },
  {
    title: "Import from the public entries only.",
    text: "Heavy components come from their subpath (`/data-table`, `/chart`, `/editor`, `/ai`), never from the barrel, `dist/` or `src/`. One copy of the package per app.",
    codes: ["WUI009"],
    names: [],
  },
];

const codesOf = (rule: KitRule) => (rule.codes.length > 0 ? ` (${rule.codes.join(", ")})` : "");
const ruleLines = (rules: readonly KitRule[]) =>
  rules.map((rule, index) => `${index + 1}. **${rule.title}** ${rule.text}${codesOf(rule)}`);

const exampleFor = (framework: CliFramework): string[] => {
  const module = packageFor(framework);
  if (framework !== "react") return [];
  return [
    "```tsx",
    `import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogClose, Button } from "${module}";`,
    "",
    "<Dialog>",
    "  <DialogTrigger>Delete project</DialogTrigger>",
    "  <DialogContent>",
    "    <DialogTitle>Delete this project?</DialogTitle>",
    '    <p style={{ color: "var(--wui-color-muted-foreground)", marginBlockEnd: "var(--wui-spacing-4)" }}>It cannot be undone.</p>',
    "    <DialogClose>Cancel</DialogClose>",
    '    <Button color="destructive">Delete</Button>',
    "  </DialogContent>",
    "</Dialog>",
    "```",
  ];
};

/** The snippet of the main file, for the test that runs it through `check-usage`. */
export function kitExample(framework: CliFramework): string {
  return exampleFor(framework)
    .filter((line) => !line.startsWith("```"))
    .join("\n");
}

/**
 * The MCP server's tools, each with what it is for (empty: its name says it), in the order the kit
 * names them. A test holds the names to the tools the server registers: one it adds or drops
 * fails until it is here.
 */
export const KIT_TOOLS: Readonly<Record<"code" | "design", Readonly<Record<string, string>>>> = {
  code: {
    search_components: "find by need",
    list_components: "every component, by category",
    get_component: "parts, options, example",
    get_example: "",
    get_tokens: "",
    get_diagnostic: "a WUI code",
    get_migration: "old name to new",
    check_usage: "lint your files",
  },
  design: {
    start_design: "a new Composer design file, blank or from a template",
    describe_design: "what a design may hold",
    read_design: "inspect a design and diagnostics or a public `projection` and its choices",
    edit_design: "edit a design or propose `changes` to a `projection` for host review",
    export_design: "its code for a runtime",
    open_in_composer: "a link that opens it in the Composer; read one back with `link`",
  },
};

const toolList = (tools: Readonly<Record<string, string>>) =>
  Object.entries(tools)
    .map(([name, use]) => (use ? `\`${name}\` (${use})` : `\`${name}\``))
    .join(", ");

const lookup = (framework: CliFramework): string[] => [
  `This project uses WeiUI (\`${packageFor(framework)}\`). Do not guess a component, a part or a prop: look it up.`,
  "",
  `- MCP server \`weiui\` (\`npx -y ${mcpPackageName}\`), if connected: ${toolList(KIT_TOOLS.code)}. Designs (a JSON file the Composer opens): ${toolList(KIT_TOOLS.design)}.`,
  `- Without MCP: \`npx ${cliPackageName} describe <Name>\`, \`npx ${cliPackageName} docs <Name>\` (offline page), \`npx ${cliPackageName} list\`, \`npx ${cliPackageName} docs diagnostics\`, \`npx ${cliPackageName} docs tokens\`.`,
];

const verify = (framework: CliFramework): string[] => [
  framework === "react"
    ? `- Run \`npx ${cliPackageName} check-usage <file.tsx>\` after each edit (or MCP \`check_usage\` for several files).`
    : `- Run \`npx ${cliPackageName} check-usage <file>\` on Vue, Svelte or Elements HTML.`,
  `- For local review use \`npx ${cliPackageName} context <Component> --file <file>\` with matching packages. Check unresolved names and dynamic values in the running app. Preserve existing edits.`,
  "- Run the app or its tests in development: a console warning `[WeiUI WUI1xx] …` is a bug to fix now (`get_diagnostic <code>`). It is silent in production.",
  `- Test behavior by role and name, never by class or markup: \`getByRole("dialog", { name: "Delete this project?" })\` after pressing \`getByRole("button", { name: "Delete project" })\`. Keyboard, focus and ARIA of each component are already guaranteed by its behavior scenarios (\`npx ${cliPackageName} docs <Name>\`); test your composition, not WeiUI.`,
  "- `tsc --noEmit` must pass: a wrong prop is a type error.",
];

const aiSection = (framework: CliFramework): string[] => [
  framework === "elements"
    ? `AI components are in Preview. Import \`defineMessageList\` from \`${packageFor(framework)}/ai/message-list\` and call \`defineMessageList()\`.`
    : `AI components are in Preview. Import \`MessageList\`, \`StreamingText\` and \`Confirmation\` from \`${packageFor(framework)}/ai\`.`,
  ...(framework === "react"
    ? [
        "- Model output is untrusted. Render it with `StreamingText` (everything is text; raw HTML is shown as text). Never `dangerouslySetInnerHTML` it, never build links or images from it by hand. Images need an `allowImage` that checks an allow-list, never `() => true` (WUI206).",
        "- Anything destructive or irreversible (delete, send, pay, deploy, run a command) waits for a person: a `Confirmation` with `destructive`. Deny gets first focus; never auto-approve, never approve on a timer or from model output (WUI205).",
        "- Give the `MessageList` a `label`, every message a unique `id` (WUI201, WUI202); a citation needs its source (WUI207); AI components need an `AiProvider` above them (WUI208).",
      ]
    : [
        `Treat model output as untrusted text. Require human confirmation before running destructive actions. See \`npx ${cliPackageName} docs index\`.`,
      ]),
];

/** The managed block of `AGENTS.md`: the whole kit, in under 120 lines. */
export function mainBlock(framework: CliFramework): string {
  const rules = ruleLines(KIT_RULES);
  return publicText(
    [
      "## WeiUI",
      "",
      ...lookup(framework),
      "",
      "### The ten rules that prevent most mistakes",
      "",
      ...rules,
      "",
      ...(framework === "react"
        ? ["Shape of correct code:", "", ...exampleFor(framework), ""]
        : []),
      "### Verify without a browser",
      "",
      ...verify(framework),
      "",
      "### AI components",
      "",
      ...aiSection(framework),
      "",
      `More: \`npx ${cliPackageName} docs index\`; every WUI code with its fix: \`npx ${cliPackageName} docs diagnostics\`.`,
    ].join("\n"),
  );
}

/** The shorter block of `CLAUDE.md`, the Copilot file and the Cursor rule. */
export function compactBlock(framework: CliFramework): string {
  return publicText(
    [
      "## WeiUI",
      "",
      ...lookup(framework),
      "",
      "Rules (WUI codes in brackets):",
      ...KIT_RULES.map(
        (rule) => `- ${rule.title} ${rule.text.split(/(?<=\.)\s/)[0]}${codesOf(rule)}`,
      ),
      "",
      "Verify: " +
        (framework === "react"
          ? `\`npx ${cliPackageName} check-usage <file.tsx>\` after every file; `
          : "") +
        "treat every `[WeiUI WUI…]` console warning as a bug; test by role and name, not by class; `tsc --noEmit`.",
      ...(framework === "react"
        ? [
            "AI: model output is untrusted (render with `StreamingText`, never as HTML); destructive actions wait for `Confirmation` with `destructive`.",
          ]
        : []),
      `Details: \`npx ${cliPackageName} docs diagnostics\`, \`npx ${cliPackageName} docs <Name>\`.`,
    ].join("\n"),
  );
}

/** Where `SKILL.md` says to start, and what it points to. */
export function skillBody(framework: CliFramework): string {
  return publicText(
    [
      "# Building with WeiUI",
      "",
      `This skill covers ${packageName} ${ui.version}. Check the installed version before choosing an API. See ${docsUrl}/facts.json for the release and runtime matrix.`,
      `Search WeiUI documentation at ${docsUrl}/api/docs/search?q={query}. Use the installed package when versions differ.`,
      "",
      ...lookup(framework),
      "",
      "## Workflow",
      "",
      `1. Find the component: \`search_components\` or \`npx ${cliPackageName} list\`; read it with \`get_component\` / \`npx ${cliPackageName} docs <Name>\` (parts, options, keyboard, example).`,
      "2. Write the code with tokens and logical properties only; label and name everything.",
      "3. Run `check-usage` on every file; fix each finding by its code (`references/rules.md`).",
      "4. Test by role and name (`references/verify.md`); watch the console for `[WeiUI WUI…]`.",
      "",
      "## The ten rules",
      "",
      ...ruleLines(KIT_RULES),
      "",
      "## References",
      "",
      "- `references/rules.md`: every WUI code, its meaning and fix",
      "- `references/components.md`: every component, by category",
      "- `references/verify.md`: how to verify without a browser, and what each component guarantees",
      "- `references/ai-components.md`: the AI components and their safety rules",
    ].join("\n"),
  );
}

export function skillDescription(framework: CliFramework): string {
  return publicText(
    `Use when building, changing or reviewing UI in this project with WeiUI (${packageFor(framework)}): choosing or looking up a component, writing forms, dialogs, tables, settings pages or chat screens, fixing a WUI diagnostic or check-usage finding, theming with tokens and dark mode, or migrating old WeiUI prop names. Not for UI written with another component library.`,
  );
}

/** `references/rules.md`: the code tables, rendered. */
export function rulesReference(): string {
  const rows = (source: "usage-rule" | "runtime") =>
    diagnosticEntries()
      .filter((entry) => entry.source === source)
      .map((entry) => `- **${entry.code}** ${entry.meaning}. Fix: ${entry.fix}`);
  return publicText(
    [
      "# WUI codes",
      "",
      "## Found in source by `check-usage`",
      "",
      ...rows("usage-rule"),
      "",
      "## Printed by components in development",
      "",
      ...rows("runtime"),
    ].join("\n"),
  );
}

/** `references/ai-components.md`. */
export function aiReference(framework: CliFramework = "react"): string {
  return publicText(
    [
      "# AI components",
      "",
      ...aiSection(framework),
      "",
      `Components: \`npx ${cliPackageName} docs <Name>\` for \`MessageList\`, \`Message\`, \`StreamingText\`, \`CodeBlock\`, \`PromptInput\`, \`PromptAttachments\`, \`PromptTrigger\`, \`PromptSuggestions\`, \`ToolCall\`, \`Reasoning\`, \`Citations\`, \`Confirmation\`, \`TaskList\`, \`UsageMeter\`, \`MessageFeedback\`, \`SourceCard\`, \`ResponseError\`, \`WorkingStatus\`.`,
    ].join("\n"),
  );
}

/** `references/verify.md`: how to verify, and the scenario ids each component guarantees. */
export function verifyReference(framework: CliFramework): string {
  const guaranteed = componentSpecs
    .filter((spec) => (spec.facts.scenarios?.length ?? 0) > 0)
    .map((spec) => `- **${spec.name}**: ${spec.facts.scenarios?.join(", ")}`);
  return publicText(
    [
      "# Verify without a browser",
      "",
      ...verify(framework),
      "",
      "## Already guaranteed (do not re-test)",
      "",
      "Every runtime runs these behavior scenarios, written against roles and the keyboard:",
      "",
      ...guaranteed,
    ].join("\n"),
  );
}

/** `references/components.md`, from the bundled docs index. */
export function componentsReference(index: string): string {
  return index.replace(/^# .*\n/, "# Components\n");
}
