# Blueprints: runtime components generated from Core

A hand-written component has to be rewritten each time Core changes. So a component's rendering
knowledge is written once, in Core, as a **blueprint**: plain data that does not depend on any
framework. Every runtime's components are generated from it:

- Vue and Svelte as checked-in source, typed and written the way that framework is normally
  written.
- Elements as one generic base class plus a generated declaration table.
- React's styled layer as source. React's unstyled hooks (`@weiui/react/headless`) stay
  hand-written.

When Core changes, change the controller and the blueprint, then regenerate.

| Where                                              | What                                                                       |
| -------------------------------------------------- | -------------------------------------------------------------------------- |
| `packages/core/src/blueprint/format.ts`            | The format: types and the helpers blueprints are written with              |
| `packages/core/src/blueprint/components/<name>.ts` | One blueprint per component (`shared.ts`: pieces several reuse)            |
| `packages/core/src/blueprint/plan.ts`              | The validator and the shared render plan every generator prints            |
| `packages/core/src/blueprint/escape-hatch.ts`      | What the format cannot say: the list that may only shrink                  |
| `packages/core/src/blueprint/types-text.ts`        | Reading the specification's option types (`Live<T>`, accessors, callbacks) |
| `packages/vue/scripts/generate.ts`                 | The Vue generator                                                          |
| `packages/vue/src/binding/`                        | What generated Vue code calls: one implementation of each page behavior    |
| `packages/vue/src/fragments/`                      | Vue's escape-hatch fragments, one file each                                |

## 1. The format

A blueprint names the parts a consumer writes. The first part is the root. For each part it gives:

- the element the part renders
- the Core method that gives that element its props, and the arguments
- its classes
- what it renders inside
- the page behaviors it needs

Values are **expressions**, built with helpers. Each one is a small piece of data that every
generator reads the same way:

| Group                | Helpers                                                                              |
| -------------------- | ------------------------------------------------------------------------------------ |
| Props and models     | `prop`, `rootProp`, `item` (from the enclosing part that `provides` it), `model`     |
| Controller           | `state`, `call`, `method`, `get`, `invoke`                                           |
| Logic                | `not`, `and`, `or`, `fallback`, `eq`, `defined`, `empty`, `ifElse`, `concat`, `none` |
| Values               | `core` (a pure Core function), `math`, `range`, `list`, `string`                     |
| Page and consumer    | `slotted`, `attr`, `element`, `labelOf`, `index`, `page`, `listens`                  |
| Measured, collected  | `measured`, `collected`, `registry`, `registeredAt`                                  |
| Own state            | `own`, `setOwn`                                                                      |
| Events and actions   | `emit`, `update`, `action`, `targetValue`, `preventDefault`                          |
| Context and services | `context`, `has`, `service`, `provided` (the runtime's provider)                     |

Children are **nodes**:

- text
- `el(tag, …)`
- `slot({ name, scope, fallback })`
- `text(expr)`
- `icon(name)`
- `when(test, then, else)`
- `each(of, as, children)` (`recursive` names it, `recurse(name, of)` renders it again inside)
- `eachAt(of, as, at, children)`: the same, with the position
- `use(part, { props, on, children, slots })`: another public part, as a consumer writes it
- `fragment(name)`

An annotated example, `components/accordion.ts`, shortened:

```ts
export const accordion = blueprint({
  name: "Accordion",
  controller: "Accordion", // createAccordionController, by its spec name
  options: {
    // how each controller option is bound:
    type: asProp({ default: "single" }), //   a prop (type and description come from the spec)
    value: asModel({ current: state("expanded") }), // v-model: value + defaultValue + onValueChange
    closedContent: fixed("inert", "Closed panels stay rendered and inert: …"),
  }, // `id` is derived: a generated ID unless given
  parts: {
    Accordion: {
      // the root: holds the controller, provides it
      tag: "div",
      part: "root", // getRootProps(): the spec names the method
      class: ["wui-accordion"],
      children: [slot({ scope: { value: model("value") } })],
    },
    AccordionItem: {
      tag: "div",
      part: "item",
      class: ["wui-accordion__item"],
      args: [prop("value"), prop("disabled")], // getItemProps(value, disabled)
      props: {
        value: { type: "string", required: true, description: "…" },
        disabled: { type: "boolean", description: "…" },
      },
      provides: ["value", "disabled"], // its parts read item("value")
      children: [slot({ scope: { open: call("isExpanded", prop("value")) } })],
    },
    AccordionTrigger: {
      tag: "button",
      part: "trigger",
      class: ["wui-accordion__trigger"],
      args: [item("value"), fallback(prop("disabled"), item("disabled"))],
      props: {
        headingLevel: { type: { oneOf: [1, 2, 3, 4, 5, 6] }, default: 3, description: "…" },
      },
      wrap: [{ tag: "h{headingLevel}" }], // a wrapper that is not a part
      children: [
        slot(),
        el("span", {
          class: ["wui-accordion__icon"],
          attrs: { "aria-hidden": "true" },
          children: [icon("chevron-down")],
        }),
      ],
    },
    AccordionContent: {
      /* … */
    },
  },
});
```

The rest of the vocabulary, all in `format.ts` with a comment on each field:

- **Element fields.**
  - `defaults`: attributes placed under the consumer's.
  - `attrs`: attributes placed over the consumer's.
  - `on`: listeners that run after the consumer's and honour its `preventDefault`.
  - `style`.
  - `variants` / `defaultVariants`: a prop picks one of several classes.
  - `data`: the `data-variant`/`data-size` of a part without a controller.
  - `ref`.
  - `properties`: DOM properties kept in step, such as `checked`, `indeterminate` and
    `defaultValue`.
  - `formReset`: what Core is told when the form resets.
- **Where the consumer's attributes go.** By default they go on the part's own element. With
  `forward: "<ref>"` they go on an inner element (Checkbox's native input); class and style stay
  on the outer one.
- **Page behaviors.** This is a closed set. Each runtime implements each behavior once:
  - `layer`: the top layer via Core's `openLayer`; anchored or not; modal; scroll lock;
    dismissal; a backdrop part; `portal` for a teleport fallback.
  - `host`: the part's element rendered where Core's `toastPlace` says, in the element an open
    modal takes in (a toaster's viewport).
  - `focus`: enter, return, trap, follow the highlight, Tab leaves from the trigger. Where it returns
    and what Tab leaves from is an element, or a choice of two (`ifElse`), `none` for where focus was
    as it opened: a menu asked for by a right click has no trigger to go back to.
  - `outsidePress`.
  - `documentKeys`.
  - `syncs`: tell Core a value it cannot read.
  - `active`: start/stop while a condition holds.
  - `dispose`.
  - `collect`: the declared items, by value or by index, handed to Core.
  - `actions` (`clearInput`) and `services` (`readDirection`, `measureElement`, both Core's).
- **Options.** `asProp`, `asModel` (an owner-held value), `fixed` (with a reason), `from` (derived
  from a context, an attribute, an action or a service), `omit` (with a reason).
  - A per-part model, such as `MenuCheckboxItem`'s `checked`, is declared with `model:` on the
    part.
- **Spec parts not rendered** are listed in `unrendered` with a reason, for example a Dialog's
  `root` (it renders no element of its own, as React's).

### Added on 2026-12-17

Everything below was added, nothing changed shape: a generator written against the format before
reads every blueprint it read before. (`slotText`, `countOf` and a slot's `arrange` were added and
taken out again the same day, before any generator shipped them: a Svelte snippet cannot be read,
and the registry says the same.)

**Format (`format.ts`).**

| Addition                                                                           | What it says                                                                                                      |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `provided(name, group?)`                                                           | What the runtime's provider gives (locale, strings, platform, format, announcer)                                  |
| `invoke(fn, …args)`                                                                | Calls a function a value holds (a form's `getFieldError`)                                                         |
| `core(name, …args)`                                                                | A pure function Core exports (`formatShortcut`, `messageOf`, `formFieldInvalid`)                                  |
| `math`, `range`, `list`                                                            | Arithmetic, a list of numbers, a list of values                                                                   |
| `measured()`, `MeasureSpec`                                                        | What the page measures of a part (`contentHeight`, `overflow`, `scroll`), handed to the controller                |
| `collected`, `CollectSpec.by: "props"`, `fields`                                   | Items collected with more than value and label                                                                    |
| `each.recursive`, `recurse`, `eachAt`                                              | A tree rendered by recursion; a position in a list                                                                |
| `use(part, …)` (+ `slots`)                                                         | Another public part rendered as a consumer writes it, named slots given                                           |
| `FocusSpec.apply`                                                                  | Focus moved after a render while a condition holds                                                                |
| `EffectSpec` (`PartSpec.effects`): `while`, `rises`, `follows`, `afterRender`      | Something done on the page; the function `run` gives back undoes it (`while`, and `follows` before it runs again) |
| `refuse`                                                                           | An event cancelled and stopped while a condition holds (a loading button's click)                                 |
| `page`, `listens(event)`                                                           | The part's document; whether the consumer listens for an event                                                    |
| `own`, `setOwn`, `PartSpec.own`                                                    | A part's own state (an image that failed, a label read from the page)                                             |
| `PartSpec.registry`, `PartSpec.registers`, `registry()`, `registeredAt()`          | Parts that register with a part around them, in page order: a trail that collapses, a group that shows "+N"       |
| `PartSpec.provides` of a model                                                     | An item part gives its model's value and setter to the parts inside it                                            |
| `PartSpec.asChild`, offered by the plan                                            | The consumer's single child takes the part's element and props                                                    |
| `Tag { child: true }`                                                              | An element that is the consumer's own child: Tooltip's trigger, `FieldControl`                                    |
| `PartSpec.preset`                                                                  | A part that is another public part with some props and slots given (`SearchInput`)                                |
| `ElementSpec.validity`                                                             | The element a person uses of a composite control shows its field's or form's verdict (`fieldValidityProps`)       |
| `data.disabled`, `data.state`, `data.orientation`                                  | More of `semanticPart`'s attributes on a part without a controller                                                |
| `PropType`: `"number[]"`, `"boolean \| string"`, `{ core }`                        | A list of numbers; a flag or a message; a type Core exports                                                       |
| `asProp({ required })`, `Blueprint.typeArguments`                                  | A required option; the type arguments of a generic factory                                                        |
| `Blueprint.entry: "ai"`, `Blueprint.provider: "ai"`                                | An AI blueprint: Core's `ai` entry, the AI provider                                                               |
| `PartSpec.numbers`, `syncs` with a `list`                                          | Items numbered as they render; several values told to Core                                                        |
| `LayerSpec`: `backdropClass`, `sideFrom`, `alignFrom`, `offsetFrom`, `paddingFrom` | A backdrop's class; a placement that follows props                                                                |
| `IconName`: `"search"`                                                             | The magnifier of a search input                                                                                   |
| `EffectSpec.beforePaint`                                                           | An effect that measures the page, or moves something on it, before what was rendered is painted                   |
| An action among the arguments of an `EffectSpec.run`                               | A callback, for the call or the Core function to call whenever that is                                            |
| `IconName`: `"chevron-left"`, `"chevron-up"`                                       | The way back out of a pane, and to more of a row                                                                  |
| `Blueprint.exposes`                                                                | Methods of its controller an owner calls on a reference to the component (a VirtualList's `scrollToKey`)          |
| `slot()` in an `each`, `SlotPlan.repeated`                                         | The default slot given for each entry, with its `scope`: the consumer writes a row as a function of it            |

Later the same day, for React's Field, Dialog and Popover waves (additive, as above):

| Addition                                       | What it says                                                                                                                                                                                      |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PropType`: `"string \| number"`               | A length or a count, either (Grid's `columns`)                                                                                                                                                    |
| `slotted(name, { cleared })`, `cleared(name)`  | Whether the consumer gave a slot as `null`: what the part renders instead is left out (Alert's icon)                                                                                              |
| `Blueprint.typeParameters`, `asProp({ type })` | The component's own type parameters (`Form`'s `Schema`), and an option typed by them; `typeArguments` may name them                                                                               |
| `generatedId()` (an `OptionBinding`)           | An optional `id` option the runtime generates when the consumer gives none (InputOTP's group, what a form sends a person back to)                                                                 |
| `ElementSpec.variantTypes`                     | The name a variant prop's type is exported under (`{ size: "DialogSize" }`)                                                                                                                       |
| `PartSpec.asks` (`AskSpec`, `AskKind`)         | Callbacks asked before a step of the part's own, with the DOM event, refused by `preventDefault()`: `outsidePress` (`MouseEvent`), `escapeKey` (`KeyboardEvent`), `focusIn`/`focusBack` (`Event`) |
| `PartSpec.scrollOutside`                       | While open, each scroll of anything the part is not in goes to this controller method (Popover's `stickyOnScroll`)                                                                                |
| `formAnchor` with no `required`                | A plain hidden input (no class, no `required`)                                                                                                                                                    |

| `listensChange(model)` | Whether the consumer hears of a model's change, named by each runtime (React `on<Model>Change`, Vue `update:<model>`): Stepper's picking. `listens` names DOM or blueprint events only, never a runtime's own event name |

`exprType` (plan) types `get` (the key's type in each member of the value's union, `undefined` where it
is absent), `core` (`ReturnType<typeof name>`: the generator imports the name) and `item` (an
entry of the `each` list around it, or `number` for its position), so no generator carries helper
types of its own.

Third round, the same day (additive):

| Addition                               | What it says                                                                                                                                                          |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `partId` (ref)                         | An ID of the part's own instance, stable across renders (React/Vue `useId`): a menu group's key, which its label names                                                |
| `item(name, { optional: true })`       | Read where no part around it may give it: nothing outside its provider (a menu label outside a group). The provider may be any part of the blueprint that provides it |
| `provides` an `own` value              | A part gives its own value (`own: { key: partId }`, `provides: ["key"]`), typed by its initial value                                                                  |
| `collect.through`                      | Parts (by `index` only) whose content is numbered with the rest, in order (MenuGroup inside MenuContent)                                                              |
| `emit(event, detail)`                  | The event carries `detail` (a menu radio item's `value`); runtimes type the event's payload by it                                                                     |
| a model's change option has `callback` | Its type is the controller's change callback (a transfer's `(values, details)`), for runtimes that type their change prop by it                                       |

Core with it: the `TooltipGroup` controller of the specification (`createTooltipGroupController`;
blueprint `TooltipProvider`, read by Tooltip as `group: from(context("TooltipProvider"))`); an
item's own `open` (`AccordionController.setItemOpen`, synced from `AccordionItem`'s `open`);
Combobox `open`/`filter` and an item rendered only while the filter keeps it; Combobox
`syncItems` seeds the text from the chosen item once; Transfer's `targetItems` start on the target
side when no `defaultTargetValues` is given.

Chip's structure (2026-12-17): pressable, it is `span.wui-chip--clickable` holding
`button.wui-chip__action` (which takes the consumer's props and ref) and, beside it, the remove
button; never a button inside a button (React's old markup had that defect too).

Core gained, for these: `cssLength`, `gridColumns`, `resetChoiceInput` (what a form reset does to a
checkbox or switch; `watchChoiceReset` calls it), `FormOutput<Schema>`, the `progressBar` strings
group, and an optional `id` on `createInputOTPController`.

Fourth round, the same day (additive; React's styled layer closing its gaps):

| Addition                             | What it says                                                                                                                                   |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `numbers` without `collect`          | Each named kind is numbered among its own kind only (a Stepper's separators 0, 1… beside its steps 0, 1, 2…), not among all of them            |
| `collect: { by: "props" }` in React  | React reads each item's declared props (`createItemIndex().number(…, fields)`) and numbers them; Vue already did                               |
| `typeArguments` naming `Content`     | The runtime's renderable content (`CommandPaletteItem<Content>`): React `ReactNode`, Vue `VNodeChild`, `string` where a runtime renders text   |
| `shortcutHint(className, shortcut?)` | The shared hint takes its class and the shortcut it shows (a command's `item.shortcut`); was `shortcutHint(component)` over `prop("shortcut")` |
| an effect that `invoke`s             | The function is read in the render and called in the effect (React called it during the render)                                                |
| `asChild` and a default `type`       | A button's own `type="button"` is not given to the consumer's child                                                                            |

Blueprints with it: ToggleGroup's value is `string` (single) or a list (multiple)
(`ToggleGroupValue`; `getValue`, `getPressed`), with `name`/`form`/`required`, validity and a form
anchor; Stepper's `numbers: ["Step", "StepSeparator"]`, an optional `index` on both and a
`description` slot on Step; SpeedDial's `open` model and `closeDelay`; FileUpload's `thumbnails`,
`required`, form anchor (`fileNames`, `control: partId`), `dispose`, `typeArguments: { Item: "File" }`;
SidebarItem offers `asChild`; CommandPalette's `loadingLabel`, `emptyState` slot, an item's `icon`,
`opened()` while open (from the start too), `backdropClass: "wui-command-overlay"`. Core with it:
`ToggleGroupValue`, FileUpload `getPreviewUrl`/`releasePreviews`/`dispose` and `fileNames`,
`CommandPaletteItem<Icon>` with `icon`, `storedRecent(key)`. React's headless layer:
`useMeasure`, `openFilePicker` (use-page), `useToaster` (own file),
`useSidebarSubmenu` (own file, with `id`), `useSpeedDial`'s open model and `closeDelay`,
`useFileUpload`'s `onFilesAdd` and `thumbnails`.

Fifth round, the same day (additive; React's last hand-written styled components):

- MultiSelect: the consumer's prop is `options` (`items: from(prop("options"))`, typed
  `readonly MultiSelectOption[]`); `grouped` (Core: `grouped`, `getGroups()`, `inGroupOrder`,
  `MultiSelectOption.group`), each group's `groupLabel` heading over its items; the trigger's
  validity and the form anchor (`formAnchor`, `formAnchorEffect`), as ToggleGroup's.
- AutoComplete: `options` (`items: from(prop("options"))`), `open` as a model (as Combobox's),
  `emptyText`, the `emptyState` slot, the `option` slot (scope `{ option }`) around each option's
  label; the items and the empty message are given to `AutoCompleteList` as its content (`slot()`
  after its loading status); the input's validity, the form anchor and its effect.
- Slider: one component whose value's shape decides (Core `SliderValue`; a number for one thumb,
  a list for several; `getValue()`, `isSingle()`); the blueprint's own type parameter
  `Value extends SliderValue = number`, given to the controller (`typeArguments: { Value: "Value" }`)
  and its value model `current: call("getValue")`; the thumbs' validity; the form anchor
  (`core("formValueText", call("getValues"))`) and its effect; marks only as `SliderMark` parts.
- Plan: `ModelPlan.generic`, and the model's props' `generic`, where the model's type names the
  component's `typeParameters` (as an option's did). A factory's type parameter of the same name
  as the component's is the component's.
- Calendar: `locale` (`from(fallback(prop("locale"), provided("locale")))`, a root prop over the
  provider's), the `day` slot (scope `{ date, state }`, Core's `CalendarDayState`) inside each day
  button, falling back to the day's number; the `each` over a week's days names its entry `date`.
- DatePicker: `locale` as Calendar's (and given on to it); the `topSlot` slot given to
  `DatePickerContent`, whose own default slot comes before the presets; the input's and the
  trigger's validity; the form anchor (`core("formValueText", …)` of the hidden input's value) and
  its effect, the form's reset on it (was the root's `formReset`); the field's wrapper ref is
  `inputWrapper`. Its `layer.anchor` is a choice between two elements (`ifElse`).
- Core: `formValueText`; Calendar's and DatePicker's `onRangeChange` give a mutable copy.
- React: `focus.apply` is printed (`useFocusApply`, after each render in which `when` holds), and a
  part whose only focus field is `apply` needs no open state.
- TreeView: `typeArguments: { Node: "TreeNode<Content>" }` (Core's new `TreeNode<Icon>`: a node
  with an `icon`), the icon rendered before the label (`.wui-tree__icon`, `aria-hidden`).
  React prints a recursive `each` (a named function its `recurse` calls) and a ref-less element's
  `indeterminate` through a ref callback.
- ColorPicker (Core only, no blueprint change): a value coming in may be what the picker
  reported (`rgb()`/`rgba()`, `hsl()`/`hsla()` as well as `#rrggbb`; `parseColor`), so an owner
  holding an `rgba()` can set the alpha again; its alpha is the alpha shown.
- The runtime action `focusAfterRender` (already in the format) is now implemented by React
  (`headless/hooks/use-page`). React prints a named slot with a scope as a node or a function of
  the scope (Rating's `icon`), as Vue does.

**Plan (`plan.ts`).** Fields added to its output, none changed:

- `ComponentPlan`: `entry`, `provider`, `renders` (a `use`d part → the blueprint it belongs to,
  the `registers.with` owner included).
- `PartPlan`: `effects`, `own`, `registry`, `registers: { with, kind }` (kind defaults to the
  part's name), `asChild`, `provides[].model`, `numbers`, and the props of `PORTAL_PROPS` on every
  part with `layer.portal`.
- `OptionPlan.callback`; `withTypeArguments`.
- Later the same day: `ComponentPlan.typeParameters`; `PropPlan.generic` (the type naming the
  parameters; `type` writes each as its bound), `PropPlan.named` (a variant's exported type
  name); `PartPlan.asks` (prop → kind; each ask is also in `props`, typed
  `(event: …) => void`), `PartPlan.scrollOutside`; an `id` bound with `generatedId()` plans as
  the `{ $: "generatedId" }` option a required `id` gets.
- Plan nodes: `use` carries `slots` and `preset`; `useContent(node)` gives what a `use` holds.
- `PORTAL_PROPS` (exported): `to` (string, default `"body"`) and `inline` (boolean), so a
  generator no longer adds them itself.
- `core-types.ts` (exported, not built): `coreTypes(corePath)` reads Core's named types once for
  every generator (`kinds`, `resolve`, `exports`, `ai`, `entryOf`, `typeParameters`); `entryOf`
  says whether a type comes from `@weiui/core` or `@weiui/core/ai`. Vue's and React's generators
  use it; Svelte's should.
- Sixth round (AI): `PropPlan.hostName`, from a declared prop's `hostName` or
  `asProp({ hostName })`: a root prop's name on a host element where its own is a member of every
  HTML element (`title` → `toast-title`). A Core test holds every blueprint to it (root props
  named as an `HTMLElement` member, `id` aside, need one; kebab case, component first). Format:
  `IconName` gains `send`, `stop`, `attach`, `remove`, `retry`. `exprType` reads `fallback`,
  `list`, and a loop inside a slot's fallback.

## 2. Derived, not restated

The specification (`packages/core/src/spec/spec.generated.ts`, checked by `check:spec`) already
knows a lot. A blueprint never repeats it; it refers to it by name. `planBlueprints` derives the
rest and fails on any reference that does not hold:

- **Option types, defaults and descriptions** come from the spec and become the prop's type,
  default and documentation.
  - Core-only advice such as "Give an accessor…" is dropped.
  - Named types (`AccordionType`) are resolved to their kinds by the generator through the
    TypeScript checker.
- **Accessor or plain.** Whether an option is passed as an accessor or a value follows its
  declared type:
  - `Live<T>` or `() => T`: an accessor, so the prop is reactive.
  - a callback.
  - a plain value read once.
- **Models.** `asModel()` on `value` binds three options together: `value` (the owner's, as an
  accessor), `defaultValue` (a prop) and `onValueChange` (the update event).
  - An array value is copied before it is emitted.
  - A model whose controller has no `on<X>Change` must be updated with `update()`.
- **IDs and strings.**
  - A required `id` becomes a generated ID, overridable by an `id` prop; an optional `id` is a
    plain prop.
  - `locale` and `strings` come from the runtime's provider.
- **Every option is accounted for**, and every reference is checked:
  - Every option of the factory must be bound, fixed, derived or omitted with a reason.
  - Every `part`/`method` must exist in the spec.
  - Every spec part must be rendered or listed as `unrendered`.
  - Every `prop`, `model`, `rootProp`, `item`, `emit`, `index`, `context`, `has` and `fragment`
    must resolve. For `item`, that means a provider among the part's ancestors by the spec's
    `parents`.
- **Element sharing.** An element read by another part (Select's trigger, which anchors the
  content) is held by the root and shared. The plan works out which; the blueprint only names
  the ref.

A change in Core therefore either flows through untouched (a part's ARIA, a new optional default)
or makes the validator name exactly the blueprint line to change. `check:generated` then makes
sure the runtimes follow.

## 3. The escape hatch

What the format cannot say goes in `escape-hatch.ts`, as one of two kinds of entry:

- a **fragment**: hand-written per-runtime code for one part, named by the blueprint
  (`fragments: [...]`), in `packages/<runtime>/src/fragments/<name>.ts`.
- a **whole component** that stays hand-written.

Every entry records why it exists and what would remove it. The generators fail on a fragment
that is not listed, on a listed fragment with no file, and on a fragment file that no blueprint
names. The list may only shrink.

The list, 2026-12-17:

| Entry                     | Kind  | Why it stays                                                                                                                                             |
| ------------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Portal                    | whole | A runtime primitive: `layer.portal` and `PORTAL_PROPS` are the blueprint's words for it                                                                  |
| WeiUIProvider, AiProvider | whole | Runtime primitives: they bind Core's environment into the runtime's own context, which `provided(...)` and `provider: "ai"` read; they render no element |
| Chart, DataTable, Editor  | whole | Recharts, TanStack and Tiptap integrations, React only by design                                                                                         |

## 4. Predicted escape hatches (from the React sources), and what removed them

The list predicted before the fan-out. Every entry is gone: each component on it is generated,
with no fragment of its own (a generator fails on a fragment that is not listed). The causes, and
what in the format or in Core answered each:

| Cause                         | Remedy                                                                                                                  |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Measurement                   | `measure` with the `measureElement` service; an effect that hands Core the elements to observe (MessageList's scroller) |
| Focus after a render          | `focus.apply`; `effects` (`afterRender`, `rises`); Core's focus helpers                                                 |
| Recursion                     | a recursive `each` with `recurse` (TreeView, StreamingText, TaskList)                                                   |
| Richer collection             | `collect` by `props` with `fields`; `numbers`                                                                           |
| Counting and collapsing parts | `registry` / `registers` (Breadcrumb, AvatarGroup)                                                                      |
| A part's own state            | `own` / `setOwn` (an avatar image that failed, a drawer that has opened)                                                |
| Field validation              | Core's Field takes `form`, `name` and `validate`, and checks itself                                                     |
| Arrow geometry                | Core's `openLayer` places the content's `arrow` part                                                                    |
| A page-wide store             | Core's `toast()` and its queue; Toaster and Toast are blueprints                                                        |
| Caret and editing             | Core's prompt-input controller                                                                                          |

The table below is the prediction as it was, kept for the record.

**Fragments:**

| Component         | Fragment                        | Why                                                       |
| ----------------- | ------------------------------- | --------------------------------------------------------- |
| Textarea          | `textarea-autosize`             | measures `scrollHeight`                                   |
| FileUpload        | `file-upload-files`             | `DataTransfer`, object URLs                               |
| Popover           | `popover-scroll-outside`        | document scroll capture; arrow geometry                   |
| Tooltip           | `tooltip-arrow`                 | arrow geometry; shared warm-up group                      |
| Drawer            | `drawer-mount-retention`        | stays mounted for its exit transition                     |
| DatePicker        | `date-picker-focus-handoff`     |                                                           |
| Calendar          | `calendar-apply-focus`          | `applyFocus` after render                                 |
| CommandPalette    | `command-palette-search`        | match-sorter, `localStorage`                              |
| Field             | `field-validation`              | registration with Form; Vue's Field does not validate yet |
| Breadcrumb        | `breadcrumb-collapse`           |                                                           |
| Splitter          | `splitter-panels`               | per-panel size fields                                     |
| Avatar            | `avatar-image-fallback`         | image `error` event                                       |
| CodeBlock         | `code-block-overflow`           | ResizeObserver                                            |
| Confirmation      | `confirmation-focus`            |                                                           |
| ResponseError     | `retry-focus-restore`           |                                                           |
| TaskList          | `task-list-item`                | recursion                                                 |
| PromptSuggestions | `suggestion-apply`              |                                                           |
| PromptAttachments | `attachment-focus-after-remove` |                                                           |
| Message           | `message-place`                 |                                                           |

**Whole components:**

| Component                | Why                                       |
| ------------------------ | ----------------------------------------- |
| TreeView                 | recursive rendering                       |
| Toast                    | an imperative `toast()` store             |
| Portal                   | a runtime primitive: `layer.portal`       |
| Chart, DataTable, Editor | isolated React integrations, by design    |
| StreamingText            | a recursive Markdown tree                 |
| MessageList              | scroll anchoring by measurement           |
| PromptInput              | `execCommand` editing, caret, measurement |
| PromptTrigger            | caret geometry                            |

## 5. What each generator does, and what is shared

**Shared, in Core (`plan.ts`).** One framework-neutral step builds a `ComponentPlan` from the
blueprint and the spec:

- each part's props, models and events
- the controller options with their binding (accessor or not)
- what each part reads (controller, state, root props, shared elements, contexts, the enclosing
  item, slots, strings)
- the rendered tree, with the consumer's-attributes target marked
- the behaviors

`exprType` gives the TypeScript type of an expression; `classTemplate` reads `{prop}` class
templates. A generator only **prints** the plan. It derives nothing.

**Each runtime's own:** naming, reactivity, the shape of the component, and one implementation
per behavior in its binding layer.

- **Vue (done).**
  - **Components.** `defineComponent` with typed props, emits and `SlotsType`, and
    `inheritAttrs: false`.
  - **Models.** `v-model` maps the model `value` to `modelValue`/`update:modelValue` and any other
    model `x` to `x`/`update:x`.
  - **Context.** The root's context comes from `createContext`, with `bindController` (which
    covers controllers with no state). Item contexts are `provide`d props.
  - **Render.** `h()`. `partProps` lays the consumer's attributes over Core's; listeners go through
    `withListener`.
  - **Behaviors** come from `binding/page.ts`, each over Core's shared helpers (`showOverlay`,
    `enterOverlay`/`watchOutsidePress`, `trapFocus`, `focusableElements`, `returnFocus`,
    `watchFormReset`): `useFocusMoves`/`useOverlayLayer`, `useOutsidePress`,
    `useDomProperties`, `useFormReset`, `useDocumentKeys`, `useFocusFollowsHighlight`, `tabFrom`,
    `useSync` (whose `run` may give back what undoes it), `whileOn`, `onRise`, and
    `onMounted`+`onUpdated` for `afterRender`.
  - **Parts.** `refuse()` and `useListens()` (`binding/part-props`); `createRegistry()` /
    `useRegistration()` (`binding/slots`, page order by `compareDocumentPosition`) with an
    exported `<Part>Registry` context; `own` values are `ref`s; `asChild(content, props)` merges a
    part's props onto the consumer's single child (the child's own win, classes and listeners
    join, `aria-describedby`/`aria-labelledby` lists join), for `asChild` and `{ child: true }`;
    a `preset` passes `attrs` and `slots` on.
  - **Provider.** `WeiUIProvider`/`useWeiUI` and `AiProvider` (`binding/provider`) give what
    `provided(...)` reads.
  - **Collections and portals.** `declaredItems` and `createItemIndex` handle collections.
    Teleport is the fallback when there is no top layer; `to` and `inline` come from the plan.
  - **Output.** Formatted by Biome, with a header naming the blueprint and a content hash.
- **Svelte (next).**
  - **Components.** Print `.svelte` files. Props come from `$props()`; a model's prop uses
    `$bindable()` and calls `on<X>Change`.
  - **Context.** The root's context goes through `setContext`/`getContext`, and the controller's
    store through `$state`.
  - **Render.** Children are snippets: `{@render children?.(scope)}`. `when` becomes `{#if}` and
    `each` becomes `{#each}`.
  - **Behaviors** live in a `binding` folder of actions/attachments, one per behavior, matching
    Vue's list.
  - **Portals.** `layer.portal` uses the same top-layer-or-portal choice.
- **Elements (next).**
  - **No per-component source.** Write one generic `WuiElement` base class that interprets a plan
    at run time, plus a **generated declaration table**: a serialisable copy of each
    `ComponentPlan`, with tag names `wui-<component>-<part>`, scalar attributes and properties for
    complex values.
  - **Behaviors** are implemented once in the base class.
  - **Slots** become light-DOM children; the declared items are read from child elements.
- **React styled layer (next).**
  - **Components.** Print components over the hand-written headless hooks: one hook per
    controller, each part's props from the hook's getters, `forwardRef`, `className` merged with
    the blueprint's classes and variants.
  - **Context.** React context replaces provide/inject.
  - **Behaviors.** The hooks already implement them. The generator maps each behavior to the hook
    option that implements it, and fails on one the hook does not offer.

### What the other generators must implement (from the 2026-12-17 additions)

Every generator prints each of these, or reports it as a gap by name:

- **Expressions:** `provided`, `invoke`, `core` (imported from `entryOf(name)`), `math`, `range`,
  `list`, `measured`, `collected`, `page`, `listens`, `own`/`setOwn`, `registry`/`registeredAt`.
- **Nodes:** `use` with `slots` and `preset`; a recursive `each` and `recurse`; `eachAt`;
  `{ child: true }` (the consumer's child takes the element's props); the default slot in an
  `each`, given for each entry: React's `children` as a function of its scope, Vue's scoped slot,
  a Svelte snippet with a parameter, the element's `content` property.
- **Component fields:** `exposes`: on React's `ref` (typed `<Name>Handle`), through Vue's `expose`,
  as Svelte's exports, as methods of the element.
- **Part fields:** `effects` (`while`, `rises`, `follows` with its undo, `afterRender`, and
  `beforePaint` on the first and the third: React's `useLayoutEffect`; the others run theirs then
  already), `refuse`,
  `own`, `registry`/`registers` (in page order), `asChild` where the plan offers it, `preset`,
  `provides` of a model, `numbers`, the props of `PORTAL_PROPS`.
- **Element fields:** `validity` (Core's `fieldValidityProps` over the element's props), `data`'s
  `disabled`/`state`/`orientation`.
- **Behaviors:** `measure`, `focus.apply`, `collect` by `props`, `syncs` with a list,
  `layer.sideFrom`/`alignFrom`/`offsetFrom`/`paddingFrom`, `layer.backdropClass`.
- **Types:** `"boolean | string"`, `"number[]"`, `{ core }`; `typeArguments`; `entry: "ai"` and
  `provider: "ai"`; the `search` glyph.
- **Svelte** in particular: replace its own `coreTypes` with `blueprint/core-types.ts`; print the
  registry (it already registers collected items, the same mechanism); `to`/`inline` from the plan.
- **Elements** in particular: a registry is the elements of that part kind under the owner, in page
  order; `preset` is the preset part's element with the given attributes; `validity` reads the
  nearest `wui-field` and `wui-form`.
- **Later additions (all runtimes):** `typeParameters` (a runtime without generic components types
  by the bounds: `PropPlan.type`); `generatedId`; `named` (export `type <named> = <type>` where
  the runtime exports types, else ignore it); `asks` (outside press: call the consumer before
  Core's `interactOutside`, as its `ask`; Escape: Core's content props take
  `onEscapeKeyDown`, which the consumer refuses by `preventDefault()` on a cancelable
  `KeyboardEvent`, and the layer's `dismiss` asks the same first; focus moves: a cancelable `Event` `openautofocus`/`closeautofocus` first);
  `scrollOutside` (a capturing `scroll` listener on the document while open, ignoring scrolls
  inside the part); `"string | number"`; `slotted` with `cleared`; choice resets through
  `core("resetChoiceInput", …)` (an element the runtime holds as an element is accepted).
- **Elements** and the Tooltip trigger: `TooltipTrigger` is to put the trigger's props on the
  consumer's own child (`Tag { child: true }`, as React's). For Elements that child is the light-DOM
  element inside `wui-tooltip-trigger` marked `data-part="trigger"`, else its first element
  child: the element takes Core's trigger attributes (`aria-describedby`, `data-state`) and the
  listeners, and `wui-tooltip-trigger` renders no element of its own (`display: contents`). Since
  the third round the blueprint says `{ child: true }`; React and Vue print it, Elements and Svelte
  are to.
- **Third round (all runtimes but React and Vue, which print them):** `partId`, an optional
  `item`, `provides` of an `own` value, `collect.through`, `emit` with a detail, the
  `TooltipProvider` blueprint (TooltipGroup controller) and Tooltip's `group` from its context,
  AccordionItem's `open` (`syncs: setItemOpen`), Combobox's `open` model, `filter` prop and item
  `when`, Drawer's `asks`, Transfer's form anchor and validity, Pagination's `size` default; and
  each runtime deletes its `combobox-seed-input` fragment file. Fourth round: `numbers` per kind
  (Stepper), `typeArguments`' `Content`, `shortcutHint(className, shortcut)`, an `invoke` effect
  called in the effect, no `type` on an `asChild` child; ToggleGroup's string-or-list value,
  `name`/`form`/`required`, validity and form anchor; Stepper's optional `index` and Step's
  `description` slot; SpeedDial's `open` model and `closeDelay`; FileUpload's thumbnails (`img`
  per image file), `required`, form anchor, `dispose`, `File` items; SidebarItem's `asChild`;
  CommandPalette's `loadingLabel`, `emptyState` slot, item icon, shared shortcut hint, `opened()`
  while open, the `wui-command-overlay` backdrop class; FileUpload's `formAnchorEffect`; ToggleGroup's
  `getPressed()` the same list while the owner's value says the same (an anchor effect looped). Fifth
  round: MultiSelect's `options` prop (was `items`), `grouped` with `getGroups()` and the
  `groupLabel` heading, the trigger's validity, form anchor and its effect; AutoComplete's `options`
  prop (was `items`), `open` model, `emptyText`, `option` and `emptyState` slots, the list's
  default slot, the input's validity, form anchor and its effect. ColorPicker: nothing
  to print; Core now reads its own `rgba()`/`hsla()` output back (`parseColor`). Slider: the
  `Value` type parameter on value/defaultValue/change (where a runtime types components
  generically; else the bound `SliderValue`), a list-or-number model copied only when a list, the
  model's `current` is `getValue()`, thumbs' validity, form anchor and effect; the root's
  `formReset` moved to the anchor. Calendar: `locale` prop over the provider's, the
  `day` slot (scope `{ date, state }`). DatePicker: `locale`, `topSlot`, the content's default
  slot, validity on input and trigger, form anchor and effect, reset on the anchor, the
  `inputWrapper` ref, an anchor chosen by `ifElse`. TreeView: nodes typed `TreeNode<Content>`, each
  node's `icon` before its label.
  Sixth round (AI): the icons `send`, `stop`, `attach`, `remove`, `retry` (Svelte's `Glyph`,
  Elements' `runtime/glyphs.ts`; paths as Vue's `binding/glyphs.ts`), printed as
  PromptInputSubmit's default (stop while streaming, else send), PromptAttachmentsPick's and the
  item Retry/Remove buttons' default content; PromptTriggerPopup's `item` slot (scope
  `{ item, index }`, each item's content); Message's loop variable `entry` (was `part`); a
  `focus` with only `trap` (no open state); effect values over `call`/`core` evaluated when the
  effect runs; `provider: "ai"` (an `AiProvider` around the root where none is); the AI strings
  (`provided("strings", "ai")`); `exprType` of `fallback`, `list` and loops inside a slot's
  fallback; `PropPlan.hostName`, which Elements should read instead of deriving its aliases
  (`toast-title`, `message-role`, `tool-call-title`, `confirmation-title`,
  `response-error-title`, and `empty-state-title` once it generates EmptyState).
- **React** in particular: what the headless layer lacks is listed under "React styled layer".

## 6. Commands

```bash
pnpm --filter @weiui/vue generate     # write packages/vue/src/<Component>/ from the blueprints
pnpm check:generated                  # regenerate in memory; fail on any difference, a hand edit, or an orphan
pnpm spec:update                      # after a controller change: the spec the blueprints are checked against
```

`check:generated` is part of `pnpm verify` and of CI, right after `check:spec`. A generated file
carries the line `// @generated <hash>`. A file whose body no longer matches its hash was edited
by hand. A file that matches its hash but differs from what the generator now produces is stale.

## 7. Acceptance rule for the fan-out

A component may leave the hand-written world only when all of the following hold:

1. **Valid.** Its blueprint validates against the spec, and it uses no fragment that is off the
   list.
2. **Scenarios.** Every shared behavior scenario of the component passes against every generated
   runtime, with no new known failures.
3. **SSR.** The SSR and hydration tests that cover it pass.
4. **Types.** The type check is clean.
5. **API changes justified.** Each difference in the public API snapshot is listed and justified.
6. **Clean output.** The generated output is checked in, formatted, and passes `check:generated`.
7. **No dead code.** The old hand-written file is gone, along with any helper only it used.

The escape-hatch list is reviewed with each wave. An entry that a component turned out not to need
is deleted.

## Svelte generator

Written 2026-12-17 with the pilot set (`packages/svelte/scripts/generate.ts`; `pnpm --filter
@weiui/svelte generate`, checked by `pnpm check:generated`). What printing the plan as Svelte 5
taught, for whoever extends it.

- **Shape.** One `.svelte` file per public part in `src/components/<Component>/`, with a generated
  `types.ts` (each part's `Props`: the forwarded element's `SvelteHTMLElements` attributes minus
  the part's own names) and `context.ts` (`defineContext` for the root's binding and shared refs
  and props, a providing part's values, and a collector's items). `src/components/index.ts` is
  generated too; the package's `src/index.ts` re-exports it. Every blueprint is planned; a filter
  (`PILOT`) prints the pilot and whatever it renders or reads (Button → Spinner, ButtonGroup).
- **Header and hash.** `.svelte` files carry the two header lines as HTML comments
  (`<!-- @generated <hash> -->`); Biome formats only their script, so the generator prints the
  markup in its final layout itself (two-space indent, one attribute per line past the width).
- **Models.** `$bindable()` beside `on<Model>Change`. A value Svelte writes to a prop that no owner
  bound becomes a local override, indistinguishable from a bound one, so a written value counts as
  the owner's only if the owner held one when it was written (`ownerModel`, `binding/core`).
  `bind:x={undefined}` with a fallback throws in Svelte; models therefore have no fallback.
- **Snippets for slots.** `children` and named snippets, rendered with the slot's scope. A slot
  whose name is also a prop (RadioGroupItem's `description`) is one prop typed `string | Snippet`.
- **Content cannot be inspected.** A snippet is not data: `collect` and `has` are done by
  registration. Each collected item registers with its collector's context and attaches its
  element, and the list is handed to Core in page order once mounted (in creation order before
  that, and on the server). A part whose content holds collected items (Select's, Combobox's,
  Menu's content) therefore always renders, `hidden` while its `when` does not hold, so its items
  exist before it opens. `has` counts the mounted parts (`Presence`). Since 2026-12-17 no
  blueprint reads a slot's content: Chip reads its label from the page after render (`own` and an
  `afterRender` effect), and AvatarGroup and Breadcrumb count parts that register themselves
  (`registry`).
- **Writes from inside reactions.** Svelte forbids writing `$state` inside a derived or template
  effect. Registration writes stay untracked, and a collection's version bump is untracked so an
  attachment does not come to depend on it (it re-ran forever otherwise).
- **Boolean attributes.** Core's `false` for `hidden`/`inert` is written as the text "false" by a
  Svelte spread; `partProps` drops false (ARIA's "true"/"false" strings stay).
- **Portals.** An element moved to the end of the page must be the only node of its `{#if}` block:
  Svelte removes a block by walking its sibling range. The backdrop and the content are two
  blocks, each with the `portal` attachment. `to`/`inline` are in the plan since 2026-12-17 (`PORTAL_PROPS`).
- **Page behaviors** are one helper each in `binding/page.svelte.ts`, over Core's shared helpers
  (`watchOutsidePress` with `enterOverlay`, `showOverlay`, `focusableElements`, `returnFocus`,
  `trapFocus`, `watchFormReset`). `provided(...)` reads `useWeiUI()` (`binding/provider`), set by
  the hand-written `WeiUIProvider`; it gives locale, dir, strings (not `ai`), reducedMotion,
  format and platform, not yet `announce`/`announcer`.
- **Core type names.** The `ReturnType<C["m"]>` resolver is copied from Vue's generator. Since
  2026-12-17 it is shared, in `packages/core/src/blueprint/core-types.ts` (with `entryOf` for
  types exported only from `@weiui/core/ai`, such as `Scheduler`); Vue's and React's generators
  use it.

## React styled layer

`packages/react/scripts/generate.ts` (`pnpm --filter @weiui/react generate`; `--check` in
`pnpm check:generated`) prints React's styled components from the same plans, on top of the
headless layer (`src/headless`). The generated file implements no behavior of its own.

- **Shape.** `src/components/<Component>/<Component>.tsx` holds every public part plus a generated
  `index.ts` that exports each part and its `<Part>Props`. Each part is
  `/* @__PURE__ */ Object.assign(forwardRef(...), { displayName })`. Its props interface extends
  the forwarded element's `ComponentPropsWithoutRef` minus the part's own names. Models are
  `x` / `defaultX` / `onXChange`, events are `on<Event>`, named slots are `ReactNode` props, and a
  scoped default slot takes `children` as a function of its scope. Types name the factory's type
  parameters by their defaults (`Output` is `FormValues`). The root's context (controller, shared
  refs and props) and each providing part's context are PURE `createContext` constants, exported
  only when another blueprint reads them (Button reads ButtonGroup's). The context of
  MessageList, Message, ScrollArea and AppShell stays the same object until something their parts
  read changes (`STEADY_CONTEXTS` in the generator names what, `useSteady` keeps it), so typing
  beside a conversation does not render again the messages whose elements the application keeps, and
  an area that reaches its end does not render the list in it; a part that comes to read more adds
  it there.
  `"use client"` is written where a file calls a hook or renders `Slot`. The header and hash match
  Vue's.
- **Over the headless layer.**
  - The controller comes from the component's headless hook (`use<Component>`). Its options and its
    return type are read with the TypeScript checker. Each plan option is passed when the hook
    takes it. Otherwise the hook must give Core the same itself: its factory (a fixed `component`)
    or its locale and strings (`useLocalizedOptions`).
  - Core's part props merge with the consumer's through `domProps`, typed by the element. A part
    no controller describes spreads `semanticPart(...)` under its own attributes.
  - Page behaviors are thin bindings over Core, one hook each:
    - `useOverlayLayer` (`showOverlay`; `anchored` anchors to `controlOf(content)`; placement
      measured by Core) and `PopupPortal` with the backdrop as the content's sibling. What goes
      through it is on the page a commit after it opened: a `while` effect over the open state
      waits for that (`shown`).
    - `useOutsidePress`, `useFocusTrap`, `useFormReset`.
    - From `headless/hooks/use-page`: `useFocusMoves` (`enter`, `back`, `onlyWhenLost`),
      `useFocusFollowsHighlight`, `tabFrom`, `useDomProperties` (`properties`), and the
      `clearInput` action.
  - Items, from `headless/utils/items`:
    - `collect` by `declared` reads the item parts from the content (`declaredItems`).
    - `collect` by `index` numbers them as they render (`createItemIndex`; `indexedBy` reads the
      number).
    - Either way, Core receives them through `useCollected`, and `has` reads `holds`.
  - Fragments are hand-written hooks in `src/components/fragments/<name>.ts`; none is left since
    Core seeds the Combobox text. `--check` reports a missing or orphaned one.
  - `syncs` the hook does not call itself are told through `useSync` (once on the page, again as
    a value changes); `collect.through` numbers through the named parts (`createItemIndex`'s
    `through`); `partId` is `useId()`; an optional `item` reads its provider's context without
    `requireRoot`; a trigger on the consumer's child gets WUI108 (`useTooltipTriggerRef`).
  - The diagnostics are React's own: `requireRoot`, `useUniqueValue` (an item, or a trigger that
    chooses by its `value`), `useAccessibleNameRef`.
  - Listeners run after the consumer's and respect its `preventDefault`. `refuse` cancels the event
    and stops there.
- **`asChild`.** The headless `Slot` is offered where the plan says (`PartPlan.asChild`): where the
  part's single element holds exactly its consumer's children, or where the blueprint says so
  (Button: the child keeps its own content; the spinner and icons are left out). An element that
  is the consumer's own child (`{ child: true }`) is always a `Slot`.
- **Presets** (`SearchInput`) are a `forwardRef` over the preset part, its props type that part's
  minus what the preset gives.
- **Overwrite guard (React and Vue, 2026-12-17).** In write mode, before writing anything, every
  target that exists must carry the generated header (line 2 starts with `// @generated `).
  Otherwise the generator prints each such file and exits 1, writing nothing: a hand-written or
  untracked file is never overwritten. Neither generator deletes files; `--check` reports a
  generated file no blueprint gives any more, and a person deletes it. Svelte's and Elements'
  generators are to apply the same rule.
- **Generic components.** A blueprint with `typeParameters` prints a generic props interface and
  casts the component to a generic call signature (`<Form schema={…}>` infers what
  `onValidSubmit` receives); inside, each parameter is its bound and the controller's own type
  parameters are `unknown`.
- **A part with no element** (a dialog's root) is a plain function component: its props are its
  own and `id`, no element's props and no ref.
- **Diagnostics from the plan.** WUI104 (`useControlLabelRef`) on a part forwarded to an
  `input`/`select`/`textarea`; WUI105 for an owner-held `checked` also accepts the native
  `onChange`; WUI102 (`useOverlayNameRef`) on a layered part that is a dialog, named by its
  `<Component>Title` part.
- **Gaps fail, by name.**
  - What no headless binding provides is reported, and that component is not written:
    `collect` by `props`, `measure`, `layer.paddingFrom`, `focus.apply`, a runtime action other
    than `clearInput`, or an option a hook lacks. Behavior missing in Core is a Core gap, not
    headless code.
  - A component whose blueprint does not yet say all that React's component offers sits on the
    generator's `HELD` list, each entry with its exact reasons. The list may only shrink.
  - A component that reads or renders an unwritten one waits for it.
  - `--out <dir>` prints every component of the set, held ones included, so it can be
    type-checked and compared.
- **Generated.**
  - Accordion, Badge, Button, ButtonGroup, Card, Combobox, Spinner, Stack and Tabs.
  - Their markup is the old markup plus `data-wui-component`/`data-part` (with `data-variant`/
    `data-size` where the blueprint's `data` names them).
  - Tabs also renders every panel, hiding the inactive ones (`hidden`) where the old one unmounted
    them. `orientation`, `loop` and `activationMode` are Tabs' options, not TabsList's.
  - Combobox is new to the styled layer. Its consumer renders the items that match the text.
- **Generated, later the same day:** the layout and display set (AspectRatio, Code, Container,
  Divider, EmptyState, Grid, Heading, Kbd, Label, ProgressBar, Skeleton, Spacer, Text, Timeline,
  VisuallyHidden), Alert, AppBar, Avatar, AvatarGroup, BottomNav, Breadcrumb, Chip, Link; the
  Field wave (Field, Form, Checkbox, Switch, Input, SearchInput, RadioGroup, Select, Rating,
  InputOTP, ColorPicker, InputNumber); Dialog and Popover. 46 components in all. The headless
  gaps listed before (`field` on `useCheckbox`/`useSwitch`, `useField`'s form options, the open
  models, `useOverlayLayer`'s `padding`) are closed.
- **Held** (2026-12-17, fourth round). `HELD` is empty. Generated in this round: Textarea,
  ToggleGroup, Splitter, Stepper (`Step/`), SpeedDial, FileUpload, Toast and Toaster (`Toaster/`;
  `Toast/toast-store.ts` is the page's queue, no component), Sidebar and SidebarSubMenu,
  CommandPalette (63 written in all, the `PILOT` list naming each). Fifth round: MultiSelect,
  AutoComplete, Slider, Calendar, DatePicker and TreeView generated: 69 written, every component
  with a blueprint. Hand-written still: Chart, DataTable, Editor and Portal (no blueprint).
- **AI components** (2026-12-17, sixth round): all eighteen are generated, 87 written in all.
  - A blueprint with `entry: "ai"` is printed into `src/ai/components/<Name>/` (exported from
    `src/ai-entry.ts`). Its hook is read from `src/ai/headless/<group>/<Name>/use-<name>.ts`, where
    every AI hook is thin over its `@weiui/core/ai` controller; `useAiControllerOptions` counts as
    giving the provider's options.
  - The hand-written headless compound components stay public at `@weiui/react/ai/headless`;
    `StreamingTextView` (a stream driven with `append`, no blueprint) is re-exported from
    `@weiui/react/ai`.
  - `provider: "ai"`: the exported root renders `AiProviderWhenAlone` (an `AiProvider` where
    none is around) over the part, printed as `<Part>Own`. `provided("strings", "ai")` reads
    `useAiConfig().strings`.
  - A part with only `focus.trap` traps without an open state (`useFocusTrap(ref, while)`).
  - In an effect, an `ifElse`/`eq`/`not` over a `call` or `core` is evaluated when the effect
    runs, not in the render; a `defined` test narrows the value the branch reads.
  - Values a hook syncs itself (`useStreamingText`'s `text`) are passed to it by name.
  - Icons `send`, `stop`, `attach`, `remove`, `retry` print as 20px SVGs (`focusable="false"`).

## Elements

Written 2026-12-17 with the pilot set (`packages/elements/scripts/generate.ts`; `pnpm --filter
@weiui/elements generate`, checked by `pnpm check:generated`). Elements prints no markup: the
consumer writes the HTML, and each element upgrades it in place from its plan, compiled to code.

- **Shape.** One module per element family (`src/<family>.ts`): each part's render compiled to a
  function (every expression becomes plain code: `prop` a read, `call` a controller method,
  `core` a named import), the controller's factory call, the models, the page behaviors its parts
  name with their specs, the event map, a class extending `WuiElement` (or `WuiFormElement`) that
  declares its typed properties, `define<Name>()` and the `HTMLElementTagNameMap` entry. Every
  import is static and chosen per family: the runtime helpers it uses (`render`, `hooks`,
  `behaviors`, `form`, `collect`, `context`…), each Core function by name, each strings group, so a
  page pays only for what its elements do. `src/index.ts` (`elementTags`, `defineAll()`),
  `custom-elements.json`, the package's subpath exports and the README's reference come from the
  same plans.
- **Which components are elements.** A plan is an element when it has a controller, a page
  behavior, an element with `on`/`refuse`/`properties`/`formReset`, or an expression that acts
  (`emit`, `update`, `action`, `setOwn`, `listens`, `own`). Every other component (Badge, Card,
  Stack, Spinner…) is classes and attributes only: the README lists its classes, variants, `data`
  and style, and an element that renders it (`use`) compiles its part in.
- **Visual elements** (`scripts/visual.ts`, `src/runtime/visual.ts`) are those others: a component
  with no behavior, each of its parts one element around the consumer's content. A root prop is an
  attribute and a property: a flag, a string, a number, a number or a string, or a number or a
  list of them, whose attribute holds the list as words (`padding-inline="5 2.5"`). One named as a
  member every element has takes its `hostName` (Text's `focus` is `text-focus`), as an interactive
  element's does. A flag declared `optional` is `undefined` while its attribute is absent, where
  `false` is not the same as leaving it out. A type of Core's in a prop (`{ core: … }`) is imported.
- **A small shared core** (`src/runtime/element.ts`), naming no component: it finds the parts (a
  descendant marked `data-part`, owned by the nearest `wui-*` ancestor; form controls and a root's
  own element by tag where nothing marks them), creates the controller, reads props, holds the
  models, re-reads the parts as a `MutationObserver` sees them come and go, and takes everything
  off as the element disconnects. `define()` installs the properties (one per root prop and model,
  read and set through the state) and the observed attributes from the family, then registers it.
  Rendering (`src/runtime/render.ts`) walks the compiled tree over the consumer's nodes: an element
  of the plan matches a consumer node, or is transparent, or is made by the element (marked
  `data-wui-generated`) when nothing of the consumer's goes in it. A slot is filled when the
  consumer wrote content there; a branch not taken hides the consumer's nodes and removes made
  ones. Nothing the consumer wrote is replaced, moved or reordered.
- **An entry's content** (`src/runtime/filled.ts`). For a default slot in an `each` the element has
  a property, `content`: a function of the slot's scope that gives the nodes of one entry. It is
  asked again only for another function or another scope, and an entry that stays keeps its nodes
  where they are. What a blueprint `exposes` is a method of the element's class.
- **Writes** (`src/runtime/patch.ts`) diff per node: Core's attributes over the consumer's
  (`defaults` under them), the plan's classes added and removed alone, style, listeners bound
  once. What the consumer wrote is read from the original, never from Core's write. The plan's
  `on` runs before Core's listener; either is skipped once the event is prevented.
- **Props** are attributes in kebab case on the element, or the root's own native attribute
  (`disabled` on the button); a part's props are `data-*` on the part or its native attribute; a
  `text` prop is the consumer's text. Scalars reflect to attributes; complex values are
  properties. A name the element already has (a form control's `form`) stays the element's: the
  prop is its attribute only. A type parameter of a controller (`Output`) is typed `unknown`.
- **Models** are properties. The element holds each one and hands it to Core as the owner's
  value, so Core never changes one itself: a change dispatches a cancelable `<model>-change` and
  is kept only if not prevented. The attribute is where it starts; set later, it changes the model
  without an event. A list Core keeps as a set is an array on the element.
- **Forms.** A family whose root renders an input of its own given the root's `name` (Select's,
  Combobox's hidden input) is form-associated: that input is not rendered, and `ElementInternals`
  carries its value and `required` validity (Core's `form.valueMissing`). A form anchor
  (`formAnchor`, marked `data-part="hiddenInput"`) is rendered as the plan writes it. Every other
  family upgrades native controls, which take part in forms themselves; `formReset` runs on their
  form's `reset`.
- **Page behaviors** (`src/runtime/behaviors.ts`) are one export each over Core's helpers, made
  per part instance: `layer` (`showOverlay`; focus in and back; the backdrop the consumer's
  `data-part` or one made beside the content), `focus`, `outsidePress` (`enterOverlay`,
  `watchOutsidePress`), `documentKeys`, `syncs`, `active`, `dispose`, `measure`, `effects` (a part
  whose `when` does not hold stays on the page, `hidden`: what `follows` it is undone until it does).
  `collect` and `numbers` (`src/runtime/collect.ts`): items in page order, an item the page hides
  left out.
- **Contexts.** A context of an element family is the nearest ancestor of that tag (its
  controller, re-rendering this one when it changes); one of a visual component is the nearest
  ancestor with its class, its `provides` read from `data-*`.
- **`listens`** is whether the consumer added a listener for the event on the element itself
  (`addEventListener`; `src/runtime/listens.ts`, imported only by a family that asks).
- **Every plan** is generated (since 2026-12-17, third round): each one the rule makes an element,
  the AI families under `src/ai/` (`@weiui/elements/ai`, `defineAllAi()`). A `use` of a part with
  a controller is made as an element (`src/runtime/nest.ts`): one of the family's own public parts
  with its `data-part` and its props as `data-*` (the consumer's, where it wrote one, is used as
  it is); another family's root as that element, its props set as properties, its events heard,
  and defined with it. A registry (`registry`, `registeredAt`; `src/runtime/registry.ts`) is the
  elements that register under the nearest owner, in page order. The AI provider
  (`provided("announcer")`, `provided("announce")`; `src/runtime/ai.ts`) is the nearest element
  around that owns an announcer; a family whose blueprint is the provider owns one when none is
  above it, with its live regions as its last children. A root prop named as a member every
  element has (`title`, `role`) is its attribute only; an event named as a native one (`copy`)
  replaces it in the family's event map. A controller's type parameter is typed as what it takes.
- **The generator never overwrites or deletes a file without its generated header** (the README,
  `package.json` and the manifest excepted: it owns their generated part).
- **Restored on 2026-12-17:** the `open` model of Select, Menu and Tooltip (attribute, property,
  cancelable `open-change`); SelectValue's `placeholder`; `listens`; Form (an element, its
  scenarios are FormValidation's).
- **Plan gaps** (what the hand-written elements did that no plan says yet, so not done):
  - Combobox: `open` and filtering (`open: omit(…)`, `filter: omit(…)`).
  - Popover's `stickyOnScroll` (`omit(…)`).
  - An accordion item's `open`: the item has no model.
  - Menu's `select`: emitted with no detail.
  - Tooltip's trigger as the consumer's own child (`{ child: true }`): not in its plan yet.

## Svelte generator: every component (2026-12-17)

The Svelte generator now prints every blueprint: 86 components, the AI ones under
`@weiui/svelte/ai` (`src/components/ai.ts`, re-exported with `AiProvider` by `src/ai.ts`). It
uses the shared `core-types.ts` (its own copy and the `PILOT` filter are gone), and it never
overwrites or deletes a file that lacks the generated header. Hand-written in `packages/svelte/src`
are only the binding (`binding/`: the controller binding, the page behaviors, collections and
registries, `WeiUIProvider`, `AiProvider` and their live regions, the glyphs) and the
`combobox-seed-input` fragment. Every scenario passes through Svelte's adapter with no known
failure; the server render test renders every fixture and a showcase, and checks that every
blueprint's component is in what it rendered. Each component's scenarios are a test file of
their own (`src/__tests__/behavior/components/<Component>.test.ts`, one call of the shared
`scenarioTests`, its fixtures loaded only there), so a change runs only its component's; a wiring
test checks that every component with scenarios has its file. The server render test stays one
file, as its last check needs every render (`-t "renders the <fixture> fixture"` runs one). What
doing so taught, beyond the section above:

- **No whitespace between siblings.** Svelte keeps whitespace between two nodes as a space, which
  no other runtime renders: an option's name read from its text gained a trailing space. The
  generator writes sibling nodes with nothing between them; what is inside an element or a block
  goes on lines of its own, whose leading and trailing whitespace Svelte drops. A text node of
  only whitespace (a `" "` between a heading and a count, a line break in code) is written as an
  expression (`{" "}`), and inside `pre` everything is on one line.
- **Registration keeps its place.** A registered part may stop rendering its element because of
  where it is (a breadcrumb item past the last shown). Removing its registration then would
  show it again, forever. It registers once, at an empty text node put where its element first
  was, which stays when the element goes, and leaves when the part does.
- **A model Core keeps no value of** (no `default<Model>`, such as TreeView's single `selected`)
  takes what the component wrote as the value: the owner's if bound, the component's own if not.
  The `ownerModel` rule of the section above is for models Core also holds.
- **`listens("update:<model>")`** is Vue's word for an owner that hears of a change. Svelte cannot
  tell `bind:x` from a value given one way, so here, as in React, it is the change callback
  (`on<Model>Change`); a Stepper's steps can be picked when the owner gives `onActiveStepChange`.
  Any other event that is not the part's own is the element's, given through the consumer's
  attributes (`listens("click")` is `rest.onclick`).
- **Type arguments are written.** A generic factory is called with the blueprint's
  `typeArguments` (a component type parameter written as what it extends), else Core's
  defaults, and the root's context is typed with the same: inferred from the options, Form's
  would have been `unknown` against a context of `FormValues`.
- **Trees** are a snippet per `recursive` name, written once at the top of the markup when its
  body reads nothing of the entries around it (StreamingText's inline text, used from many
  places); its list is typed through `Field<T, key>` and `Entry<List>` (`binding/core`), which
  read a field of every member of a union.
- **Names apart.** A part that reads another component's context holds it as `<name>Context`
  (InputOTP has a `form` prop and reads Form); an `each` entry or tree snippet named as a prop or
  snippet is renamed (TreeView's `nodes`, MessageBody's `part`); a Core type named as a part of the
  component, or of one it renders, is imported as `Core<Name>`.
- **Asks** (`PartPlan.asks`): Escape's through Core's content props (`askOnEscape`), the outside
  press's through `useOutsidePress`, focus in and back through `useFocusMoves`
  (`askEnter`/`askBack`), each a cancelable event; `scrollOutside` is `useScrollOutside`.
- **A portal's element goes with whichever went first.** Svelte removes a closing block by its
  own nodes (the moved element) and an unmounting component by its place (the mark left
  behind): the portal's teardown removes the other, else an overlay open at unmount stays on the
  page.
- **A part that renders no element** (Dialog's root, a slot only) takes no attributes and no class.
- **An AI provider of its own.** A root with `provider: "ai"` (MessageList) calls
  `aiProviderWhenAlone(() => announce)` before `useWeiUI()`: with no provider above it, it sets
  its own context, with an announcer, and renders that announcer's live regions after itself.

Gaps in the plan, as they stand:

- Chip renders its remove `button` inside its own `button` when it is both clickable and
  removable: invalid HTML, which Svelte's compiler warns of (`node_invalid_placement_ssr`) and a
  browser re-parents when it reads server-rendered markup.
- A component's `typeParameters` (Form's `Schema`) are written as what they extend: Svelte could
  print them as a generic component (`<script generics="…">`), but the root's context is one type
  for every instance, so the generator does not.
- PromptTrigger renders nothing of its own on the server: its list exists once a trigger
  character is typed. The server render test names it as the one exception.
