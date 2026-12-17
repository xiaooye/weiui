<script lang="ts">
import MenuItemBase from "./MenuItemBase.svelte";
import type { MenuItemProps } from "./types.ts";

let props: MenuItemProps = $props();
</script>

<MenuItemBase {...props} />
