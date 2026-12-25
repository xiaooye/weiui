<!-- Generated from packages/core/src/blueprint/components/app-shell.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 32decf710d492d01 -->
<!--
@component
One place of the application, a link (`href`) or a button (`onSelect`): in AppShellNav, or one action in AppShellActions. Its `icon`, or in a rail a `picture` over its name: what plays, who is here.
-->
<script lang="ts">
import { isExternalHref } from "@weiui/core";
import { partProps } from "../../binding/core.svelte.ts";
import { AppShellContext } from "./context.ts";
import { type AppShellNavItemProps } from "./types.ts";

let {
  value,
  label,
  note,
  badge,
  dot = false,
  href,
  current = false,
  separated = false,
  onSelect,
  picture,
  icon,
  class: className,
  ...rest
}: AppShellNavItemProps = $props();
const root = AppShellContext.get("AppShellNavItem");
</script>

<div
  {...partProps(root.controller.getNavItemProps({ value: value ?? label }), rest)}
  class={[
    "wui-app-shell__nav-item",
    separated && "wui-app-shell__nav-item--separated",
    picture !== undefined && "wui-app-shell__nav-item--picture",
    className,
  ]}
>
  {#if href !== undefined}
    <a
      {...partProps(root.controller.getNavLinkProps({ href: href, current: current, onSelect: onSelect !== undefined ? () => onSelect?.(value ?? label) : undefined }))}
      class="wui-app-shell__nav-link"
    >
      {#if picture !== undefined}
        <span aria-hidden="true" class="wui-app-shell__nav-picture">
          {@render picture?.()}{#if dot}
            <span class="wui-app-shell__nav-dot"></span>
          {/if}
        </span>
      {:else}
        <span aria-hidden="true" class="wui-app-shell__nav-icon">
          {@render icon?.()}{#if dot}
            <span class="wui-app-shell__nav-dot"></span>
          {/if}
        </span>
      {/if}<span class="wui-app-shell__nav-label">
        <span class="wui-app-shell__nav-name">
          {label}
        </span>{#if root.controller.getBadge(badge) !== undefined}
          {" "}<span class="wui-app-shell__nav-badge">
            {root.controller.getBadge(badge)}
          </span>
        {/if}{#if isExternalHref(href)}
          <span aria-hidden="true" class="wui-app-shell__nav-away">
            ↗
          </span>
        {/if}
      </span>{#if note !== undefined}
        <span class="wui-app-shell__nav-note">
          {note}
        </span>
      {/if}
    </a>
  {:else}
    <button
      {...partProps(root.controller.getNavLinkProps({ href: href, current: current, onSelect: onSelect !== undefined ? () => onSelect?.(value ?? label) : undefined }))}
      class="wui-app-shell__nav-link"
    >
      {#if picture !== undefined}
        <span aria-hidden="true" class="wui-app-shell__nav-picture">
          {@render picture?.()}{#if dot}
            <span class="wui-app-shell__nav-dot"></span>
          {/if}
        </span>
      {:else}
        <span aria-hidden="true" class="wui-app-shell__nav-icon">
          {@render icon?.()}{#if dot}
            <span class="wui-app-shell__nav-dot"></span>
          {/if}
        </span>
      {/if}<span class="wui-app-shell__nav-label">
        <span class="wui-app-shell__nav-name">
          {label}
        </span>{#if root.controller.getBadge(badge) !== undefined}
          {" "}<span class="wui-app-shell__nav-badge">
            {root.controller.getBadge(badge)}
          </span>
        {/if}{#if isExternalHref(href)}
          <span aria-hidden="true" class="wui-app-shell__nav-away">
            ↗
          </span>
        {/if}
      </span>{#if note !== undefined}
        <span class="wui-app-shell__nav-note">
          {note}
        </span>
      {/if}
    </button>
  {/if}
</div>
