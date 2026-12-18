<!-- Generated from packages/core/src/blueprint/components/ai/citations.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 4a8188a7c0557f85 -->
<!--
@component
A numbered link to its source in the list, named "Source n", described by a preview that shows on hover and focus. A source the message does not give renders as `[n]` text.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { CitationsContext } from "./context.ts";
import { type CitationMarkerProps } from "./types.ts";

let { sourceId, class: className, style, ...rest }: CitationMarkerProps = $props();
const root = CitationsContext.get("CitationMarker");
let linkElement: HTMLElement | null = $state(null);
</script>

{#if root.controller.getSource(sourceId)?.known && (root.controller.getSource(sourceId)?.number !== undefined)}
  <span {...partProps(root.controller.getAnchorProps(), { style })} class={[className]}>
    <sup>
      <a {...partProps(root.controller.getMarkerProps(sourceId), rest)} bind:this={linkElement}>
        {root.controller.getMarkerText(sourceId)}
      </a>
    </sup><span {...partProps(root.controller.getPreviewProps(sourceId))}>
      <span {...partProps(root.controller.getPreviewTitleProps())}>
        {root.controller.getSource(sourceId)?.title}
      </span>{#if !(root.controller.getSource(sourceId)?.host === "")}
        {" "}<span {...partProps(root.controller.getPreviewHostProps())}>
          {root.controller.getSource(sourceId)?.host}
        </span>
      {/if}{#if !(root.controller.getSource(sourceId)?.snippet === "")}
        {" "}<span {...partProps(root.controller.getPreviewSnippetProps())}>
          {root.controller.getSource(sourceId)?.snippet}
        </span>
      {/if}
    </span>
  </span>
{:else}
  <span {...partProps(root.controller.getMarkerProps(sourceId), { style })} class={[className]}>
    {root.controller.getMarkerText(sourceId)}
  </span>
{/if}
