<!-- Generated from packages/core/src/blueprint/components/ai/citations.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 35fec8245032d948 -->
<!--
@component
One source: a link when its URL passes the policy (text otherwise), then its host and kind.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { CitationsContext } from "./context.ts";
import { type CitationSourceProps } from "./types.ts";

let { sourceId, class: className, ...rest }: CitationSourceProps = $props();
const root = CitationsContext.get("CitationSource");
</script>

<li {...partProps(root.controller.getSourceProps(sourceId), rest)} class={[className]}>
  {#if root.controller.getSource(sourceId)?.link !== undefined}
    <a {...partProps(root.controller.getSourceLinkProps(sourceId))}>
      {root.controller.getSource(sourceId)?.title}{#if root.controller.getSource(sourceId)?.newTab}
        <span {...partProps(root.controller.getNewTabProps())}>
          {" "}{root.controller.getNewTabText()}
        </span>
      {/if}
    </a>
  {:else}
    <span {...partProps(root.controller.getSourceLinkProps(sourceId))}>
      {root.controller.getSource(sourceId)?.title}
    </span>
  {/if}{#if !(root.controller.getSource(sourceId)?.host === "")}
    {" "}<span {...partProps(root.controller.getSourceHostProps())}>
      {root.controller.getSource(sourceId)?.host}
    </span>
  {/if}{" "}<span {...partProps(root.controller.getSourceKindProps())}>
    {root.controller.getSource(sourceId)?.kind}
  </span>
</li>
