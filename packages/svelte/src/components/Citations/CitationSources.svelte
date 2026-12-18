<!-- Generated from packages/core/src/blueprint/components/ai/citations.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated f89421919478f153 -->
<!--
@component
The numbered list of the message's sources, under a "Sources" heading: a `CitationSource` for every source, in number order, unless its content gives them.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import CitationSource from "./CitationSource.svelte";
import { CitationsContext } from "./context.ts";
import { type CitationSourcesProps } from "./types.ts";

let { headingLevel = 4, children, class: className, ...rest }: CitationSourcesProps = $props();
const root = CitationsContext.get("CitationSources");
</script>

<section {...partProps(root.controller.getSourcesProps(), rest)} class={[className]}>
  <svelte:element
    this={`h${headingLevel}`}
    {...partProps(root.controller.getSourcesHeadingProps())}
  >
    {root.controller.getSourcesLabel()}
  </svelte:element><ol {...partProps(root.controller.getSourcesListProps())}>
    {#if children}
      {@render children()}
    {:else}
      {#each root.controller.getSources() as source (source?.sourceId)}
        <CitationSource sourceId={source?.sourceId} />
      {/each}
    {/if}
  </ol>
</section>
