<script module>
import { cssText } from "@weiui/composer-engine/catalog";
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

/**
 * A part whose one child takes its element (an overlay's trigger and its Button): its `child`
 * snippet mounts that child with the props the part hands it, kept current through a getter.
 */
function childOf(node) {
  return createRawSnippet((args) => ({
    render: () => '<span style="display: contents"></span>',
    setup(element) {
      const mounted = mount(View, {
        target: element,
        props: {
          node,
          get extra() {
            return args().props;
          },
        },
      });
      return () => unmount(mounted);
    },
  }));
}

function propsOf(node) {
  const props = {};
  for (const [name, value] of Object.entries(node.props)) props[name] = native(value);
  // The node's layout, on its component: one with no box to take it has it on a div around.
  if (node.style !== undefined && !node.wrapper) props.style = cssText(node.style);
  for (const [name, list] of Object.entries(node.slots ?? {})) props[name] = snippetOf(list);
  const [only] = node.children;
  if (node.merge && typeof only === "object") props.child = childOf(only);
  return props;
}
</script>

<script>
import { parts } from "../src/generated/composer/svelte";
import View from "./View.svelte";

let { node, extra = {} } = $props();
const Component = $derived(typeof node === "string" ? undefined : parts[node.export]);
const props = $derived(typeof node === "string" ? {} : { ...extra, ...propsOf(node) });
</script>

{#if typeof node === "string"}
  {node}
{:else if node.style !== undefined && node.wrapper}
  <div style={cssText(node.style)}>
    <View node={{ ...node, style: undefined, wrapper: undefined }} {extra} />
  </div>
{:else if node.children.length && !node.merge}
  <Component {...props}>
    {#each node.children as child, index (index)}
      <View node={child} />
    {/each}
  </Component>
{:else}
  <Component {...props} />
{/if}
