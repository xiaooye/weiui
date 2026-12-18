<script>
import { isContainer } from "@weiui/composer-engine/catalog";
import { parts } from "../src/generated/composer/svelte";
import View from "./View.svelte";

let { node } = $props();
const Component = $derived(parts[node.component]);
</script>

{#if isContainer(node.component)}
  <Component {...node.props}>
    {#each node.children as child (child.id)}
      <View node={child} />
    {/each}
  </Component>
{:else if node.checked !== undefined}
  <Component {...node.props} defaultChecked={node.checked} />
{:else}
  <Component {...node.props}>{node.text ?? ""}</Component>
{/if}
