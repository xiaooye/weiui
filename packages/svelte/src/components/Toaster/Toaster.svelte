<!-- Generated from packages/core/src/blueprint/components/toaster.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated a6fdbb7fcfa881a9 -->
<script lang="ts">
import { createToasterController } from "@weiui/core";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import Toast from "../Toast/Toast.svelte";
import { ToasterContext } from "./context.ts";
import { type ToasterProps } from "./types.ts";

let { position = "bottom-right", class: className, ...rest }: ToasterProps = $props();
const env = useWeiUI();
const binding = bindController(() =>
  createToasterController<string>({
    position: () => position,
    strings: () => env.strings("toast"),
    locale: () => env.locale(),
  }),
);
ToasterContext.set(binding);
</script>

<div
  {...partProps(binding.controller.getViewportProps(), rest)}
  class={[
    "wui-toaster",
    position !== undefined && `wui-toaster--${position}`,
    className,
  ]}
>
  <div {...partProps(binding.controller.getAnnouncerProps())} class="wui-sr-only">
    {binding.state.announcement}
  </div>{#each binding.controller.getToasts() as toast (toast?.id)}
    <Toast title={toast?.title} description={toast?.description} variant={toast?.variant} duration={toast?.duration} actionLabel={toast?.action?.label} index={binding.controller.getPlacement(toast?.id)?.index} total={binding.controller.getPlacement(toast?.id)?.total} expanded={binding.controller.getPlacement(toast?.id)?.expanded} onDismiss={binding.controller.dismissalOf(toast?.id)} onAction={toast?.action?.onClick} />
  {/each}
</div>
