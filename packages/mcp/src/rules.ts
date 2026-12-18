import { getComponentMetadata } from "@weiui/core/registry";
import { specsOfComponent } from "@weiui/core/spec";
import {
  componentFacts,
  componentNames,
  IMPORT_SUBPATHS,
  nearest,
  partTag,
  pascal,
} from "./component-facts.js";
import {
  attribute,
  descendants,
  type JsxElement,
  type JsxFile,
  type JsxImport,
  readJsx,
} from "./jsx.js";
import { packageName, runtimeModule } from "./package-name.js";
import { parentOf } from "./part-tree.js";

/** One finding of `check_usage`. `code` is stable: tools and CI may match on it. */
export interface LintWarning {
  /** `WUI001`…: which rule found it. */
  code: string;
  /** 1-based line. */
  line: number;
  /** What is wrong and the fix. */
  message: string;
  suggestion?: string;
}

/** Facts the registry JSON adds to what Core knows; every field is optional. */
export interface LintContext {
  /** Every name the React package exports (from the registry index). */
  exports?: readonly string[];
  /** The React props a component declares (from its registry JSON). */
  props?: (component: string) => readonly string[] | undefined;
  /**
   * The parts a part renders around the content written in it, by its tag (from its component's
   * registry JSON, `childrenIn`): `SpeedDial` → `SpeedDialMenu`.
   */
  childrenIn?: (tag: string) => readonly string[] | undefined;
}

export interface LintRule {
  code: string;
  /** What it checks, in a line. */
  title: string;
  check(input: RuleInput): LintWarning[];
}

/** What a rule reads. */
export interface RuleInput {
  readonly code: string;
  readonly lines: readonly string[];
  readonly file: JsxFile;
  readonly context: LintContext;
  /** What a JSX tag of the snippet stands for in WeiUI, if it stands for anything. */
  resolve(tag: string): ResolvedTag | undefined;
  /** Every name a snippet may use for a WeiUI component or part. */
  readonly knownTags: ReadonlySet<string>;
}

export interface ResolvedTag {
  /** The registry name of the component: `Dialog`. */
  component: string;
  /** The part, `root` for the component's own tag; `undefined` for a name that is no part. */
  part: string | undefined;
}

/** Names agents reach for that WeiUI spells differently. */
const COMMON_ALIASES: Readonly<Record<string, string>> = {
  Modal: "Dialog",
  Sheet: "Drawer",
  Dropdown: "Menu",
  DropdownMenu: "Menu",
  Snackbar: "Toast",
  Toggle: "Switch",
  TextField: "Input",
  Textfield: "Input",
  Popper: "Popover",
  Progress: "ProgressBar",
  Navbar: "AppBar",
  Autocomplete: "AutoComplete",
};

/** Where a module of WeiUI's lives: the internal `@weiui/<unit>` or the published `<package>/<unit>`. */
const unitOf = (source: string): string | undefined =>
  source.startsWith("@weiui/")
    ? source.slice("@weiui/".length)
    : source.startsWith(`${packageName}/`)
      ? source.slice(packageName.length + 1)
      : undefined;

/** Whether a module is one of the WeiUI runtimes' (not the icons, the CSS…). */
function isRuntimeSource(source: string): boolean {
  return /^(?:react|vue|solid|svelte|elements)(?:\/|$)/.test(unitOf(source) ?? "");
}

const registryNames = (): string[] =>
  componentNames().sort((a, b) => b.length - a.length || a.localeCompare(b));

function partsOf(component: string): string[] {
  return componentFacts(component)?.partNames ?? [];
}

/** The tags WeiUI components and their parts can be written as. */
function buildKnownTags(extra: readonly string[] = []): Set<string> {
  const tags = new Set<string>(extra);
  for (const name of registryNames()) {
    tags.add(name);
    for (const part of partsOf(name)) tags.add(partTag(name, part));
  }
  return tags;
}

function makeResolver(imports: readonly JsxImport[]): (tag: string) => ResolvedTag | undefined {
  const names = registryNames();
  return (tag) => {
    const imported = imports.find((item) => item.local === tag);
    if (imported && !isRuntimeSource(imported.source)) return undefined;
    const name = imported?.imported ?? tag;
    if (getComponentMetadata(name)?.name === name) return { component: name, part: "root" };
    for (const candidate of names) {
      if (!name.startsWith(candidate) || name.length === candidate.length) continue;
      const rest = name.slice(candidate.length);
      if (!/^[A-Z]/.test(rest)) continue;
      const part = partsOf(candidate).find((item) => pascal(item) === rest);
      if (part) return { component: candidate, part };
    }
    return undefined;
  };
}

/** The component a tag is the unknown part of: `DialogTtle` is a part of `Dialog`. */
function unknownPartOf(tag: string): string | undefined {
  for (const candidate of registryNames())
    if (tag.startsWith(candidate) && /^[A-Z]/.test(tag.slice(candidate.length))) return candidate;
  return undefined;
}

const PASSTHROUGH =
  /^(?:aria-|data-|on(?:Click|DoubleClick|Key\w+|Focus\w*|Blur\w*|Change|Input|Submit|Pointer\w+|Mouse\w+|Touch\w+|Drag\w*|Drop|Scroll|Wheel|Context\w+|Animation\w+|Transition\w+)$)/;
const UNIVERSAL_PROPS = new Set([
  "children",
  "className",
  "style",
  "ref",
  "key",
  "id",
  "role",
  "tabIndex",
  "title",
  "hidden",
  "lang",
  "dir",
  "slot",
  "asChild",
  "disabled",
  "name",
  "value",
  "placeholder",
  "required",
  "readOnly",
  "autoFocus",
  "type",
  "form",
  "href",
  "target",
  "rel",
  "src",
  "alt",
  "htmlFor",
]);

function isPassthrough(name: string): boolean {
  return UNIVERSAL_PROPS.has(name) || PASSTHROUGH.test(name);
}

function validProps(component: string, context: LintContext): Set<string> {
  const valid = new Set<string>(componentFacts(component)?.options.map((option) => option.name));
  for (const name of context.props?.(component) ?? []) valid.add(name);
  return valid;
}

function hasPartAttribute(component: string, part: string, name: string): boolean {
  const entry = getComponentMetadata(component);
  if (!entry?.component) return false;
  return specsOfComponent(entry.component).some((spec) =>
    spec.parts.some(
      (candidate) => candidate.name === part && candidate.attributes.some((a) => a.name === name),
    ),
  );
}

// ---------------------------------------------------------------------------------------------
// WUI001  unknown component or part
// ---------------------------------------------------------------------------------------------
const unknownComponent: LintRule = {
  code: "WUI001",
  title: "A JSX tag that is no WeiUI component or part, or a slip of one's name",
  check({ code, file, context, resolve, knownTags }) {
    const out: LintWarning[] = [];
    const declared = (tag: string): boolean =>
      new RegExp(`\\b(?:function|const|let|class)\\s+${tag}\\b`).test(code);
    for (const element of file.elements) {
      const tag = element.tag;
      if (!/^[A-Z]/.test(tag)) continue;
      const imported = file.imports.find((item) => item.local === tag.split(".")[0]);
      if (imported && !isRuntimeSource(imported.source)) continue;
      const weiui = imported !== undefined;
      if (tag.includes(".")) {
        const [base = "", member = ""] = tag.split(".");
        if (getComponentMetadata(base)?.name !== base) continue;
        const wanted = partsOf(base).find((part) => pascal(part) === pascal(member));
        out.push({
          code: "WUI001",
          line: element.line,
          message: `<${tag}> does not exist: WeiUI parts are separate exports, not properties of ${base}.`,
          suggestion: wanted
            ? `Write <${partTag(base, wanted)}> and import it from "${runtimeModule("react")}".`
            : `Parts of ${base}: ${partsOf(base)
                .filter((part) => part !== "root")
                .map((part) => partTag(base, part))
                .join(", ")}.`,
        });
        continue;
      }
      if (resolve(tag) || knownTags.has(tag) || context.exports?.includes(tag)) continue;
      if (declared(tag)) continue;
      const alias = weiui ? COMMON_ALIASES[tag] : undefined;
      const names = new Set([...knownTags, ...(context.exports ?? [])]);
      const close = alias ?? nearest(tag, names);
      if (!close) continue;
      const owner = unknownPartOf(tag);
      out.push({
        code: "WUI001",
        line: element.line,
        message: owner
          ? `<${tag}> is not a part of ${owner}.`
          : `<${tag}> is not a WeiUI component.`,
        suggestion: `Did you mean <${close}>?${
          owner
            ? ` Parts of ${owner}: ${partsOf(owner)
                .filter((part) => part !== "root")
                .map((part) => partTag(owner, part))
                .join(", ")}.`
            : ""
        }`,
      });
    }
    return out;
  },
};

// ---------------------------------------------------------------------------------------------
// WUI002  a prop the component does not have
// ---------------------------------------------------------------------------------------------
const unknownProp: LintRule = {
  code: "WUI002",
  title: "A prop the component does not have, with the nearest real name",
  check({ file, context, resolve }) {
    const out: LintWarning[] = [];
    for (const element of file.elements) {
      const resolved = resolve(element.tag);
      if (resolved?.part !== "root") continue;
      const valid = validProps(resolved.component, context);
      if (valid.size === 0) continue;
      for (const attr of element.attributes) {
        if (valid.has(attr.name) || isPassthrough(attr.name)) continue;
        const close = nearest(attr.name, valid);
        if (!close) continue;
        out.push({
          code: "WUI002",
          line: attr.line,
          message: `<${resolved.component}> has no prop "${attr.name}".`,
          suggestion: `Did you mean "${close}"?`,
        });
      }
    }
    return out;
  },
};

// ---------------------------------------------------------------------------------------------
// WUI003  a part outside its parent
// ---------------------------------------------------------------------------------------------
const partOutsideParent: LintRule = {
  code: "WUI003",
  title: "A part rendered outside the part that must hold it",
  check({ file, context, resolve }) {
    const out: LintWarning[] = [];
    for (const element of file.elements) {
      const resolved = resolve(element.tag);
      if (!resolved?.part || resolved.part === "root") continue;
      const entry = getComponentMetadata(resolved.component);
      const parent = entry?.component ? parentOf(entry.component, resolved.part) : undefined;
      if (!parent) continue;
      let insideRoot = false;
      let insideParent = false;
      for (let up = element.parent; up; up = up.parent) {
        const found = resolve(up.tag);
        if (found?.component !== resolved.component) continue;
        if (found.part === "root") insideRoot = true;
        if (found.part === parent) insideParent = true;
        // What is written in a part that renders the parent around its content sits in the parent.
        for (const around of context.childrenIn?.(up.tag) ?? [])
          if (resolve(around)?.part === parent) insideParent = true;
      }
      if (insideRoot && !insideParent)
        out.push({
          code: "WUI003",
          line: element.line,
          message: `<${element.tag}> must be inside <${partTag(resolved.component, parent)}>, it is not a direct part of <${resolved.component}>.`,
          suggestion: `Wrap it: <${partTag(resolved.component, parent)}><${element.tag} /></${partTag(resolved.component, parent)}>.`,
        });
    }
    return out;
  },
};

// ---------------------------------------------------------------------------------------------
// WUI004  an icon-only button or trigger without an accessible name
// ---------------------------------------------------------------------------------------------
const ICON_SOURCE =
  /(?:^|\/)icons(?:\/|$)|^(?:lucide-react|react-icons|@heroicons\/|@radix-ui\/react-icons)/;

/** An icon by its name (`SearchIcon`, `svg`) or by where it is imported from (`@weiui/icons/react`, `lucide-react`). */
function iconLike(element: JsxElement, imports: readonly JsxImport[]): boolean {
  if (/Icon$|^Icon|^svg$/.test(element.tag)) return true;
  return imports.some((item) => item.local === element.tag && ICON_SOURCE.test(item.source));
}

/** Whether something in `element` names it: a label attribute, text, or an expression. */
function named(element: JsxElement): boolean {
  if (element.hasSpread) return true;
  if (element.attributes.some((a) => ["aria-label", "aria-labelledby", "title"].includes(a.name)))
    return true;
  for (const child of element.children) {
    if (child.kind === "text" && /[\p{L}\p{N}]/u.test(child.text)) return true;
    if (child.kind === "expression") return true;
    if (child.kind === "element") {
      if (child.element.tag === "title" || child.element.tag === "VisuallyHidden") return true;
      if (named(child.element)) return true;
    }
  }
  return false;
}

const iconOnlyWithoutName: LintRule = {
  code: "WUI004",
  title: "An icon-only button or trigger with no aria-label, aria-labelledby or text",
  check({ file, resolve }) {
    const out: LintWarning[] = [];
    for (const element of file.elements) {
      const resolved = resolve(element.tag);
      const plain = ["Button", "IconButton", "button"].includes(element.tag);
      const partLike =
        resolved?.part !== undefined &&
        resolved.part !== "root" &&
        /(?:trigger|close|remove)$/i.test(resolved.part) &&
        !hasPartAttribute(resolved.component, resolved.part, "aria-label");
      if (!plain && !partLike) continue;
      if (element.hasSpread) continue;
      const labelled = element.attributes.some((a) =>
        ["aria-label", "aria-labelledby"].includes(a.name),
      );
      const iconOnly = attribute(element, "iconOnly") !== undefined;
      const onlyIcons =
        !named(element) &&
        element.children.some(
          (child) => child.kind === "element" && iconLike(child.element, file.imports),
        );
      if (labelled || !(iconOnly || onlyIcons)) continue;
      out.push({
        code: "WUI004",
        line: element.line,
        message: `<${element.tag}> shows only an icon and has no accessible name: add aria-label.`,
        suggestion: 'Add aria-label="<what it does>" (a verb: "Close", "Open menu").',
      });
    }
    return out;
  },
};

// ---------------------------------------------------------------------------------------------
// WUI005  Dialog/Drawer content without a title or label
// ---------------------------------------------------------------------------------------------
const OVERLAYS = new Set(["Dialog", "Drawer"]);

const overlayWithoutTitle: LintRule = {
  code: "WUI005",
  title: "Dialog or Drawer content with no title part and no aria-label or aria-labelledby",
  check({ file, resolve }) {
    const out: LintWarning[] = [];
    for (const element of file.elements) {
      const resolved = resolve(element.tag);
      if (resolved?.part !== "content" || !OVERLAYS.has(resolved.component)) continue;
      if (element.hasSpread) continue;
      if (element.attributes.some((a) => ["aria-label", "aria-labelledby"].includes(a.name)))
        continue;
      const titled = descendants(element).some(
        (child) =>
          resolve(child.tag)?.part === "title" ||
          /Title$|Heading$/.test(child.tag) ||
          /^h[1-6]$/.test(child.tag),
      );
      if (titled) continue;
      const hasTitlePart = partsOf(resolved.component).includes("title");
      out.push({
        code: "WUI005",
        line: element.line,
        message: `<${element.tag}> has no accessible name: the ${resolved.component.toLowerCase()} is announced as an unlabelled dialog.`,
        suggestion: hasTitlePart
          ? `Put a <${partTag(resolved.component, "title")}> inside it, or give it aria-label="…".`
          : 'Give it aria-label="…", or aria-labelledby pointing at its heading.',
      });
    }
    return out;
  },
};

// ---------------------------------------------------------------------------------------------
// WUI006  a controlled value without its change handler
// ---------------------------------------------------------------------------------------------
/**
 * Owned state that needs no handler: the handler is what makes the component interactive, so
 * without it the owner's value is simply shown (a Stepper moved by the page's own Next / Back).
 */
const SHOWN_WITHOUT_HANDLER: Readonly<Record<string, readonly string[]>> = {
  Stepper: ["activeStep"],
};

const controlledWithoutHandler: LintRule = {
  code: "WUI006",
  title: "A controlled prop (value, open, checked…) without its on…Change handler",
  check({ file, context, resolve }) {
    const out: LintWarning[] = [];
    for (const element of file.elements) {
      const resolved = resolve(element.tag);
      if (resolved?.part !== "root" || element.hasSpread) continue;
      const valid = validProps(resolved.component, context);
      const present = new Set(element.attributes.map((a) => a.name));
      // A component the specification lets be read-only, made so, only shows its value.
      const readOnly =
        valid.has("readOnly") &&
        element.attributes.some(
          (a) => a.name === "readOnly" && !(a.kind === "expression" && a.value.trim() === "false"),
        );
      for (const attr of element.attributes) {
        if (readOnly && attr.name === "value") continue;
        const handler = `on${attr.name.charAt(0).toUpperCase()}${attr.name.slice(1)}Change`;
        if (!valid.has(handler) || present.has(handler)) continue;
        if (SHOWN_WITHOUT_HANDLER[resolved.component]?.includes(attr.name)) continue;
        // `onRangeChange`, a native `onChange`: some handler of a change answers for the value.
        if ([...present].some((name) => /^on\w*Change$/.test(name))) continue;
        const initial = `default${attr.name.charAt(0).toUpperCase()}${attr.name.slice(1)}`;
        out.push({
          code: "WUI006",
          line: attr.line,
          message: `<${resolved.component} ${attr.name}> is controlled but has no ${handler}: nothing can change it.`,
          suggestion: valid.has(initial)
            ? `Add ${handler}, or use ${initial} for a value the component keeps itself.`
            : `Add ${handler}.`,
        });
      }
    }
    return out;
  },
};

// ---------------------------------------------------------------------------------------------
// WUI007  raw color or physical-direction property in an inline style
// ---------------------------------------------------------------------------------------------
const LOGICAL: Record<string, string> = { left: "InlineStart", right: "InlineEnd" };
const BLOCK: Record<string, string> = { top: "BlockStart", bottom: "BlockEnd" };
const PHYSICAL = new Map<string, string>();
for (const base of ["margin", "padding"])
  for (const side of ["Left", "Right", "Top", "Bottom"]) {
    const key = side.toLowerCase();
    PHYSICAL.set(`${base}${side}`, `${base}${LOGICAL[key] ?? BLOCK[key]}`);
  }
for (const side of ["Left", "Right", "Top", "Bottom"])
  for (const suffix of ["", "Width", "Color", "Style"]) {
    const key = side.toLowerCase();
    PHYSICAL.set(`border${side}${suffix}`, `border${LOGICAL[key] ?? BLOCK[key]}${suffix}`);
  }
PHYSICAL.set("left", "insetInlineStart");
PHYSICAL.set("right", "insetInlineEnd");

const COLOR_KEYS = new Set([
  "color",
  "background",
  "backgroundColor",
  "borderColor",
  "outlineColor",
  "fill",
  "stroke",
  "caretColor",
  "accentColor",
  "textDecorationColor",
  "border",
  "outline",
  "borderTop",
  "borderBottom",
  "borderLeft",
  "borderRight",
]);
const NAMED_COLORS =
  "red|green|blue|black|white|gray|grey|orange|yellow|purple|pink|brown|cyan|magenta|navy|teal|silver|gold|crimson|tomato";
const RAW_COLOR = new RegExp(
  `#[0-9a-f]{3,8}\\b|\\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\\(|\\b(?:${NAMED_COLORS})\\b`,
  "i",
);

function camel(key: string): string {
  return key.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

/** Split `a: 1, b: fn(x, y)` at the commas that are not inside brackets or strings. */
function splitTop(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote = "";
  let start = 0;
  for (let index = 0; index < text.length; index++) {
    const char = text[index] as string;
    if (quote) {
      if (char === "\\") index++;
      else if (char === quote) quote = "";
    } else if (char === '"' || char === "'" || char === "`") quote = char;
    else if ("({[".includes(char)) depth++;
    else if (")}]".includes(char)) depth--;
    else if (char === separator && depth === 0) {
      parts.push(text.slice(start, index));
      start = index + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((part) => part.trim()).filter((part) => part !== "");
}

function styleDeclarations(attr: JsxElement["attributes"][number]): Array<[string, string]> {
  const pairs: Array<[string, string]> = [];
  if (attr.kind === "string")
    for (const declaration of splitTop(attr.value, ";")) {
      const colon = declaration.indexOf(":");
      if (colon > 0)
        pairs.push([
          camel(declaration.slice(0, colon).trim()),
          declaration.slice(colon + 1).trim(),
        ]);
    }
  else if (attr.kind === "expression") {
    const open = attr.value.indexOf("{");
    const close = attr.value.lastIndexOf("}");
    if (open === -1 || close <= open) return pairs;
    for (const declaration of splitTop(attr.value.slice(open + 1, close), ",")) {
      const colon = declaration.indexOf(":");
      if (colon > 0)
        pairs.push([
          camel(
            declaration
              .slice(0, colon)
              .trim()
              .replace(/^["']|["']$/g, ""),
          ),
          declaration.slice(colon + 1).trim(),
        ]);
    }
  }
  return pairs;
}

const rawStyle: LintRule = {
  code: "WUI007",
  title: "A raw color or a physical-direction property in an inline style",
  check({ file }) {
    const out: LintWarning[] = [];
    for (const element of file.elements) {
      const style = attribute(element, "style");
      if (!style) continue;
      for (const [key, value] of styleDeclarations(style)) {
        const bare = value.replace(/^["'`]|["'`]$/g, "");
        const logical = PHYSICAL.get(key);
        if (logical)
          out.push({
            code: "WUI007",
            line: style.line,
            message: `Inline style "${key}" is physical: it does not flip in right-to-left layouts.`,
            suggestion: `Use ${logical}, with a spacing token: var(--wui-spacing-2).`,
          });
        else if (
          (key === "textAlign" && /^(left|right)$/.test(bare)) ||
          (key === "float" && /^(left|right)$/.test(bare))
        )
          out.push({
            code: "WUI007",
            line: style.line,
            message: `Inline style ${key}: "${bare}" is physical: it does not flip in right-to-left layouts.`,
            suggestion:
              key === "textAlign"
                ? `Use ${key}: "${bare === "left" ? "start" : "end"}".`
                : `Use ${key}: "inline-${bare === "left" ? "start" : "end"}".`,
          });
        if (COLOR_KEYS.has(key) && RAW_COLOR.test(bare) && !bare.includes("var("))
          out.push({
            code: "WUI007",
            line: style.line,
            message: `Inline style "${key}" has a raw color (${bare}): it ignores the theme and dark mode.`,
            suggestion:
              "Use a token: var(--wui-color-foreground), var(--wui-color-background), var(--wui-color-border) or var(--wui-color-primary).",
          });
      }
    }
    return out;
  },
};

// ---------------------------------------------------------------------------------------------
// WUI008 / WUI009  the rules WeiUI had before the specification (line based)
// ---------------------------------------------------------------------------------------------
const TAILWIND_PATTERNS: RegExp[] = [
  /\binline-flex\b/,
  /\bitems-(center|start|end|baseline|stretch)\b/,
  /\bjustify-(center|start|end|between|around|evenly)\b/,
  /\bh-(\d+|\[\w)/,
  /\bw-(\d+|\[\w|full|screen)/,
  /\bpx-\d+/,
  /\bpy-\d+/,
  /\bpt-\d+/,
  /\bpr-\d+/,
  /\bpb-\d+/,
  /\bpl-\d+/,
  /\bmx-\d+/,
  /\bmy-\d+/,
  /\bgap-\d+/,
  /\bbg-\[var\(/,
  /\btext-(sm|base|lg|xl|\d+xl)\b/,
  /\brounded-\[/,
  /\brounded-(sm|md|lg|xl|full)\b/,
];

const tailwindLeak: LintRule = {
  code: "WUI008",
  title: "Tailwind utility classes in className",
  check({ lines }) {
    const out: LintWarning[] = [];
    lines.forEach((line, index) => {
      if (/className\s*=/.test(line) && TAILWIND_PATTERNS.some((re) => re.test(line)))
        out.push({
          code: "WUI008",
          line: index + 1,
          message:
            "Tailwind utility classes in consumer code. Use wui-* classes or component variants.",
          suggestion:
            "Replace className utilities with component props (e.g. `size`, `variant`, `fullWidth`).",
        });
    });
    return out;
  },
};

const heavyImport: LintRule = {
  code: "WUI009",
  title: `A heavy component imported from the main ${runtimeModule("react")} barrel`,
  check({ lines }) {
    const out: LintWarning[] = [];
    lines.forEach((line, index) => {
      const match = line.match(/import\s*\{([^}]+)\}\s*from\s*["']([^"']+)["']/);
      if (!match || unitOf(match[2] ?? "") !== "react") return;
      for (const item of (match[1] ?? "").split(",")) {
        const name =
          item
            .trim()
            .split(/\s+as\s+/)[0]
            ?.trim() ?? "";
        const subpath = IMPORT_SUBPATHS[name];
        if (subpath) {
          out.push({
            code: "WUI009",
            line: index + 1,
            message: `Heavy component "${name}" must be imported from its subpath.`,
            suggestion: `import { ${name} } from "${subpath}";`,
          });
          return;
        }
      }
    });
    return out;
  },
};

/** Every rule, in code order. */
export const LINT_RULES: readonly LintRule[] = [
  unknownComponent,
  unknownProp,
  partOutsideParent,
  iconOnlyWithoutName,
  overlayWithoutTitle,
  controlledWithoutHandler,
  rawStyle,
  tailwindLeak,
  heavyImport,
];

/**
 * Check a TSX/JSX snippet against every rule. An empty array means "no issues found". With no
 * `context` the rules use what Core knows; the registry's React props and exports make
 * WUI001/WUI002/WUI006 reach the props and parts Core's specification does not list.
 */
export function lintCode(code: string, context: LintContext = {}): LintWarning[] {
  const file = readJsx(code);
  const input: RuleInput = {
    code,
    lines: code.split(/\r?\n/),
    file,
    context,
    resolve: makeResolver(file.imports),
    knownTags: buildKnownTags(context.exports),
  };
  const warnings = LINT_RULES.flatMap((rule) => rule.check(input));
  return warnings.sort((a, b) => a.line - b.line || a.code.localeCompare(b.code));
}
