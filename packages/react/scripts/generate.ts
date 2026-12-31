// React's styled components, generated from Core's blueprints (packages/core/src/blueprint).
//
//   tsx packages/react/scripts/generate.ts                write src/components/<Component>/ (pnpm --filter @weiui/react generate)
//   tsx packages/react/scripts/generate.ts --check        fail on any difference, a hand edit included (pnpm check:generated)
//   tsx packages/react/scripts/generate.ts --out <dir>    print every component of the set, held ones included, into <dir>
//
// Every blueprint is checked against the component specification and turned into a render plan
// (`planBlueprints`), which this file prints as React over the hand-written headless layer
// (`src/headless`): one headless hook per controller (`useAccordion`), Core's part props merged with
// the consumer's through `domProps`, `forwardRef`, `asChild` through the headless `Slot`, and each
// page behavior through the headless hook that implements it. The generated file derives nothing and
// implements no behavior: where the plan asks for an option or a behavior no headless hook offers,
// the component is not written and the gap is named. The output is formatted with Biome and carries
// a hash of itself, so an edit by hand is told apart from a blueprint that changed.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { collectOutput, FormatQueue, generatorMode as mode } from "../../core/scripts/format-files";
import { scriptLiteral } from "../../core/scripts/script-literal";
import { type CoreTypes, coreTypes } from "../../core/src/blueprint/core-types";
import {
  BlueprintError,
  blueprintFiles,
  type ComponentPlan,
  classTemplate,
  type Expr,
  eventDetail,
  exprType,
  isConfigurableVariant,
  isRef,
  isUniqueValuePart,
  type ModelPlan,
  type PartPlan,
  type PlanElement,
  type PlanExpr,
  type PlanNode,
  type PropPlan,
  partChecks,
  planBlueprints,
} from "../../core/src/blueprint/index";
import { componentSpecs } from "../../core/src/spec/spec.generated";

const react = join(dirname(fileURLToPath(import.meta.url)), "..");
const repo = join(react, "..", "..");
const core = join(repo, "packages", "core");
const src = join(react, "src");
const headless = join(src, "headless");
const aiHeadless = join(src, "ai", "headless");
const outAt = process.argv.indexOf("--out");
const out = outAt === -1 ? undefined : (process.argv[outAt + 1] as string);
const components =
  out === undefined ? join(src, "components") : isAbsolute(out) ? out : join(process.cwd(), out);
/** Where the AI components go (`@weiui/react/ai`): `src/ai/components`, or `<out>/ai`. */
const aiComponents = out === undefined ? join(src, "ai", "components") : join(components, "ai");
const MARK = "// @generated ";

/**
 * The pilot: the components generated so far. Whatever a pilot renders or reads (Button's Spinner,
 * its ButtonGroup) is generated with it.
 */
const PILOT = [
  "InputNumber",
  "Form",
  "Text",
  "Heading",
  "AvatarGroup",
  "ColorPicker",
  "InputOTP",
  "Rating",
  "Link",
  "Chip",
  "Breadcrumb",
  "BottomNav",
  "Avatar",
  "AppBar",
  "Alert",
  "AppShell",
  "AppShellNotice",
  "VisuallyHidden",
  "Timeline",
  "Spacer",
  "Skeleton",
  "ProgressBar",
  "Label",
  "Kbd",
  "Grid",
  "GridItem",
  "EmptyState",
  "Divider",
  "Container",
  "Code",
  "AspectRatio",
  "Accordion",
  "Badge",
  "Button",
  "Card",
  "Checkbox",
  "Combobox",
  "Dialog",
  "Drawer",
  "Field",
  "Input",
  "Menu",
  "Pagination",
  "Popover",
  "RadioGroup",
  "SearchInput",
  "Select",
  "Stack",
  "StackItem",
  "Switch",
  "Tabs",
  "Tooltip",
  "Transfer",
  "Textarea",
  "ToggleGroup",
  "Splitter",
  "Step",
  "SpeedDial",
  "FileUpload",
  "IconTile",
  "Image",
  "List",
  "ListGroup",
  "ListItem",
  "Prose",
  "ScrollArea",
  "VirtualList",
  "CommentThread",
  "FeedCard",
  "HeroCard",
  "PosterCard",
  "Shelf",
  "MediaViewer",
  "PagedText",
  "ReaderProgress",
  "Toaster",
  "Sidebar",
  "SidebarSubMenu",
  "CommandPalette",
  "MultiSelect",
  "AutoComplete",
  "Slider",
  "Calendar",
  "DatePicker",
  "Collapse",
  "Lyrics",
  "MediaBar",
  "PlayingMark",
  "Sparkline",

  "TimePicker",
  "TreeView",
  "PromptSuggestions",
  "PromptInput",
  "PromptTrigger",
  "PromptAttachments",
  "StreamingText",
  "MessageList",
  "Message",
  "CodeBlock",
  "Confirmation",
  "ToolCall",
  "Citations",
  "TaskList",
  "MessageFeedback",
  "ResponseError",
  "Reasoning",
  "SourceCard",
  "WorkingStatus",
  "UsageMeter",
];

/**
 * Components whose blueprint does not yet say all that React's hand-written component offers: the
 * generated one would drop a public prop, part or export, or change what the stylesheet draws. Each
 * stays hand-written until its blueprint says what is listed; then its entry goes and the component
 * is regenerated. The list may only shrink. (A component held for a headless gap is not listed: the
 * generator finds those itself, and names them on every run.)
 */
const HELD: Readonly<Record<string, readonly string[]>> = {};

/* ── The headless layer: what each hook offers ───────────────────────────────────────────────── */

interface Hook {
  /** `useAccordion`. */
  readonly name: string;
  /** Its module, from a component's folder. */
  readonly module: string;
  /** The options it takes, by name. */
  readonly options: ReadonlySet<string>;
  /** Each option's type, as the checker writes it. */
  readonly optionTypes: ReadonlyMap<string, string>;
  /** What it gives back: the controller's type, as Core exports it. */
  readonly returns: string;
  /** Its own source, for what it does itself (`controller.cancelPending()`). */
  readonly source: string;
  /** The options it gives Core's factory itself: name → the text of its value. */
  readonly fixed: ReadonlyMap<string, string>;
  /** Whether it hands the provider's locale and strings to the controller. */
  readonly provides: boolean;
  /** The Core factory it calls (`createCheckboxController`). */
  readonly factory: string | undefined;
}

const kebab = (text: string) => text.replace(/(?<=[a-z0-9])(?=[A-Z])/g, "-").toLowerCase();

// Resolve all hooks against one program per generator process. Keep the
// same module resolution and inspect each hook at its original source path.
const hookProgram = ts.createProgram(
  [join(headless, "components"), aiHeadless].flatMap((dir) =>
    ts.sys.readDirectory(dir, [".ts"], ["**/__tests__/**", "**/*.test.ts"], ["**/use-*.ts"]),
  ),
  {
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
    baseUrl: react,
    paths: {
      "@weiui/core": [join(core, "src", "index.ts")],
      "@weiui/core/ai": [join(core, "src", "ai", "index.ts")],
    },
  },
);

/**
 * The headless hook of a component: `use-accordion.ts`'s `useAccordion`, else the one named for
 * its controller (Form's `use-form-validation.ts`'s `useFormValidation`); or why there is none.
 */
function readHook(component: string, controller: string, ai = false): Hook | string {
  // In the component's folder or its controller's (Step's in Stepper), named for either, its file
  // named in kebab case or as one word (`use-autocomplete.ts` for useAutoComplete). An AI
  // component's is in the AI headless layer, under its group (`src/ai/headless/<group>/<Name>`).
  const roots = ai
    ? readdirSync(aiHeadless, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && entry.name !== "shared")
        .map((entry) => ({ at: join(aiHeadless, entry.name), module: `ai/headless/${entry.name}` }))
    : [{ at: join(headless, "components"), module: "headless/components" }];
  const found = roots
    .flatMap((root) =>
      [component, controller].flatMap((dir) =>
        [component, controller].flatMap((stem) =>
          [kebab(stem), stem.toLowerCase()].map((base) => ({ root, dir, stem, base })),
        ),
      ),
    )
    .find(({ root, dir, base }) => existsSync(join(root.at, dir, `use-${base}.ts`)));
  if (found === undefined)
    return ai
      ? `no headless hook: src/ai/headless/<group>/${component}/use-${kebab(component)}.ts does not exist`
      : `no headless hook: src/headless/components/${component}/use-${kebab(component)}.ts does not exist`;
  const { root, stem, dir, base } = found;
  const file = join(root.at, dir, `use-${base}.ts`);
  const program = hookProgram;
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(file.replace(/\\/g, "/"));
  if (source === undefined) return `could not read ${file}`;
  const name = `use${stem}`;
  let fn: ts.FunctionDeclaration | undefined;
  ts.forEachChild(source, (node) => {
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) fn = node;
  });
  if (fn === undefined) return `no headless hook: ${relative(src, file)} exports no ${name}`;
  const signature = checker.getSignatureFromDeclaration(fn);
  const param = fn.parameters[0];
  const options = new Set<string>();
  const optionTypes = new Map<string, string>();
  if (param !== undefined) {
    const type = checker.getTypeAtLocation(param);
    for (const property of checker.getApparentType(type).getProperties()) {
      options.add(property.name);
      optionTypes.set(property.name, checker.typeToString(checker.getTypeOfSymbol(property)));
    }
  }
  const returns = signature
    ? checker.typeToString(checker.getReturnTypeOfSignature(signature))
    : "unknown";
  // The object it hands Core's factory: what it fixes itself.
  const fixed = new Map<string, string>();
  let provides = false;
  let factory: string | undefined;
  const visit = (node: ts.Node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      /^create\w+Controller$/.test(node.expression.text)
    ) {
      factory ??= node.expression.text;
      const [arg] = node.arguments;
      if (arg && ts.isObjectLiteralExpression(arg))
        for (const property of arg.properties) {
          if (ts.isSpreadAssignment(property)) provides = true;
          else if (ts.isPropertyAssignment(property) && ts.isIdentifier(property.name))
            fixed.set(property.name.text, property.initializer.getText(source));
          else if (ts.isShorthandPropertyAssignment(property))
            fixed.set(property.name.text, property.name.text);
        }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  const text = source.getFullText();
  if (/useLocalizedOptions|useStrings|useAiControllerOptions/.test(text))
    provides ||= /\.\.\.\w+/.test(text);
  return {
    name,
    module: `../../${root.module}/${dir}/use-${base}`,
    options,
    optionTypes,
    returns,
    source: text,
    fixed,
    provides,
    factory,
  };
}

/* ── Printing ────────────────────────────────────────────────────────────────────────────────── */

const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const low = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const camel = (text: string) => text.replace(/-(\w)/g, (_, char: string) => char.toUpperCase());
const key = (name: string) => (/^[A-Za-z_$][\w$]*$/.test(name) ? name : scriptLiteral(name));
const changeOf = (model: string) => `on${cap(model)}Change`;
const eventProp = (event: string) => `on${cap(event)}`;

/** The DOM element interface of a tag. */
function elementType(tag: string): string {
  const known: Record<string, string> = {
    a: "HTMLAnchorElement",
    button: "HTMLButtonElement",
    dialog: "HTMLDialogElement",
    fieldset: "HTMLFieldSetElement",
    form: "HTMLFormElement",
    div: "HTMLDivElement",
    img: "HTMLImageElement",
    hr: "HTMLHRElement",
    input: "HTMLInputElement",
    label: "HTMLLabelElement",
    li: "HTMLLIElement",
    ol: "HTMLOListElement",
    output: "HTMLOutputElement",
    p: "HTMLParagraphElement",
    span: "HTMLSpanElement",
    textarea: "HTMLTextAreaElement",
    time: "HTMLTimeElement",
    ul: "HTMLUListElement",
  };
  if (/^h[1-6]$/.test(tag)) return "HTMLHeadingElement";
  return known[tag] ?? "HTMLElement";
}

/** React's name for a DOM event's listener prop, and the type of its event. */
const EVENTS: Readonly<Record<string, readonly [string, string]>> = {
  blur: ["onBlur", "FocusEvent"],
  change: ["onChange", "ChangeEvent"],
  click: ["onClick", "MouseEvent"],
  contextmenu: ["onContextMenu", "MouseEvent"],
  dblclick: ["onDoubleClick", "MouseEvent"],
  focus: ["onFocus", "FocusEvent"],
  focusin: ["onFocus", "FocusEvent"],
  focusout: ["onBlur", "FocusEvent"],
  input: ["onInput", "InputEvent"],
  keydown: ["onKeyDown", "KeyboardEvent"],
  keyup: ["onKeyUp", "KeyboardEvent"],
  mousedown: ["onMouseDown", "MouseEvent"],
  mouseenter: ["onMouseEnter", "MouseEvent"],
  mouseleave: ["onMouseLeave", "MouseEvent"],
  mouseup: ["onMouseUp", "MouseEvent"],
  pointerdown: ["onPointerDown", "PointerEvent"],
  pointerup: ["onPointerUp", "PointerEvent"],
  reset: ["onReset", "FormEvent"],
  submit: ["onSubmit", "FormEvent"],
};

/** The attributes React spells differently from HTML. */
const ATTRIBUTES: Readonly<Record<string, string>> = {
  autocomplete: "autoComplete",
  class: "className",
  for: "htmlFor",
  maxlength: "maxLength",
  readonly: "readOnly",
  tabindex: "tabIndex",
};
const attribute = (name: string) => ATTRIBUTES[name] ?? name;

/**
 * The glyphs blueprints name (`IconName`), as React's components have always drawn them: the
 * characters, and the outline icons of the input's buttons.
 */
const outline = (size: number, body: string) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">${body}</svg>`;
const prompt = (body: string) =>
  `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">${body}</svg>`;
const GLYPHS: Readonly<Record<string, string>> = {
  close: outline(14, `<path d="M18 6 6 18" /><path d="m6 6 12 12" />`),
  check: `{"✓"}`,
  "chevron-down": `{"▾"}`,
  "chevron-left": prompt(`<path d="m15 18-6-6 6-6" />`),
  "chevron-up": prompt(`<path d="m18 15-6-6-6 6" />`),
  eye: outline(
    16,
    `<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />`,
  ),
  search: outline(
    16,
    `<circle cx="11" cy="11" r="8" /><line x1="21" x2="16.65" y1="21" y2="16.65" />`,
  ),
  "eye-off": outline(
    16,
    `<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" x2="23" y1="1" y2="23" />`,
  ),
  // The prompt's buttons (`@weiui/react/ai`): 20px, as its icon-only buttons have always drawn them.
  send: prompt(`<path d="M12 19V5" /><path d="m5 12 7-7 7 7" />`),
  stop: prompt(`<rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" />`),
  attach: prompt(
    `<path d="m21 11-8.6 8.6a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L10 17.4a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8" />`,
  ),
  remove: prompt(`<path d="M18 6 6 18" /><path d="m6 6 12 12" />`),
  retry: prompt(
    `<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" /><path d="M3 21v-5h5" />`,
  ),
};

function doc(text: string | undefined, indent = ""): string {
  if (text === undefined) return "";
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (line !== "" && `${indent} * ${line} ${word}`.length > 98) {
      lines.push(line);
      line = word;
    } else line = line === "" ? word : `${line} ${word}`;
  }
  lines.push(line);
  if (lines.length === 1 && `${indent}/** ${lines[0]} */`.length <= 100)
    return `${indent}/** ${lines[0]} */\n`;
  return `${indent}/**\n${lines.map((each) => `${indent} * ${each}`).join("\n")}\n${indent} */\n`;
}

class Imports {
  readonly modules = new Map<string, Map<string, boolean>>();
  add(module: string, name: string, type = false) {
    const names = this.modules.get(module) ?? new Map<string, boolean>();
    this.modules.set(module, names);
    names.set(name, (names.get(name) ?? true) && type);
  }
  /** `at` rewrites each module's path (an AI component's, one folder deeper). */
  print(at: (module: string) => string = (module) => module): string {
    return [...this.modules]
      .map(([module, names]) => [at(module), names] as const)
      .map(([module, names]) => {
        const list = [...names]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([name, type]) => (type ? `type ${name}` : name));
        return `import { ${list.join(", ")} } from ${JSON.stringify(module)};`;
      })
      .join("\n");
  }
}

/** A place a printed expression runs: a render, a listener, or an effect. */
interface Scope {
  readonly part: PartPlan;
  readonly loop: ReadonlySet<string>;
  /** In a listener: `event` is in reach, and what is done is done at once. */
  readonly event?: boolean;
  /** In an effect: what it reads is computed in the render, and named among its dependencies. */
  readonly effect?: {
    readonly deps: Set<string>;
    readonly hoist: string[];
    readonly prefix: string;
  };
  /** In a `measure`'s style: `measured` is the controller's answer. */
  readonly measured?: boolean;
}

const OPERATORS = new Set([
  "not",
  "and",
  "or",
  "fallback",
  "eq",
  "defined",
  "empty",
  "ifElse",
  "math",
  "concat",
]);

/**
 * Blueprints whose context is the headless layer's: the controller, shared with the hand-written
 * and headless parts that read it (a headless Select in a generated Field). The component provides
 * it beside its own, and a part of another blueprint reads it there, with what renders it again as
 * the component changes.
 */
const SHARED_CONTEXTS: Readonly<
  Record<
    string,
    {
      readonly module: string;
      readonly context: string;
      /** A second context the root provides: its name, and the value, of `controller`. */
      readonly status?: { readonly context: string; readonly value: string };
      /** Read beside the controller, to render again as it changes. */
      readonly follow: string;
    }
  >
> = {
  Field: {
    module: "../../headless/components/Field/field-context",
    context: "FieldControllerContext",
    status: { context: "FieldContext", value: "fieldContextValue" },
    follow: "useContext(SharedFieldContext);",
  },
  Form: {
    module: "../../headless/components/Form/form-context",
    context: "FormValidationContext",
    follow: "useFormValidationState($);",
  },
};

/**
 * Roots that render often over many parts: their context stays one object until the controller,
 * the provider or one of these changes. What else a part comes to read belongs here, or goes stale.
 */
const STEADY_CONTEXTS: Readonly<
  Record<string, { readonly props: readonly string[]; readonly state: readonly string[] }>
> = {
  // A message's place in the list (Core's `getItemProps`).
  MessageList: { props: ["count", "total", "moreHistory"], state: ["activeIndex"] },
  // The author's name, the status text and how the body takes its text; `error` is only spoken.
  Message: { props: ["role", "authorName"], state: ["status"] },
  // A list in it asks the controller itself.
  ScrollArea: { props: [], state: [] },
  // What decides which parts have a place and are in reach; the page reads the widths itself
  // (`useAppShell`), and no part does.
  AppShell: {
    props: ["solo"],
    state: [
      "layout",
      "index",
      "indexOverflows",
      "pane",
      "over",
      "covered",
      "cover",
      "actions",
      "folded",
    ],
  },
};

/** Expressions that do something rather than read: as an argument, a callback. */
const ACTION_REFS = new Set(["emit", "setOwn", "update"]);

/** The name a part reads its own position by: `position` where it has a prop named `index`. */
const positionOf = (part: PartPlan) =>
  part.props.some((prop) => prop.name === "index") ? "position" : "index";

/** A part's need the headless layer does not meet: the component is not written. */
class Gap extends Error {}

/** The headless module of what only the page can do for a component (`useFocusMoves`, …). */
const PAGE = "../../headless/hooks/use-page";

/** The runtime actions (`RuntimeAction`) the headless layer carries out. */
const ACTIONS = new Set(["clearInput", "focusAfterRender", "openFilePicker"]);

/** Whether `nodes` hand the part's own content (its slot) to another part they render (`use`). */
function handsSlotOn(nodes: readonly unknown[]): boolean {
  return nodes.some((node) => {
    if (typeof node !== "object" || node === null) return false;
    const each = node as { $?: string; children?: readonly unknown[] };
    if (each.$ === "use") return JSON.stringify(each.children ?? []).includes('"$":"slot"');
    return handsSlotOn(each.children ?? []);
  });
}

/** The headless layer's page hooks, by name: the module each comes from. */
const PAGE_HOOKS: Readonly<Record<string, string>> = {
  useFocusTrap: "../../headless/hooks/use-focus-trap",
  useFormReset: "../../headless/hooks/use-form-reset",
  useOutsidePress: "../../headless/hooks/use-outside-press",
  useOverlayLayer: "../../headless/hooks/use-overlay-layer",
  usePopoverFocus: "../../headless/components/Popover/use-popover",
  useReturnFocus: "../../headless/hooks/use-return-focus",
};

class ComponentPrinter {
  readonly imports = new Imports();
  readonly root: PartPlan;
  readonly gaps: string[] = [];
  readonly head: string[] = [];
  /** Hooks a part calls before anything else (its contexts, the provider's strings). */
  prelude: string[] = [];
  preludeNames = new Set<string>();
  /** Parts whose items are numbered by index: each has a module-level `<Part>Items`. */
  readonly indexes = new Set<string>();
  /** A part's collection of its content's items: after its content is known. */
  collecting: string[] = [];
  /** The file uses a React hook or renders the headless `Slot`: a client module. */
  client = false;
  hook: Hook | undefined;

  constructor(
    readonly plan: ComponentPlan,
    readonly types: CoreTypes,
    readonly plans: ReadonlyMap<string, ComponentPlan>,
  ) {
    this.root = plan.parts[0] as PartPlan;
  }

  /** Whether another component reads this one's context: only then is it exported. */
  readElsewhere(): boolean {
    return [...this.plans.values()].some(
      (other) => other.name !== this.plan.name && other.contexts.includes(this.plan.name),
    );
  }

  /** Records what the headless layer lacks; the component is printed on, to find every gap. */
  gap(part: PartPlan | undefined, text: string): string {
    const line = `${part?.name ?? this.plan.name}: ${text}`;
    if (!this.gaps.includes(line)) this.gaps.push(line);
    return "undefined";
  }

  core(name: string, type = false, alias?: string) {
    const from =
      this.plan.entry === "ai" && this.types.ai(name)
        ? "@weiui/core/ai"
        : this.types.exports(name)
          ? this.types.entryOf(name)
          : "@weiui/core";
    this.imports.add(from, alias === undefined ? name : `${name} as ${alias}`, type);
  }
  react(name: string, type = false) {
    if (!type && /^use[A-Z]/.test(name)) this.client = true;
    this.imports.add("react", name, type);
  }
  from(module: string, name: string, type = false) {
    if (!type && /^use[A-Z]/.test(name)) this.client = true;
    this.imports.add(module, name, type);
  }
  /**
   * A group of the strings table, as the part reads it: the providers' entries over the group's
   * English defaults, which the component imports itself (only its own group reaches a page).
   */
  groupStrings(group: string): string {
    const defaults = `${low(group)}Strings`;
    if (!this.types.exports(defaults))
      throw new Error(`${this.plan.name}: @weiui/core exports no ${defaults}`);
    this.core(defaults, false, `${low(group)}Defaults`);
    this.from("../../provider/config", "useGroupStrings");
    this.need(
      defaults,
      `const ${defaults} = useGroupStrings(${JSON.stringify(group)}, ${low(group)}Defaults);`,
    );
    return defaults;
  }

  /** A hook call the part makes before anything else, once. */
  need(name: string, statement: string) {
    if (this.preludeNames.has(name)) return;
    this.preludeNames.add(name);
    this.prelude.push(statement);
  }

  /* Expressions */

  expr(value: PlanExpr | undefined, scope: Scope): string {
    if (value === undefined) return "undefined";
    if (scope.effect !== undefined) return this.effectExpr(value, scope);
    return this.plain(value, scope);
  }

  /** In an effect: what is done runs inside it; what is read is computed in the render. */
  effectExpr(value: PlanExpr, scope: Scope): string {
    const effect = scope.effect as NonNullable<Scope["effect"]>;
    if (!isRef(value)) return this.plain(value, { ...scope, effect: undefined });
    const inner: Scope = scope;
    switch (value.$) {
      case "core":
        this.checkCore(value.name, scope.part);
        this.core(value.name);
        return `${value.name}(${value.args.map((arg) => this.handed(arg, inner)).join(", ")})`;
      case "call":
        effect.deps.add("controller");
        return `controller.${value.method}(${value.args.map((arg) => this.handed(arg, inner)).join(", ")})`;
      case "list":
        return value.of.map((entry) => this.expr(entry, inner)).join(";\n");
      // The function is read in the render; it is called inside the effect, as a `call` is.
      case "invoke":
        return `${this.expr(value.of, inner)}?.(${value.args.map((arg) => this.expr(arg, inner)).join(", ")})`;
      case "page":
        return "document";
      case "action":
        return this.plain(value, { ...scope, effect: undefined, event: true });
      // A ref is read inside the effect, once the render is on the page; it needs no dependency.
      case "element":
        return this.plain(value, { ...scope, effect: undefined });
      case "setOwn":
        return `setLocal${cap(value.name)}(${this.expr(value.value, inner)})`;
      case "emit":
      case "update":
        return this.plain(value, { ...scope, effect: undefined, event: true });
      case "none":
        return "undefined";
      default: {
        // A choice or a test over what the effect does (a controller's call, a Core function: a
        // confirmation's `syncStatus`, its `focusPart`) is worked out inside the effect, after the
        // render is on the page; only what it reads is computed in the render.
        const acts = (expr: Expr) => /"\$":"(call|core)"/.test(JSON.stringify(expr));
        if (value.$ === "ifElse" && acts(value)) {
          // A test that a value is there reads the same value the branch does: TypeScript narrows it.
          const test =
            isRef(value.test) && value.test.$ === "defined"
              ? `${this.effectExpr(value.test.of, scope)} != null`
              : this.effectExpr(value.test, scope);
          return `(${test} ? ${this.effectExpr(value.yes, scope)} : ${this.effectExpr(value.no, scope)})`;
        }
        if (value.$ === "eq" && acts(value))
          return `(${this.effectExpr(value.a, scope)} === ${this.effectExpr(value.b, scope)})`;
        if (value.$ === "not" && acts(value)) return `!(${this.effectExpr(value.of, scope)})`;
        // One value read twice is computed once.
        const printed = this.plain(value, { ...scope, effect: undefined });
        const known = effect.hoist.find((line) => line.endsWith(` = ${printed};`));
        if (known !== undefined)
          return (/^const (\w+) = /.exec(known) as RegExpExecArray)[1] as string;
        const name = `${effect.prefix}${effect.hoist.length}`;
        effect.hoist.push(`const ${name} = ${printed};`);
        effect.deps.add(name);
        return name;
      }
    }
  }

  /**
   * What an effect hands a method or a Core function. An action is a callback they call later, and
   * an event is then told to whoever listens by the latest render.
   */
  handed(arg: PlanExpr, scope: Scope): string {
    if (!isRef(arg) || !ACTION_REFS.has(arg.$)) return this.expr(arg, scope);
    const callback = this.plain(arg, { ...scope, effect: undefined, event: false });
    if (arg.$ !== "emit") return callback;
    const effect = scope.effect as NonNullable<Scope["effect"]>;
    this.from("../../headless/hooks/use-core-controller", "useLatest");
    const name = `${effect.prefix}${effect.hoist.length}`;
    effect.hoist.push(`const ${name} = useLatest(${callback});`);
    effect.deps.add(name);
    const payload =
      scope.part.root && arg.detail === undefined ? this.payload(arg.event) : undefined;
    const given = payload?.names.join(", ") ?? "";
    return `(${given}) => ${name}.current(${given})`;
  }

  checkCore(name: string, part: PartPlan) {
    if (!this.types.exports(name)) throw new Error(`${part.name}: @weiui/core exports no ${name}`);
  }

  plain(value: PlanExpr, scope: Scope): string {
    if (!isRef(value)) {
      if (value === null || typeof value !== "object") return scriptLiteral(value);
      const entries = Object.entries(value).map(
        ([name, entry]) => `${key(name)}: ${this.expr(entry, scope)}`,
      );
      return `{ ${entries.join(", ")} }`;
    }
    const part = scope.part;
    const sub = (entry: Expr) => {
      const printed = this.expr(entry, scope);
      return isRef(entry) && OPERATORS.has(entry.$) ? `(${printed})` : printed;
    };
    switch (value.$) {
      case "generatedId":
        return "rest.id";
      case "ownerValue":
        return value.model;
      case "modelChange":
        return changeOf(value.model);
      case "prop":
        return value.name === "id" ? "rest.id" : value.name;
      case "rootProp":
        return `root.${value.name}`;
      case "item": {
        if (scope.loop.has(value.name)) return value.name;
        const provider = Object.entries(part.uses.items).find(([, names]) =>
          names.includes(value.name),
        );
        // Read where no part around it may give it: nothing outside its provider.
        return `${low(provider?.[0] ?? "item")}${value.optional ? "?" : ""}.${value.name}`;
      }
      case "partId":
        this.react("useId");
        this.need("partId", "const partId = useId();");
        return "partId";
      case "model": {
        const model = this.model(value.name, part);
        if (model.local) return `(${value.name} ?? own${cap(value.name)})`;
        const current = this.expr(model.current, scope);
        // A list is copied for the consumer; a value that may be one value or a list is given as is.
        const copied =
          model.type.kinds.includes("array") && !model.type.kinds.includes("string")
            ? `[...${current}]`
            : current;
        return `(${value.name} ?? ${copied})`;
      }
      case "state":
        return `controller.getState().${value.name}`;
      case "call":
        return `controller.${value.method}(${value.args.map((arg) => this.expr(arg, scope)).join(", ")})`;
      case "method":
        return `controller.${value.name}`;
      case "get": {
        // An entry of a list being rendered is always there: only what it holds may be missing.
        const there = isRef(value.of) && value.of.$ === "item" && scope.loop.has(value.of.name);
        if (/^\d+$/.test(value.key)) return `${sub(value.of)}${there ? "" : "?."}[${value.key}]`;
        // A key that is no name (the AI strings' `"codeBlock.wrap"`) is read by its text.
        if (!/^[A-Za-z_$][\w$]*$/.test(value.key))
          return `${sub(value.of)}${there ? "" : "?."}[${scriptLiteral(value.key)}]`;
        return `${sub(value.of)}${there ? "." : "?."}${value.key}`;
      }
      case "not": {
        const printed = sub(value.of);
        return /^[\w.?!()]+$/.test(printed) && !/ /.test(printed) ? `!${printed}` : `!(${printed})`;
      }
      case "and":
        return value.of.map(sub).join(" && ");
      case "or":
        return value.of.map(sub).join(" || ");
      case "fallback":
        return value.of.map(sub).join(" ?? ");
      case "eq":
        return `${sub(value.a)} === ${sub(value.b)}`;
      case "defined":
        // React gives `null` for what is not there (a context outside its provider).
        return `${sub(value.of)} != null`;
      case "empty":
        return `${sub(value.of)}.length === 0`;
      case "ifElse":
        return `${sub(value.test)} ? ${sub(value.yes)} : ${sub(value.no)}`;
      case "concat": {
        const pieces = value.of.map((piece) =>
          isRef(piece)
            ? `\${${this.expr(piece, scope)}}`
            : String(piece).replace(/[`$\\]/g, "\\$&"),
        );
        const guards = value.of.filter(isRef).map((piece) => `${sub(piece)} === undefined`);
        const text = `\`${pieces.join("")}\``;
        return guards.length === 0 ? text : `${guards.join(" || ")} ? undefined : ${text}`;
      }
      case "none":
        return "undefined";
      case "slotted":
        if (value.cleared) return `${this.slotVar(value.name)} === null`;
        return `${this.slotVar(value.name)} != null`;
      case "attr":
        return this.attrVar(value.name);
      case "rootAttr":
        return `root.${this.attrVar(value.name)}`;
      case "element":
        return `${this.refVar(value.name, part)}.current`;
      case "labelOf":
        this.core("labelOf");
        return `labelOf(${this.expr(value.of, scope)})`;
      case "index":
        return positionOf(part);
      case "emit": {
        // With a detail, the event carries it; an event a callback option emits carries the
        // callback's arguments.
        const name = eventProp(value.event);
        if (value.detail !== undefined) {
          const detail = this.expr(value.detail, { ...scope, event: false });
          return scope.event ? `${name}?.(${detail})` : `() => ${name}?.(${detail})`;
        }
        const payload = part.root ? this.payload(value.event) : undefined;
        if (payload !== undefined)
          return `(${this.bounded(payload.params.join(", "))}) => ${name}?.(${payload.names.join(", ")})`;
        return scope.event ? `${name}?.()` : `() => ${name}?.()`;
      }
      case "update": {
        const model = this.model(value.model, part);
        const change = changeOf(value.model);
        const set = model.local ? `setOwn${cap(value.model)}(next);\n` : "";
        if (value.value !== undefined) {
          const next = this.expr(value.value, scope);
          return model.local
            ? `{\nconst next = ${next};\n${set}${change}?.(next);\n}`
            : `${change}?.(${next})`;
        }
        return model.local
          ? `(next: ${this.typeText(model.type.ts)}) => {\n${set}${change}?.(next);\n}`
          : `(next: ${this.typeText(model.type.ts)}) => ${change}?.(next)`;
      }
      case "action": {
        if (!ACTIONS.has(value.name))
          return this.gap(
            part,
            `the runtime action ${value.name}(…) has no implementation in the headless layer`,
          );
        this.from(PAGE, value.name);
        const called = `${value.name}(${value.args.map((arg) => this.expr(arg, scope)).join(", ")})`;
        // In a listener it is done at once; elsewhere it is a function handed on.
        return scope.event ? called : `() => ${called}`;
      }
      case "targetValue":
        return "(event.currentTarget as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement).value";
      case "preventDefault":
        return "event.preventDefault()";
      case "string": {
        return `${this.groupStrings(value.table)}.${value.key}`;
      }
      case "context": {
        const other = this.plans.get(value.component);
        const name = this.contextVar(value.component);
        this.contextRead(value.component);
        if (value.component !== this.plan.name && SHARED_CONTEXTS[value.component]) return name;
        return other?.controller === undefined ? name : `${name}?.controller`;
      }
      case "has":
        return `has${value.part}`;
      case "registry":
        if (!part.registry) return "registration.kinds";
        this.from("../../headless/utils/registry", "useRegistryKinds");
        this.need("registryKinds", "const registryKinds = useRegistryKinds(registry);");
        return "registryKinds";
      case "registeredAt":
        return "registration.index";
      case "service":
        this.checkCore(value.name, part);
        this.core(value.name);
        return value.name;
      case "provided": {
        // The AI group: the AI provider's strings, its defaults filled in (`useAiConfig`).
        if (value.name === "strings" && value.group === "ai") {
          this.from("../../ai/headless/shared/ai-provider", "useAiConfig");
          this.need("aiStrings", "const { strings: aiStrings } = useAiConfig();");
          return "aiStrings";
        }
        if (value.name === "strings") return this.groupStrings(value.group ?? "");
        // A fact of the page, not of the provider: the headless environment hook keeps it current.
        if (value.name === "platform" || value.name === "reducedMotion") {
          this.from("../../headless/hooks/use-environment", "useEnvironment");
          this.need(
            value.name,
            `const ${value.name} = useEnvironment(${JSON.stringify(value.name)});`,
          );
          return value.name;
        }
        // The locale's rules: a hook of their own, so that only a component that formats has them.
        if (value.name === "format") {
          this.from("../../provider/config", "useFormat");
          this.need("format", "const format = useFormat();");
          return "format";
        }
        this.from("../../provider/config", "useProvided");
        this.need("weiui", "const weiui = useProvided();");
        return `weiui.${value.name}`;
      }
      case "invoke":
        return `${sub(value.of)}(${value.args.map((arg) => this.expr(arg, scope)).join(", ")})`;
      case "core": {
        this.checkCore(value.name, part);
        this.core(value.name);
        // An action given to a Core function is a callback it calls (`removeKeepingFocus`).
        const thunk = { ...scope, event: false };
        const args = value.args.map((arg) =>
          this.expr(arg, isRef(arg) && ACTION_REFS.has(arg.$) ? thunk : scope),
        );
        return `${value.name}(${args.join(", ")})`;
      }
      case "math": {
        const [a, b] = value.args.map(sub);
        if (value.op === "round") return `Math.round(${a})`;
        if (value.op === "min" || value.op === "max")
          return `Math.${value.op}(${value.args.map((arg) => this.expr(arg, scope)).join(", ")})`;
        return `${a} ${value.op} ${b}`;
      }
      case "range":
        return `Array.from({ length: ${this.expr(value.count, scope)} }, (_, at) => at + 1)`;
      case "list":
        if (scope.event) return value.of.map((entry) => this.expr(entry, scope)).join(";\n");
        return `[${value.of.map((entry) => this.expr(entry, scope)).join(", ")}]`;
      case "page":
        return "document";
      case "own":
        return `local${cap(value.name)}`;
      case "setOwn": {
        const set = `setLocal${cap(value.name)}(${this.expr(value.value, scope)})`;
        return scope.event ? set : `() => ${set}`;
      }
      case "listens":
        // A DOM event's listener is one of the consumer's attributes, left in `rest`.
        return EVENTS[value.event] !== undefined
          ? `rest.${EVENTS[value.event]?.[0]} !== undefined`
          : `${eventProp(value.event)} !== undefined`;
      case "listensChange":
        return `${changeOf(value.model)} !== undefined`;
      case "slotText":
        this.textOf();
        return `textOf(${this.slotVar(value.name ?? "default")}).trim()`;
      case "countOf":
        this.partRef(value.part);
        this.react("Children");
        this.react("isValidElement");
        return `Children.toArray(children).filter((child) => isValidElement(child) && child.type === ${value.part}).length`;
      case "measured":
        if (scope.measured) return value.key === undefined ? "measured" : `measured.${value.key}`;
        return this.gap(part, "measured(…) outside a `measure`'s style");
      case "collected":
        // Gathered as the content is numbered, after the controller's hook: read lazily (`get`).
        return `${low(value.part)}Fields`;
    }
  }

  textOf() {
    this.from("../../headless/utils/items", "textOf");
  }

  /** The callback option the root emits an event for (`onSubmit: from(emit("submit"))`). */
  emitting(event: string) {
    return this.plan.options.find(
      (each) =>
        each.callback !== undefined &&
        JSON.stringify(each.value).includes(`{"$":"emit","event":${JSON.stringify(event)}}`),
    );
  }

  /** Such an event's payload: the callback's parameters, as the specification types them. */
  payload(event: string): { params: string[]; names: string[] } | undefined {
    const callback = this.emitting(event)?.callback;
    return callback === undefined ? undefined : this.params(callback);
  }

  /** A function type's parameters as written (`value: string`), and their names. */
  params(type: string): { params: string[]; names: string[] } | undefined {
    const text = type.trim();
    if (!text.startsWith("(")) return undefined;
    let depth = 0;
    let end = -1;
    for (let at = 0; at < text.length && end < 0; at += 1) {
      const char = text[at];
      if (char === "(" || char === "<" || char === "{" || char === "[") depth += 1;
      else if (char === ")" || char === ">" || char === "}" || char === "]") {
        depth -= 1;
        if (depth === 0) end = at;
      }
    }
    const inner = text.slice(1, end).trim();
    if (inner === "") return undefined;
    const params: string[] = [];
    let current = "";
    depth = 0;
    for (const char of inner) {
      if ("(<{[".includes(char)) depth += 1;
      else if (")>}]".includes(char)) depth -= 1;
      if (char === "," && depth === 0) {
        params.push(current.trim());
        current = "";
      } else current += char;
    }
    if (current.trim() !== "") params.push(current.trim());
    return {
      params: params.map((param) => this.typeText(param.replace(/\s+/g, " "))),
      names: params.map((param) => param.split(/[?:]/)[0]?.trim() ?? param),
    };
  }

  /** The parameter list of an event's prop: its detail's, or its callback's, or none. */
  eventParams(event: string, part: PartPlan): string {
    const detail = eventDetail(part, event);
    if (detail !== undefined) return `${detail.name}: ${this.scopeType(detail.of, part)}`;
    const payload = part.root ? this.payload(event) : undefined;
    return payload?.params.join(", ") ?? "";
  }

  model(name: string, part: PartPlan): ModelPlan {
    const model = part.models.find((each) => each.name === name);
    if (model === undefined) throw new Error(`${part.name}: no model ${name}`);
    return model;
  }

  slotVar(name: string): string {
    return name === "default" ? "children" : camel(name);
  }

  attrVar(name: string): string {
    return `attr${cap(camel(name))}`;
  }

  refVar(name: string, part: PartPlan): string {
    const resolved = name === "self" ? (part.main ?? "element") : name;
    return `${resolved}Ref`;
  }

  /**
   * The ref itself, for a hook that reads it later: an element's, a choice between such elements
   * (a date picker's field or button), or `undefined` for none. Nothing for any other expression.
   */
  refOf(of: Expr, part: PartPlan, scope: Scope): string | undefined {
    if (!isRef(of)) return undefined;
    if (of.$ === "none") return "undefined";
    if (of.$ === "element") return this.refVar(of.name, part);
    if (of.$ !== "ifElse") return undefined;
    const then = this.refOf(of.yes, part, scope);
    const otherwise = this.refOf(of.no, part, scope);
    return then === undefined || otherwise === undefined
      ? undefined
      : `${this.wrapped(of.test, scope)} ? ${then} : ${otherwise}`;
  }

  /** What a layer is placed against: a ref, or a function that finds the element as it opens. */
  anchorOf(of: Expr, part: PartPlan, scope: Scope): string | undefined {
    const ref = this.refOf(of, part, scope);
    if (ref !== undefined || !isRef(of)) return ref;
    if (of.$ === "call") return `() => ${this.expr(of, scope)}`;
    if (of.$ !== "ifElse") return undefined;
    const then = this.anchorOf(of.yes, part, scope);
    const otherwise = this.anchorOf(of.no, part, scope);
    return then === undefined || otherwise === undefined
      ? undefined
      : `${this.wrapped(of.test, scope)} ? ${then} : ${otherwise}`;
  }

  /**
   * The variable another component's context is read into: its name (`field`), or `formContext`
   * where a prop of this component has the name already (an input's `form`).
   */
  contextVar(component: string): string {
    const name = low(component);
    const taken = this.plan.parts.some((each) => each.props.some((prop) => prop.name === name));
    return taken ? `${name}Context` : name;
  }

  /** Reads another component's context (`ButtonGroup`'s, `Field`'s). */
  contextRead(component: string) {
    const name = this.contextVar(component);
    const shared = SHARED_CONTEXTS[component];
    if (shared !== undefined && component !== this.plan.name) {
      this.react("useContext");
      this.from(shared.module, shared.context);
      if (shared.status !== undefined)
        this.from(shared.module, `${shared.status.context} as Shared${shared.status.context}`);
      if (component === "Form") this.from(shared.module, "useFormValidationState");
      this.need(
        name,
        `const ${name} = useContext(${shared.context});\n${shared.follow.replaceAll("$", () => name)}`,
      );
      return;
    }
    if (component !== this.plan.name)
      this.from(`../${component}/${component}`, `${component}Context`);
    this.react("useContext");
    this.need(name, `const ${name} = useContext(${component}Context);`);
  }

  /** Imports another blueprint's public part, by name. */
  partRef(name: string): void {
    const owner = this.plan.renders?.[name];
    if (owner !== undefined && owner !== this.plan.name)
      this.imports.add(`../${owner}/${owner}`, name);
  }

  /* Elements */

  /** The class list of an element: its classes, its variants, and the consumer's on its own. */
  classes(node: PlanElement, part: PartPlan, scope: Scope): string | undefined {
    const items: string[] = [];
    for (const entry of node.class ?? []) {
      const name = typeof entry === "string" ? entry : entry.class;
      const template = classTemplate(name);
      let printed =
        template.prop === undefined
          ? JSON.stringify(name)
          : `${template.prop} !== undefined && \`${template.parts[0]}\${${template.prop}}${template.parts[1]}\``;
      if (typeof entry !== "string") printed = `${this.wrapped(entry.when, scope)} && ${printed}`;
      items.push(printed);
    }
    for (const [prop, values] of Object.entries(node.variants ?? {})) {
      const declared = part.props.find((each) => each.name === prop);
      if (declared?.type.ts === "boolean") {
        const on = values.true ?? "";
        const off = values.false ?? "";
        if (on && off) items.push(`${prop} ? ${JSON.stringify(on)} : ${JSON.stringify(off)}`);
        else if (on) items.push(`${prop} && ${JSON.stringify(on)}`);
        else if (off) items.push(`!${prop} && ${JSON.stringify(off)}`);
        continue;
      }
      const table = `${low(part.name)}Variants.${prop}[${prop}]`;
      items.push(declared?.default === undefined ? `${prop} && ${table}` : table);
    }
    if (node.own) items.push("className");
    if (items.length === 0) return undefined;
    // The consumer's own child keeps the consumer's class as it is: nothing when it gives none.
    if (items.length === 1 && items[0] === "className") return "className";
    if (items.length === 1 && items[0]?.startsWith('"')) return items[0];
    this.from("../../utils/cn", "cn");
    // An element with no class unless a condition holds: no `class=""` while none does.
    const always = items.some((item) => /^"[^"]+"$/.test(item) || item === "className");
    return always ? `cn(${items.join(", ")})` : `cn(${items.join(", ")}) || undefined`;
  }

  wrapped(value: Expr, scope: Scope): string {
    const printed = this.expr(value, scope);
    return isRef(value) && OPERATORS.has(value.$) && value.$ !== "not" ? `(${printed})` : printed;
  }

  /** A listener of the element's own, run after the consumer's and only if it did not prevent it. */
  listener(event: string, body: string, consumer: boolean, tag: string, refused?: string): string {
    const [prop, type] = EVENTS[event] ?? [eventProp(event), "SyntheticEvent"];
    const lines: string[] = [];
    if (refused !== undefined) lines.push(`if (${refused}) {\nevent.preventDefault();\nreturn;\n}`);
    if (consumer) lines.push(`rest.${prop}?.(event);`);
    if (body !== "") {
      if (consumer) lines.push("if (event.defaultPrevented) return;");
      lines.push(`${body};`);
    }
    const text = lines.join("\n");
    // A listener that reads no event takes none.
    if (!/\bevent\b/.test(text)) return `() => {\n${text}\n}`;
    this.react(`${type} as React${type}`, true);
    return `(event: React${type}<${elementType(tag)}>) => {\n${text}\n}`;
  }

  /** The props of one element (`ref` aside): spreads and named values, in order. */
  elementProps(node: PlanElement, part: PartPlan, scope: Scope, context: RenderContext): Attr[] {
    // The consumer's own child (`{ child: true }`) is typed as any element: a `div`'s props.
    const tag = typeof node.tag === "string" ? node.tag : "div";
    const forward = node.forward === true;
    // A value read twice is computed once, before the render, where the element is the part's own.
    const once = (name: string, printed: string) =>
      node.own && /[^\w.?]/.test(printed) ? context.hoist(name, printed) : printed;
    // What the element is given besides Core's: defaults under the consumer's, the consumer's, the
    // element's own over them, its listeners.
    const own: Attr[] = [];
    // React takes a tab index as a number.
    const attrValue = (name: string, value: Expr) =>
      name === "tabindex" && typeof value === "string" && /^-?\d+$/.test(value)
        ? value
        : this.expr(value, scope);
    for (const [name, value] of Object.entries(node.defaults ?? {}))
      own.push({
        name: attribute(name),
        // A button's own `type` is not the consumer's child's (a link): left out with `asChild`.
        value:
          node.own && context.asChild && name === "type"
            ? `asChild ? undefined : ${attrValue(name, value)}`
            : attrValue(name, value),
      });
    if (forward) own.push({ spread: "rest" });
    // A state the DOM has as a property only (a checkbox's mixed state): React has no attribute
    // for it, so the element's ref sets it as it renders (Vue binds it as the property).
    let propertyRef: Attr | undefined;
    for (const [name, value] of Object.entries(node.attrs ?? {})) {
      if (name === "indeterminate" && node.ref === undefined)
        propertyRef = {
          name: "ref",
          value: `(element: ${elementType(tag)} | null) => {\nif (element) element.indeterminate = ${this.expr(value, scope)};\n}`,
        };
      else own.push({ name: attribute(name), value: attrValue(name, value) });
    }
    // A field whose value it holds itself, and whose typing nothing handles: React would take it
    // for read-only, which no form checks.
    if (
      (tag === "input" || tag === "textarea") &&
      node.attrs?.value !== undefined &&
      node.on?.change === undefined &&
      node.on?.input === undefined
    ) {
      this.from("../../headless/utils/keep-typed", "keepTyped");
      own.push({ name: "onChange", value: "keepTyped" });
    }
    // Tab leaves an overlay's content as if from its trigger.
    const extra: Record<string, string> = {};
    const focus = part.focus;
    if (node.ref !== undefined && node.ref === part.main && focus?.tabFrom !== undefined) {
      const from = this.refOf(focus.tabFrom, part, scope);
      if (from === undefined)
        this.gap(part, "focus.tabFrom: only an element by ref, or a choice between them");
      else {
        this.from(PAGE, "tabFrom");
        extra.keydown = `tabFrom(${from})(event)`;
      }
    }
    const events = new Set([
      ...Object.keys(node.on ?? {}),
      ...Object.keys(node.refuse ?? {}),
      ...Object.keys(extra),
    ]);
    for (const event of events) {
      const handler = node.on?.[event];
      const handled = handler === undefined ? "" : this.expr(handler, { ...scope, event: true });
      const body = [extra[event], handled].filter(Boolean).join(";\n");
      const refused =
        node.refuse?.[event] === undefined
          ? undefined
          : this.wrapped(node.refuse[event] as Expr, scope);
      const prop = EVENTS[event]?.[0] ?? eventProp(event);
      own.push({ name: prop, value: this.listener(event, body, forward, tag, refused) });
    }
    if (node.style !== undefined || (node.own && this.ownsStyle(part))) {
      const entries = Object.entries(node.style ?? {}).map(([property, value]) => {
        // React names a CSS property in camel case; a custom property as written.
        const name = property.startsWith("--") ? property : camel(property);
        if (!isRef(value)) return `${key(name)}: ${this.expr(value, scope)}`;
        const printed = once(`${camel(name.replace(/^--/, ""))}Style`, this.expr(value, scope));
        // React lists the only words these two take, and none over the sizes of a room.
        const listed = name === "flexDirection" || name === "flexWrap";
        if (listed) this.react("CSSProperties", true);
        const typed = listed ? `${printed} as CSSProperties["${name}"]` : printed;
        return `...(${/^[\w.]+$/.test(printed) ? printed : `(${printed})`} === undefined ? {} : { ${key(name)}: ${typed} })`;
      });
      // React's type for a style lists the properties of CSS, and no custom ones: an object with
      // nothing else in it is said to be a style.
      const custom = Object.keys(node.style ?? {}).filter((name) => name.startsWith("--"));
      const only = !node.own && custom.length > 0 && custom.length === entries.length;
      if (only) this.react("CSSProperties", true);
      own.push({
        name: "style",
        value: `{ ${[...(node.own ? ["...style"] : []), ...entries].join(", ")} }${only ? " as CSSProperties" : ""}`,
      });
    }
    for (const [name, value] of Object.entries(node.properties ?? {})) {
      // React keeps an uncontrolled control's default as a DOM property itself. A control whose
      // value (or checked state) React is given is controlled: React keeps its default in step
      // with that value and refuses both at once, and what a form reset returns to is the
      // element's `formReset`.
      if (name === "defaultValue" && !this.controls(node, "value"))
        own.push({ name, value: this.expr(value, scope) });
      if (name === "defaultChecked" && !this.controls(node, "checked"))
        own.push({ name, value: this.expr(value, scope) });
    }
    // Core's props for the part it is, with the consumer's over them.
    let dom: string | undefined;
    // A part no controller describes: Core's semantic attributes, plain `data-*`, under the rest.
    let semantic: string | undefined;
    if (node.part !== undefined) {
      const method = node.method ?? this.partMethod(node.part);
      const args = (node.args ?? []).map((arg) => this.expr(arg, scope)).join(", ");
      const escapeAsk = node.own ? this.askOf(part, "escapeKey") : undefined;
      if (escapeAsk !== undefined) {
        if (args !== "" && !/^\{.*\}$/.test(args))
          this.gap(part, "an escapeKey ask on a part whose method takes more than one object");
        this.from("../../headless/utils/ask-on-escape", "askOnEscape");
      }
      dom = `controller.${method}(${escapeAsk === undefined ? args : `{ ${args.slice(1, -1).trim()}${args === "" ? "" : ", "}onEscapeKeyDown: askOnEscape(${escapeAsk}) }`})`;
      // The element a person uses of a composite control shows its form's verdict and its field's.
      if (node.validity !== undefined) {
        this.core("fieldValidityProps");
        const naming = node.validity.naming ? `, ${this.expr(node.validity.naming, scope)}` : "";
        dom = `fieldValidityProps(${dom}, ${this.expr(node.validity.field, scope)}, ${this.expr(node.validity.invalid, scope)}${naming})`;
      }
    } else if (part.root && this.plan.controller === undefined && node.own) {
      this.core("semanticPart");
      const data = Object.entries(node.data ?? {}).map(([name, value]) =>
        entry(name, once(`${name}Value`, this.expr(value as Expr, scope))),
      );
      semantic = `semanticPart(${JSON.stringify(this.plan.component)}, "root"${data.length ? `, { ${data.join(", ")} }` : ""})`;
    }
    const attrs: Attr[] = [];
    if (dom !== undefined) {
      this.from("../../headless/utils/dom-props", "domProps");
      const only = own.length === 1 && "spread" in (own[0] as Attr);
      const ownText = only ? "rest" : objectOf(own);
      this.react("ComponentPropsWithoutRef", true);
      const data = own.some((each) => "name" in each && each.name.startsWith("data-"))
        ? " & Record<`data-$" + "{string}`, string | number | undefined>"
        : "";
      const merged = `domProps<ComponentPropsWithoutRef<${JSON.stringify(tag.includes("{") ? "div" : tag)}>${data}>(${dom}${own.length ? `, ${ownText}` : ""})`;
      if (tag === "label" && scope.loop.size === 0) {
        // The label's `htmlFor` is Core's, and is written out on the element too: the linter
        // looks for a label's control in its own attributes.
        const name = context.hoist(`${camel(node.part ?? "label")}Props`, merged);
        attrs.push({ spread: name }, { name: "htmlFor", value: `${name}.htmlFor` });
      } else if (tag === "img")
        // An image is decorative unless Core's props or its own name it (they come after): the
        // linter looks for an `alt` in its own attributes.
        attrs.push({ name: "alt", value: '""' }, { spread: merged });
      else attrs.push({ spread: merged });
    } else {
      attrs.push(...(semantic === undefined ? [] : [{ spread: semantic }]), ...own);
      // A label's control is the consumer's `htmlFor`, written out: the linter looks for it there.
      if (tag === "label" && forward) attrs.push({ name: "htmlFor", value: "rest.htmlFor" });
    }
    if (propertyRef !== undefined) attrs.push(propertyRef);
    const classes = this.classes(node, part, scope);
    if (classes !== undefined) attrs.push({ name: "className", value: classes });
    return attrs;
  }

  /** Whether the part's consumer `style` is taken apart from its other attributes. */
  ownsStyle(part: PartPlan): boolean {
    const own = elementsOf(part.render).find((each) => each.own);
    const forward = elementsOf(part.render).find((each) => each.forward);
    return own !== undefined && (own !== forward || own.style !== undefined);
  }

  /**
   * Whether React is given the element's `value` or `checked`: by the element itself (its
   * attributes or properties) or by Core's props for the part it is, as the specification saw them.
   */
  controls(node: PlanElement, attribute: "value" | "checked"): boolean {
    if (node.attrs?.[attribute] !== undefined || node.properties?.[attribute] !== undefined)
      return true;
    if (node.part === undefined) return false;
    const spec = componentSpecs.find((each) => each.name === this.plan.controller?.spec);
    return (
      spec?.parts
        .find((each) => each.name === node.part)
        ?.attributes.some((each) => each.name === attribute) ?? false
    );
  }

  partMethod(name: string): string {
    const spec = componentSpecs.find((each) => each.name === this.plan.controller?.spec);
    const method = spec?.parts.find((each) => each.name === name)?.methods[0];
    if (method === undefined) throw new Error(`${this.plan.name}: no method for part ${name}`);
    return method;
  }

  element(node: PlanElement, part: PartPlan, scope: Scope, context: RenderContext): string {
    const tag = node.tag;
    if (typeof tag !== "string") {
      // The consumer's own child (`{ child: true }`): the element's props go on it, through `Slot`.
      this.from("../../headless/utils/slot", "Slot");
      this.client = true;
      const props = this.elementProps(node, part, scope, context);
      const ref = context.refOf(node);
      if (ref !== undefined) props.unshift({ name: "ref", value: ref });
      return `<Slot ${props.map(jsxAttr).join(" ")}>{${context.content}}</Slot>`;
    }
    const name = tag.includes("{") ? context.tagVar(tag) : tag;
    let attrs = this.elementProps(node, part, scope, context);
    const ref = context.refOf(node);
    const inner = this.children(node.children ?? [], part, scope, context);
    if (node.own && context.asChild) {
      this.from("../../headless/utils/slot", "Slot");
      this.client = true;
      // One set of props, on the part's own element or on the consumer's child.
      // Its literals keep their literal types (`type: "button"`), as they would written in JSX.
      attrs = [{ spread: context.hoist("elementProps", `${objectOf(attrs)} as const`) }];
    }
    if (ref !== undefined) attrs.unshift({ name: "ref", value: ref });
    const jsx = attrs.map(jsxAttr).join(" ");
    const self = inner === "" ? `<${name} ${jsx} />` : `<${name} ${jsx}>${inner}</${name}>`;
    if (node.own && context.asChild)
      return `asChild ? <Slot ${jsx}>{${context.content}}</Slot> : ${self}`;
    return self;
  }

  /** Children as JSX: text and `{…}` for expressions. */
  children(
    nodes: readonly PlanNode[],
    part: PartPlan,
    scope: Scope,
    context: RenderContext,
  ): string {
    return nodes.map((node) => this.child(node, part, scope, context)).join("");
  }

  child(node: PlanNode, part: PartPlan, scope: Scope, context: RenderContext): string {
    if (typeof node === "string") return `{${JSON.stringify(node)}}`;
    if (node.$ === "use") return this.use(node, part, scope, context);
    if (node.$ === "el") {
      const printed = this.element(node, part, scope, context);
      return printed.startsWith("asChild") ? `{${printed}}` : printed;
    }
    const printed = this.value(node, part, scope, context);
    return node.$ === "slot" && printed.startsWith("<") ? printed : `{${printed}}`;
  }

  /** A node as an expression (for `{…}` and for branches). */
  value(node: PlanNode, part: PartPlan, scope: Scope, context: RenderContext): string {
    if (typeof node === "string") return JSON.stringify(node);
    switch (node.$) {
      case "el": {
        if (node.kept === undefined) return this.element(node, part, scope, context);
        // What the consumer draws in it decides as well.
        this.from("../../headless/hooks/use-kept", "useKept");
        if (!this.prelude.includes("const kept = useKept();"))
          this.prelude.push("const kept = useKept();");
        const slots = part.uses.slots.map(({ name }) =>
          name === "default" ? context.content : camel(name),
        );
        const by = [`...${this.expr(node.kept, scope)}`, ...slots].join(", ");
        return `kept([${by}], () => ${this.element(node, part, scope, context)})`;
      }
      case "slot": {
        const name = node.name ?? "default";
        let rendered = name === "default" ? context.content : camel(name);
        // A named slot with a scope takes its content, or a function of what it gives it.
        const given = Object.entries(node.scope ?? {});
        const repeated = part.uses.slots.some((slot) => slot.name === name && slot.repeated);
        if (given.length > 0 && (name !== "default" || repeated)) {
          const args = given.map(([field, value]) => `${key(field)}: ${this.expr(value, scope)}`);
          if (name === "default") {
            this.from("../../headless/utils/slot-content", "SlotContent");
            rendered = `<SlotContent render={children} scope={{ ${args.join(", ")} }} />`;
          } else
            rendered = `(typeof ${rendered} === "function" ? ${rendered}({ ${args.join(", ")} }) : ${rendered})`;
        }
        if (node.arrange !== undefined)
          return this.gap(
            part,
            "a slot arranged by a Core function (`arrange`) has no headless counterpart",
          );
        if (node.fallback !== undefined && node.fallback.length > 0)
          rendered = `${rendered} ?? (${this.group(node.fallback, part, scope, context)})`;
        return rendered;
      }
      case "text":
        return this.expr(node.value, scope);
      case "icon":
        return this.glyph(node.name);
      case "when": {
        const show = this.group(node.show, part, scope, context);
        const otherwise = node.otherwise
          ? this.group(node.otherwise, part, scope, context)
          : "null";
        return `${this.wrapped(node.test, scope)} ? ${show} : ${otherwise}`;
      }
      case "each": {
        this.react("Fragment");
        // Its place, named (`eachAt`), is in reach as well.
        const at = node.at ?? `${node.as}Index`;
        const inner = {
          ...scope,
          loop: new Set([...scope.loop, node.as, ...(node.at === undefined ? [] : [node.at])]),
        };
        const keyed = node.key === undefined ? at : this.expr(node.key, inner);
        const params =
          node.key === undefined || node.at !== undefined ? `(${node.as}, ${at})` : `(${node.as})`;
        const mapped = (list: string) =>
          `(${list}).map(${params} => <Fragment key={${keyed}}>${this.children(node.children, part, inner, context)}</Fragment>)`;
        if (node.recursive === undefined) return mapped(this.expr(node.of, scope));
        // A tree: a named function the entries' `recurse` calls again with their children.
        this.react("ReactNode", true);
        const name = `render${node.recursive.charAt(0).toUpperCase()}${node.recursive.slice(1)}`;
        // Typed by the controller the component holds, whose node type the consumer's nodes set.
        const listType =
          isRef(node.of) && node.of.$ === "call"
            ? `ReturnType<typeof controller.${node.of.method}>`
            : this.scopeType(node.of, part);
        // Entries read off a union some of whose members lack them (a block's `inlines`) may be
        // absent: nothing is rendered then.
        const absent = /\bundefined\b/.test(listType);
        return `(function ${name}(list: ${listType}): ReactNode { return ${mapped(absent ? "list ?? []" : "list")}; })(${this.expr(node.of, scope)})`;
      }
      case "recurse": {
        const name = `render${node.each.charAt(0).toUpperCase()}${node.each.slice(1)}`;
        return `${name}(${this.expr(node.of, scope)})`;
      }
      case "use":
        return this.use(node, part, scope, context);
      case "fragment":
        return `${camel(node.name)}Fragment`;
    }
  }

  /** Several nodes as one expression: a fragment when there is more than one. */
  group(nodes: readonly PlanNode[], part: PartPlan, scope: Scope, context: RenderContext): string {
    if (nodes.length === 1) {
      const only = nodes[0] as PlanNode;
      if (typeof only !== "string" && only.$ === "el")
        return this.element(only, part, scope, context);
      return this.value(only, part, scope, context);
    }
    return `<>${this.children(nodes, part, scope, context)}</>`;
  }

  glyph(name: string): string {
    const glyph = GLYPHS[name];
    if (glyph === undefined) throw new Error(`no React glyph for "${name}"`);
    return glyph.startsWith("{") ? glyph.slice(1, -1) : glyph;
  }

  /** Another public part, rendered as a consumer writes it. */
  use(
    node: Extract<PlanNode, { $: "use" }>,
    part: PartPlan,
    scope: Scope,
    context: RenderContext,
  ): string {
    const owner = this.plan.renders?.[node.part];
    const plan = owner === undefined ? undefined : this.plans.get(owner);
    const target = plan?.parts.find((each) => each.name === node.part);
    if (owner === undefined || target === undefined)
      throw new Error(`${part.name}: no part ${node.part} to render`);
    this.partRef(node.part);
    const attrs: string[] = [];
    for (const [name, value] of Object.entries(node.props ?? {})) {
      const printed = this.expr(value, scope);
      attrs.push(/^"[^"{}]*"$/.test(printed) ? `${name}=${printed}` : `${name}={${printed}}`);
    }
    for (const [name, handler] of Object.entries(node.on ?? {}))
      attrs.push(`${eventProp(name)}={${this.expr(handler, scope)}}`);
    // A named slot is a prop of React's: its content as a node.
    for (const [name, nodes] of Object.entries(node.slots ?? {})) {
      const content = this.children(nodes, part, scope, context);
      const one = /^\{(<[\s\S]*>)\}$/.exec(content)?.[1] ?? content;
      attrs.push(`${camel(name)}={${one.startsWith("<") ? one : `<>${one}</>`}}`);
    }
    // A preset passes on its consumer's props and reference, under what it gives itself.
    if (node.preset) attrs.unshift("ref={ref}", "{...rest}");
    const children = this.children(node.children ?? [], part, scope, context);
    return children === ""
      ? `<${node.part} ${attrs.join(" ")} />`
      : `<${node.part} ${attrs.join(" ")}>${children}</${node.part}>`;
  }

  /* Types */

  /**
   * A type as this file writes it: the factory's type parameters (`Item`, `Output`) as their
   * defaults, the names Core exports in it imported, the language's own left as they are.
   */
  typeText(text: string): string {
    const factory = this.plan.controller?.factory;
    let out = text;
    // A generic component (`Form`) holds its controller for any of its parameters: what the
    // controller's own parameters follow from is not known there.
    const generic = this.plan.typeParameters !== undefined;
    // A name the component's own parameters share (a slider's `Value`) is the component's.
    const own = new Set(Object.keys(this.plan.typeParameters ?? {}));
    if (factory !== undefined)
      for (const [name, given] of this.types.typeParameters(factory))
        if (!own.has(name))
          out = out.replace(new RegExp(`(?<![.\\w])${name}\\b`, "g"), generic ? "unknown" : given);
    // What the runtime renders (`typeArguments`' `Content`): React's nodes.
    if (/(?<![.\w])Content\b/.test(out)) {
      out = out.replace(/(?<![.\w])Content\b/g, "ReactNode");
      this.react("ReactNode", true);
    }
    for (const name of new Set(out.match(/(?<![.\w])[A-Z]\w*/g) ?? [])) {
      if (!this.types.exports(name)) continue;
      // A Core type named as one of the component's parts (`ToolCallStatus`): imported as
      // `CoreToolCallStatus`, as Vue does.
      if (this.plan.parts.some((part) => part.name === name)) {
        this.core(name, true, `Core${name}`);
        out = out.replace(new RegExp(`(?<![.\\w])${name}\\b`, "g"), `Core${name}`);
      } else this.core(name, true);
    }
    return out;
  }

  /** A type that may also be `undefined`; a function type is wrapped first, so it stays one. */
  optionalType(text: string, optional: boolean): string {
    const written = this.typeText(text);
    if (!optional) return written;
    return `${/=>/.test(written) && !/^\(.*\)$/.test(written) ? `(${written})` : written} | undefined`;
  }

  /** A prop's TypeScript type, with Core's named types imported. */
  propType(prop: PropPlan): string {
    // A type exported under a name of its own (`DialogSize`): declared once, the prop typed by it.
    if (prop.named !== undefined) {
      if (!this.namedTypes.has(prop.named))
        this.namedTypes.set(prop.named, this.typeText(prop.type.ts));
      return prop.named;
    }
    // The root of a generic component types the prop by its parameters (`schema?: Schema`).
    return this.typeText(prop.generic?.ts ?? prop.type.ts);
  }

  /** Types the file exports by name (a variant's `variantTypes`): name → type. */
  readonly namedTypes = new Map<string, string>();

  /** The component's type parameters, as a declaration writes them: `<Schema extends … = …>`. */
  typeParameters(): string {
    const entries = Object.entries(this.plan.typeParameters ?? {});
    if (entries.length === 0) return "";
    return `<${entries
      .map(
        ([name, each]) =>
          `${name} extends ${this.typeText(each.extends)} = ${this.typeText(each.default)}`,
      )
      .join(", ")}>`;
  }

  /** `text` as the component's body writes it, where each of its type parameters is its bound. */
  bounded(text: string): string {
    let out = text;
    for (const [name, each] of Object.entries(this.plan.typeParameters ?? {}))
      out = out.replace(new RegExp(`(?<![.\\w])${name}\\b`, "g"), this.typeText(each.extends));
    return out;
  }

  /** What the controller's hook gives back, as this file writes it. */
  returns(): string {
    return this.typeText(this.hook?.returns ?? "unknown");
  }

  scopeType(value: Expr, part: PartPlan): string {
    const type = exprType(value, part, this.plan);
    const controller = this.plan.controller?.type;
    if (this.hook !== undefined && controller !== undefined && type.includes(controller))
      return this.typeText(type.replaceAll(controller, this.hook.returns));
    return this.typeText(type);
  }

  /* Components */

  /**
   * A preset (`PartSpec.preset`): another public part with some of its props given. It takes the
   * rest of that part's props, its own (which it gives on), and passes them and its ref on.
   */
  printPreset(part: PartPlan, node: Extract<PlanNode, { $: "use" }>): string {
    this.prelude = [];
    this.preludeNames = new Set();
    this.collecting = [];
    const scope: Scope = { part, loop: new Set() };
    const context: RenderContext = {
      hoist: (_name, value) => value,
      asChild: false,
      content: "children",
      refOf: () => undefined,
      tagVar: (tag) => tag,
    };
    const body = this.use(node, part, scope, context);
    const own = new Set(part.props.map((prop) => prop.name));
    const fixed = [...Object.keys(node.props ?? {}), ...Object.keys(node.slots ?? {})].filter(
      (name) => !own.has(name),
    );
    const fields = part.props.map(
      (prop) =>
        `${doc(prop.description)}${key(prop.name)}${prop.required ? "" : "?"}: ${this.typeText(prop.type.ts)};`,
    );
    this.react("forwardRef");
    this.react("ComponentPropsWithoutRef", true);
    this.react("ComponentRef", true);
    const base = `ComponentPropsWithoutRef<typeof ${node.part}>`;
    const omit = fixed.map((name) => JSON.stringify(name)).join(" | ");
    const propsType = `${part.name}Props`;
    const destructured = [...part.props.map((prop) => prop.name), "...rest"];
    return `${doc(part.description)}export interface ${propsType} extends ${omit === "" ? base : `Omit<${base}, ${omit}>`} {\n${fields.join("\n")}\n}

${doc(part.description)}export const ${part.name} = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<ComponentRef<typeof ${node.part}>, ${propsType}>(function ${part.name}({ ${destructured.join(", ")} }, ref) {
${this.prelude.join("\n")}
return ${body};
  }),
  { displayName: ${JSON.stringify(part.name)} },
);`;
  }

  printPart(part: PartPlan): string {
    const [first] = part.render;
    if (part.render.length === 1 && typeof first === "object" && first.$ === "use" && first.preset)
      return this.printPreset(part, first);
    const plan = this.plan;
    this.prelude = [];
    this.preludeNames = new Set();
    this.collecting = [];
    const scope: Scope = { part, loop: new Set() };
    const setup: string[] = [];
    const elements = elementsOf(part.render);
    const ownElement = elements.find((each) => each.own);
    const forwardElement = elements.find((each) => each.forward) ?? ownElement;
    // A tag chosen by a prop (`h{level}`, `{as}`) types the props as its first choice does; its
    // element is the kind they share. A part whose element varies (a chip: a button when pressed,
    // else a span) forwards to any element.
    const written = typeof forwardElement?.tag === "string" ? forwardElement.tag : "div";
    const templated = written.includes("{");
    // `{as}`: the prop's default.
    const chosenBy = part.props.find((each) => `{${each.name}}` === written);
    const forwardTag = templated
      ? written.startsWith("h{")
        ? "h2"
        : typeof chosenBy?.default === "string"
          ? chosenBy.default
          : "span"
      : written;
    const forwardTags = new Set(
      elements
        .filter((each) => each.ref !== undefined && each.ref === forwardElement?.ref)
        .map((each) => each.tag),
    );
    const refType =
      (templated && !written.startsWith("h{") && chosenBy?.default === undefined) ||
      // The consumer's own child (`{ child: true }`) is any element.
      (forwardElement !== undefined && typeof forwardElement.tag !== "string")
        ? "HTMLElement"
        : forwardTags.size > 1
          ? "HTMLElement"
          : elementType(forwardTag);
    const asChild =
      part.render.length === 1 &&
      ownElement !== undefined &&
      ownElement === forwardElement &&
      part.render[0] === ownElement &&
      typeof ownElement.tag === "string" &&
      !ownElement.tag.includes("{") &&
      // The consumer's child takes the element's place and keeps its own content: offered where
      // the plan says (its content is its consumer's children, or the blueprint says so).
      part.asChild === true;

    // What it reads from around it.
    const controllerPlan = plan.controller;
    if (
      !part.root &&
      (part.uses.controller ||
        part.uses.rootProps.length > 0 ||
        part.uses.rootAttrs.length > 0 ||
        part.uses.sharedRefs.length > 0)
    ) {
      if (controllerPlan === undefined)
        throw new Error(`${part.name}: reads a root with no controller`);
      this.react("useContext");
      this.from("../../headless/utils/diagnostics", "requireRoot");
      this.prelude.push(
        `const root = requireRoot(useContext(${plan.name}Context), ${JSON.stringify(this.root.name)}, ${JSON.stringify(part.name)});`,
      );
      if (part.uses.controller) this.prelude.push("const controller = root.controller;");
    }
    for (const [provider, names] of Object.entries(part.uses.items)) {
      this.react("useContext");
      // Read only where a part around it may give it (`item(name, { optional })`): no diagnostic.
      const optional = names.every((name) =>
        JSON.stringify(part).includes(`"$":"item","name":${JSON.stringify(name)},"optional":true`),
      );
      if (optional) {
        this.prelude.push(
          `const ${low(provider)} = useContext(${this.providerContext(provider)});`,
        );
        continue;
      }
      this.from("../../headless/utils/diagnostics", "requireRoot");
      this.prelude.push(
        `const ${low(provider)} = requireRoot(useContext(${this.providerContext(provider)}), ${JSON.stringify(provider)}, ${JSON.stringify(part.name)});`,
      );
    }
    const numberer = plan.parts.find((each) => each.numbers?.includes(part.name));
    if (numberer !== undefined) {
      // Numbered by its place among the parts of its own name; Core is not told.
      this.client = true;
      this.prelude.push(
        `const ${positionOf(part)} = ${part.name}Places.useIndex(${JSON.stringify(part.name)});`,
      );
    } else if (part.indexedBy !== undefined) {
      const collector = plan.parts.find((each) => each.name === part.indexedBy);
      const by = collector?.collect?.by;
      if (by !== "index" && by !== "props")
        this.gap(part, `numbered by ${part.indexedBy}, which collects by "${by}"`);
      this.client = true;
      // An item whose props are gathered reads its place only where it renders by it.
      if (by !== "props" || part.uses.index)
        this.prelude.push(
          `const index = ${part.indexedBy}Items.useIndex(${JSON.stringify(part.name)});`,
        );
    }

    // Its own state: a part's own model, values it keeps.
    for (const model of part.models.filter((each) => each.local)) {
      this.react("useState");
      setup.push(
        `const [own${cap(model.name)}, setOwn${cap(model.name)}] = useState(default${cap(model.name)});`,
      );
    }
    for (const [name, initial] of Object.entries(part.own ?? {})) {
      this.react("useState");
      // A value the part never sets (a group's own ID) is kept without a setter.
      const set = JSON.stringify(part).includes(`"$":"setOwn","name":${JSON.stringify(name)}`);
      setup.push(
        `const [local${cap(name)}${set ? `, setLocal${cap(name)}` : ""}] = useState(${this.expr(initial, scope)});`,
      );
    }

    // Elements it holds.
    const refs = part.root ? [...plan.shared.refs, ...part.refs.local] : part.refs.local;
    const refTypes = refElementTypes(plan);
    for (const name of refs) {
      this.react("useRef");
      setup.push(`const ${name}Ref = useRef<${refTypes.get(name) ?? "HTMLElement"}>(null);`);
    }
    for (const name of part.uses.sharedRefs) setup.push(`const ${name}Ref = root.${name};`);
    // A registry, and a registration with one: by the element the part forwards to.
    if (part.registry) {
      this.from("../../headless/utils/registry", "useRegistry");
      this.client = true;
      this.prelude.push("const registry = useRegistry();");
    }
    if (part.registers !== undefined) {
      const element = forwardElement?.ref;
      if (element === undefined)
        this.gap(part, "registers: the element it forwards to has no `ref` to register by");
      this.react("useContext");
      this.from("../../headless/utils/registry", "useRegistration");
      this.registryContext(part.registers.with);
      this.client = true;
      setup.push(
        `const registration = useRegistration(useContext(${part.registers.with}Registry), ${JSON.stringify(part.registers.kind)}, ${element}Ref);`,
      );
    }
    for (const found of part.uses.has) {
      this.partRef(found);
      this.from("../../headless/utils/items", "holds");
      setup.push(`const has${found} = holds(children, ${found});`);
    }

    // The controller, through the headless hook: after the refs and the content an option reads.
    if (part.root && controllerPlan !== undefined) setup.push(this.controllerCall(part));

    // Behaviors on the page, each by the headless hook that implements it.
    setup.push(...this.behaviors(part, scope));

    // Effects: Core's work, done on the page as the part lives.
    (part.effects ?? []).forEach((effect, at) => {
      setup.push(...this.effect(effect, at, part));
    });
    // Hand-written fragments (the escape hatch): a hook each, run after the items are collected.
    const fragmentCalls: string[] = [];
    for (const name of part.fragments) {
      if (!existsSync(join(src, "components", "fragments", `${name}.ts`))) {
        this.gap(
          part,
          `the fragment "${name}" has no React file (src/components/fragments/${name}.ts)`,
        );
        continue;
      }
      const hook = `use${cap(camel(name))}`;
      this.from(`${out === undefined ? ".." : "../../components"}/fragments/${name}`, hook);
      const props = part.props.map((prop) => (prop.name === "id" ? "id: rest.id" : prop.name));
      fragmentCalls.push(`${hook}(controller, { ${props.join(", ")} });`);
    }

    // Diagnostics: React's own, from the shape of the plan.
    const diagnostics: string[] = [];
    // One choice of the group, told apart by its value: Core's rule, as in every runtime.
    if (isUniqueValuePart(part)) {
      this.from("../../headless/hooks/use-diagnostics", "useUniqueValue");
      diagnostics.push(
        `useUniqueValue(controller, ${JSON.stringify(plan.name)}, ${JSON.stringify(part.name)}, value);`,
      );
    }

    // The forwarded ref, merged with the element's own where the part needs that element.
    const forwardRefName = forwardElement?.ref;
    let refExpr = "ref";
    // Its element, with the methods its owner may call on it (`exposes`).
    const methods = part.root ? plan.exposes : undefined;
    const methodsType =
      methods &&
      this.typeText(
        `Pick<${controllerPlan?.type}, ${methods.map((name) => JSON.stringify(name)).join(" | ")}>`,
      );
    if (methods !== undefined) {
      this.react("useMemo");
      this.from("../../headless/utils/merge-refs", "refWith");
      const given = methods.map((name) => `${name}: controller.${name}`).join(", ");
      setup.push(
        `const handleRef = useMemo(() => refWith<${refType}, ${methodsType}>(ref, { ${given} }), [ref, controller]);`,
      );
      refExpr = "handleRef";
    }
    if (forwardRefName !== undefined) {
      this.react("useMemo");
      this.from("../../headless/utils/merge-refs", "mergeRefs");
      setup.push(
        `const setRef = useMemo(() => mergeRefs<${refType}>(${refExpr}, ${forwardRefName}Ref), [${refExpr}${part.uses.sharedRefs.includes(forwardRefName) ? `, ${forwardRefName}Ref` : ""}]);`,
      );
      refExpr = "setRef";
    }
    // An overlay's content that is a dialog is named (WUI102): by its title part, or its own label.
    // Which checks the element gets is Core's rule (`partChecks`), the same in every runtime.
    const checks = partChecks(plan, part)?.checks;
    if (checks?.overlay !== undefined) {
      this.from("../../headless/hooks/use-diagnostics", "useOverlayNameRef");
      const title = checks.overlay[1];
      setup.push(
        `const overlayNameRef = useOverlayNameRef<${refType}>(${JSON.stringify(plan.name)}, ${title === undefined ? "undefined" : JSON.stringify(title)}, ${refExpr});`,
      );
      refExpr = "overlayNameRef";
    }
    // A form control is labelled (WUI104): a field's label, its own, or a label around it.
    if (checks?.label !== undefined) {
      this.from("../../headless/hooks/use-diagnostics", "useControlLabelRef");
      setup.push(
        `const labelRef = useControlLabelRef<${refType}>(${JSON.stringify(part.name)}, ${refExpr});`,
      );
      refExpr = "labelRef";
    }
    // A trigger that is the consumer's own child is reached by the keyboard (WUI108).
    if (checks?.trigger) {
      this.from("../../headless/hooks/use-diagnostics", "useTooltipTriggerRef");
      setup.push(`const triggerRef = useTooltipTriggerRef<${refType}>(${refExpr});`);
      refExpr = "triggerRef";
    }
    if (checks?.name !== undefined) {
      this.from("../../headless/hooks/use-diagnostics", "useAccessibleNameRef");
      setup.push(
        `const nameRef = useAccessibleNameRef<${refType}>(${JSON.stringify(part.name)}, ${asChild ? "asChild" : "false"}, ${refExpr});`,
      );
      refExpr = "nameRef";
    }

    if (checks?.image || checks?.timing) {
      this.from("../../headless/hooks/use-diagnostics", "usePartChecksRef");
      const nested = {
        image: checks.image,
        timing: checks.timing,
      };
      setup.push(
        `const partRef=usePartChecksRef<${refType}>(${JSON.stringify(nested)},${refExpr});`,
      );
      refExpr = "partRef";
    }
    // The default slot, with what it is given.
    const slot = part.uses.slots.find((each) => each.name === "default");
    const scoped = slot !== undefined && Object.keys(slot.scope).length > 0;
    // In a list each entry has a scope of its own, given where it is rendered (`value`).
    const scopedOnce = scoped && slot.repeated === undefined;
    if (scopedOnce) {
      const scopeText = Object.entries(slot.scope)
        .map(([name, value]) => `${key(name)}: ${this.expr(value, scope)}`)
        .join(", ");
      setup.push(
        `const content = typeof children === "function" ? children({ ${scopeText} }) : children;`,
      );
    } else if (this.collecting.length > 0 || part.numbers !== undefined)
      setup.push("const content = children;");
    // The parts it numbers, each kind among its own, as the content renders.
    if (part.numbers !== undefined) {
      this.from("../../headless/utils/items", "createItemIndex");
      const numbers = part.numbers;
      const lines: string[] = [];
      let from = "content";
      numbers.forEach((item, at) => {
        this.partRef(item);
        this.head.push(
          `/** A ${item}'s place among ${part.name}'s ${item} parts. */\nconst ${item}Places = /* @__PURE__ */ createItemIndex(${JSON.stringify(part.name)});`,
        );
        const name = at === numbers.length - 1 ? "numbered" : `numbered${at}`;
        lines.push(`const { nodes: ${name} } = ${item}Places.number(${from}, [${item}]);`);
        from = name;
      });
      this.collecting.unshift(...lines);
    }
    // Overlays opened inside one that hears presses outside it are stacked over it (Core's stack).
    // Not where the part hands its content to another (a dial's to its menu, which numbers it).
    const stacked =
      part.outsidePress !== undefined &&
      slot !== undefined &&
      !scoped &&
      this.collecting.length === 0 &&
      !handsSlotOn(part.render);
    if (stacked) {
      this.from(PAGE_HOOKS.useOutsidePress as string, "OverlayContext");
      setup.push(
        "const content = <OverlayContext.Provider value={overlay}>{children}</OverlayContext.Provider>;",
      );
    }
    let content =
      part.collect?.by === "index" || part.collect?.by === "props" || part.numbers !== undefined
        ? "numbered"
        : scopedOnce || this.collecting.length > 0 || stacked
          ? "content"
          : "children";
    // Then what it reads of its content: its items, for Core.
    const collected = this.collecting.length > 0;
    setup.push(...this.collecting, ...fragmentCalls);
    // Its items, once read, are stacked over it as well.
    if (part.outsidePress !== undefined && part.main !== undefined && !scoped && collected) {
      this.from(PAGE_HOOKS.useOutsidePress as string, "OverlayContext");
      setup.push(
        `const overlaid = <OverlayContext.Provider value={overlay}>{${content}}</OverlayContext.Provider>;`,
      );
      content = "overlaid";
    }

    // The render.
    const tagVars = new Map<string, string>();
    const renderLines: string[] = [];
    const hoisted = new Map<string, string>();
    const context: RenderContext = {
      hoist: (name, value) => {
        for (const [known, text] of hoisted) if (text === value) return known;
        let unique = name;
        for (let n = 2; hoisted.has(unique); n++) unique = `${name}${n}`;
        hoisted.set(unique, value);
        renderLines.push(`const ${unique} = ${value};`);
        return unique;
      },
      asChild,
      content,
      refOf: (node) => {
        const ref = node.forward ? refExpr : node.ref !== undefined ? `${node.ref}Ref` : undefined;
        if (ref === undefined || typeof node.tag !== "string" || node.tag.includes("{")) return ref;
        // A ref that holds any element (a chip's) is given to this one as its own kind's.
        const own = elementType(node.tag);
        const held = node.forward ? refType : (refElementTypes(plan).get(node.ref ?? "") ?? own);
        if (held === own) return ref;
        this.react("Ref", true);
        return `${ref} as Ref<${own}>`;
      },
      tagVar: (tag) => {
        let name = tagVars.get(tag);
        if (name === undefined) {
          name = tagVars.size === 0 ? "Tag" : `Tag${tagVars.size}`;
          tagVars.set(tag, name);
        }
        return name;
      },
    };
    let jsx = this.group(part.render, part, scope, context);
    for (const [tag, name] of tagVars)
      setup.push(
        `const ${name} = \`${tag.replace(/\{(\w+)\}/g, (_, prop: string) => `\${${prop}}`)}\` as const;`,
      );
    if (jsx.startsWith("asChild ?")) jsx = `${jsx}`;

    // What it gives the parts inside it.
    const providers: [string, string][] = [];
    if (part.registry) providers.push([`${part.name}Registry`, "registry"]);
    // The headless layer's context of this component, for the parts that read it there.
    const shared = part.root ? SHARED_CONTEXTS[plan.name] : undefined;
    if (shared !== undefined) {
      this.from(shared.module, shared.context);
      providers.push([shared.context, "controller"]);
      if (shared.status !== undefined) {
        this.from(shared.module, `${shared.status.context} as Shared${shared.status.context}`);
        this.from(shared.module, shared.status.value);
        providers.push([`Shared${shared.status.context}`, `${shared.status.value}(controller)`]);
      }
    }
    if (part.root && controllerPlan !== undefined) {
      const fields = [
        "controller",
        ...plan.shared.refs.map((name) => `${name}: ${name}Ref`),
        ...plan.shared.props.map(
          (prop) => `${prop.name}: ${this.expr({ $: "prop", name: prop.name }, scope)}`,
        ),
        ...plan.shared.attrs.map((name) => this.attrVar(name)),
        ...(part.provides.length > 0
          ? part.provides.map((each) => this.provideField(each.name, part, scope))
          : []),
      ];
      const given = `{ ${fields.join(", ")} }`;
      const steady = STEADY_CONTEXTS[plan.name];
      if (steady === undefined) providers.push([`${plan.name}Context`, given]);
      else {
        this.from("../../headless/hooks/use-core-controller", "useSteady");
        this.from("../../provider/config", "useProvided");
        this.need("weiui", "const weiui = useProvided();");
        const reads = [
          "controller",
          "weiui",
          ...steady.props.map((name) => this.expr({ $: "prop", name }, scope)),
          ...steady.state.map((name) => this.expr({ $: "state", name }, scope)),
        ];
        setup.push(`const provided = useSteady(${given}, [${reads.join(", ")}]);`);
        providers.push([`${plan.name}Context`, "provided"]);
      }
    } else if (part.provides.length > 0)
      providers.push([
        this.providerContext(part.name),
        `{ ${part.provides.map((each) => this.provideField(each.name, part, scope)).join(", ")} }`,
      ]);
    const layer = part.layer;
    if (layer?.portal) {
      // In the top layer where the browser has one; otherwise through a portal, over its backdrop.
      this.from("../../headless/utils/popup-portal", "PopupPortal");
      let backdrop = "";
      if (layer.backdrop !== undefined) {
        this.from("../../headless/utils/dom-props", "domProps");
        const backdropClass = layer.backdropClass ?? `wui-${plan.component}__${layer.backdrop}`;
        // A modal's only: one not modal leaves the page behind it usable.
        const modal = layer.modal === undefined ? "false" : this.wrapped(layer.modal, scope);
        const hidden = modal === "true" ? "native" : `native || !${modal}`;
        backdrop = `{${hidden} ? null : <div ref={${layer.backdrop}Ref} {...domProps(controller.${this.partMethod(layer.backdrop)}())} className=${JSON.stringify(backdropClass)} />}`;
      }
      const inner = jsx.startsWith("<") ? jsx : `{${jsx}}`;
      // Where it is written while `inline` (or `to` selects nothing); else at the end of what it selects.
      jsx = `<PopupPortal layer={{ native: native || portalTarget === null, container: portalTarget }}>${backdrop}${inner}</PopupPortal>`;
    }
    if (part.host !== undefined) {
      this.from("../../headless/utils/popup-portal", "ToastPortal");
      jsx = `<ToastPortal>${jsx.startsWith("<") ? jsx : `{${jsx}}`}</ToastPortal>`;
    }
    let body = jsx;
    for (const [contextName, value] of [...providers].reverse())
      body = `<${contextName}.Provider value={${value}}>${body.startsWith("<") ? body : `{${body}}`}</${contextName}.Provider>`;

    // A value computed before the render is read by its name wherever the render repeats it.
    for (const [name, value] of hoisted) {
      const repeated = `(${value})`;
      body = body.split(repeated).join(name);
      for (const [at, line] of renderLines.entries())
        if (!line.startsWith(`const ${name} =`)) renderLines[at] = line.split(repeated).join(name);
    }
    const when = `${part.when === undefined ? "" : `if (!${this.wrapped(part.when, scope)}) return null;\n`}${renderLines.map((line) => `${line}\n`).join("")}`;

    // Props: destructured, with their defaults.
    const destructured: string[] = [];
    const variantDefaults: string[] = [];
    const fields: string[] = [];
    const omitted = new Set<string>(["children"]);
    for (const prop of part.props) {
      if (prop.name === "id") continue;
      omitted.add(prop.name);
      const type = this.propType(prop);
      const fallback =
        prop.default !== undefined
          ? ` = ${JSON.stringify(prop.default)}`
          : !prop.optional && !prop.model && prop.type.ts === "boolean"
            ? " = false"
            : "";
      const slotNamed = part.uses.slots.some(
        (each) => each.name !== "default" && camel(each.name) === prop.name,
      );
      if (isConfigurableVariant(part, prop)) {
        this.from("../../provider/config", "useProvided");
        const supplied = "supplied" + prop.name[0]?.toUpperCase() + prop.name.slice(1);
        destructured.push(`${prop.name}: ${supplied}`);
        variantDefaults.push(
          `const ${prop.name}=${supplied} === undefined ? (configured?.${prop.name} ?? ${JSON.stringify(prop.default)}) : ${supplied};`,
        );
      } else destructured.push(`${prop.name}${fallback}`);
      const description = prop.model
        ? `${prop.description} With \`${changeOf(prop.name)}\`, the owner holds it.`
        : prop.description;
      const typeText = slotNamed ? `${type} | ReactNode` : type;
      if (slotNamed) this.react("ReactNode", true);
      fields.push(`${doc(description)}${key(prop.name)}${prop.required ? "" : "?"}: ${typeText};`);
    }
    for (const model of part.models) {
      const change = changeOf(model.name);
      if (!model.local && model.change === undefined && !updatesModel(part, model.name, this.plan))
        continue;
      omitted.add(change);
      destructured.push(change);
      // Typed as the controller's own callback where it has one (its details too), else by the model.
      const reports =
        part.root && model.change !== undefined
          ? this.plan.options.find((option) => option.name === model.change)
          : undefined;
      const given = reports?.callback === undefined ? undefined : this.params(reports.callback);
      // A list the hook hands over as its own copy is the consumer's to keep: not read-only.
      const handed = part.root ? this.hook?.optionTypes.get(change) : undefined;
      const copied = handed !== undefined && !handed.includes("readonly");
      const own = (type: string) =>
        copied ? type.replace(/^(\w+\??: )?readonly (\w+\[\])$/, "$1$2") : type;
      // A generic component's root reports in its parameter (a slider's `Value`).
      const modelType = part.root ? (model.generic?.ts ?? model.type.ts) : model.type.ts;
      const params = given?.params.map((param, at) => (at === 0 ? own(param) : param)) ?? [
        `${model.name}: ${own(this.typeText(modelType))}`,
      ];
      fields.push(
        `${doc(reports?.description ?? `Called with the ${model.name} an interaction asks for.`)}${change}?: (${params.join(", ")}) => void;`,
      );
    }
    for (const event of part.events) {
      const name = eventProp(event);
      omitted.add(name);
      destructured.push(name);
      const told = part.root ? this.emitting(event)?.description : undefined;
      fields.push(
        `${doc(told ?? `Handles the ${event} event.`)}${name}?: (${this.eventParams(event, part)}) => void;`,
      );
    }
    for (const each of part.uses.slots) {
      if (each.name === "default") continue;
      const name = camel(each.name);
      if (part.props.some((prop) => prop.name === name)) continue;
      omitted.add(name);
      destructured.push(name);
      this.react("ReactNode", true);
      const given = Object.entries(each.scope);
      if (given.length === 0)
        fields.push(`${doc(`The content of its \`${each.name}\` slot.`)}${name}?: ReactNode;`);
      else {
        const scopeType = given
          .map(([field, value]) => `${key(field)}: ${this.scopeType(value, part)}`)
          .join("; ");
        fields.push(
          `${doc(`The content of its \`${each.name}\` slot, or a function of what it gives that content.`)}${name}?: ReactNode | ((scope: { ${scopeType} }) => ReactNode);`,
        );
      }
    }
    this.react("ReactNode", true);
    if (scoped) {
      const scopeType = Object.entries(slot.scope)
        .map(([name, value]) => `${key(name)}: ${this.scopeType(value, part)}`)
        .join("; ");
      fields.push(
        `${doc(part.childrenDescription ?? "Its content, or a function of what it gives its content.")}children?: ReactNode | ((scope: { ${scopeType} }) => ReactNode);`,
      );
    } else {
      const description =
        part.childrenDescription ??
        (slot === undefined
          ? asChild
            ? "A single child supplies the replacement element when asChild is enabled; otherwise this part renders its own content."
            : "This part has no default content slot; children are not rendered."
          : part.description);
      fields.push(`${doc(description)}children?: ReactNode;`);
    }
    if (asChild) {
      omitted.add("asChild");
      destructured.push("asChild = false");
      fields.push(
        `${doc("Render the single child element in place of this part's own element, with the part's props merged onto it; what the part would render inside it is the child's own.")}asChild?: boolean;`,
      );
    }
    for (const name of part.uses.attrs)
      destructured.push(`${JSON.stringify(name)}: ${this.attrVar(name)}`);
    destructured.push("children");
    if (ownElement !== undefined) destructured.push("className");
    if (ownElement !== undefined && this.ownsStyle(part)) destructured.push("style");
    // A part with no element takes nothing else but its ID (a provider takes none).
    if (elementsOf(part.render).length > 0 || part.props.some((prop) => prop.name === "id"))
      destructured.push("...rest");

    if (elementsOf(part.render).length > 0) this.react("forwardRef");
    if (elementsOf(part.render).length > 0) this.react("ComponentPropsWithoutRef", true);
    // A part forwarded to a link or another element (a source card: a link, a button or a `div`)
    // takes the attributes every element has: a link's own (`type` any string, its listeners'
    // element) fit no other element. (A button or a span, as a chip, keeps the button's.)
    const anyElement = forwardTags.size > 1 && forwardTag === "a";
    if (anyElement) this.react("HTMLAttributes", true);
    const base = anyElement
      ? "HTMLAttributes<HTMLElement>"
      : `ComponentPropsWithoutRef<${JSON.stringify(forwardTag)}>`;
    const omit = [...omitted].sort().map((name) => JSON.stringify(name));
    // A generic component (`Form`): its props take its parameters; inside, each is its bound.
    const generic = part.root ? this.typeParameters() : "";
    const bounds = Object.values(this.plan.typeParameters ?? {}).map((each) =>
      this.typeText(each.extends),
    );
    const propsType = `${part.name}Props`;
    // A part that renders no element (a dialog's root) takes no element's props and no ref: its ID only.
    const elementless = elementsOf(part.render).length === 0;
    if (elementless && part.props.some((prop) => prop.name === "id"))
      fields.unshift(
        `${doc("The ID its parts' IDs are derived from. Generated when absent.")}id?: string;`,
      );
    const propsText = elementless
      ? `${doc(part.description)}export interface ${propsType}${generic} {\n${fields.join("\n")}\n}`
      : `${doc(part.description)}export interface ${propsType}${generic} extends Omit<${base}, ${omit.join(" | ")}> {\n${fields.join("\n")}\n}`;
    const handleType = methods === undefined ? refType : `${part.name}Handle`;
    const interfaceText =
      methods === undefined
        ? propsText
        : `${propsText}\n\n${doc("Its element, with what its owner may call on it.")}export type ${handleType} = ${refType} & ${methodsType};`;
    // A statement two elements need alike (a form reset of the one input either branch renders) is said once.
    if (variantDefaults.length)
      variantDefaults.unshift(`const configured = useProvided().defaults?.${part.name};`);
    const statements = [
      ...new Set([...variantDefaults, ...this.prelude, ...setup, ...diagnostics]),
    ].join("\n");
    let cast = "";
    if (generic !== "") {
      this.react("ReactElement", true);
      this.react("RefAttributes", true);
      const names = Object.keys(this.plan.typeParameters ?? {}).join(", ");
      cast = ` as unknown as (${generic}(props: ${propsType}<${names}> & RefAttributes<${refType}>) => ReactElement | null) & { displayName: string }`;
    }
    // A root that owns the AI provider when it stands alone (`provider: "ai"`): it renders one,
    // given its `announce`, where none is around it.
    // The component itself is then the provider around the part, printed under `<Part>Own`.
    const ownsProvider = part.root && this.plan.provider === "ai";
    if (ownsProvider && (elementless || generic !== ""))
      throw new Error(
        `${part.name}: provider "ai" is printed for a root with an element and no type parameters`,
      );
    if (ownsProvider)
      this.from("../../ai/headless/shared/ai-provider-when-alone", "AiProviderWhenAlone");
    const printed = ownsProvider ? `${part.name}Own` : part.name;
    const own = `${ownsProvider ? "" : `${doc(part.description)}export `}const ${printed} = /* @__PURE__ */ Object.assign(
  ${elementless ? "" : `/* @__PURE__ */ forwardRef<${handleType}, ${propsType}${generic === "" ? "" : `<${bounds.join(", ")}>`}>(`}function ${printed}({ ${destructured.join(", ")} }${elementless ? `: ${propsType}` : ", ref"}) {
${statements}
${when}return ${body.startsWith("asChild") ? `(${body})` : body};
  }${elementless ? "" : ")"},
  { displayName: ${JSON.stringify(part.name)} },
)${cast};`;
    if (!ownsProvider) return `${interfaceText}\n\n${own}`;
    return `${interfaceText}

${own}

${doc(part.description)}export const ${part.name} = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<${refType}, ${propsType}>(function ${part.name}(props, ref) {
    return (
      <AiProviderWhenAlone announce={props.announce}>
        <${printed} {...props} ref={ref} />
      </AiProviderWhenAlone>
    );
  }),
  { displayName: ${JSON.stringify(part.name)} },
)${cast};`;
  }

  /** Imports the registry context of `part`, when another blueprint's. */
  registryContext(part: string): void {
    if (this.plan.parts.some((each) => each.name === part)) return;
    const owner = this.plan.renders?.[part] ?? part;
    this.from(`../${owner}/${owner}`, `${part}Registry`);
  }

  /** The context a part gives the parts inside it. */
  providerContext(part: string): string {
    return `${part}Context`;
  }

  provideField(name: string, part: PartPlan, scope: Scope): string {
    const provided = part.provides.find((each) => each.name === name);
    if (provided?.own) return `${name}: local${cap(name)}`;
    if (provided?.model) {
      const current = this.expr({ $: "model", name }, scope);
      const update = this.expr({ $: "update", model: name }, scope);
      return `${name}: ${current}, set${cap(name)}: ${update}`;
    }
    return name;
  }

  /** The headless hook's call, each option of the plan given as the hook takes it. */
  controllerCall(part: PartPlan): string {
    const hook = this.hook;
    if (hook === undefined) throw new Error("no hook");
    const scope: Scope = { part, loop: new Set() };
    this.from(hook.module, hook.name);
    const given: string[] = [];
    for (const option of this.plan.options) {
      const value = option.value;
      if (hook.options.has(option.name)) {
        const printed = this.expr(value, scope);
        // Items' props gathered from the content as it renders: the controller reads them then.
        if (JSON.stringify(value).includes('"$":"collected"'))
          given.push(`get ${key(option.name)}() { return ${printed}; }`);
        else given.push(printed === option.name ? option.name : `${key(option.name)}: ${printed}`);
        continue;
      }
      // The provider's locale and strings: handed over by the hook itself (`useLocalizedOptions`).
      if (isRef(value) && value.$ === "provided" && hook.provides) continue;
      // Not an option of the hook: the hook must give Core the same itself, or call the factory
      // that does (`createCheckboxController` is the choice controller of `component: "checkbox"`).
      if (
        option.name === "component" &&
        typeof value === "string" &&
        hook.factory === `create${cap(camel(value))}Controller`
      )
        continue;
      const own = hook.fixed.get(option.name);
      if (!isRef(value) && own !== undefined && own.replace(/'/g, '"') === JSON.stringify(value))
        continue;
      if (
        isRef(value) &&
        value.$ !== "prop" &&
        value.$ !== "ownerValue" &&
        value.$ !== "modelChange" &&
        value.$ !== "generatedId" &&
        own !== undefined
      )
        continue;
      this.gap(
        part,
        `${hook.name} offers no option \`${option.name}\` (the plan gives it ${JSON.stringify(value)}), nor gives Core that value itself`,
      );
    }
    // A value the hook syncs itself (`useStreamingText` tells Core its `text`): the hook is given
    // the props that value reads, where it takes them by name.
    const named = new Set(this.plan.options.map((option) => option.name));
    for (const [method, value] of Object.entries(part.syncs ?? {})) {
      if (!new RegExp(`\\.${method}\\(`).test(hook.source)) continue;
      for (const [, name] of JSON.stringify(value).matchAll(/"\$":"prop","name":"(\w+)"/g))
        if (name !== undefined && hook.options.has(name) && !named.has(name)) {
          named.add(name);
          given.push(name);
        }
    }
    for (const provided of this.plan.provided ?? [])
      if (!hook.provides && !hook.fixed.has(provided.option))
        this.gap(
          part,
          `${hook.name} does not give the controller the provider's \`${provided.option}\``,
        );
    // A checked state the owner holds may be kept with the input's own `onChange` too: the component
    // checks its owner-held props itself, under the names its consumer uses (WUI105).
    const checked = part.models.find((model) => model.name === "checked");
    if (checked !== undefined && hook.options.has("diagnostics") && this.forwardsInput(part)) {
      this.from("../../headless/hooks/use-diagnostics", "useOwnerHeldDiagnostics");
      const change = changeOf("checked");
      const disabled = part.props.some((prop) => prop.name === "disabled") ? ", disabled" : "";
      given.unshift("diagnostics: false");
      return `useOwnerHeldDiagnostics(${JSON.stringify(this.plan.name)}, { checked, onChange: rest.onChange, ${change}${disabled} }, [["checked", ["onChange", "${change}"]]]);
const controller = ${hook.name}({ ${given.join(", ")} });`;
    }
    // The items' props a `collect.by: "props"` gathers: filled in as the content is numbered.
    const gathered = this.plan.parts.flatMap((each) =>
      each.collect?.by === "props"
        ? each.collect.parts.map((item) => `let ${low(item)}Fields: ${item}Fields[] = [];\n`)
        : [],
    );
    return `${gathered.join("")}const controller = ${hook.name}({ ${given.join(", ")} });`;
  }

  /** Whether the part's consumer props go to a native form control (`input`, `select`, `textarea`). */
  forwardsInput(part: PartPlan): boolean {
    const elements = elementsOf(part.render);
    const tag = (elements.find((each) => each.forward) ?? elements.find((each) => each.own))?.tag;
    return typeof tag === "string" && ["input", "select", "textarea"].includes(tag);
  }

  /** The prop of the part's consumer asked before `kind`, if it has one (`PartSpec.asks`). */
  askOf(part: PartPlan, kind: string): string | undefined {
    return Object.entries(part.asks ?? {}).find(([, each]) => each === kind)?.[0];
  }

  /** The page behaviors of a part, as calls to the headless hooks that implement them. */
  behaviors(part: PartPlan, scope: Scope): string[] {
    const lines: string[] = [];
    const hook = this.hook;
    const main = part.main === undefined ? undefined : `${part.main}Ref`;
    // Focus that only follows a render (`apply`) needs no overlay's open state, nor does Tab kept
    // inside a part that is no overlay (a confirmation as a dialog): it holds while `trap` does.
    const trapOnly =
      part.focus?.trap !== undefined &&
      !part.layer &&
      !part.outsidePress &&
      Object.keys(part.focus).every((key) => key === "trap" || key === "apply");
    const overlayFocus =
      !trapOnly &&
      part.focus !== undefined &&
      Object.keys(part.focus).some((key) => key !== "apply");
    const open =
      part.layer?.open ??
      (part.layer || part.outsidePress || overlayFocus
        ? { $: "call" as const, method: "isOpen", args: [] }
        : undefined);
    let openText = open === undefined ? undefined : this.expr(open, scope);
    // Off the top layer, open content moves to the element `to` selects, which may be rendered in
    // the same commit: it is shown, and focus moved into it, once that is known (as Vue's and
    // Svelte's move it once mounted). `inline` keeps it where it is written.
    if (part.layer?.portal && openText !== undefined && main !== undefined) {
      this.from("../../headless/utils/popup-portal", "usePortalTarget");
      lines.push(
        "const portalTarget = usePortalTarget(to, inline);",
        `const shown = ${openText} && portalTarget !== undefined;`,
      );
      openText = "shown";
    }
    const done = (method: string) =>
      hook !== undefined && new RegExp(`\\.${method}\\(`).test(hook.source);
    // A value Core cannot read: told once on the page and as it changes, where the hook does not.
    for (const [method, value] of Object.entries(part.syncs ?? {})) {
      if (done(method)) continue;
      const args =
        isRef(value) && value.$ === "list"
          ? value.of.map((each) => this.expr(each, scope))
          : [this.expr(value, scope)];
      this.from(PAGE, "useSync");
      lines.push(`useSync([${args.join(", ")}], () => controller.${method}(${args.join(", ")}));`);
    }
    for (const method of [
      part.documentKeys?.call,
      part.dispose,
      part.active?.start,
      part.active?.stop,
    ])
      if (method !== undefined && !done(method))
        this.gap(
          part,
          `${hook?.name ?? "no headless hook"} does not call the controller's ${method}() on the page (${part.documentKeys?.call === method ? "documentKeys" : part.dispose === method ? "dispose" : "active"})`,
        );
    if (part.collect !== undefined) {
      const collect = part.collect;
      for (const item of collect.parts) this.partRef(item);
      if (collect.by !== "props") this.from("../../headless/utils/items", "useCollected");
      if (collect.by === "declared") {
        this.from("../../headless/utils/items", "declaredItems");
        this.collecting.push(
          `useCollected(controller.${collect.into}, declaredItems(content, ${collect.parts[0]}));`,
        );
      } else if (collect.by === "index") {
        // Numbered as the content renders; the numbered content is what the part renders.
        this.from("../../headless/utils/items", "createItemIndex");
        this.indexes.add(part.name);
        for (const through of collect.through ?? []) this.partRef(through);
        const through = collect.through?.length ? `, [${collect.through.join(", ")}]` : "";
        this.collecting.push(
          `const { nodes: numbered, items } = ${part.name}Items.number(content, [${collect.parts.join(", ")}]${through});`,
          `useCollected(controller.${collect.into}, items);`,
        );
      } else {
        // Numbered as the content renders, each item's `fields` props gathered for the controller's
        // option, which reads them lazily (`collected`).
        this.from("../../headless/utils/items", "createItemIndex");
        this.indexes.add(part.name);
        if (collect.parts.length !== 1) this.gap(part, "collect by props: one item part only");
        for (const item of collect.parts) {
          const props = this.plans
            .get(this.plan.name)
            ?.parts.find((each) => each.name === item)?.props;
          const fields = (collect.fields ?? []).map((name) => {
            const prop = props?.find((each) => each.name === name);
            if (prop === undefined) this.gap(part, `collect: ${item} declares no prop ${name}`);
            const initial =
              prop?.default !== undefined
                ? JSON.stringify(prop.default)
                : prop?.type.ts === "boolean"
                  ? "false"
                  : "undefined";
            const optional =
              prop?.default === undefined && prop?.type.ts !== "boolean" && !prop?.required;
            return {
              entry: `${key(name)}: ${initial}`,
              type: `readonly ${key(name)}: ${this.optionalType(prop?.type.ts ?? "unknown", optional)}`,
            };
          });
          this.head.push(
            `/** The props ${item} declares, gathered for the controller. */\ninterface ${item}Fields { ${fields.map((each) => each.type).join("; ")} }`,
          );
          this.collecting.push(
            `const { nodes: numbered, fields: ${low(item)}Declared } = ${part.name}Items.number<${item}Fields>(content, [${item}], [], { ${fields.map((each) => each.entry).join(", ")} });`,
            `${low(item)}Fields = ${low(item)}Declared;`,
          );
        }
      }
    }
    if (part.measure !== undefined) {
      // The page measures after each render; Core decides what the element's style becomes.
      const measure = part.measure;
      if (main === undefined) this.gap(part, "measure: the part has no element by ref");
      this.from(PAGE, "useMeasure");
      const options = [`into: (reading) => controller.${measure.into}(reading)`];
      if (measure.while !== undefined) options.push(`while: ${this.expr(measure.while, scope)}`);
      if (measure.resize) options.push("resize: true");
      if (measure.style !== undefined) {
        const styled = { ...scope, measured: true };
        const entries = Object.entries(measure.style).map(([name, value]) =>
          entry(name, this.expr(value, styled)),
        );
        options.push(`style: (measured) => ({ ${entries.join(", ")} })`);
      }
      lines.push(
        `useMeasure(${main}, ${JSON.stringify(measure.read)}, { ${options.join(", ")} });`,
      );
    }
    for (const element of elementsOf(part.render)) {
      const ref = element.ref === undefined ? undefined : `${element.ref}Ref`;
      // A control's default is React's own prop; the rest are kept in step on the element.
      const kept = Object.entries(element.properties ?? {}).filter(
        ([name]) => name !== "defaultValue" && name !== "defaultChecked",
      );
      if (kept.length > 0) {
        if (ref === undefined) this.gap(part, "`properties` on an element with no ref");
        this.from(PAGE, "useDomProperties");
        const entries = kept.map(([name, value]) => entry(name, this.expr(value, scope)));
        lines.push(`useDomProperties(${ref}, { ${entries.join(", ")} });`);
      }
      if (element.formReset !== undefined && ref !== undefined) {
        this.from(PAGE_HOOKS.useFormReset as string, "useFormReset");
        lines.push(`useFormReset(${ref}, () => ${this.expr(element.formReset, scope)});`);
      }
    }
    if (part.outsidePress !== undefined && main !== undefined && openText !== undefined) {
      this.from(PAGE_HOOKS.useOutsidePress as string, "useOutsidePress");
      const inside = [
        main,
        ...part.outsidePress.map((each) => {
          if (isRef(each) && each.$ === "element") return this.refVar(each.name, part);
          return this.gap(
            part,
            "outsidePress: only elements by ref are regions to the headless hook",
          );
        }),
      ];
      const ask = this.askOf(part, "outsidePress");
      const callback = ask !== undefined && part.asksFromRoot?.includes(ask) ? `root.${ask}` : ask;
      // What it gives the overlays opened inside it, where it has content of its consumer's.
      const holds =
        part.uses.slots.some((each) => each.name === "default") && !handsSlotOn(part.render);
      lines.push(
        `${holds ? "const overlay = " : ""}useOutsidePress([${inside.join(", ")}], controller, ${openText} ,${callback ?? "undefined"}, "release");`,
      );
    }
    if (part.scrollOutside !== undefined && main !== undefined && openText !== undefined) {
      this.from(PAGE, "useScrollOutside");
      lines.push(
        `useScrollOutside(${main}, () => controller.${part.scrollOutside}(), ${openText});`,
      );
    }
    // Where focus goes as the overlay opens and closes. Before its layer: `showModal()` moves focus
    // into the content as the layer opens, and focus is noted before that, to go back to.
    if (overlayFocus && part.focus !== undefined && main !== undefined && openText !== undefined) {
      const focus = part.focus;
      const moves: string[] = [];
      if (focus.enter === false) moves.push("enter: false");
      if (focus.back !== undefined) {
        const back = this.refOf(focus.back, part, scope);
        if (back === undefined)
          this.gap(part, "focus.back: only an element by ref, or a choice between them");
        else moves.push(`back: ${back}`);
      }
      if (focus.onlyWhenLost) moves.push("onlyWhenLost: true");
      const askIn = this.askOf(part, "focusIn");
      const askBack = this.askOf(part, "focusBack");
      if (askIn !== undefined) moves.push(`askEnter: ${askIn}`);
      if (askBack !== undefined) moves.push(`askBack: ${askBack}`);
      this.from(PAGE, "useFocusMoves");
      lines.push(
        `useFocusMoves(${openText}, ${main}${moves.length ? `, { ${moves.join(", ")} }` : ""});`,
      );
    }
    if (part.layer !== undefined && main !== undefined && openText !== undefined) {
      const layer = part.layer;
      const options: string[] = [];
      if (layer.anchored) options.push("anchored: true");
      if (layer.anchor !== undefined) {
        const anchor = this.anchorOf(layer.anchor, part, scope);
        if (anchor === undefined)
          this.gap(
            part,
            "layer.anchor: only an element by ref, or a choice between them, anchors through useOverlayLayer",
          );
        else options.push(`anchor: ${anchor}`);
      }
      // Placed by Core, measuring where the browser cannot anchor it: no Floating UI here.
      if (layer.anchor !== undefined || layer.anchored) options.push("measure: true");
      // A placement that follows a prop is read on each render: the layer opens with it.
      if (layer.sideFrom !== undefined) options.push(`side: ${this.expr(layer.sideFrom, scope)}`);
      else if (layer.side) options.push(`side: ${JSON.stringify(layer.side)}`);
      if (layer.alignFrom !== undefined)
        options.push(`align: ${this.expr(layer.alignFrom, scope)}`);
      else if (layer.align) options.push(`align: ${JSON.stringify(layer.align)}`);
      if (layer.offsetFrom !== undefined)
        options.push(`offset: ${this.expr(layer.offsetFrom, scope)}`);
      else if (layer.offset !== undefined) options.push(`offset: ${layer.offset}`);
      if (layer.paddingFrom !== undefined)
        options.push(`padding: ${this.expr(layer.paddingFrom, scope)}`);
      if (layer.matchWidth) options.push("matchWidth: true");
      if (layer.modal !== undefined) options.push(`modal: ${this.expr(layer.modal, scope)}`);
      if (layer.lockScroll !== undefined)
        options.push(`lockScroll: ${this.expr(layer.lockScroll, scope)}`);
      if (layer.dismiss !== undefined) {
        // A close request of the browser's asks the owner first, as an Escape does.
        const ask = this.askOf(part, "escapeKey");
        const close = `${this.expr(layer.dismiss, scope)}()`;
        if (ask !== undefined) this.from("../../headless/utils/ask-on-escape", "allowsEscape");
        options.push(
          ask === undefined
            ? `onDismiss: () => ${close}`
            : `onDismiss: () => { if (allowsEscape(${ask})) ${close}; }`,
        );
      }
      if (layer.backdrop !== undefined) {
        // Rendered beside the content where the browser has no top layer; Core stacks the two.
        this.react("useRef");
        lines.push(`const ${layer.backdrop}Ref = useRef<HTMLDivElement>(null);`);
        options.push(`backdrop: ${layer.backdrop}Ref`);
      }
      // Placed against nothing (a dialog, a drawer): the hook that brings no placement with it.
      const hook =
        layer.anchor === undefined && !layer.anchored ? "useUnanchoredLayer" : "useOverlayLayer";
      this.from(PAGE_HOOKS.useOverlayLayer as string, hook);
      const call = `${hook}(${main}, ${openText}, { ${options.join(", ")} });`;
      lines.push(layer.portal ? `const { native } = ${call}` : call);
    }
    const apply = part.focus?.apply;
    if (apply !== undefined) {
      if (main === undefined) this.gap(part, "focus.apply: the part has no element by ref");
      else {
        // After each render in which it holds: Core moves focus (`applyFocus`), else the page does.
        const run =
          apply.call !== undefined
            ? `controller.${apply.call}(${main}.current)`
            : `focusAfterRender(${apply.target === undefined ? `${main}.current` : this.expr(apply.target, scope)})`;
        if (apply.call === undefined) this.from(PAGE, "focusAfterRender");
        this.from(PAGE, "useFocusApply");
        lines.push(`useFocusApply(${this.expr(apply.when, scope)}, () => ${run});`);
      }
    }
    if (trapOnly && part.focus?.trap !== undefined && main !== undefined) {
      this.from(PAGE_HOOKS.useFocusTrap as string, "useFocusTrap");
      lines.push(`useFocusTrap(${main}, ${this.expr(part.focus.trap, scope)});`);
    }
    if (overlayFocus && part.focus !== undefined && main !== undefined && openText !== undefined) {
      const focus = part.focus;
      if (focus.trap !== undefined) {
        this.from(PAGE_HOOKS.useFocusTrap as string, "useFocusTrap");
        lines.push(`useFocusTrap(${main}, ${openText} && ${this.wrapped(focus.trap, scope)});`);
      }
      if (focus.followsHighlight) {
        this.from(PAGE, "useFocusFollowsHighlight");
        lines.push(
          `useFocusFollowsHighlight(${openText}, ${main}, ${JSON.stringify(this.plan.component)}, controller.getState().highlightedIndex);`,
        );
      }
    }
    return lines;
  }

  /** An effect: Core's work done on the page while a condition holds, or as it starts to. */
  effect(effect: NonNullable<PartPlan["effects"]>[number], at: number, part: PartPlan): string[] {
    const hook = effect.beforePaint ? "useLayoutEffect" : "useEffect";
    if (effect.follows === undefined) this.react(hook);
    const name = `effect${at}`;
    const deps = new Set<string>();
    const hoist: string[] = [];
    const inner: Scope = {
      part,
      loop: new Set(),
      event: true,
      effect: { deps, hoist, prefix: `${name}Arg` },
    };
    const run = this.expr(effect.run, inner);
    const lines: string[] = [];
    const list = (names: Set<string>) => [...names].sort().join(", ");
    if (effect.while === true) {
      // Always, while the part is on the page: no condition to read.
      lines.push(
        ...hoist,
        `${hook}(() => {\nconst release: unknown = ${run};\nreturn typeof release === "function" ? (release as () => void) : undefined;\n}, [${list(deps)}]);`,
      );
    } else if (effect.while !== undefined) {
      const reads: Scope = { part, loop: new Set() };
      let holds = this.expr(effect.while, reads);
      // Open, what goes through a portal is on the page only once it is `shown` (`behaviors`);
      // that it is not open waits for nothing.
      if (part.layer?.portal && part.main !== undefined) {
        const open = part.layer.open ?? { $: "call" as const, method: "isOpen", args: [] };
        holds = holds.replaceAll(this.expr(open, reads), (test, at, all) =>
          all[at - 1] === "!" ? test : "shown",
        );
      }
      lines.push(`const ${name} = ${holds};`, ...hoist);
      deps.add(name);
      lines.push(
        `${hook}(() => {\nif (!${name}) return undefined;\nconst release: unknown = ${run};\nreturn typeof release === "function" ? (release as () => void) : undefined;\n}, [${list(deps)}]);`,
      );
    } else if (effect.rises !== undefined) {
      this.react("useRef");
      lines.push(
        `const ${name} = Boolean(${this.expr(effect.rises, { part, loop: new Set() })});`,
        `const ${name}Was = useRef(${name});`,
        ...hoist,
      );
      deps.add(name);
      lines.push(
        `useEffect(() => {\nconst was = ${name}Was.current;\n${name}Was.current = ${name};\nif (!${name} || was) return;\n${run};\n}, [${list(deps)}]);`,
      );
    } else if (effect.follows !== undefined) {
      // Once on the page and each time what it follows changes; what `run` gives back undoes it.
      lines.push(
        `const ${name} = ${this.expr(effect.follows, { part, loop: new Set() })};`,
        ...hoist,
      );
      const follow = effect.beforePaint ? "useFollowingBeforePaint" : "useFollowing";
      this.from(PAGE, follow);
      lines.push(`${follow}(${name}, () => ${run});`);
    } else if (effect.afterRender) {
      lines.push(...hoist, `useEffect(() => {\n${run};\n});`);
    } else {
      lines.push(...hoist);
      lines.push(`useEffect(() => {\n${run};\n}, [${list(deps)}]);`);
    }
    return lines;
  }

  print(): string {
    const plan = this.plan;
    if (plan.controller !== undefined) {
      const hook = readHook(plan.name, plan.controller.spec, plan.entry === "ai");
      if (typeof hook === "string") throw new Gap(`${plan.name}: ${hook}`);
      this.hook = hook;
    }
    const parts = plan.parts.map((part) => this.printPart(part));
    if (this.gaps.length > 0) throw new Gap(this.gaps.join("\n      "));
    const head: string[] = [];
    if (plan.controller !== undefined && this.hook !== undefined) {
      this.react("createContext");
      const refTypes = refElementTypes(plan);
      const fields = [
        `readonly controller: ${this.returns()}`,
        ...plan.shared.refs.map((ref) => {
          this.react("RefObject", true);
          return `readonly ${ref}: RefObject<${refTypes.get(ref) ?? "HTMLElement"} | null>`;
        }),
        ...plan.shared.props.map(
          (prop) =>
            `readonly ${prop.name}: ${this.optionalType(prop.type.ts, !(prop.required || prop.default !== undefined))}`,
        ),
        ...plan.shared.attrs.map((name) => `readonly ${this.attrVar(name)}: string | undefined`),
      ];
      const renewed =
        STEADY_CONTEXTS[plan.name] === undefined
          ? "a new object each render, so that each reads the controller afresh"
          : "the same object until something they read changes";
      head.push(
        `/** What ${plan.name} gives its parts: ${renewed}. */\n${this.readElsewhere() ? "export " : ""}const ${plan.name}Context = /* @__PURE__ */ createContext<{ ${fields.join("; ")} } | null>(null);`,
      );
    }
    for (const part of plan.parts.filter((each) => each.provides.length > 0)) {
      if (part.root && plan.controller !== undefined) continue;
      this.react("createContext");
      const fields = part.provides.map((provided) => {
        const prop = part.props.find((each) => each.name === provided.name);
        const optional =
          prop !== undefined &&
          !prop.required &&
          prop.default === undefined &&
          prop.type.ts !== "boolean";
        const field = `readonly ${provided.name}: ${this.optionalType(provided.type.ts, optional || provided.model === true)}`;
        return provided.model
          ? `${field}; readonly set${cap(provided.name)}: (next: ${this.typeText(provided.type.ts)}) => void`
          : field;
      });
      head.push(
        `/** What ${part.name} gives the parts inside it. */\n${part.root && this.readElsewhere() ? "export " : ""}const ${this.providerContext(part.name)} = /* @__PURE__ */ createContext<{ ${fields.join("; ")} } | null>(null);`,
      );
    }
    for (const part of plan.parts.filter((each) => each.registry)) {
      this.from("../../headless/utils/registry", "createRegistryContext");
      head.push(
        `/** The parts registered with ${part.name}, in page order. */\nexport const ${part.name}Registry = /* @__PURE__ */ createRegistryContext(${JSON.stringify(`${part.name} registry`)});`,
      );
    }
    for (const name of this.indexes)
      head.push(
        `/** An item's place among ${name}'s items, which Core's keys walk. */\nconst ${name}Items = /* @__PURE__ */ createItemIndex(${JSON.stringify(name)});`,
      );
    for (const part of plan.parts) {
      const tables = Object.entries(part.variants).filter(
        ([prop]) => part.props.find((each) => each.name === prop)?.type.ts !== "boolean",
      );
      if (tables.length === 0) continue;
      const body = tables.map(([prop, values]) => `${key(prop)}: ${JSON.stringify(values)}`);
      head.push(
        `/** The classes of ${part.name}'s variants, by prop and value. */\nconst ${low(part.name)}Variants = { ${body.join(", ")} } as const;`,
      );
    }
    for (const [name, type] of this.namedTypes)
      head.unshift(`/** The values of the prop typed by it. */\nexport type ${name} = ${type};`);
    const imports = this.imports.print(
      plan.entry === "ai" ? (module) => aiModule(module, this.plans) : undefined,
    );
    const directive = this.client ? '"use client";\n' : "";
    return `${directive}${imports}\n\n${[...head, ...this.head].join("\n\n")}\n\n${parts.join("\n\n")}\n`;
  }
}

/**
 * A module path written from `src/components/<Name>/`, from an AI component's folder
 * (`src/ai/components/<Name>/`) instead: one folder deeper, and beside the other AI components only.
 */
function aiModule(module: string, plans: ReadonlyMap<string, ComponentPlan>): string {
  if (module.startsWith("../../")) return `../${module}`;
  const sibling = /^\.\.\/(\w+)\//.exec(module)?.[1];
  if (sibling !== undefined && plans.get(sibling)?.entry !== "ai")
    return `../../../components/${module.slice(3)}`;
  return module;
}

/** One prop of an element: a spread, or a name and the expression of its value. */
type Attr = { readonly spread: string } | { readonly name: string; readonly value: string };

/** An object entry, shorthand where the value is the name. */
const entry = (name: string, value: string) => (value === name ? name : `${key(name)}: ${value}`);

function objectOf(attrs: readonly Attr[]): string {
  return `{ ${attrs.map((each) => ("spread" in each ? `...${each.spread}` : entry(each.name, each.value))).join(", ")} }`;
}

function jsxAttr(attr: Attr): string {
  if ("spread" in attr) return `{...${attr.spread}}`;
  return /^"[^"\\{}]*"$/.test(attr.value)
    ? `${attr.name}=${attr.value}`
    : `${attr.name}={${attr.value}}`;
}

interface RenderContext {
  /** Computes a value once, before the render, under a name of its own; gives the name. */
  hoist(name: string, value: string): string;
  readonly asChild: boolean;
  /** The default slot's content, as the part renders it. */
  readonly content: string;
  refOf(node: PlanElement): string | undefined;
  tagVar(tag: string): string;
}

function updatesModel(part: PartPlan, model: string, plan?: ComponentPlan): boolean {
  const updated = `"$":"update","model":"${model}"`;
  // A root's option may report it too (a tree's `onSelect: from(update("selected"))`).
  return (
    JSON.stringify(part.render).includes(updated) ||
    (part.root && plan !== undefined && JSON.stringify(plan.options).includes(updated))
  );
}

/** The element type of each ref a plan declares, by the tag of its element. */
function refElementTypes(plan: ComponentPlan): Map<string, string> {
  const out = new Map<string, string>();
  for (const part of plan.parts)
    for (const element of elementsOf(part.render))
      if (element.ref !== undefined && typeof element.tag === "string") {
        const type = element.tag.includes("{")
          ? element.tag.startsWith("h{")
            ? "HTMLHeadingElement"
            : "HTMLElement"
          : elementType(element.tag);
        // One ref on elements of different kinds (a chip: a button, else a span) holds any element.
        const known = out.get(element.ref);
        out.set(element.ref, known === undefined || known === type ? type : "HTMLElement");
      }
  return out;
}

function elementsOf(nodes: readonly PlanNode[], out: PlanElement[] = []): PlanElement[] {
  for (const node of nodes) {
    if (typeof node === "string") continue;
    if (node.$ === "el") {
      out.push(node);
      elementsOf(node.children ?? [], out);
    } else if (node.$ === "when") {
      elementsOf(node.show, out);
      elementsOf(node.otherwise ?? [], out);
    } else if (node.$ === "each") elementsOf(node.children, out);
  }
  return out;
}

/* ── Files ───────────────────────────────────────────────────────────────────────────────────── */

// Every file in one Biome run (`formatFiles`), each formatted as a file of the package would be
// (its lint rules, its import order), also when `--out` puts it outside the repository.
const formatting = new FormatQueue(repo, {
  at: (path) => {
    const shown = relative(repo, path).replace(/\\/g, "/");
    return shown.startsWith("..")
      ? `packages/react/src/components/${relative(components, path).replace(/\\/g, "/")}`
      : shown;
  },
});

const hash = (body: string) => createHash("sha256").update(body).digest("hex").slice(0, 16);

function withHeader(file: string, body: string): string {
  return `// Generated from packages/core/src/blueprint/components/${file}.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.\n${MARK}${hash(body)}\n${body}`;
}

interface Result {
  readonly files: Map<string, string>;
  /** Components not written: why. */
  readonly held: Map<string, readonly string[]>;
}

/** The generated files, by path: what is on disk must be exactly this. */
function generate(): Result {
  const types = coreTypes(core);
  const plans = planBlueprints(Object.values(blueprintFiles), componentSpecs, types.kinds);
  const byPlan = new Map(plans.map((plan) => [plan.name, plan]));
  const byName = new Map(
    Object.entries(blueprintFiles).map(([file, blueprint]) => [blueprint.name, file]),
  );
  // The pilot and what it renders or reads.
  const set = new Set<string>();
  const reach = (name: string) => {
    if (set.has(name)) return;
    const plan = byPlan.get(name);
    if (plan === undefined) throw new Error(`no blueprint ${name}`);
    set.add(name);
    for (const other of [...plan.contexts, ...Object.values(plan.renders ?? {})]) reach(other);
  };
  for (const name of process.argv.includes("--all") ? [...byPlan.keys()] : PILOT) reach(name);

  const files = new Map<string, string>();
  const held = new Map<string, string[]>();
  const printed = new Map<string, string>();
  for (const name of [...set].sort()) {
    const plan = byPlan.get(name) as ComponentPlan;
    try {
      printed.set(name, new ComponentPrinter(plan, types, byPlan).print());
    } catch (error) {
      if (!(error instanceof Gap) && !process.argv.includes("--all")) throw error;
      held.set(name, [`headless gap: ${error.message}`]);
    }
  }
  for (const [name, reasons] of Object.entries(HELD)) {
    if (!set.has(name)) throw new Error(`HELD names ${name}, which is not generated`);
    held.set(name, [...reasons, ...(held.get(name) ?? [])]);
  }
  // A component that reads or renders one that is not written waits for it.
  for (let changed = true; changed; ) {
    changed = false;
    for (const name of printed.keys()) {
      if (held.has(name)) continue;
      const plan = byPlan.get(name) as ComponentPlan;
      const waits = [...plan.contexts, ...Object.values(plan.renders ?? {})].filter(
        (other) => other !== name && held.has(other),
      );
      if (waits.length === 0) continue;
      held.set(name, [`it reads or renders ${waits.join(", ")}, which is not generated`]);
      changed = true;
    }
  }
  for (const [name, source] of printed) {
    // `--out` prints every component that can be printed, held or not: to compare and to type-check.
    if (out === undefined && held.has(name)) continue;
    const plan = byPlan.get(name) as ComponentPlan;
    const file = byName.get(name) as string;
    const dir = join(plan.entry === "ai" ? aiComponents : components, name);
    const component = join(dir, `${name}.tsx`);
    formatting.set(files, component, source, (body) => withHeader(file, body));
    const index = join(dir, "index.ts");
    const names = [
      ...plan.parts.flatMap((part) => [
        part.name,
        ...(part.root && plan.exposes !== undefined ? [`type ${part.name}Handle`] : []),
        `type ${part.name}Props`,
      ]),
      ...[
        ...new Set(plan.parts.flatMap((part) => part.props.flatMap((prop) => prop.named ?? []))),
      ].map((named) => `type ${named}`),
    ];
    formatting.set(files, index, `export { ${names.join(", ")} } from "./${name}";\n`, (body) =>
      withHeader(file, body),
    );
  }
  formatting.flush();
  return { files, held };
}

/** Every file under src/components and src/ai/components that says it is generated. */
function generatedOnDisk(): string[] {
  const found: string[] = [];
  for (const root of [components, aiComponents]) {
    if (!existsSync(root)) continue;
    for (const entry of readdirSync(root, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      for (const file of readdirSync(join(root, entry.name))) {
        const path = join(root, entry.name, file);
        if (/\.tsx?$/.test(file) && readFileSync(path, "utf8").split("\n", 2)[1]?.startsWith(MARK))
          found.push(path);
      }
    }
  }
  return found;
}

try {
  const { files, held } = generate();
  const problems: string[] = [];
  // The overwrite guard: a file is written only if it is missing or its second line carries the
  // generated mark. A hand-written file, tracked or not, is never replaced: nothing is written
  // until whoever owns it deletes it on purpose.
  if (mode !== "check") {
    const refused = [...files.keys()].filter(
      (path) =>
        existsSync(path) && !(readFileSync(path, "utf8").split("\n", 2)[1] ?? "").startsWith(MARK),
    );
    if (refused.length > 0) {
      console.error(
        `Refusing to write: these files exist and are not generated (no "${MARK}" line), so they are someone's hand-written work. Nothing was written. Delete a file deliberately once its blueprint replaces it, then run again.\n${refused.map((path) => `  ${relative(repo, path).replace(/\\/g, "/")}`).join("\n")}`,
      );
      process.exit(1);
    }
  }
  for (const [path, text] of files) {
    const shown = relative(repo, path).replace(/\\/g, "/");
    const current = existsSync(path) ? readFileSync(path, "utf8") : undefined;
    if (current === text) continue;
    if (collectOutput(path, current, text)) continue;
    if (mode === "write") {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
      console.log(`wrote ${shown}`);
      continue;
    }
    if (current === undefined)
      problems.push(`${shown} is missing: run \`pnpm --filter @weiui/react generate\``);
    else {
      const [, mark = "", ...rest] = current.split("\n");
      const body = rest.join("\n");
      if (!mark.startsWith(MARK))
        problems.push(
          `${shown} is hand-written, but its blueprint now generates it: run \`pnpm --filter @weiui/react generate\``,
        );
      else if (mark.slice(MARK.length) !== hash(body))
        problems.push(`${shown} was edited by hand: change its blueprint instead, then regenerate`);
      else
        problems.push(
          `${shown} is not what its blueprint gives: run \`pnpm --filter @weiui/react generate\``,
        );
    }
  }
  // A fragment file no blueprint names any more is dead code: the escape hatch only shrinks.
  const named = new Set(
    Object.values(blueprintFiles).flatMap((blueprint) =>
      Object.values(blueprint.parts).flatMap((each) => each.fragments ?? []),
    ),
  );
  const fragments = join(src, "components", "fragments");
  if (existsSync(fragments))
    for (const file of readdirSync(fragments))
      if (!named.has(file.replace(/\.ts$/, "")))
        problems.push(`src/components/fragments/${file}: no blueprint names the fragment`);
  if (out === undefined)
    for (const path of generatedOnDisk())
      if (!files.has(path))
        problems.push(
          `${relative(repo, path).replace(/\\/g, "/")} is generated, but no blueprint gives it any more: delete it`,
        );
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    process.exit(1);
  }
  console.log(
    `React components ${mode === "check" ? "match" : "generated from"} their blueprints: ${files.size / 2} components.`,
  );
  if (held.size > 0) {
    console.log("Not generated yet (hand-written until each reason is settled):");
    for (const [name, reasons] of [...held].sort(([a], [b]) => a.localeCompare(b)))
      console.log(`  ${name}\n${reasons.map((reason) => `    - ${reason}`).join("\n")}`);
  }
} catch (error) {
  if (error instanceof BlueprintError) {
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}
