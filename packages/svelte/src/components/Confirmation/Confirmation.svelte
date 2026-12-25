<!-- Generated from packages/core/src/blueprint/components/ai/confirmation.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 980619de6725277f -->
<script lang="ts">
import { focusPart, trapFocus } from "@weiui/core";
import { createConfirmationController } from "@weiui/core/ai";
import { useConfig, useReducedMotion } from "../../binding/config.svelte.ts";
import { bindController, partProps, share, withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { onPage, useSync } from "../../binding/page.svelte.ts";
import ConfirmationActions from "./ConfirmationActions.svelte";
import ConfirmationDescription from "./ConfirmationDescription.svelte";
import ConfirmationDetails from "./ConfirmationDetails.svelte";
import ConfirmationResult from "./ConfirmationResult.svelte";
import ConfirmationTitle from "./ConfirmationTitle.svelte";
import { ConfirmationContext } from "./context.ts";
import { type ConfirmationProps } from "./types.ts";

let {
  id,
  title,
  description,
  destructive = false,
  status,
  streaming = false,
  approveLabel,
  denyLabel,
  editLabel,
  presentation = "inline",
  focusOnAppear = false,
  initialFocus = "deny",
  announce = true,
  variant = "framed",
  onApprove,
  onDeny,
  onEdit,
  children,
  details,
  class: className,
  ...rest
}: ConfirmationProps = $props();
const env = useConfig();
const envReducedMotion = useReducedMotion();
const generatedId = $props.id();
let rootElement: HTMLElement | null = $state(null);
const binding = bindController(() =>
  createConfirmationController({
    id: id ?? generatedId,
    title: () => title,
    description: () => description,
    destructive: () => destructive,
    status: () => status,
    streaming: () => streaming,
    onApprove: () => onApprove?.(),
    onDeny: () => onDeny?.(),
    onEdit: onEdit !== undefined ? () => onEdit?.() : undefined,
    approveLabel: () => approveLabel,
    denyLabel: () => denyLabel,
    editLabel: () => editLabel,
    presentation: () => presentation,
    focusOnAppear: () => focusOnAppear,
    initialFocus: () => initialFocus,
    announce: () => announce,
    strings: () => env().strings?.ai,
    locale: () => env().locale,
    announcer: env().announcer,
    reducedMotion: () => envReducedMotion(),
  }),
);
ConfirmationContext.set(
  share(binding, {
    get title() {
      return title;
    },
    get description() {
      return description;
    },
  }),
);
onPage(() => {
  binding.controller.appear();
  binding.controller.shouldFocusOnAppear()
    ? focusPart(rootElement, "confirmation", binding.controller.getInitialFocus())
    : undefined;
});
useSync(
  () => status,
  () =>
    binding.controller.syncStatus(status) === "result"
      ? focusPart(rootElement, "confirmation", "result")
      : undefined,
);
</script>

<div
  {...partProps(binding.controller.getRootProps(), withListener({ ...rest, "data-variant": (variant === "bare") ? "bare" : undefined }, "onkeydown", (event: Event) => {
  if (binding.controller.isDialog()) trapFocus(event as KeyboardEvent, rootElement);
  }))}
  bind:this={rootElement}
  class={[className]}
  {@attach diagnosed({"overlay":["Confirmation","ConfirmationTitle"]})}
>
  {#if children}
    {@render children()}
  {:else}
    <ConfirmationTitle /><ConfirmationDescription />{#if details !== undefined}
      <ConfirmationDetails>
        {@render details?.()}
      </ConfirmationDetails>
    {/if}<ConfirmationActions /><ConfirmationResult />
  {/if}
</div>
