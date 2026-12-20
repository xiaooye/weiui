<!-- Generated from packages/core/src/blueprint/components/bottom-nav.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 77ccb75799467c63 -->
<!--
@component
A page: a button named by its label, its icon and badge drawn only.
-->
<script lang="ts">
import { withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { BottomNavContext } from "./context.ts";
import { type BottomNavItemProps } from "./types.ts";

let { label, value, active, icon, badge, class: className, ...rest }: BottomNavItemProps = $props();
const bottomNavContext = BottomNavContext.optional();
</script>

<button
  type="button"
  {...withListener(rest, "onclick", (event: Event) => {
  if (event.defaultPrevented) return;
  (value !== undefined) ? bottomNavContext?.setValue(value) : undefined;
  })}
  data-active={(active ?? ((value !== undefined) && (bottomNavContext?.value === value))) ? "" : undefined}
  aria-current={(active ?? ((value !== undefined) && (bottomNavContext?.value === value))) ? "page" : undefined}
  class={["wui-bottom-nav__item", className]}
  {@attach diagnosed({"name":"BottomNavItem","visible":"BottomNavItem"})}
>
  {#if icon !== undefined}
    <span class="wui-bottom-nav__icon-wrapper">
      <span aria-hidden="true" class="wui-bottom-nav__icon">
        {@render icon?.()}
      </span>{#if badge !== undefined}
        <span aria-hidden="true" class="wui-bottom-nav__badge">
          {@render badge?.()}
        </span>
      {/if}
    </span>
  {/if}<span
    data-active={(active ?? ((value !== undefined) && (bottomNavContext?.value === value))) ? "" : undefined}
    class="wui-bottom-nav__label"
  >
    {label}
  </span>
</button>
