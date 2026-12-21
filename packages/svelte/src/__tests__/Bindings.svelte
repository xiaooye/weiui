<script lang="ts">
import {
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../index.ts";

let { onTabChange }: { onTabChange: (value: string) => void } = $props();
let tab = $state("one");
let open = $state(false);
let checked = $state(false);
</script>

<Tabs bind:value={tab} onValueChange={onTabChange}>
  <TabsList aria-label="Tabs">
    <TabsTrigger value="one">One</TabsTrigger>
    <TabsTrigger value="two">Two</TabsTrigger>
  </TabsList>
  <TabsContent value="one">First</TabsContent>
  <TabsContent value="two">Second</TabsContent>
</Tabs>
<Dialog bind:open>
  <DialogTrigger>Open</DialogTrigger>
  <DialogContent aria-label="Dialog">
    <DialogClose>Close</DialogClose>
  </DialogContent>
</Dialog>
<Checkbox bind:checked label="Agree" />
<button type="button" onclick={() => (tab = "two")}>Owner picks two</button>
<button type="button" onclick={() => (open = true)}>Owner opens</button>
<button type="button" onclick={() => (checked = !checked)}>Owner toggles</button>
<output>{tab} {open} {checked}</output>
