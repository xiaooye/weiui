<script lang="ts">
import MenuItemBase from "./MenuItemBase.svelte";
import type { MenuCheckboxItemProps } from "./types.ts";

let { checked = $bindable(), ...rest }: MenuCheckboxItemProps = $props();
</script>

<MenuItemBase checkbox bind:checked {...rest} />
