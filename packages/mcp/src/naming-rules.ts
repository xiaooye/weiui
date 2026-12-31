import { LONG_TOAST_LENGTH } from "@weiui/core/dom";
import { getComponentMetadata } from "@weiui/core/registry";
import { specsOfComponent } from "@weiui/core/spec";
import { partTag } from "./component-names.js";
import { attribute, descendants, type JsxElement } from "./jsx.js";
import { type LintRule, type RuleInput, warning } from "./rules.js";

type Name = string | undefined;
const unknown = undefined;

function literal(value: string): Name {
  const text = value.trim();
  if (/^(['"])[^\\]*\1$/.test(text)) return text.slice(1, -1);
  if (["null", "undefined", "false"].includes(text)) return "";
  return unknown;
}

function attr(element: JsxElement, key: string): Name {
  const found = attribute(element, key);
  if (!found) return "";
  return found.kind === "expression" ? literal(found.value) : found.value.trim();
}

function join(values: Name[]): Name {
  return values.includes(unknown) ? unknown : values.filter(Boolean).join(" ").trim();
}

function iconLike(element: JsxElement, input: RuleInput): boolean {
  return (
    /Icon$|^Icon|^svg$/.test(element.tag) ||
    input.file.imports.some(
      (item) =>
        item.local === element.tag &&
        /(?:^|\/)icons(?:\/|$)|^(?:lucide-react|react-icons|@heroicons\/|@radix-ui\/react-icons)/.test(
          item.source,
        ),
    )
  );
}

/** Text known from the source. Unknown content cannot prove a missing name or a mismatch. */
function content(element: JsxElement, input: RuleInput, visible?: readonly string[]): Name {
  if (attr(element, "aria-hidden") === "true") return "";
  if (attr(element, "aria-hidden") === unknown || element.hasSpread) return unknown;
  const values = element.children.map((child): Name => {
    if (child.kind === "text") return child.text.trim();
    if (child.kind === "expression") return literal(child.text);
    const node = child.element;
    if (attr(node, "aria-hidden") === "true") return "";
    if (visible?.length) {
      const id = attr(node, "id");
      if (id === unknown) return unknown;
      if (id && visible.includes(id)) return "";
    }
    if (attr(node, "aria-hidden") === unknown || node.hasSpread) return unknown;
    if (
      visible &&
      (node.tag === "VisuallyHidden" ||
        iconLike(node, input) ||
        /(?:^|\s)(?:sr-only|visually-hidden|wui-visually-hidden)(?:$|\s)/.test(
          attr(node, "className") ?? "",
        ))
    )
      return "";
    if (node.tag === "img") return visible ? "" : attr(node, "alt");
    if (iconLike(node, input)) {
      return visible
        ? ""
        : join([
            attr(node, "aria-label"),
            ...node.children.map((c) =>
              c.kind === "element" && c.element.tag === "title" ? content(c.element, input) : "",
            ),
          ]);
    }
    if (!visible && attribute(node, "aria-label")) return attr(node, "aria-label");
    if (/^[A-Z]/.test(node.tag) && node.tag !== "VisuallyHidden" && !node.children.length)
      return unknown;
    return content(node, input, visible);
  });
  return join(values);
}

function references(element: JsxElement, input: RuleInput): Name {
  const ids = attr(element, "aria-labelledby");
  if (ids === unknown) return unknown;
  return join(
    ids
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => {
        const target = input.file.elements.find((node) => attr(node, "id") === id);
        if (!target) {
          return input.file.elements.some((node) => node.hasSpread || attr(node, "id") === unknown)
            ? unknown
            : "";
        }
        if (target.hasSpread) return unknown;
        const label = attr(target, "aria-label");
        return label === "" ? content(target, input) : label;
      }),
  );
}

interface Named {
  value: Name;
  source: JsxElement;
  attribute: string;
}

function explicit(element: JsxElement, input: RuleInput): Named | undefined {
  if (element.hasSpread) return { value: unknown, source: element, attribute: "spread" };
  for (const key of ["aria-labelledby", "aria-label"]) {
    if (!attribute(element, key)) continue;
    const value = key === "aria-labelledby" ? references(element, input) : attr(element, key);
    if (value !== "") return { value, source: element, attribute: key };
  }
  return undefined;
}

function rootOf(element: JsxElement, input: RuleInput, component: string): JsxElement | undefined {
  for (let parent = element.parent; parent; parent = parent.parent) {
    const resolved = input.resolve(parent.tag);
    if (resolved?.component === component && resolved.part === "root") return parent;
  }
  return undefined;
}

function fieldLabel(element: JsxElement, input: RuleInput): Name {
  for (let parent = element.parent; parent; parent = parent.parent) {
    if (parent.tag === "label" && !attribute(parent, "for") && !attribute(parent, "htmlFor"))
      return content(parent, input);
    const resolved = input.resolve(parent.tag);
    if (resolved?.component === "Field" && resolved.part === "root") {
      if (parent.hasSpread) return unknown;
      const label = descendants(parent).find(
        (node) =>
          canonical(node, input) === "FieldLabel" && rootOf(node, input, "Field") === parent,
      );
      if (label) return content(label, input);
    }
  }
  const id = attr(element, "id");
  if (id === unknown) return unknown;
  if (id) {
    const label = input.file.elements.find(
      (node) => node.tag === "label" && (attr(node, "for") === id || attr(node, "htmlFor") === id),
    );
    if (label) return content(label, input);
  }
  return "";
}

const forms: Readonly<Record<string, string>> = {
  Input: "textbox",
  Textarea: "textbox",
  SearchInput: "searchbox",
  InputOTP: "group",
  Checkbox: "checkbox",
  Switch: "switch",
  SelectTrigger: "combobox",
  ComboboxInput: "combobox",
  AutoComplete: "combobox",
  MultiSelect: "combobox",
  DatePicker: "combobox",
  InputNumber: "spinbutton",
  Slider: "slider",
  FileUpload: "button",
  PromptInputTextarea: "textbox",
};

const inheritedParts = new Set(["SelectTrigger", "ComboboxInput", "TabsList"]);

function canonical(element: JsxElement, input: RuleInput): string {
  const resolved = input.resolve(element.tag);
  return resolved?.part ? partTag(resolved.component, resolved.part) : element.tag;
}

function nameOnControl(element: JsxElement, input: RuleInput): Named | undefined {
  const own = explicit(element, input);
  if (own) return own;
  const resolved = input.resolve(element.tag);
  const key = canonical(element, input);
  if (resolved && inheritedParts.has(key)) {
    const root = rootOf(element, input, resolved.component);
    if (root) return explicit(root, input);
  }
  if (
    [
      "SpeedDialAction",
      "Checkbox",
      "Switch",
      "AutoComplete",
      "MultiSelect",
      "DatePicker",
      "FileUpload",
      "Slider",
    ].includes(key)
  ) {
    const value = attr(element, "label");
    if (value !== "") return { value, attribute: "label", source: element };
  }
  return undefined;
}

function roles(element: JsxElement, input: RuleInput): readonly string[] {
  if (attribute(element, "role")) {
    const role = attr(element, "role");
    return role ? [role] : [];
  }
  const resolved = input.resolve(element.tag);
  if (resolved?.part) {
    const component = getComponentMetadata(resolved.component)?.component;
    if (component) {
      const roles = specsOfComponent(component).flatMap((spec) =>
        spec.parts.filter((part) => part.name === resolved.part).flatMap((part) => part.roles),
      );
      if (roles.length) return roles;
    }
  }
  if (
    [
      "button",
      "Button",
      "IconButton",
      "DialogTrigger",
      "DialogClose",
      "DrawerClose",
      "PopoverClose",
      "DrawerTrigger",
      "PopoverTrigger",
      "MenuTrigger",
      "AccordionTrigger",
      "SidebarTrigger",
      "PromptTrigger",
      "ReasoningTrigger",
      "ToolCallTrigger",
    ].includes(canonical(element, input))
  )
    return ["button"];
  if (element.tag === "a" && attribute(element, "href")) return ["link"];
  return [];
}

const contentRoles = new Set([
  "button",
  "link",
  "tab",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "option",
  "treeitem",
]);
export function focusable(element: JsxElement, input: RuleInput, hasTabIndex: boolean): boolean {
  const tag = element.sourceTag ?? element.tag;
  const disabled = attribute(element, "disabled");
  if (
    (disabled && !(disabled.kind === "expression" && disabled.value.trim() === "false")) ||
    attr(element, "type") === "hidden" ||
    attribute(element, "hidden")
  )
    return false;
  return (
    hasTabIndex ||
    /^(button|input|select|textarea|summary)$/.test(tag) ||
    (tag === "a" && !!attribute(element, "href")) ||
    (!!attribute(element, "contenteditable") && attr(element, "contenteditable") !== "false") ||
    !!forms[canonical(element, input)] ||
    roles(element, input).some(
      (role) =>
        contentRoles.has(role) ||
        /^(checkbox|radio|slider|switch|spinbutton|textbox|combobox|searchbox)$/.test(role),
    )
  );
}

const defaultNames = new Set([
  "DialogClose",
  "DrawerClose",
  "PopoverClose",
  "DatePickerClear",
  "InputClear",
  "InputReveal",
  "FileUploadRemove",
  "InputNumberIncrement",
  "InputNumberDecrement",
]);

export const iconOnlyWithoutName = {
  code: "WUI004" as const,
  check(input) {
    return input.file.elements.flatMap((element) => {
      const key = canonical(element, input);
      if (
        forms[key] ||
        (defaultNames.has(key) && (!key.endsWith("Close") || !element.children.length)) ||
        attr(element, "asChild") === "true" ||
        attribute(element, "asChild")?.kind === "none"
      )
        return [];
      const role = roles(element, input).find((each) => contentRoles.has(each));
      if (!role) return [];
      const name = nameOnControl(element, input);
      if (name || attr(element, "title") !== "" || content(element, input) !== "") return [];
      // A close button loses its built-in name when its slot is replaced.
      // A custom component in that slot can provide its own text or an SVG title.
      if (
        defaultNames.has(key) &&
        element.children.some(
          (child) =>
            child.kind === "element" &&
            /^[A-Z]/.test(child.element.tag) &&
            attr(child.element, "aria-hidden") !== "true",
        )
      ) {
        input.file.limitations ??= [];
        input.file.limitations.push({
          line: element.line,
          message: `Verify <${element.tag}> name with custom content.`,
        });
        return [];
      }
      const icons = descendants(element).some((child) => iconLike(child, input));
      if ((role === "button" || role === "link") && !icons && !attribute(element, "iconOnly"))
        return [];
      return [
        warning(
          "WUI004",
          element.line,
          `<${element.tag}> (${role}) has no accessible name. Provide aria-label or text.`,
          "Use visible text, aria-label or aria-labelledby.",
        ),
      ];
    });
  },
} satisfies Omit<LintRule, "title">;

export const overlayWithoutTitle = {
  code: "WUI005" as const,
  check(input) {
    return input.file.elements.flatMap((element) => {
      const key = canonical(element, input);
      // CommandPalette and DatePickerContent supply localized names. Whitespace is
      // truthy to CommandPalette's fallback but is not an accessible name.
      const palette = key === "CommandPalette";
      if (
        key === "DatePickerContent" ||
        (palette && !/^\s+$/.test(attribute(element, "label")?.value ?? ""))
      )
        return [];
      if (
        key === "Confirmation" &&
        (attr(element, "presentation") !== "dialog" ||
          attr(element, "title") !== "" ||
          attr(element, "confirmationTitle") !== "" ||
          (attribute(element, "status") && attr(element, "status") !== "pending"))
      )
        return [];
      const role = roles(element, input).find((each) => ["dialog", "alertdialog"].includes(each));
      const overlay = ["DialogContent", "DrawerContent", "PopoverContent"].includes(key);
      if (!(role || (overlay && !attribute(element, "role")) || key === "Confirmation" || palette))
        return [];
      if (explicit(element, input)) return [];
      // A drawer names itself by the `title` of its content, which it shows at its top.
      if (key === "DrawerContent" && attribute(element, "title") && attr(element, "title") !== "")
        return [];
      const resolved = input.resolve(element.tag);
      if (resolved && ["Dialog", "Drawer"].includes(resolved.component)) {
        // A nested overlay owns its own title.
        const nodes = descendants(element, (node) =>
          /^(Dialog|Drawer)(Content)?$/.test(canonical(node, input)),
        );
        const titleTag = `${resolved.component}Title`;
        const title = nodes.find((node) => canonical(node, input) === titleTag);
        if (title && content(title, input) !== "") return [];
        const { syntax, limitations } = input.file;
        if (!title && resolved.part === "content" && syntax === "jsx" && limitations) {
          const child = nodes.find(
            (node) =>
              /^[A-Z]/.test(node.tag) &&
              !input.knownTags.has(node.tag) &&
              !input.resolve(node.tag) &&
              !iconLike(node, input) &&
              attr(node, "aria-hidden") !== "true" &&
              !["Fragment", "Suspense", "StrictMode"].includes(node.tag),
          );
          if (child) {
            limitations.push({
              line: element.line,
              message: `Verify <${element.tag}> name. Does <${child.tag}> (line ${child.line}) render ${titleTag}?`,
            });
            return [];
          }
        }
      }
      return [
        warning(
          "WUI005",
          element.line,
          `<${element.tag}> (${role ?? "dialog"}) has no accessible name.`,
          key === "DialogContent"
            ? "Include a DialogTitle or supply aria-label or aria-labelledby."
            : "Use a title part, aria-label or aria-labelledby.",
        ),
      ];
    });
  },
} satisfies Omit<LintRule, "title">;

export const formWithoutLabel = {
  code: "WUI010" as const,
  check(input) {
    return input.file.elements.flatMap((element) => {
      const key = canonical(element, input);
      const role = forms[key];
      if (!role) return [];
      if (key === "PromptInputTextarea") {
        const owner = rootOf(element, input, "PromptInput");
        if (!owner || !attribute(owner, "label") || attr(owner, "label") !== "") return [];
      }
      if (
        input.file.syntax === "html" &&
        ["Input", "SearchInput", "Textarea", "Switch", "Checkbox"].includes(key)
      ) {
        const control = descendants(element).find((node) =>
          ["input", "textarea"].includes(node.tag),
        );
        if (control && (explicit(control, input) || fieldLabel(control, input) !== "")) return [];
      }
      if (
        ["Slider", "InputNumber", "FileUpload", "InputOTP"].includes(key) &&
        !attribute(element, "aria-labelledby")
      )
        return [];
      if (key === "DatePicker" && attr(element, "variant") !== "input") return [];
      if (nameOnControl(element, input) || fieldLabel(element, input) !== "") return [];
      if (["Checkbox", "Switch"].includes(key) && content(element, input) !== "") return [];
      if (["SelectTrigger", "ComboboxInput"].includes(key)) {
        const resolved = input.resolve(element.tag);
        const root = resolved && rootOf(element, input, resolved.component);
        if (root && fieldLabel(root, input) !== "") return [];
      }
      return [
        warning(
          "WUI010",
          element.line,
          `<${element.tag}> (${role}) has no accessible name.`,
          "Use a Field, label, aria-label or aria-labelledby.",
        ),
      ];
    });
  },
} satisfies Omit<LintRule, "title">;

export const imageAlternative = {
  code: "WUI012" as const,
  check(input) {
    return input.file.elements.flatMap((element) => {
      const tag = canonical(element, input);
      if (!["img", "Avatar", "AvatarImage"].includes(tag) || element.hasSpread) return [];
      if (tag === "Avatar" && !attribute(element, "src")) return [];
      const role = attr(element, "role");
      if (
        role === undefined ||
        ["presentation", "none"].includes(role) ||
        ["true", undefined].includes(attr(element, "aria-hidden"))
      )
        return [];
      const alt =
        attribute(element, "alt") ??
        (tag === "AvatarImage" ? attribute(element, "data-alt") : undefined);
      // An explicit empty alternative carries intent. An automatic fallback does not.
      if (
        alt &&
        alt.kind !== "none" &&
        (alt.value === "" ||
          (alt.kind === "expression" && /^(['"])\1$/.test(alt.value.trim())) ||
          attr(element, alt.name) !== "")
      )
        return [];
      if (tag !== "Avatar" && explicit(element, input)) return [];
      if (!alt && tag === "Avatar" && attr(element, "name") !== "") return [];
      return [
        warning(
          "WUI012",
          alt?.line ?? element.line,
          `<${element.tag}> has an image without a text alternative.`,
          'Use alt text, or alt="" for decoration.',
        ),
      ];
    });
  },
} satisfies Omit<LintRule, "title">;
export const toastTiming = {
  code: "WUI013" as const,
  check(input) {
    return input.file.elements.flatMap((element) => {
      if (canonical(element, input) !== "Toast" || element.hasSpread) return [];
      const time = attribute(element, "duration");
      // The standalone Toast is persistent unless the caller supplies a positive duration.
      if (!time || !/^\d+(?:\.\d+)?$/.test(time.value.trim())) return [];
      const duration = Number(time.value);
      if (!duration || !Number.isFinite(duration)) return [];
      const action = attribute(element, "actionLabel");
      const hasAction =
        action !== undefined &&
        (action.kind === "string" ||
          (action.kind === "expression" && /^(['"])[^\\]*\1$/.test(action.value.trim())));
      const words = [
        attr(element, "title") || attr(element, "toastTitle"),
        attr(element, "description"),
      ]
        .filter(Boolean)
        .join(" ")
        .trim()
        .replace(/\s+/g, " ");
      if (!hasAction && [...words].length < LONG_TOAST_LENGTH) return [];
      return [
        warning(
          "WUI013",
          time.line,
          `<${element.tag}> disappears after ${duration} ms with ${hasAction ? "an action" : "long content"}.`,
          "Set duration to 0 or keep content and actions available.",
        ),
      ];
    });
  },
} satisfies Omit<LintRule, "title">;
const normalized = (text: string): string => text.toLowerCase().replace(/\s+/g, " ").trim();

export const visibleNameMismatch = {
  code: "WUI011" as const,
  check(input) {
    return input.file.elements.flatMap((element) => {
      const key = canonical(element, input);
      const role = roles(element, input).find((each) => contentRoles.has(each));
      if (key === "SelectTrigger" || (!role && !["Checkbox", "Switch"].includes(key))) return [];
      const own = nameOnControl(element, input);
      const field = forms[key] ? fieldLabel(element, input) : "";
      const name =
        own ??
        (field ? { value: field, source: element, attribute: "associated label" } : undefined);
      if (!name?.value) return [];
      const label = ["Checkbox", "Switch"].includes(key) ? attr(element, "label") : "";
      const describedBy = attr(element, "aria-describedby");
      if (describedBy === unknown) return [];
      const visible = label === "" ? content(element, input, describedBy.split(/\s+/)) : label;
      if (!visible || normalized(name.value).includes(normalized(visible))) return [];
      return [
        warning(
          "WUI011",
          element.line,
          `<${element.tag}> shows "${visible}" but its accessible name "${name.value}" from <${name.source.tag}> ${name.attribute} omits that text.`,
          "Include visible text in the accessible name.",
        ),
      ];
    });
  },
} satisfies Omit<LintRule, "title">;
