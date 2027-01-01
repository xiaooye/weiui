"use client";

/*
 * How a view's components are drawn: from the same table the compiler prints from
 * (`compile/table.ts`), so a view drawn at run time and one compiled are the same elements. The few
 * whose code is more than their props have an adapter here; those that read their items as data
 * share the generated interface's.
 */

import type { ReactNode } from "react";
import { emitOf, exportOf, MEDIA_IMAGE, SPANS } from "../compile/table";
import type { GenEvent, JsonObject, JsonValue } from "../format";
import { viewCatalogData } from "../host";
import type { CollectedItem } from "../instances";
import { fromDay, fromDays, toDay, toDays } from "../ops";
import { BLOCK } from "../validate";
import {
  type Adapter,
  type AdapterProps,
  adapters,
  collected,
  inlineIn,
  omit,
  open,
} from "./adapters";
import { extendedAdapters } from "./extended";

type Handler = (...args: unknown[]) => unknown;
type Given = Record<string, unknown>;

/** The element's attributes, a handler among them run after the node's own. */
function over(own: Given, attrs: object): Given {
  const out: Given = { ...own, ...attrs };
  for (const [name, above] of Object.entries(attrs)) {
    const mine = own[name];
    if (typeof mine === "function" && typeof above === "function") {
      out[name] = (...args: unknown[]) => {
        (mine as Handler)(...args);
        (above as Handler)(...args);
      };
    }
  }
  return out;
}

/** In a contained view: what stays where it is written, and what is not modal to the page. */
const INLINE: ReadonlySet<string> = new Set([
  "Dialog.content",
  "Drawer.content",
  "Tooltip.content",
]);
const MODAL: ReadonlySet<string> = new Set(["Dialog", "Popover"]);
const DATED: ReadonlySet<string> = new Set(["Calendar", "DatePicker"]);

/** A component by the table: its state, its events, its slots. */
function fromTable(name: string, state: string | undefined, takesChildren: boolean): Adapter {
  const emit = emitOf(name);
  const component = exportOf(name);
  return {
    uses: [component],
    ...(emit.on?.submit === undefined ? {} : { submits: true as const }),
    render: ({
      C,
      node,
      props,
      attrs,
      slots,
      children,
      state: held,
      fire,
      onlyChild,
      firstValue,
      container,
    }) => {
      const Component = open(C[component]);
      const given: Given = { ...emit.fixed, ...(state === undefined ? props : omit(props, state)) };
      const dated = DATED.has(name);
      const range = dated && node.props.mode === "range";
      if (dated) {
        for (const limit of ["min", "max", "minDate", "maxDate"])
          if (typeof given[limit] === "string") given[limit] = toDay(given[limit]) ?? undefined;
      }
      Object.assign(given, slots);

      if (state !== undefined && emit.state !== undefined) {
        const bound = node.bind[state] !== undefined;
        const { change, initial, closes } = emit.state;
        const prop = range ? "range" : bound || initial === undefined ? state : initial;
        // Tabs with nothing said start on the first.
        const value =
          props[state] ?? (name === "Tabs" && !bound ? firstValue("trigger") : undefined);
        if (value !== undefined || bound) {
          given[prop] = !dated
            ? value
            : range
              ? toDays(value as Parameters<typeof toDays>[0])
              : toDay(value as string);
        }
        const changed = range ? "onRangeChange" : change;
        if (changed !== undefined) {
          given[changed] = (next: unknown) => {
            held?.set(
              (!dated
                ? next
                : range
                  ? fromDays(next as Parameters<typeof fromDays>[0])
                  : fromDay(next as Date | null)) as JsonValue,
            );
            if (next === false && emit.on?.dismiss === undefined) fire("dismiss");
          };
        }
        if (closes !== undefined) {
          given[closes] = () => {
            if (bound) held?.set(false);
            fire("dismiss");
          };
        }
      }
      for (const [event, handler] of Object.entries(emit.on ?? {})) {
        if (node.on[event as GenEvent] === undefined) continue;
        given[handler] = emit.gives?.includes(event as GenEvent)
          ? (value: JsonValue) => fire(event as GenEvent, { value })
          : () => fire(event as GenEvent);
      }
      const words = SPANS.has(name) && given.as === "span";
      if (words) {
        delete given.as;
        given.asChild = true;
      }
      if (container !== undefined) {
        if (INLINE.has(name)) given.inline = true;
        if (MODAL.has(name)) given.modal = false;
        if (name === "Portal") {
          // Nothing until the end of the view is there to hold it.
          if (container === null) return null;
          given.container = container;
        }
      }
      const inside = words ? <span>{children}</span> : (onlyChild ?? children);
      const all = emit.boxless === true ? given : over(given, attrs);
      return takesChildren ? <Component {...all}>{inside}</Component> : <Component {...all} />;
    },
  };
}

/** What a closed Select shows: `chosen` is found in its items, as the compiled view does. */
const Select: Adapter = {
  uses: ["Select", "SelectTrigger", "SelectValue", "SelectContent"],
  render: ({ C, props, attrs, node, state, children, labelOf }) => {
    const [Root, Trigger, Value, Content] = [
      open(C.Select),
      open(C.SelectTrigger),
      open(C.SelectValue),
      open(C.SelectContent),
    ];
    const { value, placeholder, ...given } = props;
    // What names or marks it belongs to what one presses.
    const [marks, rest]: [Given, Given] = [{}, {}];
    for (const [key, own] of Object.entries(given))
      (/^(?:aria|data)-|^(?:role|title|id)$/.test(key) ? marks : rest)[key] = own;
    const shown = typeof value === "string" ? labelOf("item", value) : undefined;
    const bound = node.bind.value !== undefined;
    return (
      <Root
        {...rest}
        {...(value === undefined && !bound ? {} : { [bound ? "value" : "defaultValue"]: value })}
        onValueChange={(next: string) => state?.set(next)}
      >
        <Trigger {...marks} {...attrs}>
          <Value placeholder={shown ?? placeholder} />
        </Trigger>
        <Content>{children}</Content>
      </Root>
    );
  },
};

const MediaItem: Adapter = {
  uses: ["MediaItem"],
  render: ({ C, node, props, slots, attrs, children, fire }) => {
    const Component = open(C.MediaItem);
    const { image, ...others } = slots;
    const picture = Object.fromEntries(
      MEDIA_IMAGE.flatMap((name) => (props[name] === undefined ? [] : [[name, props[name]]])),
    );
    const own: Given = {
      image:
        image !== undefined
          ? () => image
          : Object.keys(picture).length === 0
            ? null
            : { ...picture, alt: picture.alt ?? "" },
      ...omit(props, ...MEDIA_IMAGE),
      ...others,
      ...(node.on.press === undefined ? {} : { onSelect: () => fire("press") }),
    };
    return <Component {...over(own, attrs)}>{children}</Component>;
  },
};

const LoadState: Adapter = {
  uses: ["LoadState"],
  render: ({ C, node, props, slots, children, fire }) => {
    const Component = open(C.LoadState);
    if (props.state === "ready") return <>{children}</>;
    const { retryLabel, ...rest } = props;
    return (
      <Component
        {...rest}
        {...slots}
        {...(retryLabel === undefined || node.on.press === undefined
          ? {}
          : { retry: { label: retryLabel, onClick: () => fire("press") } })}
      />
    );
  },
};

const VirtualList: Adapter = {
  uses: ["VirtualList"],
  render: ({ C, node, props, attrs, rows, fire }) => {
    const Component = open(C.VirtualList);
    if (rows === undefined) return null;
    if (rows.keys.length === 0 && rows.empty !== null) return <>{rows.empty}</>;
    return (
      <Component
        count={rows.keys.length}
        getKey={(index: number) => rows.keys[index] ?? index}
        {...props}
        {...(node.on.more === undefined ? {} : { onReachEnd: () => fire("more") })}
        {...attrs}
      >
        {({ index }: { index: number }) => rows.draw(index)}
      </Component>
    );
  },
};

function BlockView({ node, props, attrs, children, slots, blocks }: AdapterProps) {
  const name = String(props.name ?? "");
  const found = blocks !== undefined && Object.hasOwn(blocks, name) ? blocks[name] : undefined;
  if (found === undefined) {
    return (
      <span role="note" data-genui-note="unavailable" data-genui-node={node.id}>
        {`No block named "${name}".`}
      </span>
    );
  }
  const Component = open(found);
  // The application's own component: nothing of the renderer's reaches its props.
  const given = Object.fromEntries(
    Object.entries(attrs).filter(([key]) => !key.startsWith("data-genui-")),
  );
  return (
    <Component {...(props.params as JsonObject)} {...slots} {...given}>
      {children}
    </Component>
  );
}

/** A menu's items and groups, numbered by MenuContent among its own children. */
const MenuContent: Adapter = {
  uses: ["MenuContent", "MenuItem", "MenuGroup"],
  collects: ["item", "group"],
  groups: { group: "item" },
  render: ({ C, props, attrs, node, children, items, fireItem, contentOf, container }) => {
    const [Content, Item, Group] = [open(C.MenuContent), open(C.MenuItem), open(C.MenuGroup)];
    const drawn: readonly ReactNode[] = Array.isArray(children) ? children : [];
    const draw = (item: CollectedItem) => (
      <Item
        key={item.key}
        {...item.props}
        {...(item.slots?.icon === undefined
          ? {}
          : { icon: contentOf({ ...item, children: item.slots.icon }) })}
        onSelect={() => fireItem(item, "press")}
      >
        {item.text}
      </Item>
    );
    const [all, groups] = [items("item"), items("group")];
    return (
      <Content {...props} {...inlineIn(container)} {...attrs}>
        {(typeof node.children === "string" ? [] : node.children).flatMap<ReactNode>(
          (id, index) => {
            const own = all.filter((item) => item.id === id);
            if (own.length > 0) return own.map(draw);
            const grouped = groups.filter((group) => group.id === id);
            if (grouped.length === 0) return [drawn[index]];
            return grouped.map((group) => (
              <Group key={group.key} {...group.props}>
                {group.children.flatMap<ReactNode>((child) => {
                  const inner = group.items.filter((item) => item.id === child);
                  return inner.length > 0
                    ? inner.map(draw)
                    : [<Place key={child}>{contentOf({ ...group, children: [child] })}</Place>];
                })}
              </Group>
            ));
          },
        )}
      </Content>
    );
  },
};
/** Keyed, where a Fragment's children would be flattened into MenuContent's numbering. */
function Place({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

const own: Readonly<Record<string, Adapter>> = {
  Select,
  MediaItem,
  LoadState,
  VirtualList,
  "Menu.content": MenuContent,
  "Menu.item": collected,
  "Menu.group": collected,
  [BLOCK]: { uses: [], render: BlockView },
};

/** Components drawn as a generated interface draws them: they read their parts as data. */
const reads = (name: string, component: string): boolean =>
  name === "SpeedDial" ||
  name === "SpeedDial.action" ||
  emitOf(component).items !== undefined ||
  emitOf(component).form === "stepper" ||
  emitOf(component).form === "splitter" ||
  emitOf(component).inside !== undefined ||
  ["messages", "confirmation", "source"].includes(emitOf(component).form ?? "");

/** Its items are its item children, or the application's own list given as the prop. */
function listed(shared: Adapter, given: Adapter, prop: string): Adapter {
  const [Shared, Given] = [shared.render, given.render];
  return {
    ...shared,
    uses: [...new Set([...shared.uses, ...given.uses])],
    render: (props) =>
      props.node.children.length === 0 && props.props[prop] !== undefined ? (
        <Given {...props} />
      ) : (
        <Shared {...props} />
      ),
  };
}

/** The adapters of a view, by catalog name. */
export const viewAdapters: Readonly<Record<string, Adapter>> = Object.fromEntries(
  viewCatalogData.flatMap((entry): [string, Adapter][] => {
    const { name } = entry;
    if (Object.hasOwn(own, name)) return [[name, own[name] as Adapter]];
    if (reads(name, entry.component)) {
      const shared = extendedAdapters[name] ?? adapters[name];
      if (shared === undefined) return [];
      const list = emitOf(name).items?.prop;
      return [
        [
          name,
          list === undefined ? shared : listed(shared, fromTable(name, entry.state, false), list),
        ],
      ];
    }
    // The host brings what brings a library with it (`dataTableAdapters`, `chartAdapters`).
    if (["chart", "data-table", "editor"].includes(emitOf(entry.component).from ?? "")) return [];
    return [[name, fromTable(name, entry.state, entry.children !== "none")]];
  }),
);
