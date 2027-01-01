"use client";

/*
 * How each catalog component becomes React elements: which `@weiui/react` exports it needs
 * (`uses`, looked up in the host's component map) and how a node's props, state, children and
 * slots reach them. Plain mapping, no behavior: the components do the rest. Every adapter puts
 * `attrs` (the node's identity, for focus restoration and form errors) on its outermost element.
 * These are the default catalog's; an opt-in group's adapters live in a module of their own
 * (`overlays.tsx`), which only `@weiui/genui/react/extended` brings into a bundle.
 */

import { LINK_REL } from "@weiui/core/ai/links";
import {
  type ComponentType,
  type CSSProperties,
  cloneElement,
  createContext,
  isValidElement,
  type ReactNode,
  useContext,
} from "react";
import { fromLocalDate, isDateRange, toLocalDate } from "../dates";
import type { GenEvent, GenNode, JsonObject, JsonValue } from "../format";
import type { CollectedItem } from "../instances";

/**
 * A component of any props. `never` takes every component (a component's props are checked
 * where it is written, here they come from the catalog); an adapter casts it to what it passes.
 */
export type AnyComponent = ComponentType<never>;

/** The host's components, by their `@weiui/react` export names. */
export type ReactComponents = Readonly<Record<string, AnyComponent | undefined>>;

/** The components an adapter `uses`, all present. */
export type ComponentMap = Record<string, AnyComponent>;

/** What an adapter passes: any props. */
type Open = ComponentType<Record<string, unknown>>;
export const open = (component: AnyComponent | undefined) => component as Open;

/**
 * The attributes for a node's outermost element: its identity (`data-genui-node`,
 * `data-genui-instance`), `aria-invalid`, and, when it has a layout (`createCatalog({ layout })`),
 * its `style`. An adapter that sets a style of its own puts the layout's over it:
 * `style={{ ...own, ...attrs.style }}`.
 */
export interface NodeAttrs {
  readonly [attribute: `data-${string}` | `aria-${string}`]: string | undefined;
  readonly style?: CSSProperties;
}

export interface NodeState {
  readonly value: JsonValue | undefined;
  set(value: JsonValue): void;
}

export interface AdapterProps {
  readonly node: GenNode;
  /** Validated props, bound values included. */
  readonly props: Readonly<Record<string, JsonValue>>;
  readonly state: NodeState | undefined;
  readonly children: ReactNode;
  readonly slots: Readonly<Record<string, ReactNode>>;
  /** Fires an event of this node; a component that `submits` gives the values it submits. */
  readonly fire: (event: GenEvent, values?: JsonObject) => void;
  /** The components this adapter `uses`, all present. */
  readonly C: Readonly<ComponentMap>;
  /** Attributes for the outermost element: the node's identity, and its layout's style. */
  readonly attrs: NodeAttrs;
  /** The language the interface formats in. */
  readonly locale: string;
  /** The first value of a part among this node's descendants (the first tab, for a default). */
  readonly firstValue: (part: string) => string | undefined;
  /** The text of the part with this value among this node's descendants (a Select's choice). */
  readonly labelOf: (part: string, value: string) => string | undefined;
  /** The items of a part the adapter `collects`, as they show now. */
  readonly items: (part: string) => readonly CollectedItem[];
  /** What an item's child nodes render (a Splitter panel's content). */
  readonly contentOf: (item: CollectedItem) => ReactNode;
  /** Fires an event of a collected item's own node (a menu item's `press`). */
  readonly fireItem: (item: CollectedItem, event: GenEvent) => void;
  /**
   * For a component that is itself the form (Form): checks the controls inside as the form GenUI
   * wraps a node in does, marks the invalid ones, and gives the values to submit, or each invalid
   * control's error by its `name` (its id when it has none).
   */
  readonly checkForm: () => FormCheck;
  /**
   * The one child node of a part whose children are one node (an overlay's trigger), as the
   * element its component's `asChild` merges props onto: they reach the child node's own element.
   */
  readonly onlyChild: ReactNode;
  /**
   * The props such a part merges onto this node's element (the trigger's state, handlers and
   * ref), when this node is its one child: the adapter spreads them on its outermost element,
   * under its own props, and runs its own handler first.
   */
  readonly handed: Readonly<Record<string, unknown>> | undefined;
  /**
   * Where content the component would move out of its place goes (a Portal's, an overlay's):
   * `undefined` where the host leaves that to each component (the body, the browser's top layer);
   * otherwise the host asked for a contained interface (`GenUI`'s `contained`), and this is the
   * element at the end of its region such content renders into, `null` until it is there.
   */
  readonly container: HTMLElement | null | undefined;
  /** In a view, a VirtualList's rows: how many, and each drawn by its place. */
  readonly rows?: Rows | undefined;
  /** In a view, the application's own components by the names a Block gives. */
  readonly blocks?: Readonly<Record<string, AnyComponent>> | undefined;
}

export interface Rows {
  readonly keys: readonly string[];
  readonly draw: (index: number) => ReactNode;
  /** What stands in the list's place when it is empty. */
  readonly empty: ReactNode;
}

/** What GenUI's form check found: the values to submit, or the errors that stop it. */
export type FormCheck =
  | { readonly values: JsonObject }
  | { readonly errors: readonly { readonly name: string; readonly message: string }[] };

export interface Adapter {
  readonly uses: readonly string[];
  /**
   * Parts the component takes as data (its `options`, `nodes`, panels): they are read from the
   * plan and passed as `items`, and their own nodes render nothing.
   */
  readonly collects?: readonly string[];
  /**
   * For a collected part that groups items of another (a menu's group, its items), by part: the
   * part its `items` are. @default the same part (a tree's branch)
   */
  readonly groups?: Readonly<Record<string, string>>;
  readonly render: ComponentType<AdapterProps>;
  /**
   * The component submits by itself (a prompt box, a feedback form): its adapter fires `submit`
   * with the values it submits, and its node is not wrapped in a form of GenUI's.
   */
  readonly submits?: true;
}

export const omit = (props: Readonly<Record<string, JsonValue>>, ...names: string[]) => {
  const out: Record<string, JsonValue> = {};
  for (const [key, value] of Object.entries(props)) if (!names.includes(key)) out[key] = value;
  return out;
};

const list = (value: JsonValue | undefined): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

const text = (value: JsonValue | undefined): string => (typeof value === "string" ? value : "");

/** A records prop's rows (a table's, a chart's): the validated list, each a flat object. */
export const records = (value: JsonValue | undefined): JsonObject[] =>
  Array.isArray(value)
    ? value.filter(
        (item): item is JsonObject =>
          typeof item === "object" && item !== null && !Array.isArray(item),
      )
    : [];

/** A part the component takes as data: its owner renders it. */
export const collected: Adapter = { uses: [], render: () => null };

/** The identity of a collected item's node, for the element its owner draws for it. */
export const itemAttrs = (item: CollectedItem) => ({
  "data-genui-node": item.id,
  "data-genui-instance": item.key,
});

/** A list's items as `{ value, label }` options, with what else each holds. */
const optionsOf = (items: readonly CollectedItem[]) =>
  items.map(({ props }) => ({
    ...props,
    value: text(props.value),
    label: text(props.label),
  }));

/**
 * The node's attributes on an element of its own, for a component that takes none: what focus
 * restoration and forms find it by. The element has no box (`display: contents`) and no role,
 * unless the node has a layout: then it is the node's box, the component laid out inside it.
 */
export function Contents({ attrs, children }: { attrs: NodeAttrs; children: ReactNode }) {
  // A view has no element its document does not say: what goes on the node goes on the component.
  if (useContext(BareContext)) {
    return isValidElement(children) ? cloneElement(children, attrs as object) : children;
  }
  const { "aria-invalid": invalid, style, ...rest } = attrs;
  return (
    <div
      {...rest}
      data-genui-invalid={invalid === "true" ? "" : undefined}
      style={style ?? CONTENTS}
    >
      {children}
    </div>
  );
}
const CONTENTS = { display: "contents" } as const;
/** Set in a view (`GenView`): no element of GenUI's own around a component that takes none. */
export const BareContext = createContext(false);

/** A date state as a component takes it: one `Date`, or the two ends of a range. */
function dateProps(value: JsonValue | undefined, range: boolean, set: (value: JsonValue) => void) {
  if (range) {
    const ends = isDateRange(value)
      ? [toLocalDate(value.start) ?? null, toLocalDate(value.end) ?? null]
      : [null, null];
    return {
      mode: "range",
      range: ends,
      onRangeChange: ([start, end]: [Date, Date]) =>
        set({ start: fromLocalDate(start), end: fromLocalDate(end) }),
    };
  }
  return {
    mode: "single",
    value: toLocalDate(value) ?? null,
    onValueChange: (date: Date | null) => set(date === null ? null : fromLocalDate(date)),
  };
}

/** `minDate` / `maxDate` as `Date`s. */
function dateLimits(props: Readonly<Record<string, JsonValue>>) {
  const out: Record<string, Date> = {};
  for (const name of ["minDate", "maxDate"]) {
    const date = toLocalDate(props[name]);
    if (date !== undefined) out[name] = date;
  }
  return out;
}

interface TreeNodeData {
  id: string;
  label: string;
  disabled?: boolean;
  children?: TreeNodeData[];
}

const treeOf = (items: readonly CollectedItem[]): TreeNodeData[] =>
  items.map(({ props, items: branch }) => ({
    id: text(props.value),
    label: text(props.label),
    ...(props.disabled === true ? { disabled: true } : {}),
    ...(branch.length === 0 ? {} : { children: treeOf(branch) }),
  }));

/** `<Name {...props}>{children}</Name>`. */
export function plain(name: string, takesChildren = true): Adapter {
  return {
    uses: [name],
    render: ({ C, props, attrs, children }) => {
      const Component = open(C[name]);
      return takesChildren ? (
        <Component {...props} {...attrs}>
          {children}
        </Component>
      ) : (
        <Component {...props} {...attrs} />
      );
    },
  };
}

export function withAccessibleName(props: Readonly<Record<string, JsonValue>>) {
  const { label, ...rest } = props;
  return typeof label === "string" ? { ...rest, "aria-label": label } : rest;
}

/** Adapters by catalog name: `Card`, `Card.header`. */
/**
 * An overlay's content that takes `inline` (rendered where it is written, not moved to `to`): in
 * a contained interface it is asked to stay in its place.
 */
export const inlineIn = (container: HTMLElement | null | undefined, placed = true) =>
  placed && container !== undefined ? { inline: true } : {};

export const adapters: Readonly<Record<string, Adapter>> = {
  Stack: plain("Stack"),
  Grid: plain("Grid"),
  Container: plain("Container"),
  Card: plain("Card"),
  "Card.header": plain("CardHeader"),
  "Card.content": plain("CardContent"),
  "Card.footer": plain("CardFooter"),
  Divider: plain("Divider", false),
  Heading: plain("Heading"),
  Text: plain("Text"),
  Code: plain("Code"),
  Kbd: plain("Kbd"),
  Badge: plain("Badge"),
  Chip: plain("Chip"),
  ProgressBar: plain("ProgressBar", false),
  Spinner: plain("Spinner", false),
  Skeleton: plain("Skeleton", false),
  Avatar: plain("Avatar", false),
  ButtonGroup: plain("ButtonGroup"),
  UsageMeter: plain("UsageMeter", false),
  Link: {
    uses: ["Link"],
    render: ({ C, props, attrs, children }) => {
      const Link = open(C.Link);
      return (
        <Link {...props} {...attrs} rel={LINK_REL}>
          {children}
        </Link>
      );
    },
  },
  Alert: {
    uses: ["Alert"],
    render: ({ C, props, attrs, children, slots }) => {
      const Alert = open(C.Alert);
      return (
        <Alert {...props} {...attrs} action={slots.action}>
          {children}
        </Alert>
      );
    },
  },
  EmptyState: {
    uses: ["EmptyState"],
    render: ({ C, props, attrs, slots }) => {
      const EmptyState = open(C.EmptyState);
      return <EmptyState {...props} {...attrs} action={slots.action} />;
    },
  },
  Button: {
    uses: ["Button"],
    render: ({ C, props, attrs, children, fire, handed }) => {
      const Button = open(C.Button);
      const { onClick, ...given } = handed ?? {};
      return (
        <Button
          {...given}
          {...props}
          type={props.type ?? "button"}
          {...attrs}
          onClick={(event: unknown) => {
            fire("press");
            if (typeof onClick === "function") onClick(event);
          }}
        >
          {children}
        </Button>
      );
    },
  },
  Field: plain("Field"),
  "Field.label": plain("FieldLabel"),
  "Field.description": plain("FieldDescription"),
  Input: {
    uses: ["Input"],
    render: ({ C, props, attrs, state }) => {
      const Input = open(C.Input);
      return (
        <Input
          {...withAccessibleName(omit(props, "value"))}
          {...attrs}
          value={typeof state?.value === "string" ? state.value : ""}
          onChange={(event: { target: { value: string } }) => state?.set(event.target.value)}
        />
      );
    },
  },
  Textarea: {
    uses: ["Textarea"],
    render: ({ C, props, attrs, state }) => {
      const Textarea = open(C.Textarea);
      return (
        <Textarea
          {...withAccessibleName(omit(props, "value"))}
          {...attrs}
          value={typeof state?.value === "string" ? state.value : ""}
          onChange={(event: { target: { value: string } }) => state?.set(event.target.value)}
        />
      );
    },
  },
  Checkbox: {
    uses: ["Checkbox"],
    render: ({ C, props, attrs, state }) => {
      const Checkbox = open(C.Checkbox);
      return (
        <Checkbox
          {...omit(props, "checked")}
          {...attrs}
          checked={state?.value === true}
          onCheckedChange={(checked: boolean) => state?.set(checked)}
        />
      );
    },
  },
  Switch: {
    uses: ["Switch"],
    render: ({ C, props, attrs, state }) => {
      const Switch = open(C.Switch);
      return (
        <Switch
          {...omit(props, "checked")}
          {...attrs}
          checked={state?.value === true}
          onCheckedChange={(checked: boolean) => state?.set(checked)}
        />
      );
    },
  },
  RadioGroup: {
    uses: ["RadioGroup"],
    render: ({ C, props, attrs, state, children }) => {
      const RadioGroup = open(C.RadioGroup);
      return (
        <RadioGroup
          {...withAccessibleName(omit(props, "value"))}
          {...attrs}
          value={typeof state?.value === "string" ? state.value : ""}
          onValueChange={(value: string) => state?.set(value)}
        >
          {children}
        </RadioGroup>
      );
    },
  },
  "RadioGroup.item": plain("RadioGroupItem", false),
  Select: {
    uses: ["Select", "SelectTrigger", "SelectValue", "SelectContent"],
    render: ({ C, props, attrs, state, children, labelOf }) => {
      const Select = open(C.Select);
      const Trigger = open(C.SelectTrigger);
      const Value = open(C.SelectValue);
      const Content = open(C.SelectContent);
      const { placeholder, label, name, required, disabled } = props;
      const value = typeof state?.value === "string" ? state.value : "";
      // The list is not drawn until it opens: the trigger shows the chosen item's text meanwhile.
      const chosen = value === "" ? undefined : labelOf("item", value);
      return (
        <Select
          value={value}
          onValueChange={(value: string) => state?.set(value)}
          name={name}
          required={required}
        >
          <Trigger {...attrs} aria-label={label} disabled={disabled}>
            <Value placeholder={chosen ?? placeholder} />
          </Trigger>
          <Content>{children}</Content>
        </Select>
      );
    },
  },
  "Select.item": plain("SelectItem"),
  Slider: {
    uses: ["Slider"],
    render: ({ C, props, attrs, state }) => {
      const Slider = open(C.Slider);
      const values = Array.isArray(state?.value)
        ? state.value.filter((item): item is number => typeof item === "number")
        : [];
      const min = typeof props.min === "number" ? props.min : 0;
      const range = values.length === 2;
      return (
        <Slider
          {...omit(props, "value")}
          {...attrs}
          value={range ? values : (values[0] ?? min)}
          onValueChange={(value: number | number[]) =>
            state?.set(Array.isArray(value) ? value : [value])
          }
        />
      );
    },
  },
  InputNumber: {
    uses: ["InputNumber"],
    render: ({ C, props, attrs, state, locale }) => {
      const InputNumber = open(C.InputNumber);
      return (
        <InputNumber
          {...withAccessibleName(omit(props, "value"))}
          {...attrs}
          locale={locale}
          value={typeof state?.value === "number" ? state.value : undefined}
          onValueChange={(value: number) => state?.set(value)}
        />
      );
    },
  },
  ToggleGroup: {
    uses: ["ToggleGroup"],
    render: ({ C, props, attrs, state, children }) => {
      const ToggleGroup = open(C.ToggleGroup);
      const values = list(state?.value);
      const multiple = props.type === "multiple";
      return (
        <ToggleGroup
          {...omit(props, "value")}
          {...attrs}
          value={multiple ? values : (values[0] ?? "")}
          onValueChange={(value: string | string[]) =>
            state?.set(Array.isArray(value) ? value : value === "" ? [] : [value])
          }
        >
          {children}
        </ToggleGroup>
      );
    },
  },
  "ToggleGroup.item": plain("ToggleGroupItem"),
  Tabs: {
    uses: ["Tabs"],
    render: ({ C, attrs, state, children, firstValue }) => {
      const Tabs = open(C.Tabs);
      const value = typeof state?.value === "string" ? state.value : firstValue("trigger");
      return (
        <Tabs {...attrs} value={value} onValueChange={(next: string) => state?.set(next)}>
          {children}
        </Tabs>
      );
    },
  },
  "Tabs.list": plain("TabsList"),
  "Tabs.trigger": plain("TabsTrigger"),
  "Tabs.content": plain("TabsContent"),
  Accordion: {
    uses: ["Accordion"],
    render: ({ C, props, attrs, state, children }) => {
      const Accordion = open(C.Accordion);
      return (
        <Accordion
          {...omit(props, "value")}
          {...attrs}
          value={list(state?.value)}
          onValueChange={(value: string[]) => state?.set(value)}
        >
          {children}
        </Accordion>
      );
    },
  },
  "Accordion.item": plain("AccordionItem"),
  "Accordion.trigger": plain("AccordionTrigger"),
  "Accordion.content": plain("AccordionContent"),
  Combobox: {
    uses: ["AutoComplete"],
    collects: ["item"],
    render: ({ C, props, attrs, state, items }) => {
      const AutoComplete = open(C.AutoComplete);
      return (
        <Contents attrs={attrs}>
          <AutoComplete
            {...omit(props, "value")}
            options={optionsOf(items("item"))}
            allowCustomValue={false}
            value={text(state?.value)}
            onValueChange={(value: string) => state?.set(value)}
          />
        </Contents>
      );
    },
  },
  "Combobox.item": collected,
  AutoComplete: {
    uses: ["AutoComplete"],
    collects: ["item"],
    render: ({ C, props, attrs, state, items }) => {
      const AutoComplete = open(C.AutoComplete);
      return (
        <Contents attrs={attrs}>
          <AutoComplete
            {...omit(props, "inputValue")}
            options={optionsOf(items("item"))}
            allowCustomValue
            inputValue={text(state?.value)}
            onInputValueChange={(value: string) => state?.set(value)}
          />
        </Contents>
      );
    },
  },
  "AutoComplete.item": collected,
  MultiSelect: {
    uses: ["MultiSelect"],
    collects: ["item"],
    render: ({ C, props, attrs, state, items }) => {
      const MultiSelect = open(C.MultiSelect);
      return (
        <Contents attrs={attrs}>
          <MultiSelect
            {...omit(props, "value")}
            options={optionsOf(items("item"))}
            value={list(state?.value)}
            onValueChange={(value: string[]) => state?.set(value)}
          />
        </Contents>
      );
    },
  },
  "MultiSelect.item": collected,
  Transfer: {
    uses: ["Transfer"],
    collects: ["item"],
    render: ({ C, props, attrs, state, items }) => {
      const Transfer = open(C.Transfer);
      return (
        <Contents attrs={attrs}>
          <Transfer
            {...omit(props, "targetValues")}
            sourceItems={optionsOf(items("item"))}
            targetValues={list(state?.value)}
            onTargetValuesChange={(values: string[]) => state?.set(values)}
          />
        </Contents>
      );
    },
  },
  "Transfer.item": collected,
  TreeView: {
    uses: ["TreeView"],
    collects: ["item"],
    render: ({ C, props, attrs, state, items }) => {
      const TreeView = open(C.TreeView);
      const chosen = list(state?.value);
      const selection =
        props.selectionMode === "multiple"
          ? {
              selectedIds: chosen,
              onSelectedIdsChange: (ids: string[]) => state?.set(ids),
            }
          : { selected: chosen[0] ?? "", onSelectedChange: (id: string) => state?.set([id]) };
      return (
        <Contents attrs={attrs}>
          <TreeView {...omit(props, "selectedIds")} nodes={treeOf(items("item"))} {...selection} />
        </Contents>
      );
    },
  },
  "TreeView.item": collected,
  ColorPicker: {
    uses: ["ColorPicker"],
    render: ({ C, props, attrs, state }) => {
      const ColorPicker = open(C.ColorPicker);
      const value = text(state?.value);
      return (
        <Contents attrs={attrs}>
          <ColorPicker
            {...omit(props, "value")}
            value={value === "" ? undefined : value}
            onValueChange={(color: string) => state?.set(color)}
          />
        </Contents>
      );
    },
  },
  Rating: {
    uses: ["Rating"],
    render: ({ C, props, attrs, state }) => {
      const Rating = open(C.Rating);
      return (
        <Contents attrs={attrs}>
          <Rating
            {...omit(props, "value")}
            value={typeof state?.value === "number" ? state.value : 0}
            onValueChange={(value: number) => state?.set(value)}
          />
        </Contents>
      );
    },
  },
  Calendar: {
    uses: ["Calendar"],
    render: ({ C, props, attrs, state, locale }) => {
      const Calendar = open(C.Calendar);
      const set = (value: JsonValue) => state?.set(value);
      return (
        <Contents attrs={attrs}>
          <Calendar
            {...omit(props, "value", "minDate", "maxDate")}
            {...dateLimits(props)}
            {...dateProps(state?.value, props.mode === "range", set)}
            locale={locale}
          />
        </Contents>
      );
    },
  },
  DatePicker: {
    uses: ["DatePicker"],
    render: ({ C, props, attrs, state, locale }) => {
      const DatePicker = open(C.DatePicker);
      const set = (value: JsonValue) => state?.set(value);
      return (
        <Contents attrs={attrs}>
          <DatePicker
            {...omit(props, "value", "minDate", "maxDate")}
            {...dateLimits(props)}
            {...dateProps(state?.value, props.mode === "range", set)}
            locale={locale}
          />
        </Contents>
      );
    },
  },
  TimePicker: {
    uses: ["TimePicker"],
    render: ({ C, props, attrs, state, locale }) => {
      const TimePicker = open(C.TimePicker);
      const value = text(state?.value);
      return (
        <Contents attrs={attrs}>
          <TimePicker
            {...omit(props, "value")}
            value={value === "" ? null : value}
            onValueChange={(time: string | null) => state?.set(time)}
            locale={locale}
          />
        </Contents>
      );
    },
  },
  Pagination: {
    uses: ["Pagination"],
    render: ({ C, props, attrs, state }) => {
      const Pagination = open(C.Pagination);
      return (
        <Contents attrs={attrs}>
          <Pagination
            {...omit(props, "page")}
            page={typeof state?.value === "number" ? state.value : 1}
            onPageChange={(page: number) => state?.set(page)}
          />
        </Contents>
      );
    },
  },
  Stepper: {
    uses: ["Stepper", "Step", "StepSeparator"],
    collects: ["step"],
    render: ({ C, props, attrs, items }) => {
      const Stepper = open(C.Stepper);
      const Step = open(C.Step);
      const Separator = open(C.StepSeparator);
      // Stepper numbers its own children; a step here is drawn from its node, so it is numbered here.
      return (
        <Stepper {...props} {...attrs}>
          {items("step").flatMap((step, index) => [
            ...(index === 0 ? [] : [<Separator key={`${step.key}-separator`} index={index - 1} />]),
            <Step key={step.key} {...step.props} {...itemAttrs(step)} index={index} />,
          ])}
        </Stepper>
      );
    },
  },
  "Stepper.step": collected,
  Timeline: plain("Timeline"),
  "Timeline.item": plain("TimelineItem", false),
  Splitter: {
    uses: ["Splitter", "SplitterPanel"],
    collects: ["panel"],
    render: ({ C, props, attrs, state, items, contentOf }) => {
      const Splitter = open(C.Splitter);
      const Panel = open(C.SplitterPanel);
      const sizes = Array.isArray(state?.value)
        ? state.value.filter((size): size is number => typeof size === "number")
        : [];
      const panels = items("panel");
      return (
        <Contents attrs={attrs}>
          <Splitter
            {...omit(props, "sizes")}
            {...(sizes.length === panels.length ? { sizes } : {})}
            onSizesChange={(next: number[]) => state?.set(next)}
          >
            {/* Splitter reads its panels from its children: each must be a SplitterPanel. */}
            {panels.map((panel) => (
              <Panel key={panel.key} {...panel.props}>
                {contentOf(panel)}
              </Panel>
            ))}
          </Splitter>
        </Contents>
      );
    },
  },
  "Splitter.panel": collected,
};
