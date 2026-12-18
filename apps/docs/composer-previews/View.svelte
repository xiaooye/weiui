<script module>
import { createRawSnippet, mount, unmount } from "svelte";
import { native } from "./bridge.mjs";

/*
 * A named slot's content as a snippet prop. Snippets cannot be named at run time in markup, so
 * each is a raw snippet whose one element (no box of its own) gets the content mounted into it.
 */
function snippetOf(list) {
  return createRawSnippet(() => ({
    render: () => '<span style="display: contents"></span>',
    setup(element) {
      const mounted = [];
      for (const child of list) {
        if (typeof child === "string") element.append(child);
        else mounted.push(mount(View, { target: element, props: { node: child } }));
      }
      return () => {
        for (const each of mounted) unmount(each);
      };
    },
  }));
}

function propsOf(node) {
  const props = {};
  for (const [name, value] of Object.entries(node.props)) props[name] = native(value);
  for (const [name, list] of Object.entries(node.slots ?? {})) props[name] = snippetOf(list);
  return props;
}
</script>

<script>
import { parts } from "../src/generated/composer/svelte";
import View from "./View.svelte";

let { node } = $props();
const Component = $derived(typeof node === "string" ? undefined : parts[node.export]);
const props = $derived(typeof node === "string" ? {} : propsOf(node));
</script>

{#if typeof node === "string"}
  {node}
{:else if node.children.length}
  <Component {...props}>
    {#each node.children as child, index (index)}
      <View node={child} />
    {/each}
  </Component>
{:else}
  <Component {...props} />
{/if}
