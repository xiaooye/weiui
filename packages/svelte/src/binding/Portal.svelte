<!--
  `Portal`: this runtime's own (the escape hatch: `escape-hatch.ts`, "Portal"). Its content is
  rendered at the end of `container` (the page's `body` with none given), with the contexts of
  where it is written, or where it is written while `disabled`. Nothing is rendered on the server,
  which has no `body` to render into; `disabled` content is rendered there as any other.
-->
<script lang="ts">
import { getAllContexts, mount, type Snippet, unmount } from "svelte";
import PortalContent from "./PortalContent.svelte";

let {
  children,
  container = null,
  disabled = false,
}: {
  children?: Snippet;
  /** Portal target element. Default: `document.body`. */
  container?: Element | null;
  /** Renders the content where it is written, not in the target. */
  disabled?: boolean;
} = $props();

const context = getAllContexts();

$effect(() => {
  if (disabled) return;
  const content = mount(PortalContent, {
    target: container ?? document.body,
    props: {
      get children() {
        return children;
      },
    },
    context,
  });
  return () => {
    void unmount(content);
  };
});
</script>

{#if disabled}{@render children?.()}{/if}
