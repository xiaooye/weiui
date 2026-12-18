<!-- Generated from packages/core/src/blueprint/components/avatar-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated abbf568df6fe542c -->
<script lang="ts">
import { avatarStrings as avatarDefaults, formatFor, semanticPart } from "@weiui/core";
import { Registry } from "../../binding/collection.svelte.ts";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { AvatarGroupContext, AvatarGroupRegistry } from "./context.ts";
import { type AvatarGroupProps } from "./types.ts";

let { max = 3, children, class: className, ...rest }: AvatarGroupProps = $props();
const env = useConfig();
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
      aria-label={stringsOf(env, "avatar", avatarDefaults)?.more(registry.kinds()?.length - max, formatFor(env().locale))}
      class={["wui-avatar", "wui-avatar--overflow"]}
    >
      {(registry.kinds()?.length - max) === undefined ? undefined : `+${registry.kinds()?.length - max}`}
    </span>
  {/if}
</div>
