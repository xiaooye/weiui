<!-- Generated from packages/core/src/blueprint/components/toaster.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 6298d24060040e7a -->
<script lang="ts">
import { createToasterController, toastStrings as toastDefaults, toastPlace } from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { portal } from "../../binding/page.svelte.ts";
import Toast from "../Toast/Toast.svelte";
import { ToasterContext } from "./context.ts";
import { type ToasterProps } from "./types.ts";

let { position = "bottom-right", class: className, ...rest }: ToasterProps = $props();
const env = useConfig();
const binding = bindController(() =>
  createToasterController<string>({
    position: () => position,
    strings: () => stringsOf(env, "toast", toastDefaults),
    locale: () => env().locale,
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
  {@attach portal(toastPlace)}
>
  <div {...partProps(binding.controller.getAnnouncerProps())} class="wui-sr-only">
    {binding.state.announcement}
  </div>{#each binding.controller.getToasts() as toast (toast?.id)}
    <Toast title={toast?.title} description={toast?.description} variant={toast?.variant} duration={toast?.duration} actionLabel={toast?.action?.label} index={binding.controller.getPlacement(toast?.id)?.index} total={binding.controller.getPlacement(toast?.id)?.total} expanded={binding.controller.getPlacement(toast?.id)?.expanded} onDismiss={binding.controller.dismissalOf(toast?.id)} onAction={toast?.action?.onClick} />
  {/each}
</div>
