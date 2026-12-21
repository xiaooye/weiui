<!-- Generated from packages/core/src/blueprint/components/ai/citations.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 775ec50d16fd3366 -->
<!--
@component
The markers and the source list of one message: its content holds the response's text with its `CitationMarker`s, and its `CitationSources`.
-->
<script lang="ts">
import { createCitationsController } from "@weiui/core/ai";
import { useConfig, useReducedMotion } from "../../binding/config.svelte.ts";
import { bindController } from "../../binding/core.svelte.ts";
import { useDocumentKeys } from "../../binding/page.svelte.ts";
import { CitationsContext } from "./context.ts";
import { type CitationsProps } from "./types.ts";

let {
  id,
  sources,
  numbers,
  linkTarget = "_blank",
  allowedProtocols,
  children,
}: CitationsProps = $props();
const env = useConfig();
const envReducedMotion = useReducedMotion();
const generatedId = $props.id();
const binding = bindController(() =>
  createCitationsController({
    id: id ?? generatedId,
    sources: () => sources,
    numbers: () => numbers,
    linkTarget: linkTarget,
    allowedProtocols: allowedProtocols,
    strings: () => env().strings?.ai,
    locale: () => env().locale,
    announcer: env().announcer,
    reducedMotion: () => envReducedMotion(),
  }),
);
CitationsContext.set(binding);
useDocumentKeys(
  () => binding.state.preview !== undefined,
  (event) => binding.controller.documentKeyDown(event),
);
</script>

{@render children?.()}
