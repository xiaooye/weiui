// Generated from packages/core/src/blueprint/components/command-palette.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated fb10e3fb2e84cc2b
import {
  type CommandPaletteController,
  type CommandPaletteFilter,
  type CommandPaletteItem,
  type CommandPaletteRecent,
  commandPaletteStrings,
  createCommandPaletteController,
  focusPart,
  formatFor,
  formatShortcut,
  isShortcutDefinition,
  kbdStrings,
  layerSupport,
  sayInRegion,
  showUnanchoredOverlay,
} from "@weiui/core";
import {
  defineComponent,
  Fragment,
  h,
  onMounted,
  type PropType,
  ref,
  type SlotsType,
  Teleport,
  useId,
  type VNode,
  type VNodeChild,
} from "vue";
import { stringsOf, useConfig, usePlatform } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { glyph } from "../binding/glyphs";
import { trapFocus, useDocumentKeys, useFocusMoves, useOutsidePress } from "../binding/page";
import { partProps, withListener } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";
import { Spinner } from "../Spinner/Spinner";

export const CommandPaletteContext =
  /* @__PURE__ */ createContext<BindingOf<CommandPaletteController>>("CommandPalette");

/**
 * The palette: a modal dialog, shown while open, that Ctrl/⌘+K anywhere on the page opens and
 * closes.
 */
export const CommandPalette = /* @__PURE__ */ defineComponent({
  name: "WuiCommandPalette",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    items: { type: Array as PropType<readonly CommandPaletteItem<VNodeChild>[]>, required: true },
    /**
     * The owner's open, while it holds one: shown as given, and changes are only reported.
     * `v-model:open`.
     */
    open: { type: Boolean, default: undefined },
    /**
     * The owner's query, while it holds one: shown as given, and changes are only reported.
     * `v-model:query`.
     */
    query: String,
    /** What is searched for as it opens. */
    defaultQuery: String,
    embedded: { type: Boolean, default: false },
    /**
     * The key that opens and closes it anywhere on the page, as a command's `shortcut` is
     * written; `"none"` for none.
     */
    hotkey: { type: String, default: "mod+k" },
    /** Alt+1 to Alt+9 run the first nine commands as they are listed, and each shows its key. */
    numbered: { type: Boolean, default: false },
    /** The arrow keys go from the last command on to the first, and back. */
    loop: { type: Boolean, default: false },
    /** A command was chosen: by a press, Enter, or its shortcut. */
    onSelect: { type: Function as PropType<(item: CommandPaletteItem<VNodeChild>) => void> },
    /**
     * The search, read each time it is needed (Core imports no library: a fuzzy ranking comes in
     * here). While there is none, `commandContains` narrows the list without reordering it.
     */
    filter: { type: Function as PropType<CommandPaletteFilter<CommandPaletteItem<VNodeChild>>> },
    /** Where recent commands are kept. While there is none, no command is remembered. */
    recent: { type: Object as PropType<CommandPaletteRecent> },
    /** While true, the list shows its loading status (`getLoadingProps`) and no command. */
    loading: Boolean,
    /** The dialog's accessible name. */
    label: String,
    /**
     * Whether the palette is modal, as a dialog is: the content says so in `aria-modal`, and the
     * runtime keeps the page behind from scrolling and focus inside. Not modal, the page behind
     * stays usable; Escape and a press outside still close it.
     */
    modal: { type: Boolean, default: true },
    /** What the empty search field reads. Default: the strings table's. */
    placeholder: String,
    /** What the list reads when no command matches. Default: the strings table's. */
    emptyText: String,
    /**
     * Focus goes to the search field as an `embedded` palette appears. One in a dialog of its own
     * always does so.
     */
    autoFocus: Boolean,
    /** A button beside the search field closes it, for a thumb. */
    closable: Boolean,
    /** A line under the list says what Enter would run, and the keys. */
    showStatus: Boolean,
    /** What it says while `loading`. Default: the strings table's. */
    loadingLabel: String,
    /**
     * Called when a press lands outside the palette. Call `event.preventDefault()` to keep it
     * open.
     */
    onInteractOutside: { type: Function as PropType<(event: MouseEvent) => void> },
    /**
     * Where the open content is rendered (a CSS selector) where the browser has no top layer for
     * it. In the top layer it is rendered where it is written.
     */
    to: { type: String, default: "body" },
    /** Render the open content where it is written instead of moving it to `to`. */
    inline: Boolean,
  },
  emits: { "update:open": (_value: boolean) => true, "update:query": (_value: string) => true },
  slots: Object as SlotsType<{ emptyState?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const env = useConfig();
    const readPlatform = usePlatform();
    const generatedId = useId();
    const element = ref<HTMLElement | null>(null);
    const status = ref<HTMLElement | null>(null);
    ownerHeld("CommandPalette", props, ["open"]);
    const binding = bindController(() =>
      createCommandPaletteController({
        id: props.id ?? generatedId,
        items: () => props.items,
        open: () => props.open,
        onOpenChange: (value) => emit("update:open", value),
        query: () => props.query,
        defaultQuery: props.defaultQuery,
        onQueryChange: (value) => emit("update:query", value),
        embedded: () => props.embedded,
        hotkey: () => props.hotkey,
        numbered: () => props.numbered,
        loop: () => props.loop,
        get onSelect() {
          return props.onSelect;
        },
        filter: () => props.filter,
        recent: () => props.recent,
        loading: () => props.loading,
        label: () => props.label,
        modal: () => props.modal,
        outsideInteraction: "reported",
        platform: () => readPlatform(),
        locale: () => env().locale,
        strings: () => env().strings?.commandPalette,
      }),
    );
    CommandPaletteContext.provide(binding);
    // The top layer, known once on the page: the server, and hydration, render the content where it is written.
    const native = ref(false);
    const known = ref(false);
    onMounted(() => {
      const support = layerSupport(document);
      native.value = binding.read().isModal() ? support.modal : support.popover;
      known.value = true;
    });
    useOutsidePress(
      () => [element.value],
      binding.controller,
      () => binding.read().isOpen() && !binding.read().isEmbedded(),
      () => props.onInteractOutside,
    );
    useFocusMoves({
      open: () => known.value && binding.read().isOpen() && !binding.read().isEmbedded(),
      content: () => element.value,
      layer: (element: HTMLElement) =>
        showUnanchoredOverlay(element, {
          modal: binding.read().isModal(),
          lockScroll: binding.read().isModal(),
          onDismiss: () => binding.read().close(),
        }),
    });
    useDocumentKeys(
      () => true,
      (event) => binding.controller.shortcutKeydown(event),
    );
    whileOn(
      () => binding.read().isOpen(),
      () => binding.read().opened(),
    );
    whileOn(
      () => props.embedded && props.autoFocus,
      () => focusPart(element.value, "command-palette", "input"),
    );
    whileOn(
      () => binding.read().isOpen() && props.loading,
      () =>
        sayInRegion(
          status.value,
          props.loadingLabel ?? stringsOf(env, "commandPalette", commandPaletteStrings).loading,
        ),
    );
    return () => {
      const controller = binding.read();
      const open = controller.isOpen()
        ? [
            ...(native.value || !controller.isModal()
              ? []
              : [
                  h("div", {
                    ...partProps(controller.getOverlayProps()),
                    class: "wui-command-overlay",
                  }),
                ]),
            h(
              "dialog",
              {
                ...partProps(
                  controller.getContentProps(),
                  withListener(attrs, "onKeydown", (event: Event) => {
                    if (binding.read().isModal()) trapFocus(event as KeyboardEvent, element.value);
                  }),
                ),
                ref: element,
                ...diagnosed({
                  overlay: ["CommandPalette"],
                  name: "CommandPalette",
                  visible: "CommandPalette",
                }),
                class: ["wui-command", attrs.class],
              },
              [
                h("div", { class: "wui-command__input-wrapper" }, [
                  h("span", { "aria-hidden": "true", class: "wui-command__icon" }, "⌕"),
                  h("input", {
                    ...partProps(
                      controller.getInputProps(),
                      withListener(
                        {
                          placeholder:
                            props.placeholder ??
                            stringsOf(env, "commandPalette", commandPaletteStrings).placeholder,
                        },
                        "onInput",
                        (event: Event) => {
                          if (event.defaultPrevented) return;
                          controller.setQuery((event.currentTarget as HTMLInputElement).value);
                        },
                      ),
                    ),
                    class: "wui-command__input",
                  }),
                  props.closable
                    ? h(
                        "button",
                        { ...partProps(controller.getCloseProps()), class: "wui-command__close" },
                        glyph("close"),
                      )
                    : null,
                ]),
                h("div", { ...partProps(controller.getListProps()), class: "wui-command__list" }, [
                  !props.loading && !(controller.getGroups().length === 0)
                    ? controller.getGroups().map((group) =>
                        h(Fragment, { key: group?.key }, [
                          h("div", { ...partProps(controller.getGroupProps(group)) }, [
                            group?.label
                              ? h(
                                  "div",
                                  {
                                    ...partProps(controller.getGroupLabelProps(group)),
                                    class: "wui-command__group-label",
                                  },
                                  group?.label,
                                )
                              : null,
                            (group?.entries ?? []).map((entry) =>
                              h(Fragment, { key: entry?.item?.id }, [
                                h(
                                  "div",
                                  {
                                    ...partProps(controller.getItemProps(entry?.index)),
                                    class: "wui-command__item",
                                  },
                                  [
                                    entry?.item?.icon
                                      ? h(
                                          "span",
                                          {
                                            "aria-hidden": "true",
                                            class: "wui-command__item-icon",
                                          },
                                          entry?.item?.icon,
                                        )
                                      : null,
                                    h(
                                      "span",
                                      { class: "wui-command__item-label" },
                                      entry?.item?.label,
                                    ),
                                    !(controller.getDisabledReason(entry?.index) === "")
                                      ? h(
                                          "span",
                                          {
                                            ...partProps(controller.getReasonProps(entry?.index)),
                                            class: "wui-command__item-reason",
                                          },
                                          controller.getDisabledReason(entry?.index),
                                        )
                                      : null,
                                    !(controller.getShortcut(entry?.index) === "")
                                      ? [
                                          controller.getShortcut(entry?.index) !== undefined
                                            ? h("span", { class: "wui-command__item-shortcut" }, [
                                                isShortcutDefinition(
                                                  controller.getShortcut(entry?.index),
                                                )
                                                  ? [
                                                      h(
                                                        "span",
                                                        { "aria-hidden": "true" },
                                                        formatShortcut(
                                                          controller.getShortcut(entry?.index),
                                                          readPlatform(),
                                                          stringsOf(env, "kbd", kbdStrings),
                                                          formatFor(env().locale),
                                                        )?.text,
                                                      ),
                                                      h(
                                                        "span",
                                                        { class: "wui-sr-only" },
                                                        formatShortcut(
                                                          controller.getShortcut(entry?.index),
                                                          readPlatform(),
                                                          stringsOf(env, "kbd", kbdStrings),
                                                          formatFor(env().locale),
                                                        )?.label,
                                                      ),
                                                    ]
                                                  : controller.getShortcut(entry?.index),
                                              ])
                                            : null,
                                        ]
                                      : null,
                                  ],
                                ),
                              ]),
                            ),
                          ]),
                        ]),
                      )
                    : null,
                ]),
                props.showStatus && !(controller.getStatusText() === "")
                  ? h(
                      "div",
                      { ...partProps(controller.getStatusProps()), class: "wui-command__status" },
                      controller.getStatusText(),
                    )
                  : null,
                props.loading
                  ? h("div", { class: "wui-command-palette__loading" }, [
                      h("span", { "aria-hidden": "true" }, h(Spinner, { size: "sm", label: "" })),
                      h(
                        "span",
                        { "aria-hidden": "true", class: "wui-command-palette__loading-label" },
                        props.loadingLabel ??
                          stringsOf(env, "commandPalette", commandPaletteStrings).loading,
                      ),
                      h("span", {
                        ...partProps(controller.getLoadingProps()),
                        ref: status,
                        class: "wui-sr-only",
                      }),
                    ])
                  : null,
                !props.loading && controller.getGroups().length === 0
                  ? (slots.emptyState?.() ??
                    h(
                      "div",
                      { ...partProps(controller.getEmptyProps()), class: "wui-command__empty" },
                      props.emptyText ??
                        stringsOf(env, "commandPalette", commandPaletteStrings).empty,
                    ))
                  : null,
              ],
            ),
          ]
        : [];
      return h(
        Teleport,
        { to: props.to, disabled: props.inline || !known.value || native.value },
        open,
      );
    };
  },
});
