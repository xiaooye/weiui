<!-- Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated ef540475457606a8 -->
<script lang="ts">
import { afterExit, drawerStrings as drawerDefaults, showOverlay } from "@weiui/core";
import { Collection } from "../../binding/collection.svelte.ts";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { attachment, partProps, withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import {
  onRise,
  portal,
  tabFrom,
  useFocusFollowsHighlight,
  useFocusMoves,
  useOutsidePress,
  useSync,
  useTopLayer,
  whileOn,
} from "../../binding/page.svelte.ts";
import { MenuContentItems, MenuContext } from "./context.ts";
import { type MenuContentProps } from "./types.ts";

let {
  narrow = "popover",
  title,
  wholeTitle = false,
  onInteractOutside,
  to = "body",
  inline = false,
  children,
  child,
  class: className,
  ...rest
}: MenuContentProps = $props();
const env = useConfig();
const root = MenuContext.get("MenuContent");
let contentElement: HTMLElement | null = $state(null);
let sheetElement: HTMLElement | null = $state(null);
let localOpened = $state(root.controller.isOpen());
// Where the browser has no top layer, the open content moves to the end of the page.
const topLayer = useTopLayer(() => false);
const target = $derived(inline || topLayer.current ? undefined : to);
const items = new Collection("index", (items) => root.controller.setItems(items));
MenuContentItems.set(items);
useOutsidePress(
  () => [contentElement],
  root.controller,
  () => root.controller.isOpen(),
  () => onInteractOutside,
);
useFocusMoves({
  open: () => topLayer.known && root.controller.isOpen(),
  content: () => contentElement,
  enter: false,
  back: () => (root.controller.openedFromContext() ? undefined : root.triggerElement),
  onlyWhenLost: true,
  layer: () => ({
    anchor: root.controller.openedFromContext() ? root.contextTriggerElement : root.triggerElement,
    side: root.side,
    align: root.align,
    offset: root.offset,
    onDismiss: () => root.controller.close(),
  }),
  show: showOverlay,
});
useFocusFollowsHighlight(
  () => topLayer.known && root.controller.isOpen(),
  () => contentElement,
  "menu",
  () => root.state,
);
onRise(
  () => root.controller.isOpen(),
  () => {
    localOpened = true;
  },
);
onRise(
  () => root.controller.isOpen(),
  () => {
    root.controller.startOver();
  },
);
useSync(
  () => root.controller.getStepKey(),
  () => root.controller.enterStep(contentElement),
);
whileOn(
  () => localOpened && !root.controller.isOpen() && !(narrow === "sheet"),
  () =>
    afterExit(contentElement, () => {
      localOpened = false;
    }),
);
whileOn(
  () => root.controller.isOpen() && narrow === "sheet",
  () => root.controller.holdSheet(sheetElement),
);
</script>

<!-- Closed, it stays on the page, hidden: its items are known before it opens. -->{#if true && child}
  {@render child({ props: { ...((root.controller.isOpen() || localOpened) ? partProps(root.controller.getContentProps({ titled: title !== undefined }), withListener({ ...rest, "data-narrow": (narrow === "sheet") ? "sheet" : undefined }, "onkeydown", tabFrom(() => root.controller.openedFromContext() ? undefined : root.triggerElement))) : { hidden: true }), ...attachment((element) => {
contentElement = element as HTMLElement;
return () => {
contentElement = null;
};
}), class: (root.controller.isOpen() || localOpened) ? ["wui-menu__content", className] : undefined } })}
{/if}{#if true && !child}
  <div
    {...((root.controller.isOpen() || localOpened) ? partProps(root.controller.getContentProps({ titled: title !== undefined }), withListener({ ...rest, "data-narrow": (narrow === "sheet") ? "sheet" : undefined }, "onkeydown", tabFrom(() => root.controller.openedFromContext() ? undefined : root.triggerElement))) : { hidden: true })}
    bind:this={contentElement}
    class={(root.controller.isOpen() || localOpened) ? ["wui-menu__content", className] : undefined}
    {@attach portal((root.controller.isOpen() || localOpened) ? target : undefined)}
    {@attach diagnosed({"overlay":["Menu"]})}
  >
    {#if narrow === "sheet"}
      <div
        {...partProps(root.controller.getSheetProps())}
        bind:this={sheetElement}
        class="wui-menu__sheet"
      >
        <span aria-hidden="true" class="wui-menu__grip"></span>{#if title !== undefined}
          <div
            {...partProps(root.controller.getTitleProps())}
            class={["wui-menu__title", wholeTitle && "wui-menu__title--whole"]}
          >
            {title}
          </div>
        {/if}{#each root.controller.getActionRows() as row (row?.key)}
          {#if row?.parted}
            <div {...partProps(root.controller.getSeparatorProps())} class="wui-menu__separator"></div>
          {/if}{#if row?.kind === "back"}
            <div
              {...partProps(root.controller.getActionRowProps(row))}
              class={["wui-menu__item", "wui-menu__back"]}
            >
              <span {...partProps(root.controller.getItemIconProps())} class="wui-menu__icon">
                <Glyph name="chevron-left" />
              </span><span class="wui-sr-only">
                {stringsOf(env, "drawer", drawerDefaults).back}
              </span><span class="wui-menu__label">
                {row?.label}
              </span>
            </div>
          {/if}{#if row?.kind === "loading"}
            <div role="status" class="wui-menu__loading">
              {row?.label}
            </div>
          {/if}{#if row?.kind === "link"}
            <a
              {...partProps(root.controller.getActionRowProps(row))}
              class={[
                "wui-menu__item",
                (row?.action?.color === "destructive") && "wui-menu__item--destructive",
              ]}
            >
              {#if row?.action?.checked !== undefined}
                <span
                  {...partProps(root.controller.getItemIndicatorProps(row?.action?.checked))}
                  class="wui-menu__indicator"
                >
                  {#if row?.action?.checked}
                    <Glyph name="check" />
                  {/if}
                </span>
              {/if}{#if row?.action?.icon !== undefined}
                <span {...partProps(root.controller.getItemIconProps())} class="wui-menu__icon">
                  {row?.action?.icon}
                </span>
              {/if}<span class="wui-menu__label">
                {row?.label}{#if row?.help !== undefined}
                  <span class="wui-menu__description">
                    {row?.help}
                  </span>
                {/if}
              </span>{#if row?.external}
                <span {...partProps(root.controller.getItemIconProps())} class="wui-menu__next">
                  ↗
                </span>
              {/if}
            </a>
          {/if}{#if row?.kind === "action"}
            <div
              {...partProps(root.controller.getActionRowProps(row))}
              class={[
                "wui-menu__item",
                (row?.action?.color === "destructive") && "wui-menu__item--destructive",
              ]}
            >
              {#if row?.action?.checked !== undefined}
                <span
                  {...partProps(root.controller.getItemIndicatorProps(row?.action?.checked))}
                  class="wui-menu__indicator"
                >
                  {#if row?.action?.checked}
                    <Glyph name="check" />
                  {/if}
                </span>
              {/if}{#if row?.action?.icon !== undefined}
                <span {...partProps(root.controller.getItemIconProps())} class="wui-menu__icon">
                  {row?.action?.icon}
                </span>
              {/if}<span class="wui-menu__label">
                {row?.label}{#if row?.help !== undefined}
                  <span class="wui-menu__description">
                    {row?.help}
                  </span>
                {/if}
              </span>{#if row?.action?.actions !== undefined}
                <span
                  {...partProps(root.controller.getItemIconProps())}
                  class={["wui-menu__icon", "wui-menu__next"]}
                >
                  <Glyph name="chevron-left" />
                </span>
              {/if}
            </div>
          {/if}
        {/each}{@render children?.()}
      </div>
    {:else}
      {#if title !== undefined}
        <div
          {...partProps(root.controller.getTitleProps())}
          class={["wui-menu__title", wholeTitle && "wui-menu__title--whole"]}
        >
          {title}
        </div>
      {/if}{#each root.controller.getActionRows() as row (row?.key)}
        {#if row?.parted}
          <div {...partProps(root.controller.getSeparatorProps())} class="wui-menu__separator"></div>
        {/if}{#if row?.kind === "back"}
          <div
            {...partProps(root.controller.getActionRowProps(row))}
            class={["wui-menu__item", "wui-menu__back"]}
          >
            <span {...partProps(root.controller.getItemIconProps())} class="wui-menu__icon">
              <Glyph name="chevron-left" />
            </span><span class="wui-sr-only">
              {stringsOf(env, "drawer", drawerDefaults).back}
            </span><span class="wui-menu__label">
              {row?.label}
            </span>
          </div>
        {/if}{#if row?.kind === "loading"}
          <div role="status" class="wui-menu__loading">
            {row?.label}
          </div>
        {/if}{#if row?.kind === "link"}
          <a
            {...partProps(root.controller.getActionRowProps(row))}
            class={[
              "wui-menu__item",
              (row?.action?.color === "destructive") && "wui-menu__item--destructive",
            ]}
          >
            {#if row?.action?.checked !== undefined}
              <span
                {...partProps(root.controller.getItemIndicatorProps(row?.action?.checked))}
                class="wui-menu__indicator"
              >
                {#if row?.action?.checked}
                  <Glyph name="check" />
                {/if}
              </span>
            {/if}{#if row?.action?.icon !== undefined}
              <span {...partProps(root.controller.getItemIconProps())} class="wui-menu__icon">
                {row?.action?.icon}
              </span>
            {/if}<span class="wui-menu__label">
              {row?.label}{#if row?.help !== undefined}
                <span class="wui-menu__description">
                  {row?.help}
                </span>
              {/if}
            </span>{#if row?.external}
              <span {...partProps(root.controller.getItemIconProps())} class="wui-menu__next">
                ↗
              </span>
            {/if}
          </a>
        {/if}{#if row?.kind === "action"}
          <div
            {...partProps(root.controller.getActionRowProps(row))}
            class={[
              "wui-menu__item",
              (row?.action?.color === "destructive") && "wui-menu__item--destructive",
            ]}
          >
            {#if row?.action?.checked !== undefined}
              <span
                {...partProps(root.controller.getItemIndicatorProps(row?.action?.checked))}
                class="wui-menu__indicator"
              >
                {#if row?.action?.checked}
                  <Glyph name="check" />
                {/if}
              </span>
            {/if}{#if row?.action?.icon !== undefined}
              <span {...partProps(root.controller.getItemIconProps())} class="wui-menu__icon">
                {row?.action?.icon}
              </span>
            {/if}<span class="wui-menu__label">
              {row?.label}{#if row?.help !== undefined}
                <span class="wui-menu__description">
                  {row?.help}
                </span>
              {/if}
            </span>{#if row?.action?.actions !== undefined}
              <span
                {...partProps(root.controller.getItemIconProps())}
                class={["wui-menu__icon", "wui-menu__next"]}
              >
                <Glyph name="chevron-left" />
              </span>
            {/if}
          </div>
        {/if}
      {/each}{@render children?.()}
    {/if}
  </div>
{/if}
