<!-- Generated from packages/core/src/blueprint/components/avatar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 95ab646ebbf71884 -->
<script lang="ts">
import { initialsOf, nameColorOf, semanticPart } from "@weiui/core";
import { register } from "../../binding/collection.svelte.ts";
import { useConfig } from "../../binding/config.svelte.ts";
import { withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { AvatarGroupContext, AvatarGroupRegistry } from "../AvatarGroup/context.ts";
import { type AvatarProps } from "./types.ts";

let {
  name,
  colorFromName,
  src,
  alt,
  size: explicitSize,
  children,
  class: className,
  ...rest
}: AvatarProps = $props();
const env = useConfig();
const size = $derived(
  explicitSize === undefined ? (env().defaults?.Avatar?.size ?? "md") : explicitSize,
);
const avatarGroupContext = AvatarGroupContext.optional();
let avatarElement: HTMLElement | null = $state(null);
let localFailed = $state(false);
const registration = register(AvatarGroupRegistry.optional(), "item");
/** The classes of its variants, by prop and value. */
const variants = {
  size: { sm: "wui-avatar--sm", md: "", lg: "wui-avatar--lg", xl: "wui-avatar--xl" },
} as const;
</script>

{#if (!(avatarGroupContext !== undefined)) || (registration.index() < (avatarGroupContext?.max ?? 0))}
  <span
    {...semanticPart("avatar", "root")}
    {...rest}
    bind:this={avatarElement}
    class={[
      "wui-avatar",
      (((name !== undefined) && (colorFromName ?? true)) && (nameColorOf(name ?? "") === "primary")) && "wui-avatar--primary",
      (((name !== undefined) && (colorFromName ?? true)) && (nameColorOf(name ?? "") === "success")) && "wui-avatar--success",
      (((name !== undefined) && (colorFromName ?? true)) && (nameColorOf(name ?? "") === "warning")) && "wui-avatar--warning",
      (((name !== undefined) && (colorFromName ?? true)) && (nameColorOf(name ?? "") === "destructive")) && "wui-avatar--destructive",
      variants.size[size],
      className,
    ]}
    {@attach registration.attach}
    {@attach diagnosed({"image":"Avatar"})}
  >
    {#if (src !== undefined) && (!localFailed)}
      <img
        {...withListener({}, "onerror", (event: Event) => {
        if (event.defaultPrevented) return;
        localFailed = true;
        })}
        src={src}
        alt={alt ?? name ?? ""}
        data-alt-missing={((alt !== undefined) || name) ? undefined : ""}
        class="wui-avatar__image"
      />
    {:else}
      {#if children}
        {@render children()}
      {:else}
        {#if name !== undefined}
          <span class="wui-avatar__fallback">
            {initialsOf(name)}
          </span>
        {/if}
      {/if}
    {/if}
  </span>
{/if}
