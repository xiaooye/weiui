<script lang="ts">
import { createDialogController, focusFirst, trapTabKey } from "@weiui/core";
import type { Snippet } from "svelte";
import { normalizeSvelteProps } from "./internal.js";

let {
  open = $bindable(false),
  trigger = "Open",
  title,
  description,
  closeLabel = "Close",
  id = "wui-dialog",
  children,
} = $props<{
  open?: boolean;
  trigger?: string;
  title?: string;
  description?: string;
  closeLabel?: string;
  id?: string;
  children?: Snippet;
}>();
const controller = createDialogController({
  id,
  defaultOpen: open,
  onOpenChange: (next) => (open = next),
});
let state = $state(controller.getState());
let contentEl: HTMLElement | undefined;
let previousFocus: HTMLElement | null = null;
let wasOpen = false;
$effect(() => {
  const off = controller.subscribe((next) => (state = next));
  return off;
});
$effect(() => {
  if (open !== state.open) controller.syncOpen(open);
});
$effect(() => {
  const now = state.open;
  if (typeof document !== "undefined" && now && !wasOpen && contentEl) {
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    queueMicrotask(() => {
      const targets = [
        // biome-ignore lint/style/noNonNullAssertion: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
        ...contentEl!.querySelectorAll<HTMLElement>(
          'button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])',
        ),
      ];
      if (!focusFirst(targets)) contentEl?.focus();
    });
  }
  if (!now && wasOpen && previousFocus) {
    previousFocus.focus({ preventScroll: true });
    previousFocus = null;
  }
  wasOpen = now;
});
function p(kind: "root" | "trigger" | "overlay" | "content" | "title" | "description" | "close") {
  state;
  if (kind === "root") return normalizeSvelteProps(controller.getRootProps());
  if (kind === "trigger") return normalizeSvelteProps(controller.getTriggerProps());
  if (kind === "overlay") return normalizeSvelteProps(controller.getOverlayProps());
  if (kind === "content") return normalizeSvelteProps(controller.getContentProps());
  if (kind === "title") return normalizeSvelteProps(controller.getTitleProps());
  if (kind === "description") return normalizeSvelteProps(controller.getDescriptionProps());
  return normalizeSvelteProps(controller.getCloseProps());
}
function contentKeydown(event: KeyboardEvent) {
  p("content").onkeydown?.(event);
  if (event.key !== "Tab" || !contentEl) return;
  const targets = [
    ...contentEl.querySelectorAll<HTMLElement>(
      'button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])',
    ),
  ];
  const active = targets.indexOf(document.activeElement as HTMLElement);
  trapTabKey(event, targets, active < 0 ? (event.shiftKey ? 0 : -1) : active);
}
</script>
<div {...p("root")} class="wui-dialog"><button {...p("trigger")} class="wui-dialog__trigger">{trigger}</button>{#if state.open}<div {...p("overlay")} class="wui-dialog__overlay"></div><div bind:this={contentEl} {...p("content")} class="wui-dialog__content" tabindex="-1" onkeydown={contentKeydown}>{#if title}<h2 {...p("title")} class="wui-dialog__title">{title}</h2>{/if}{#if description}<p {...p("description")} class="wui-dialog__description">{description}</p>{/if}{@render children?.()}<button {...p("close")} class="wui-dialog__close">{closeLabel}</button></div>{/if}</div>
