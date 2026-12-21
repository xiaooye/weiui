<script lang="ts">
import { setContext } from "svelte";
import { Portal } from "../index.ts";
import PortalReader from "./PortalReader.svelte";

let disabled = $state(true);
let container = $state<Element | null>(null);

/** The test's hands on the portal's props. */
export function enable(): void {
  disabled = false;
}
export function into(target: Element): void {
  container = target;
}

setContext("word", "given");
</script>

<Portal {disabled} {container}><PortalReader /></Portal>
