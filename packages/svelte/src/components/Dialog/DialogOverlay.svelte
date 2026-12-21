<!-- Generated from packages/core/src/blueprint/components/dialog.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated ac6db7fff94cef43 -->
<!--
@component
The layer that dims the page behind a modal dialog. The content renders one itself where the browser has no top layer (where it has one, `::backdrop` dims the page).
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { DialogContext } from "./context.ts";
import { type DialogOverlayProps } from "./types.ts";

let { class: className, ...rest }: DialogOverlayProps = $props();
const root = DialogContext.get("DialogOverlay");
</script>

<div
  {...partProps(root.controller.getOverlayProps(), rest)}
  class={["wui-dialog__overlay", className]}
></div>
