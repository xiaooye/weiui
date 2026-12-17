import {
  type CollectionItem,
  createMenuController,
  type MenuController,
  partSelector,
} from "@weiui/core";
import {
  defineComponent,
  Fragment,
  h,
  isVNode,
  type Ref,
  ref,
  type SlotsType,
  useId,
  type VNode,
  watchPostEffect,
} from "vue";
import { createContext } from "../binding/context";
import { useFocusMoves, useOutsidePress } from "../binding/page";
import { partProps, withListener } from "../binding/part-props";
import { isOn } from "../binding/slots";
import { type CoreBinding, useCoreController } from "../binding/use-core-controller";

interface MenuContextValue extends CoreBinding<MenuController> {
  /** The trigger: focus returns to it as the menu closes. */
  readonly trigger: Ref<HTMLElement | null>;
}
const MenuContext = createContext<MenuContextValue>("Menu");
/** An item's place among the content's items, which Core's keys walk. */
const ItemIndex = createContext<() => number>("MenuContent");

export const Menu = defineComponent({
  name: "WuiMenu",
  inheritAttrs: false,
  props: {
    /** The menu's ID; its parts' IDs are derived from it. Generated when absent. */
    id: String,
  },
  slots: Object as SlotsType<{ default?: (state: { open: boolean }) => VNode[] }>,
  setup(props, { attrs, slots }) {
    const generatedId = useId();
    const binding = useCoreController(() =>
      createMenuController({
        id: props.id ?? generatedId,
        // Focus follows the highlighted item, so the first one takes it as the menu opens.
        highlightOnOpen: "first",
        // A press outside the content, the trigger's included, closes it; a click only opens it.
        triggerAction: "open",
        closedContent: "unmounted",
      }),
    );
    MenuContext.provide({ ...binding, trigger: ref(null) });
    return () => {
      const controller = binding.read();
      return h(
        "div",
        { ...partProps(controller.getRootProps(), attrs), class: ["wui-menu", attrs.class] },
        slots.default?.({ open: controller.isOpen() }),
      );
    };
  },
});

export const MenuTrigger = defineComponent({
  name: "WuiMenuTrigger",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const { read, trigger } = MenuContext.use("MenuTrigger");
    return () =>
      h(
        "button",
        {
          ...partProps(read().getTriggerProps(), attrs),
          ref: trigger,
          class: ["wui-menu__trigger", attrs.class],
        },
        slots.default?.(),
      );
  },
});

/** Gives the item inside it its place among the content's items. */
const Numbered = defineComponent({
  props: { index: { type: Number, required: true } },
  setup(props, { slots }) {
    ItemIndex.provide(() => props.index);
    return () => slots.default?.();
  },
});

function flatten(rendered: unknown): unknown[] {
  if (Array.isArray(rendered)) return rendered.flatMap(flatten);
  if (isVNode(rendered) && rendered.type === Fragment && Array.isArray(rendered.children))
    return flatten(rendered.children);
  return [rendered];
}

const HIGHLIGHTED = `${partSelector("menu", "item")}[data-highlighted]`;

export const MenuContent = defineComponent({
  name: "WuiMenuContent",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const { controller, read, state, trigger } = MenuContext.use("MenuContent");
    const content = ref<HTMLElement | null>(null);
    const open = () => read().isOpen();
    useOutsidePress(() => [content.value], controller, open);
    // Focus follows the highlight: to the highlighted item, or the content itself while none is.
    watchPostEffect(() => {
      const element = content.value;
      if (!open() || !element) return;
      const item = state.value.highlightedIndex < 0 ? null : element.querySelector(HIGHLIGHTED);
      ((item as HTMLElement | null) ?? element).focus();
    });
    useFocusMoves({
      open,
      content: () => content.value,
      enter: false,
      back: () => trigger.value,
      onlyWhenLost: true,
      // In the top layer, anchored below its trigger, where the browser can; measured otherwise.
      layer: () => ({ anchor: trigger.value, offset: 4 }),
    });
    // Tab leaves the menu from its trigger, not from an item about to be gone.
    const tab = (event: Event) => {
      if ((event as KeyboardEvent).key === "Tab") trigger.value?.focus();
    };
    return () => {
      // The items are numbered, and handed to Core, even while closed: the keys that open the
      // menu highlight the first or the last one that can be chosen.
      const items: CollectionItem[] = [];
      const children = flatten(slots.default?.()).map((node) => {
        if (!isVNode(node) || (node.type !== MenuItem && node.type !== MenuCheckboxItem))
          return node;
        const index = items.length;
        items.push({ value: String(index), label: "", disabled: isOn(node.props?.disabled) });
        return h(Numbered, { index, key: node.key ?? `wui-item-${index}` }, () => node);
      });
      controller.setItems(items);
      if (!open()) return null;
      return h(
        "div",
        {
          ...partProps(read().getContentProps(), withListener(attrs, "onKeydown", tab)),
          ref: content,
          class: ["wui-menu__content", attrs.class],
        },
        children as VNode[],
      );
    };
  },
});

export const MenuItem = defineComponent({
  name: "WuiMenuItem",
  inheritAttrs: false,
  props: { disabled: Boolean },
  emits: { select: () => true },
  setup(props, { attrs, emit, slots }) {
    const { read } = MenuContext.use("MenuItem");
    const index = ItemIndex.use("MenuItem");
    return () => {
      const dom = read().getItemProps(index(), {
        disabled: props.disabled,
        onSelect: () => emit("select"),
      });
      return h(
        "div",
        { ...partProps(dom, attrs), class: ["wui-menu__item", attrs.class] },
        slots.default?.(),
      );
    };
  },
});

export const MenuCheckboxItem = defineComponent({
  name: "WuiMenuCheckboxItem",
  inheritAttrs: false,
  props: {
    /** Whether it is checked (`v-model:checked`), when the owner holds it. */
    checked: { type: Boolean, default: undefined },
    /** Checked at first, when the item holds its own state. */
    defaultChecked: Boolean,
    disabled: Boolean,
  },
  emits: { "update:checked": (_checked: boolean) => true, select: () => true },
  setup(props, { attrs, emit, slots }) {
    const { read } = MenuContext.use("MenuCheckboxItem");
    const index = ItemIndex.use("MenuCheckboxItem");
    const own = ref(props.defaultChecked);
    return () => {
      const controller = read();
      const checked = props.checked ?? own.value;
      const dom = controller.getItemProps(index(), {
        type: "checkbox",
        checked,
        disabled: props.disabled,
        onSelect: () => emit("select"),
        onCheckedChange: (next) => {
          own.value = next;
          emit("update:checked", next);
        },
      });
      return h("div", { ...partProps(dom, attrs), class: ["wui-menu__item", attrs.class] }, [
        h(
          "span",
          { ...partProps(controller.getItemIndicatorProps(checked)), class: "wui-menu__indicator" },
          checked ? "✓" : "",
        ),
        slots.default?.(),
      ]);
    };
  },
});

export const MenuSeparator = defineComponent({
  name: "WuiMenuSeparator",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    const { read } = MenuContext.use("MenuSeparator");
    return () =>
      h("div", {
        ...partProps(read().getSeparatorProps(), attrs),
        class: ["wui-menu__separator", attrs.class],
      });
  },
});
