import type { CollectionItem } from "@weiui/core";
import {
  Comment,
  type Component,
  cloneVNode,
  defineComponent,
  Fragment,
  getCurrentInstance,
  h,
  type InjectionKey,
  inject,
  isVNode,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  type VNode,
} from "vue";

/** A slot's output: vnodes, nested arrays of them, text, or nothing. */
type Rendered = unknown;

function slotOf(node: VNode): (() => Rendered) | undefined {
  const { children } = node;
  if (typeof children === "function") return children as () => Rendered;
  if (children !== null && typeof children === "object" && !Array.isArray(children)) {
    const slot = (children as Record<string, unknown>).default;
    if (typeof slot === "function") return slot as () => Rendered;
  }
  return undefined;
}

/**
 * The vnodes of `parts` among what a slot rendered, in order: looking into elements, fragments and
 * the default slot of any other component. The slots looked into are run again when their own
 * component renders, as a render function's slots may be.
 */
export function findParts(rendered: Rendered, parts: readonly Component[], out: VNode[] = []) {
  if (Array.isArray(rendered)) for (const node of rendered) findParts(node, parts, out);
  else if (isVNode(rendered)) {
    if (parts.includes(rendered.type as Component)) out.push(rendered);
    else if (Array.isArray(rendered.children)) findParts(rendered.children, parts, out);
    else if (typeof rendered.type === "object") findParts(slotOf(rendered)?.(), parts, out);
  }
  return out;
}

/** The text a slot rendered, as it reads. */
export function textOf(rendered: Rendered): string {
  if (typeof rendered === "string" || typeof rendered === "number") return String(rendered);
  if (Array.isArray(rendered)) return rendered.map(textOf).join("");
  if (!isVNode(rendered) || rendered.type === Comment) return "";
  if (typeof rendered.children === "string") return rendered.children;
  if (Array.isArray(rendered.children)) return textOf(rendered.children);
  return textOf(slotOf(rendered)?.());
}

/** Whether a vnode's boolean prop is on: `<X disabled>` passes `""`. */
export const isOn = (value: unknown) => value !== undefined && value !== false && value !== null;

/**
 * The items of a listbox, as its root declares them: each `item` part's `value`, `disabled`, and
 * label — what its content reads, else its value.
 */
export function declaredItems(rendered: Rendered, item: Component): CollectionItem[] {
  return findParts(rendered, [item]).map((node) => {
    const value = String(node.props?.value ?? "");
    const label = textOf(slotOf(node)?.()).trim() || value;
    return isOn(node.props?.disabled) ? { value, label, disabled: true } : { value, label };
  });
}

/** Whether `rendered` holds one of `parts`, looking as `findParts` does. */
export const holds = (rendered: Rendered, ...parts: Component[]) =>
  findParts(rendered, parts).length > 0;

function flatten(rendered: Rendered): Rendered[] {
  if (Array.isArray(rendered)) return rendered.flatMap(flatten);
  if (isVNode(rendered) && rendered.type === Fragment && Array.isArray(rendered.children))
    return flatten(rendered.children);
  return [rendered];
}

const kebab = (name: string) => name.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);

/** A prop's declaration, as a component's `props` option gives it. */
type PropOption = { type?: unknown; default?: unknown } | (() => unknown) | null | undefined;

/**
 * The props `names` of a component's vnode as the component itself would read them: written in
 * either case, a flag (`<X collapsible>`) made a boolean, a missing one its declared default.
 */
function propsOf(node: VNode, names: readonly string[]): Record<string, unknown> {
  const given = node.props ?? {};
  const declared = ((node.type as { props?: Record<string, PropOption> }).props ?? {}) as Record<
    string,
    PropOption
  >;
  const out: Record<string, unknown> = {};
  for (const name of names) {
    const option = declared[name];
    const spec = typeof option === "function" || option === null ? { type: option } : option;
    const types = [spec?.type].flat();
    const raw = name in given ? given[name] : given[kebab(name)];
    if (types.includes(Boolean)) {
      out[name] =
        raw === undefined
          ? spec !== undefined && "default" in spec
            ? spec.default
            : false
          : raw === "" || raw === kebab(name) || raw === true;
      continue;
    }
    const initial = spec?.default;
    out[name] =
      raw !== undefined
        ? raw
        : typeof initial === "function" && !types.includes(Function)
          ? (initial as () => unknown)()
          : initial;
  }
  return out;
}

/**
 * Items numbered by their place among their part's content (a menu's items): `number` wraps each
 * item the content renders in a component that gives it its index, and lists the items for Core
 * (`value` is the index); `use`, in an item, reads its index.
 */
export function createItemIndex(collector: string) {
  const key: InjectionKey<() => number> = Symbol(collector);
  const Numbered = defineComponent({
    props: { index: { type: Number, required: true } },
    setup(props, { slots }) {
      provide(key, () => props.index);
      return () => slots.default?.();
    },
  });
  return {
    /**
     * With `fields`, also each item's props of those names, as its component resolves them. Items
     * inside a `through` part (a menu's group) are numbered with the rest, in order.
     */
    number<Fields = Record<string, unknown>>(
      rendered: Rendered,
      parts: readonly Component[],
      fields: readonly string[] = [],
      through: readonly Component[] = [],
    ) {
      const items: CollectionItem[] = [];
      const declared: Fields[] = [];
      const numbered = (content: Rendered): VNode[] =>
        flatten(content).map((node) => {
          if (!isVNode(node)) return node;
          if (through.includes(node.type as Component)) {
            const children = (node.children ?? {}) as Record<string, unknown>;
            const inner = typeof children.default === "function" ? children.default() : undefined;
            const content = numbered(inner as Rendered);
            return h(
              node.type as Component,
              { ...node.props, key: node.key ?? undefined },
              {
                ...children,
                default: () => content,
              },
            );
          }
          if (!parts.includes(node.type as Component)) return node;
          const index = items.length;
          items.push({ value: String(index), label: "", disabled: isOn(node.props?.disabled) });
          declared.push(propsOf(node, fields) as Fields);
          return h(Numbered, { index, key: node.key ?? `wui-item-${index}` }, () => node);
        }) as VNode[];
      return { nodes: numbered(rendered), items, fields: declared };
    },
    use(part: string): () => number {
      const index = inject(key, null);
      if (index === null) throw new Error(`<${part}> must be rendered inside <${collector}>`);
      return index;
    },
  };
}

/**
 * A tree's entries rendered as deep as the data goes: `render` is given each entry, and `again`,
 * which renders a list of entries the same way (a node's children).
 */
export function eachTree<Entry>(
  list: readonly Entry[],
  render: (entry: Entry, again: (list: readonly Entry[]) => VNode[]) => VNode,
): VNode[] {
  const again = (entries: readonly Entry[]): VNode[] =>
    entries.map((entry) => render(entry, again));
  return again(list);
}

/** What a part keeps of the parts registered with it (a blueprint's `registry`), in page order. */
export interface Registry {
  /** The kinds of the registered parts, in page order: read in a render, it follows them. */
  kinds(): string[];
  /** Registers a part whose place on the page is where `node()` is; returns its registration. */
  enter(kind: string, node: () => Node | null): Registration;
}

export interface Registration {
  /** The registry's kinds, in page order. */
  kinds(): string[];
  /** Where the part is among them: -1 until it is on the page. */
  index(): number;
  leave(): void;
}

interface Entry {
  readonly kind: string;
  readonly node: () => Node | null;
}

/** A registry, for a part that keeps one; it follows its parts as they come and go. */
export function createRegistry(): Registry {
  const entries: Entry[] = [];
  const version = shallowRef(0);
  const ordered = () => {
    void version.value;
    return [...entries].sort((a, b) => {
      const [first, second] = [a.node(), b.node()];
      if (first === null || second === null) return 0;
      return first.compareDocumentPosition(second) & 4 ? -1 : 1;
    });
  };
  return {
    kinds: () => ordered().map((entry) => entry.kind),
    enter(kind, node) {
      const entry: Entry = { kind, node };
      entries.push(entry);
      version.value += 1;
      return {
        kinds: () => ordered().map((each) => each.kind),
        index: () => ordered().indexOf(entry),
        leave() {
          const at = entries.indexOf(entry);
          if (at < 0) return;
          entries.splice(at, 1);
          version.value += 1;
        },
      };
    },
  };
}

/**
 * Registers the component being set up with `registry` (when it is inside one), once it is on the
 * page, under `kind`, at the place its rendered nodes start; it leaves as it goes.
 */
export function useRegistration(registry: Registry | null | undefined, kind: string): Registration {
  const instance = getCurrentInstance();
  const mounted = shallowRef<Registration | undefined>(undefined);
  onMounted(() => {
    if (registry === null || registry === undefined) return;
    mounted.value = registry.enter(kind, () => (instance?.subTree.el as Node | null) ?? null);
  });
  onBeforeUnmount(() => mounted.value?.leave());
  return {
    kinds: () => mounted.value?.kinds() ?? [],
    index: () => mounted.value?.index() ?? -1,
    leave: () => mounted.value?.leave(),
  };
}

/**
 * The consumer's single child element, with a part's props merged onto it (`asChild`): its own
 * content stays; classes join, listeners both run, ID lists join, and the child's own attributes win.
 */
export function asChild(rendered: Rendered, props: Record<string, unknown> | null): VNode | null {
  const [child] = flatten(rendered).filter(
    (node): node is VNode => isVNode(node) && node.type !== Comment,
  );
  if (child === undefined) return null;
  const own = (child.props ?? {}) as Record<string, unknown>;
  const merged = mergeProps(props ?? {}, own);
  // The lists of IDs that name or describe it join: the child's first, then the part's.
  for (const name of ["aria-describedby", "aria-labelledby"]) {
    const joined = [own[name], props?.[name]].filter((each) => typeof each === "string" && each);
    if (joined.length > 0) merged[name] = [...new Set(joined)].join(" ");
  }
  // Its props go once, merged: the child's own are among them.
  return cloneVNode({ ...child, props: null } as VNode, merged, true);
}
