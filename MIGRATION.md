# Migrating to the consistent API

This release makes WeiUI's public names follow one rule set, once, before the library is published under its coming name. There are no aliases and no deprecation period: the old names are gone. One codemod rewrites them:

```bash
npx weiui migrate src            # dry run: lists every rewrite, and what it could not rewrite
npx weiui migrate src --write    # applies them
npx weiui migrate src --write --package-names   # also moves @weiui/* imports to @wx-dev/ui/*
```

It reads `.ts`, `.tsx`, `.jsx` (and the code blocks of `.md` / `.mdx` pages) with the project's own TypeScript compiler, rewrites JSX props of components imported from WeiUI, the options object given to WeiUI hooks and controller factories, and import paths, and changes nothing else in the file. What it cannot rewrite safely — props passed through a spread, options passed as a variable, a value given as an expression, a change that is more than a new name — it prints with file and line, for you to finish by hand.

The table below is the codemod's table (`packages/mcp/src/migration/renames.ts`), written out.

## The rules

`scripts/check-api-consistency.mjs` checks them on every Core option and every React prop:

- **State** a consumer can own is `x` / `defaultX` / `onXChange` — the same names in Core and React.
- A value reports through **`onValueChange`**; WeiUI declares no `onChange` of its own (the platform's `onChange` on a native input passes through).
- **Callbacks** are `on<Thing>`, value first, at most a details object second.
- **Booleans** are bare adjectives (`disabled`, `readOnly`, `required`, `invalid`, `loop`, `modal`) or base-form verbs (`allowClear`, `showCount`) — never `isX`, `hasX`, `allowsX`.
- **`orientation`** is `"horizontal" | "vertical"`.
- **Placement** is `side` (`top | bottom | start | end`; `start`/`end` follow the writing direction; physical `left | right` stay where they were accepted before) and `align` (`start | center | end`).
- **Sizes** are `sm | md | lg`, with `xs` / `xl` where a scale goes further.
- **Intent** is `color`, with the values `default primary success warning destructive info`.
- **Time**: a wait is `…Delay`, a length `…Duration`, both in milliseconds.

## Renamed props (React)

| Component         | Old                                     | New                                                    | Note                                                                    |
| ----------------- | --------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------- |
| `Accordion`       | `defaultExpanded`                       | `defaultValue`                                         | beside `value` / `onValueChange`                                        |
| `Alert`           | `variant`                               | `color`                                                | the root keeps `data-variant`                                           |
| `AutoComplete`    | `onChange`                              | `onValueChange`                                        |                                                                         |
| `AutoComplete`    | `onInputChange`                         | `onInputValueChange`                                   |                                                                         |
| `AutoComplete`    | `allowsCustomValue`                     | `allowCustomValue`                                     |                                                                         |
| `Calendar`        | `onChange`                              | `onValueChange`                                        |                                                                         |
| `Calendar`        | `rangeValue`                            | `range`                                                | as Core, beside `onRangeChange`                                         |
| `ColorPicker`     | `onChange`                              | `onValueChange`                                        |                                                                         |
| `DataTable`       | `size`                                  | `density`                                              | `"comfortable" \| "dense"`; the root's `data-size` is `data-density`    |
| `DatePicker`      | `onChange`                              | `onValueChange`                                        |                                                                         |
| `DatePicker`      | `rangeValue`                            | `range`                                                |                                                                         |
| `Editor`          | `onChange`                              | `onValueChange`                                        |                                                                         |
| `Editor`          | `onChangeMarkdown`                      | `onMarkdownChange`                                     |                                                                         |
| `FileUpload`      | `onChange`                              | `onFilesChange`                                        | they were the same callback                                             |
| `InputNumber`     | `onChange`                              | `onValueChange`                                        |                                                                         |
| `InputOTP`        | `onChange`                              | `onValueChange`                                        |                                                                         |
| `MultiSelect`     | `onChange`                              | `onValueChange`                                        |                                                                         |
| `Rating`          | `onChange`                              | `onValueChange`                                        |                                                                         |
| `Sidebar`         | `defaultOpen` / `open` / `onOpenChange` | `defaultCollapsed` / `collapsed` / `onCollapsedChange` | `open` always meant collapsed: same values                              |
| `Slider`          | `onChange`                              | `onValueChange`                                        |                                                                         |
| `Slider`          | `onRangeChange`                         | `onValueChange`                                        | with `mode="range"`, `onValueChange` gets the `[low, high]` pair        |
| `Stepper`         | `onStepClick`                           | `onActiveStepChange`                                   |                                                                         |
| `TimelineItem`    | `color="danger"`                        | `color="destructive"`                                  | a value                                                                 |
| `ToggleGroup`     | `onChange`                              | `onValueChange`                                        |                                                                         |
| `Tooltip`         | `delay`                                 | `openDelay`                                            | beside `closeDelay`                                                     |
| `TooltipProvider` | `delayDuration`                         | `openDelay`                                            | `skipDelayDuration` is unchanged                                        |
| `toast`           | `toast.error(…)`                        | `toast.destructive(…)`                                 | `toast.promise({ error })` is unchanged: it names the promise's outcome |

## Renamed options (hooks of `@weiui/react/headless`, controllers of `@weiui/core`)

| Function                                                                      | Old                 | New                  |
| ----------------------------------------------------------------------------- | ------------------- | -------------------- |
| `useAlert`, `createAlertController`                                           | `variant`           | `color`              |
| `useAutoComplete`, `createAutocompleteController`, `createComboboxController` | `allowsCustomValue` | `allowCustomValue`   |
| `useCalendar`, `useDatePicker`                                                | `onChange`          | `onValueChange`      |
| `useCalendar`, `useDatePicker`                                                | `rangeValue`        | `range`              |
| `useColorPicker`, `createColorPickerController`                               | `onChange`          | `onValueChange`      |
| `useFileUpload`, `createFileUploadController`                                 | `onChange`          | `onFilesChange`      |
| `useInputOTP`, `createInputOTPController`                                     | `onChange`          | `onValueChange`      |
| `useStepper`                                                                  | `onStepClick`       | `onActiveStepChange` |
| `createStepperController`                                                     | `onStepSelect`      | `onActiveStepChange` |
| `useTooltip`, `createTooltipController`                                       | `delay`             | `openDelay`          |

## Changes the codemod reports instead of making

| Where                                                 | Old                         | New                                                                                                |
| ----------------------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------- |
| `Transfer`, `useTransfer`, `createTransferController` | `onChange(source, target)`  | `onTargetValuesChange(values, { source, target })`: one callback, the lists in its second argument |
| `useFloatingMenu`                                     | `placement: "bottom-start"` | `side: "bottom", align: "start"`                                                                   |

## Added, not renamed

- `Menu`, `Popover`, `Tooltip`: `side` also takes `start` / `end`, which follow the writing direction.
- `Checkbox`, `Switch`: `onCheckedChange(checked)` beside the platform's `onChange(event)`.
- `SelectItem`, `ComboboxItem` (unstyled layer): `disabled`.
- Unstyled `Accordion`: `value` / `onValueChange` beside `defaultValue`.
- Unstyled `Select` keeps focus on its trigger while the list is open (the trigger points at the highlighted option with `aria-activedescendant`), as the combobox pattern does.

## Package names (`--package-names`)

The single package ships every runtime as a subpath of `@wx-dev/ui`. `weiui migrate --package-names` rewrites every `@weiui/<pkg>` import, export, `import()`, `require()` and `vi.mock()` path:

| Old                                                                          | New                                                          |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `@weiui/react`                                                               | `@wx-dev/ui/react`                                           |
| `@weiui/react/headless`                                                      | `@wx-dev/ui/react/headless`                                  |
| `@weiui/react/editor`, `/data-table`, `/chart`                               | `@wx-dev/ui/react/editor`, `/data-table`, `/chart`           |
| `@weiui/core` (and `/controllers`, `/dom`, `/registry`, `/spec`, `/anatomy`) | `@wx-dev/ui/core` (and the same subpaths)                    |
| `@weiui/css`                                                                 | `@wx-dev/ui/css`                                             |
| `@weiui/tokens`                                                              | `@wx-dev/ui/tokens`                                          |
| `@weiui/icons`                                                               | `@wx-dev/ui/icons`                                           |
| `@weiui/vue`, `@weiui/svelte`, `@weiui/elements`                             | `@wx-dev/ui/vue`, `@wx-dev/ui/svelte`, `@wx-dev/ui/elements` |

Leave it off until the `@wx-dev/ui` package is published.
