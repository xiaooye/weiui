<script lang="ts">import { createTooltipController } from "@weiui/core";
import type { Snippet } from "svelte";
import { normalizeSvelteProps } from "./internal.js";

let {
  content,
  delay = 0,
  id = "wui-tooltip",
  children,
} = $props<{ content: string; delay?: number; id?: string; children?: Snippet }>();
const controller = createTooltipController({ id, delay });
let state = $state(controller.getState());
$effect(() => {
  const off = controller.subscribe((next) => (state = next));
  return off;
});
function p(kind: "root" | "trigger" | "content") {
  state;
  return normalizeSvelteProps(
    kind === "root"
      ? controller.getRootProps()
      : kind === "trigger"
        ? controller.getTriggerProps()
        : controller.getContentProps(),
  );
}
</script><span {...p("root")} class="wui-tooltip"><span {...p("trigger")} class="wui-tooltip__trigger" tabindex="0">{@render children?.()}</span><span {...p("content")} class="wui-tooltip__content">{content}</span></span>
