// Writes `dist/custom-elements.json`, the Custom Elements Manifest (schema 1.0.0) editors and
// agents read: each element's tag, attributes, properties and events. What an attribute means
// and defaults to comes from Core's component specification, the option it sets; the element's
// own facts (which attribute, which event) are listed below, and checked against the built
// classes, so neither side can drift without the build failing.
import { writeFileSync } from "node:fs";
import { componentSpecs } from "@weiui/core/spec";

const dist = new URL("../dist/", import.meta.url);
const classes = await import(new URL("index.js", dist).href);

const OPEN = { name: "open", type: "boolean", note: "Whether it is open." };
const OPEN_CHANGE = {
  name: "open-change",
  detail: "boolean",
  description: "Whether it is to be open, after a user asked. Cancelable: preventing it says no.",
};
const VALUE_CHANGE = {
  name: "value-change",
  detail: "string",
  description: "The value a user chose. Cancelable: preventing it keeps the value.",
};
const FORM = [
  { name: "name", type: "string", note: "The field's name in a form." },
  { name: "required", type: "boolean", note: "A value must be chosen for the form to submit." },
  { name: "disabled", type: "boolean", note: "Out of reach, and left out of the form." },
];
const LISTBOX_PARTS =
  'Parts: `data-part="content"` (the listbox) holding `data-part="item"` options, each with a `data-value` and `disabled` when it cannot be chosen.';

/**
 * Each element: its spec (Core component), attributes (`option` names the Core option it sets,
 * whose description and default the manifest takes), properties only it has, events.
 */
const elements = [
  {
    tag: "wui-accordion",
    className: "WuiAccordionElement",
    module: "accordion",
    spec: "Accordion",
    summary:
      'Headers that each show and hide a panel. Children: `<wui-accordion-item value open? disabled?>`, each holding a heading around a `data-part="trigger"` button and a `data-part="content"` panel. Without JavaScript every panel shows.',
    attributes: [
      { name: "type", option: "type", type: '"single" | "multiple"', default: '"single"' },
    ],
    properties: [{ name: "value", type: "string[]", note: "The values of the open items." }],
    events: [
      {
        name: "value-change",
        detail: "string[]",
        description: "The values of the open items a user asked for. Cancelable.",
      },
    ],
  },
  {
    tag: "wui-accordion-item",
    className: "WuiAccordionItemElement",
    module: "accordion",
    summary: "One item of `<wui-accordion>`; its `open` attribute is whether its panel shows.",
    attributes: [
      { name: "value", type: "string", note: "The item's value." },
      { name: "open", type: "boolean", note: "Whether the panel shows." },
      { name: "disabled", type: "boolean", note: "Whether the header can be used." },
    ],
    unobserved: true,
    events: [],
  },
  {
    tag: "wui-tabs",
    className: "WuiTabsElement",
    module: "tabs",
    spec: "Tabs",
    summary:
      'Tabs: a `data-part="list"` (named by its `aria-label`) of `data-part="trigger"` buttons, each showing the `data-part="content"` panel of the same `data-value`. Without JavaScript every panel shows.',
    attributes: [
      { name: "value", type: "string", note: "The selected tab's value; kept in step." },
      { name: "orientation", option: "orientation", type: '"horizontal" | "vertical"' },
      { name: "activation-mode", option: "activationMode", type: '"automatic" | "manual"' },
    ],
    events: [VALUE_CHANGE],
  },
  {
    tag: "wui-dialog",
    className: "WuiDialogElement",
    module: "dialog",
    spec: "Dialog",
    summary:
      'A modal dialog: `data-part="trigger"` opens `data-part="content"`, titled by `data-part="title"`, described by `data-part="description"`, closed by `data-part="close"`, over an optional `data-part="overlay"`. Without JavaScript the content shows in place.',
    attributes: [
      { ...OPEN, note: "Whether it is open; kept in step." },
      {
        name: "modal",
        option: "modal",
        type: "boolean",
        note: '`modal="false"` makes it non-modal.',
      },
    ],
    events: [OPEN_CHANGE],
  },
  {
    tag: "wui-popover",
    className: "WuiPopoverElement",
    module: "popover",
    spec: "Popover",
    summary:
      'Non-modal content: `data-part="trigger"` opens `data-part="content"` (named by its `aria-label`), closed by `data-part="close"`, a press outside or Escape. Without JavaScript the content shows in place.',
    attributes: [
      { ...OPEN, note: "Whether it is open; kept in step." },
      { name: "modal", option: "modal", type: "boolean" },
      { name: "sticky-on-scroll", option: "stickyOnScroll", type: "boolean" },
    ],
    events: [OPEN_CHANGE],
  },
  {
    tag: "wui-tooltip",
    className: "WuiTooltipElement",
    module: "tooltip",
    spec: "Tooltip",
    summary:
      'Text (`data-part="content"`) describing a focusable `data-part="trigger"` while hovered or focused. Without JavaScript the text shows beside the trigger.',
    attributes: [
      { ...OPEN, note: "Whether it shows; kept in step." },
      { name: "open-delay", option: "openDelay", type: "number" },
      { name: "close-delay", option: "closeDelay", type: "number" },
    ],
    events: [{ name: "open-change", detail: "boolean", description: "Whether it now shows." }],
  },
  {
    tag: "wui-menu",
    className: "WuiMenuElement",
    module: "menu",
    spec: "Menu",
    summary:
      'A menu button (`data-part="trigger"`) and its menu (`data-part="content"`) of `data-part="item"` items (`data-type="checkbox"` or `"radio"`, `data-checked`, `disabled`), `data-part="separator"` and `data-part="label"`. Without JavaScript the items show as a list.',
    attributes: [{ ...OPEN, note: "Whether the menu is open; kept in step." }],
    events: [
      { name: "open-change", detail: "boolean", description: "Whether the menu is now open." },
      {
        name: "select",
        detail: "string",
        description: "An item was chosen: its `data-value`, or its text. Dispatched on the item.",
      },
      {
        name: "checked-change",
        detail: "boolean",
        description: "A checkbox or radio item's new state. Dispatched on the item.",
      },
    ],
  },
  {
    tag: "wui-select",
    className: "WuiSelectElement",
    module: "select",
    spec: "Select",
    formAssociated: true,
    summary: `A select-only combobox: a \`data-part="trigger"\` button showing the choice in \`data-part="value"\`. ${LISTBOX_PARTS} Without JavaScript the options show as a list.`,
    attributes: [
      {
        name: "value",
        type: "string",
        note: "The value at first, and what a form reset returns to.",
      },
      { ...OPEN, note: "Whether the list is open; kept in step." },
      { name: "placeholder", type: "string", note: "What the button reads until a choice." },
      ...FORM,
    ],
    properties: [{ name: "value", type: "string", note: "The chosen value." }],
    events: [VALUE_CHANGE, OPEN_CHANGE],
  },
  {
    tag: "wui-combobox",
    className: "WuiComboboxElement",
    module: "combobox",
    spec: "Combobox",
    formAssociated: true,
    summary: `An editable combobox: a \`data-part="input"\` text field whose list shows the options matching the text. ${LISTBOX_PARTS} Without JavaScript it is the text field.`,
    attributes: [
      {
        name: "value",
        type: "string",
        note: "The value at first, and what a form reset returns to.",
      },
      { ...OPEN, note: "Whether the list is open; kept in step." },
      ...FORM,
    ],
    properties: [
      { name: "value", type: "string", note: "The chosen value." },
      { name: "inputValue", option: "inputValue", type: "string", note: "The text in the field." },
      {
        name: "filter",
        option: "filter",
        type: "((inputValue: string, item: { value: string; label: string; disabled?: boolean }) => boolean) | null",
        note: "Which options the text leaves; by default those whose label contains it. `null` keeps all.",
      },
    ],
    events: [
      VALUE_CHANGE,
      OPEN_CHANGE,
      {
        name: "input-value-change",
        detail: "string",
        description: "The text a user typed, or the chosen option's label. Cancelable.",
      },
    ],
  },
  ...["Checkbox", "Switch"].map((spec) => ({
    tag: `wui-${spec.toLowerCase()}`,
    className: `Wui${spec}Element`,
    module: spec.toLowerCase(),
    spec,
    summary: `Upgrades the native \`<input type="checkbox">\` inside it (named by its \`<label>\`)${spec === "Switch" ? " to a switch" : ""}. Without JavaScript it is that checkbox.`,
    attributes: [
      { name: "disabled", option: "disabled", type: "boolean" },
      ...(spec === "Checkbox"
        ? [
            {
              name: "indeterminate",
              option: "indeterminate",
              type: "boolean",
              note: "The mixed state, until a user decides.",
            },
          ]
        : [
            {
              name: "indeterminate",
              type: "boolean",
              note: "A switch has no mixed state: ignored.",
            },
          ]),
      { name: "invalid", option: "invalid", type: "boolean" },
    ],
    properties: [
      {
        name: "checked",
        type: "boolean",
        note: "Whether it is checked; the input's `checked` attribute is where it starts.",
      },
    ],
    events: [
      {
        name: "checked-change",
        detail: "boolean",
        description: "The checked state a user asked for. Cancelable: the input then goes back.",
      },
    ],
  })),
  ...[
    ["wui-button", "WuiButtonElement", "button", "Styles the native button or link inside it."],
    ["wui-badge", "WuiBadgeElement", "visual", "A badge."],
    ["wui-card", "WuiCardElement", "visual", "A card."],
    ["wui-divider", "WuiDividerElement", "visual", "A separator."],
    ["wui-skeleton", "WuiSkeletonElement", "visual", "A placeholder while content loads."],
    ["wui-spinner", "WuiSpinnerElement", "visual", "A busy status."],
    ["wui-container", "WuiContainerElement", "visual", "A page-width container."],
    ["wui-stack", "WuiStackElement", "visual", "A one-dimensional layout."],
    ["wui-grid", "WuiGridElement", "visual", "A two-dimensional layout."],
    ["wui-aspect-ratio", "WuiAspectRatioElement", "visual", "A box of fixed proportions."],
  ].map(([tag, className, module, summary]) => ({
    tag,
    className,
    module,
    summary,
    attributesOnly: true,
    attributes: [
      { name: "variant", type: "string", note: "The visual variant." },
      { name: "size", type: "string", note: "The size." },
    ],
    events: [],
  })),
];

const problems = [];
const camel = (name) => name.replace(/-(\w)/g, (_, letter) => letter.toUpperCase());

function optionOf(element, option) {
  if (option === undefined) return undefined;
  const spec = componentSpecs.find((each) => each.name === element.spec);
  const found = spec?.options.find((each) => each.name === option);
  if (found === undefined)
    problems.push(`${element.tag}: Core's ${element.spec} has no option "${option}"`);
  return found;
}

function describe(element, entry) {
  const option = optionOf(element, entry.option);
  const text = entry.note ?? option?.description;
  const fallback = entry.default ?? option?.default;
  return {
    ...(text ? { description: text } : {}),
    ...(fallback !== undefined ? { default: fallback } : {}),
  };
}

const modules = new Map();
for (const element of elements) {
  const ElementClass = classes[element.className];
  if (ElementClass === undefined) {
    problems.push(`${element.tag}: ${element.className} is not exported`);
    continue;
  }
  const observed = [...(ElementClass.observedAttributes ?? [])].sort();
  const listed = element.attributes.map((each) => each.name).sort();
  if (!element.unobserved && observed.join() !== listed.join())
    problems.push(`${element.tag}: observes [${observed}] but the manifest lists [${listed}]`);
  if (element.formAssociated && ElementClass.formAssociated !== true)
    problems.push(`${element.tag}: listed as a form control, but not form-associated`);

  const fields = new Map();
  for (const attribute of element.attributesOnly ? [] : element.attributes)
    fields.set(camel(attribute.name), {
      kind: "field",
      name: camel(attribute.name),
      type: { text: attribute.type },
      ...describe(element, attribute),
      attribute: attribute.name,
      ...(attribute.name === "open" || attribute.name === "value" ? { reflects: true } : {}),
    });
  for (const property of element.properties ?? []) {
    const field = {
      kind: "field",
      name: property.name,
      type: { text: property.type },
      ...describe(element, property),
    };
    const shared = fields.get(property.name);
    // A form control's `value` attribute is its default; the property is the live value.
    fields.set(property.name, shared ? { ...field, attribute: shared.attribute } : field);
  }
  for (const field of fields.values())
    if (!(field.name in ElementClass.prototype))
      problems.push(`${element.tag}: has no property "${field.name}"`);

  const path = `dist/${element.module}.js`;
  const module = modules.get(path) ?? {
    kind: "javascript-module",
    path,
    declarations: [],
    exports: [],
  };
  modules.set(path, module);
  module.declarations.push({
    kind: "class",
    name: element.className,
    description: element.summary,
    tagName: element.tag,
    customElement: true,
    superclass: { name: "HTMLElement", package: "global:" },
    attributes: element.attributes.map((attribute) => ({
      name: attribute.name,
      type: { text: attribute.type },
      ...describe(element, attribute),
      fieldName: camel(attribute.name),
    })),
    members: [...fields.values()],
    events: element.events.map((event) => ({
      name: event.name,
      type: { text: `CustomEvent<${event.detail}>` },
      description: event.description,
    })),
  });
  module.exports.push(
    { kind: "js", name: element.className, declaration: { name: element.className, module: path } },
    {
      kind: "custom-element-definition",
      name: element.tag,
      declaration: { name: element.className, module: path },
    },
  );
}

if (problems.length > 0) {
  console.error(`Custom Elements Manifest:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
writeFileSync(
  new URL("custom-elements.json", dist),
  `${JSON.stringify({ schemaVersion: "1.0.0", modules: [...modules.values()] }, null, 2)}\n`,
);
console.log(`Custom Elements Manifest: ${elements.length} elements.`);
