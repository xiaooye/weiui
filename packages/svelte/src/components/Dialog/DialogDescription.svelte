<script lang="ts">
import { dialogContext } from "./context.ts";
import type { DialogDescriptionProps } from "./types.ts";

let { class: className, children, ...rest }: DialogDescriptionProps = $props();

const dialog = dialogContext.get("DialogDescription");
const description = $derived(dialog.part((c) => c.getDescriptionProps(), rest));
</script>

<p {...description} class={["wui-dialog__description", className]}>{@render children?.()}</p>
