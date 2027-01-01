<!-- Generated from packages/core/src/blueprint/components/command-palette.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 7ab27bfa48ba22e7 -->
<!--
@component
The palette: a modal dialog, shown while open, that Ctrl/⌘+K anywhere on the page opens and closes.
-->
<script lang="ts">
import {
  type CommandPaletteItem,
  commandPaletteStrings as commandPaletteDefaults,
  createCommandPaletteController,
  focusPart,
  formatFor,
  formatShortcut,
  isShortcutDefinition,
  kbdStrings as kbdDefaults,
  sayInRegion,
  showUnanchoredOverlay,
  trapFocus,
} from "@weiui/core";
import { stringsOf, useConfig, usePlatform } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps, withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import {
  portal,
  useDocumentKeys,
  useFocusMoves,
  useOutsidePress,
  useTopLayer,
  whileOn,
} from "../../binding/page.svelte.ts";
import Spinner from "../Spinner/Spinner.svelte";
import { CommandPaletteContext } from "./context.ts";
import { type CommandPaletteProps } from "./types.ts";

let {
  id,
  items,
  open = $bindable(),
  query = $bindable(),
  defaultQuery,
  embedded = false,
  hotkey = "mod+k",
  numbered = false,
  loop = false,
  onSelect,
  filter,
  recent,
  loading = false,
  label,
  modal = true,
  placeholder,
  emptyText,
  autoFocus = false,
  closable = false,
  showStatus = false,
  loadingLabel,
  onInteractOutside,
  to = "body",
  inline = false,
  onOpenChange,
  onQueryChange,
  emptyState,
  class: className,
  ...rest
}: CommandPaletteProps = $props();
const env = useConfig();
const envPlatform = usePlatform();
const generatedId = $props.id();
let elementElement: HTMLElement | null = $state(null);
let statusElement: HTMLElement | null = $state(null);
const openModel = ownerModel(
  () => open,
  (next) => (open = next),
  true,
);
const queryModel = ownerModel(
  () => query,
  (next) => (query = next),
);
// Where the browser has no top layer, the open content moves to the end of the page.
const topLayer = useTopLayer(() => binding.controller.isModal());
const target = $derived(inline || topLayer.current ? undefined : to);
const binding = bindController(() =>
  createCommandPaletteController<CommandPaletteItem<string>>({
    id: id ?? generatedId,
    items: () => items,
    open: () => openModel.current,
    onOpenChange: (next) => {
      const value = next;
      openModel.set(value);
      onOpenChange?.(value);
    },
    query: () => queryModel.current,
    defaultQuery: defaultQuery,
    onQueryChange: (next) => {
      const value = next;
      queryModel.set(value);
      onQueryChange?.(value);
    },
    embedded: () => embedded,
    hotkey: () => hotkey,
    numbered: () => numbered,
    loop: () => loop,
    get onSelect() {
      return onSelect;
    },
    filter: () => filter,
    recent: () => recent,
    loading: () => loading,
    label: () => label,
    modal: () => modal,
    outsideInteraction: "reported",
    platform: () => envPlatform(),
    locale: () => env().locale,
    strings: () => env().strings?.commandPalette,
  }),
);
CommandPaletteContext.set(binding);
useOutsidePress(
  () => [elementElement],
  binding.controller,
  () => binding.controller.isOpen() && !binding.controller.isEmbedded(),
  () => onInteractOutside,
);
useFocusMoves({
  open: () => topLayer.known && binding.controller.isOpen() && !binding.controller.isEmbedded(),
  content: () => elementElement,
  layer: () => ({
    modal: binding.controller.isModal(),
    lockScroll: binding.controller.isModal(),
    onDismiss: () => binding.controller.close(),
  }),
  show: showUnanchoredOverlay,
});
useDocumentKeys(
  () => true,
  (event) => binding.controller.shortcutKeydown(event),
);
whileOn(
  () => binding.controller.isOpen(),
  () => binding.controller.opened(),
);
whileOn(
  () => embedded && autoFocus,
  () => focusPart(elementElement, "command-palette", "input"),
);
whileOn(
  () => binding.controller.isOpen() && loading,
  () =>
    sayInRegion(
      statusElement,
      loadingLabel ?? stringsOf(env, "commandPalette", commandPaletteDefaults).loading,
    ),
);
</script>

<!-- In the top layer the content's own ::backdrop stands for it. -->{#if binding.controller.isOpen() && !topLayer.current && binding.controller.isModal()}
  <div {...partProps(binding.controller.getOverlayProps())} class="wui-command-overlay" {@attach portal(target)}></div>
{/if}{#if binding.controller.isOpen()}
  <dialog
    {...partProps(binding.controller.getContentProps(), withListener(rest, "onkeydown", (event: Event) => {
    if (binding.controller.isModal()) trapFocus(event as KeyboardEvent, elementElement);
    }))}
    bind:this={elementElement}
    class={["wui-command", className]}
    {@attach portal(target)}
    {@attach diagnosed({"overlay":["CommandPalette"],"name":"CommandPalette","visible":"CommandPalette"})}
  >
    <div class="wui-command__input-wrapper">
      <span aria-hidden="true" class="wui-command__icon">
        ⌕
      </span><input
        {...partProps(binding.controller.getInputProps(), withListener({ placeholder: placeholder ?? stringsOf(env, "commandPalette", commandPaletteDefaults).placeholder }, "oninput", (event: Event) => {
        if (event.defaultPrevented) return;
        binding.controller.setQuery((event.currentTarget as HTMLInputElement).value);
        }))}
        class="wui-command__input"
      />{#if closable}
        <button {...partProps(binding.controller.getCloseProps())} class="wui-command__close">
          <Glyph name="close" />
        </button>
      {/if}
    </div><div {...partProps(binding.controller.getListProps())} class="wui-command__list">
      {#if (!loading) && (!(binding.controller.getGroups().length === 0))}
        {#each binding.controller.getGroups() as group (group?.key)}
          <div {...partProps(binding.controller.getGroupProps(group))}>
            {#if group?.label}
              <div
                {...partProps(binding.controller.getGroupLabelProps(group))}
                class="wui-command__group-label"
              >
                {group?.label}
              </div>
            {/if}{#each group?.entries ?? [] as entry (entry?.item?.id)}
              <div
                {...partProps(binding.controller.getItemProps(entry?.index))}
                class="wui-command__item"
              >
                {#if entry?.item?.icon}
                  <span aria-hidden="true" class="wui-command__item-icon">
                    {entry?.item?.icon}
                  </span>
                {/if}<span class="wui-command__item-label">
                  {entry?.item?.label}
                </span>{#if !(binding.controller.getDisabledReason(entry?.index) === "")}
                  <span
                    {...partProps(binding.controller.getReasonProps(entry?.index))}
                    class="wui-command__item-reason"
                  >
                    {binding.controller.getDisabledReason(entry?.index)}
                  </span>
                {/if}{#if !(binding.controller.getShortcut(entry?.index) === "")}
                  {#if binding.controller.getShortcut(entry?.index) !== undefined}
                    <span class="wui-command__item-shortcut">
                      {#if isShortcutDefinition(binding.controller.getShortcut(entry?.index))}
                        <span aria-hidden="true">
                          {formatShortcut(binding.controller.getShortcut(entry?.index), envPlatform(), stringsOf(env, "kbd", kbdDefaults), formatFor(env().locale))?.text}
                        </span><span class="wui-sr-only">
                          {formatShortcut(binding.controller.getShortcut(entry?.index), envPlatform(), stringsOf(env, "kbd", kbdDefaults), formatFor(env().locale))?.label}
                        </span>
                      {:else}
                        {binding.controller.getShortcut(entry?.index)}
                      {/if}
                    </span>
                  {/if}
                {/if}
              </div>
            {/each}
          </div>
        {/each}
      {/if}
    </div>{#if showStatus && (!(binding.controller.getStatusText() === ""))}
      <div {...partProps(binding.controller.getStatusProps())} class="wui-command__status">
        {binding.controller.getStatusText()}
      </div>
    {/if}{#if loading}
      <div class="wui-command-palette__loading">
        <span aria-hidden="true">
          <Spinner size="sm" label="" />
        </span><span aria-hidden="true" class="wui-command-palette__loading-label">
          {loadingLabel ?? stringsOf(env, "commandPalette", commandPaletteDefaults).loading}
        </span><span
          {...partProps(binding.controller.getLoadingProps())}
          bind:this={statusElement}
          class="wui-sr-only"
        ></span>
      </div>
    {/if}{#if (!loading) && (binding.controller.getGroups().length === 0)}
      {#if emptyState}
        {@render emptyState()}
      {:else}
        <div {...partProps(binding.controller.getEmptyProps())} class="wui-command__empty">
          {emptyText ?? stringsOf(env, "commandPalette", commandPaletteDefaults).empty}
        </div>
      {/if}
    {/if}
  </dialog>
{/if}
