<script lang="ts">
import { menuContext } from "./context.ts";
import type { MenuSeparatorProps } from "./types.ts";

let { class: className, ...rest }: MenuSeparatorProps = $props();

const menu = menuContext.get("MenuSeparator");
</script>

<div {...menu.part((c) => c.getSeparatorProps(), rest)} class={["wui-menu__separator", className]}></div>
