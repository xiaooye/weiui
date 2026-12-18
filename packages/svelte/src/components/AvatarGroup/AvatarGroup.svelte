<!-- Generated from packages/core/src/blueprint/components/avatar-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated da9b5baa08623ccb -->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { Registry } from "../../binding/collection.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { AvatarGroupContext, AvatarGroupRegistry } from "./context.ts";
import { type AvatarGroupProps } from "./types.ts";

let { max = 3, children, class: className, ...rest }: AvatarGroupProps = $props();
const env = useWeiUI();
AvatarGroupContext.set({
  get max() {
    return max;
  },
});
const registry = new Registry();
AvatarGroupRegistry.set(registry);
</script>

<div {...semanticPart("avatar-group", "root")} {...rest} class={["wui-avatar-group", className]}>
  {@render children?.()}{#if (registry.kinds()?.length - max) > 0}
    <span
      role="img"
      aria-label={env.strings("avatar")?.more(registry.kinds()?.length - max, env.format())}
      class={["wui-avatar", "wui-avatar--overflow"]}
    >
      {(registry.kinds()?.length - max) === undefined ? undefined : `+${registry.kinds()?.length - max}`}
    </span>
  {/if}
</div>
