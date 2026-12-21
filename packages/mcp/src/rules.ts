import { partIdentity } from "@weiui/core";
import { getComponentMetadata } from "@weiui/core/registry";
import { type PartLocation, partPlacement, specsOfComponent } from "@weiui/core/spec";
import { componentNames, IMPORT_SUBPATHS, nearest, partTag, pascal } from "./component-facts.js";
import { attribute, camel, type JsxElement, type JsxFile, type JsxImport, readJsx } from "./jsx.js";
import {
  focusable,
  formWithoutLabel,
  iconOnlyWithoutName,
  imageAlternative,
  overlayWithoutTitle,
  toastTiming,
  visibleNameMismatch,
} from "./naming-rules.js";
import { packageName, runtimeModule } from "./package-name.js";
import { partNamesFor, publicOptions } from "./spec-index.js";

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
export function warning(
  code: string,
  line: number,
  message: string,
  suggestion: string,
): LintWarning {
  return { code, line, message, suggestion };
}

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

const listParts = (component: string) =>
  partNamesFor(component)
    .filter((part) => part !== "root")
    .map((part) => partTag(component, part))
    .join(", ");

/** The tags WeiUI components and their parts can be written as. */
function buildKnownTags(extra: readonly string[] = []): Set<string> {
  const tags = new Set<string>(extra);
  for (const name of registryNames()) {
    tags.add(name);
    for (const part of partNamesFor(name)) tags.add(partTag(name, part));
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
      const part = partNamesFor(candidate).find((item) => pascal(item) === rest);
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
  const owner = getComponentMetadata(component)?.component;
  const valid = new Set<string>(
    owner ? publicOptions(component, specsOfComponent(owner)).map((option) => option.name) : [],
  );
  for (const name of context.props?.(component) ?? []) valid.add(name);
  return valid;
}

// ---------------------------------------------------------------------------------------------
// WUI001  unknown component or part
// ---------------------------------------------------------------------------------------------
const unknownComponent = {
  code: "WUI001" as const,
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
        const wanted = partNamesFor(base).find((part) => pascal(part) === pascal(member));
        out.push(
          warning(
            "WUI001",
            element.line,
            `<${tag}> does not exist: WeiUI parts are separate exports of ${base}.`,
            wanted
              ? `Write <${partTag(base, wanted)}> and import it from "${runtimeModule("react")}".`
              : `Parts of ${base}: ${listParts(base)}.`,
          ),
        );
        continue;
      }
      if (resolve(tag) || knownTags.has(tag) || context.exports?.includes(tag)) continue;
      if (declared(tag)) continue;
      const alias = weiui ? COMMON_ALIASES[tag] : undefined;
      const names = new Set([...knownTags, ...(context.exports ?? [])]);
      const close = alias ?? nearest(tag, names);
      if (!close) continue;
      const owner = unknownPartOf(tag);
      out.push(
        warning(
          "WUI001",
          element.line,
          owner ? `<${tag}> is not a part of ${owner}.` : `<${tag}> is not a WeiUI component.`,
          `Did you mean <${close}>?${owner ? ` Parts of ${owner}: ${listParts(owner)}.` : ""}`,
        ),
      );
    }
    return out;
  },
} satisfies Omit<LintRule, "title">;

// ---------------------------------------------------------------------------------------------
// WUI002  a prop the component does not have
// ---------------------------------------------------------------------------------------------
const unknownProp = {
  code: "WUI002" as const,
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
        out.push(
          warning(
            "WUI002",
            attr.line,
            `<${resolved.component}> has no prop "${attr.name}".`,
            `Did you mean "${close}"?`,
          ),
        );
      }
    }
    return out;
  },
} satisfies Omit<LintRule, "title">;

// ---------------------------------------------------------------------------------------------
// WUI003  an invalid part position or conflicting part identity
// ---------------------------------------------------------------------------------------------

function staticValue(element: JsxElement, syntax: JsxFile["syntax"]): string | undefined {
  if (element.hasSpread) return undefined;
  const value = attribute(element, syntax === "html" ? "data-value" : "value");
  if (value?.kind === "string") return value.value;
  const expression = value?.value.trim();
  if (value?.kind === "expression" && expression && /^(?:"[^"\\]*"|'[^'\\]*')$/.test(expression))
    return expression.slice(1, -1);
  return undefined;
}

/**
 * The JSX reader gathers elements inside child expressions too, without retaining their branch
 * relationships. An attribute expression's elements are not children at all. In either case
 * there is insufficient information to claim two such positions are occupied simultaneously.
 */
function staticChild(parent: JsxElement, child: JsxElement): boolean {
  return (
    parent.children.some((entry) => entry.kind === "element" && entry.element === child) &&
    !parent.children.some((entry) => entry.kind === "expression" && /<[A-Za-z_$>]/.test(entry.text))
  );
}

const invalidPartStructure = {
  code: "WUI003" as const,
  check({ file, context, resolve }) {
    const out: LintWarning[] = [];
    const occupied = new Map<JsxElement, Set<string>>();
    // Vue and Svelte readers flatten their template control-flow branches. Until their
    // representation records those branches, a duplicate in one cannot prove coexistence.
    const dynamicStructure = file.limitations?.some(({ message }) =>
      /Dynamic|branch structure|Loop body|Snippet structure/.test(message),
    );
    for (const element of file.elements) {
      const resolved = resolve(element.tag);
      if (!resolved?.part || resolved.part === "root") continue;
      const chain: PartLocation[] = [];
      const nodes: JsxElement[] = [];
      let simultaneous = !dynamicStructure;
      for (let child = element, up = element.parent; up; child = up, up = up.parent) {
        if (!staticChild(up, child)) simultaneous = false;
        const found = resolve(up.tag);
        if (!found) {
          if (/^[A-Z$]|[.-]/.test(up.tag) || up.tag === "slot") break;
          continue;
        }
        const wrapped =
          context.childrenIn?.(up.tag) ??
          context.childrenIn?.(partTag(found.component, found.part ?? "root"));
        chain.push({
          ...found,
          wraps: wrapped?.map(resolve).filter((tag): tag is ResolvedTag => !!tag),
        });
        nodes.push(up);
      }
      const placement = partPlacement(resolved, chain);
      if (!placement) continue;
      const owner = nodes[placement.owner];
      if (!owner) continue;
      const { parent } = placement;
      if (!placement.valid) {
        out.push(
          warning(
            "WUI003",
            element.line,
            `<${element.tag}> belongs inside <${partTag(resolved.component, parent)}>.`,
            `Wrap it in <${partTag(resolved.component, parent)}> within its own root.`,
          ),
        );
        continue;
      }

      if (!simultaneous) continue;
      const identity = partIdentity(
        resolved.component,
        resolved.part,
        staticValue(element, file.syntax),
      );
      if (identity === undefined) continue;
      // One controller owns the IDs, even across optional wrappers.
      let identities = occupied.get(owner);
      if (!identities) {
        identities = new Set();
        occupied.set(owner, identities);
      }
      if (identities.has(identity))
        out.push(
          warning(
            "WUI003",
            element.line,
            `<${element.tag}> is repeated in <${partTag(resolved.component, parent)}>.`,
            partIdentity(resolved.component, resolved.part) === undefined
              ? "Give these parts distinct values."
              : "Keep only one such part in this component.",
          ),
        );
      identities.add(identity);
    }
    return out;
  },
} satisfies Omit<LintRule, "title">;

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

const controlledWithoutHandler = {
  code: "WUI006" as const,
  check({ file, context, resolve }) {
    const out: LintWarning[] = [];
    for (const element of file.elements) {
      const resolved = resolve(element.tag);
      if (resolved?.part !== "root" || element.hasSpread) continue;
      const valid = validProps(resolved.component, context);
      const present = new Set(element.attributes.map((a) => a.name));
      // Elements model attributes initialize state. The live owner writes a JS property.
      if (file.syntax === "html") continue;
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
        out.push(
          warning(
            "WUI006",
            attr.line,
            `Controlled <${resolved.component} ${attr.name}> needs ${handler}.`,
            valid.has(initial)
              ? `Add ${handler}, or use ${initial} for a value the component keeps itself.`
              : `Add ${handler}.`,
          ),
        );
      }
    }
    return out;
  },
} satisfies Omit<LintRule, "title">;

// ---------------------------------------------------------------------------------------------
// WUI007  raw color or physical-direction property in an inline style
// ---------------------------------------------------------------------------------------------
const PHYSICAL = new Map<string, string>([
  ["left", "insetInlineStart"],
  ["right", "insetInlineEnd"],
]);
for (const [side, logical] of [
  ["Left", "InlineStart"],
  ["Right", "InlineEnd"],
  ["Top", "BlockStart"],
  ["Bottom", "BlockEnd"],
]) {
  for (const base of ["margin", "padding"]) PHYSICAL.set(`${base}${side}`, `${base}${logical}`);
  for (const suffix of ["", "Width", "Color", "Style"])
    PHYSICAL.set(`border${side}${suffix}`, `border${logical}${suffix}`);
}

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

function styleDeclarations(
  attr: JsxElement["attributes"][number],
): Array<[string, string, number]> {
  const text = attr.value.trim();
  const object = attr.kind === "expression" && text.startsWith("{") && text.endsWith("}");
  const quoted = attr.kind === "expression" && /^(['"])[^\\]*\1$/.test(text);
  if (attr.kind !== "string" && !object && !quoted) return [];
  return splitTop(object || quoted ? text.slice(1, -1) : text, object ? "," : ";").flatMap(
    (declaration) => {
      const colon = declaration.indexOf(":");
      return colon > 0
        ? [
            [
              camel(
                declaration
                  .slice(0, colon)
                  .trim()
                  .replace(/^['"]|['"]$/g, ""),
              ),
              declaration.slice(colon + 1).trim(),
              attr.value.slice(0, attr.value.indexOf(declaration)).split("\n").length - 1,
            ],
          ]
        : [];
    },
  );
}

const focusIndicator = {
  code: "WUI014" as const,
  check(input) {
    const out: LintWarning[] = [];
    const rules = [...input.code.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].flatMap((block) =>
      [...(block[1] ?? "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((rule) => ({
        selectors: (rule[1] ?? "").trim().split(/\s*,\s*/),
        style: {
          kind: "string" as const,
          name: "style",
          value: rule[2] ?? "",
          line: input.code
            .slice(
              0,
              block.index + block[0].indexOf(">") + 1 + rule.index + rule[0].indexOf("{") + 1,
            )
            .split("\n").length,
        },
      })),
    );
    for (const el of input.file.elements) {
      const tab = attribute(el, "tabIndex") ?? attribute(el, "tabindex");
      const value = tab?.value.trim().replace(/^['"]|['"]$/g, "") ?? "";
      if (tab && /^\+?\d+$/.test(value) && Number(value) > 0)
        out.push(
          warning(
            "WUI014",
            tab.line,
            `<${el.tag}>: positive tabindex.`,
            "Use tabindex 0 and DOM order.",
          ),
        );
      if (!focusable(el, input, tab !== undefined) || el.hasSpread) continue;
      const selectors = new Set([
        el.sourceTag ?? el.tag,
        `#${attribute(el, "id")?.value}`,
        ...(attribute(el, "className")?.value ?? "").split(/\s+/).map((name) => `.${name}`),
      ]);
      const styles = [
        ...rules
          .filter((rule) =>
            rule.selectors.some((selector) =>
              selectors.has(selector.replace(/:focus(?:-visible)?$/, "")),
            ),
          )
          .map((rule) => rule.style),
        ...el.attributes.filter((a) => a.name === "style"),
      ];
      let removed: number | undefined;
      let replacement = false;
      for (const style of styles)
        for (const [key, raw, offset] of styleDeclarations(style)) {
          const v = raw
            .replace(/^['"]|['"]$/g, "")
            .replace(/\s*!important$/, "")
            .trim();
          if (
            /^outline(?:Style|Width|Color)?$/.test(key) &&
            /(?:^|\s)(?:none|hidden|transparent|0(?:px|em|rem)?)(?:\s|$)/i.test(v)
          )
            removed = style.line + offset;
          else if (
            /^(?:boxShadow|border)$/.test(key) &&
            /[1-9]\d*(?:px|em|rem)\b/.test(v) &&
            !/\b(?:none|hidden|transparent)\b/.test(v)
          )
            replacement = true;
          else if (key === "outline" && /[1-9]\d*(?:px|em|rem)\b/.test(v)) removed = undefined;
        }
      if (removed !== undefined && !replacement)
        out.push(
          warning(
            "WUI014",
            removed,
            `<${el.tag}> removes focus outline without an alternative.`,
            "Keep the outline or style :focus-visible.",
          ),
        );
    }
    return out;
  },
} satisfies Omit<LintRule, "title">;

const rawStyle = {
  code: "WUI007" as const,
  check({ file }) {
    const out: LintWarning[] = [];
    for (const element of file.elements) {
      for (const style of element.attributes.filter((a) => a.name === "style")) {
        for (const [key, value] of styleDeclarations(style)) {
          const bare = value.replace(/^["'`]|["'`]$/g, "");
          const logical = PHYSICAL.get(key);
          if (logical)
            out.push(
              warning(
                "WUI007",
                style.line,
                `Inline style "${key}" is physical and does not flip in RTL.`,
                `Use ${logical} and var(--wui-spacing-2).`,
              ),
            );
          else if (
            (key === "textAlign" && /^(left|right)$/.test(bare)) ||
            (key === "float" && /^(left|right)$/.test(bare))
          )
            out.push(
              warning(
                "WUI007",
                style.line,
                `Inline style ${key}: "${bare}" is physical and does not flip in RTL.`,
                `Use ${key}: "${key === "textAlign" ? "" : "inline-"}${bare === "left" ? "start" : "end"}".`,
              ),
            );
          if (COLOR_KEYS.has(key) && RAW_COLOR.test(bare) && !bare.includes("var("))
            out.push(
              warning(
                "WUI007",
                style.line,
                `Inline style "${key}" has raw color (${bare}): ignores theme.`,
                "Use var(--wui-color-foreground).",
              ),
            );
        }
      }
    }
    return out;
  },
} satisfies Omit<LintRule, "title">;

// ---------------------------------------------------------------------------------------------
// WUI008 / WUI009
// ---------------------------------------------------------------------------------------------
const TAILWIND =
  /\b(?:inline-flex\b|items-(?:center|start|end|baseline|stretch)\b|justify-(?:center|start|end|between|around|evenly)\b|h-(?:\d+|\[\w)|w-(?:\d+|\[\w|full|screen)|p[xytrbl]-\d+|m[xy]-\d+|gap-\d+|bg-\[var\(|text-(?:sm|base|lg|xl|\d+xl)\b|rounded-(?:\[|(?:sm|md|lg|xl|full)\b))/;

const tailwindLeak = {
  code: "WUI008" as const,
  check({ file }) {
    const out: LintWarning[] = [];
    const seen = new Set<number>();
    for (const element of file.elements)
      for (const attr of element.attributes) {
        if (attr.name === "className" && !seen.has(attr.line) && TAILWIND.test(attr.value)) {
          seen.add(attr.line);
          out.push(
            warning(
              "WUI008",
              attr.line,
              "Tailwind utilities in consumer code.",
              "Use wui-* classes or component props (`size`, `variant`, `fullWidth`).",
            ),
          );
        }
      }
    return out;
  },
} satisfies Omit<LintRule, "title">;

const heavyImport = {
  code: "WUI009" as const,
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
          out.push(
            warning(
              "WUI009",
              index + 1,
              `Heavy component "${name}" must be imported from its subpath.`,
              `import { ${name} } from "${subpath}";`,
            ),
          );
          return;
        }
      }
    });
    return out;
  },
} satisfies Omit<LintRule, "title">;

/** Every rule, in code order. */
const checks = [
  unknownComponent,
  unknownProp,
  invalidPartStructure,
  iconOnlyWithoutName,
  overlayWithoutTitle,
  controlledWithoutHandler,
  rawStyle,
  tailwindLeak,
  heavyImport,
  formWithoutLabel,
  visibleNameMismatch,
  imageAlternative,
  toastTiming,
  focusIndicator,
];

// Keep the reference text out of the standalone check-usage tool. Only the
// public rule inventory and diagnostics need titles.
function documentedRules(): readonly LintRule[] {
  const titles: Record<(typeof checks)[number]["code"], string> = {
    WUI001: "A JSX tag that is no WeiUI component or part, or a slip of one's name",
    WUI002: "A prop the component does not have, with the nearest real name",
    WUI003: "A part outside its required parent or conflicting with an occupied part position",
    WUI004: "An icon-only control without an accessible name",
    WUI005: "A dialog or alert dialog without an accessible name",
    WUI006: "A controlled prop (value, open, checked…) without its on…Change handler",
    WUI007: "A raw color or a physical-direction property in an inline style",
    WUI008: "Tailwind utility classes in className",
    WUI009: `A heavy component imported from the main ${runtimeModule("react")} barrel`,
    WUI010: "A form control without an accessible name",
    WUI011: "A control's accessible name omits its visible text",
    WUI012: "An image has no alternative text or explicit decorative intent",
    WUI013: "An actionable or long toast disappears automatically",
    WUI014: "Positive tabindex or a removed focus indicator without an alternative",
  };
  return checks.map(({ code, check }) => ({ code, title: titles[code], check }));
}
export const LINT_RULES = /* @__PURE__ */ documentedRules();

/**
 * Check a TSX/JSX snippet against every rule. An empty array means "no issues found". With no
 * `context` the rules use what Core knows; the registry's React props and exports make
 * WUI001/WUI002/WUI006 reach the props and parts Core's specification does not list.
 */
export function lintCode(code: string, context: LintContext = {}): LintWarning[] {
  return lintFile(code, readJsx(code), context);
}

/** Shared rule pass over a syntax reader’s original source locations. */
export function lintFile(code: string, file: JsxFile, context: LintContext = {}): LintWarning[] {
  const input: RuleInput = {
    code,
    lines: code.split(/\r?\n/),
    file,
    context,
    resolve: makeResolver(file.imports),
    knownTags: buildKnownTags(context.exports),
  };
  const warnings = checks.flatMap((rule) => rule.check(input));
  return warnings.sort((a, b) => a.line - b.line || a.code.localeCompare(b.code));
}
