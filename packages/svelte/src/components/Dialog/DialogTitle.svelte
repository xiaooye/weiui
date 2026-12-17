<script lang="ts">
import { dialogContext } from "./context.ts";
import type { DialogTitleProps } from "./types.ts";

let { class: className, children, ...rest }: DialogTitleProps = $props();

const dialog = dialogContext.get("DialogTitle");
const title = $derived(dialog.part((c) => c.getTitleProps(), rest));
</script>

<h2 {...title} class={["wui-dialog__title", className]}>{@render children?.()}</h2>
