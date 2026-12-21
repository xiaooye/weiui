<script lang="ts">
import type { WeiStringsOverride } from "@weiui/core";
import { zhCN } from "@weiui/core/locales/zh-CN";
import {
  Button,
  CommandPalette,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  WeiUIProvider,
} from "../index.ts";

let {
  pack = false,
  strings,
  loading = false,
}: { pack?: boolean; strings?: WeiStringsOverride; loading?: boolean } = $props();
</script>

{#snippet page()}
  <Spinner />
  <Button {loading}>Save</Button>
  <Dialog defaultOpen>
    <DialogContent inline>
      <DialogTitle>Title</DialogTitle>
      <DialogClose />
    </DialogContent>
  </Dialog>
  <Select>
    <SelectTrigger aria-label="Fruit"><SelectValue /></SelectTrigger>
    <SelectContent><SelectItem value="a">A</SelectItem></SelectContent>
  </Select>
  <CommandPalette open items={[]} label="Commands" />
{/snippet}

{#if pack && strings}
  <WeiUIProvider {...zhCN}>
    <WeiUIProvider {strings}>{@render page()}</WeiUIProvider>
  </WeiUIProvider>
{:else if pack}
  <WeiUIProvider {...zhCN}>{@render page()}</WeiUIProvider>
{:else if strings}
  <WeiUIProvider {strings}>{@render page()}</WeiUIProvider>
{:else}
  {@render page()}
{/if}
