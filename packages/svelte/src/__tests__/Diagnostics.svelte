<script lang="ts">
/* One mistake each (`which`), for `diagnostics.test.ts`. */
import {
  Button,
  Combobox,
  ComboboxContent,
  ComboboxInput,
  Dialog,
  DialogContent,
  DialogTitle,
  Field,
  FieldLabel,
  Input,
  Tabs,
  TabsList,
  TabsTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "../index.ts";

let { which }: { which: string } = $props();
</script>

{#if which === "icon-button"}
  <Button iconOnly><svg aria-hidden="true"></svg></Button>
{:else if which === "named-buttons"}
  <Button>Save</Button>
  <Button iconOnly aria-label="Close"><svg></svg></Button>
{:else if which === "input"}
  <Input placeholder="Name" />
{:else if which === "field-input"}
  <Field><FieldLabel>Name</FieldLabel><Input /></Field>
{:else if which === "field-combobox"}
  <Field>
    <FieldLabel>City</FieldLabel>
    <Combobox><ComboboxInput /><ComboboxContent></ComboboxContent></Combobox>
  </Field>
{:else if which === "dialog"}
  <Dialog defaultOpen><DialogContent><p>Body</p></DialogContent></Dialog>
{:else if which === "titled-dialog"}
  <Dialog defaultOpen><DialogContent><DialogTitle>Rename</DialogTitle></DialogContent></Dialog>
{:else if which === "tooltip"}
  <Tooltip>
    <TooltipTrigger>
      {#snippet child({ props })}
        <span {...props}>Hint</span>
      {/snippet}
    </TooltipTrigger>
    <TooltipContent>More</TooltipContent>
  </Tooltip>
{:else if which === "tabs"}
  <Tabs defaultValue="a">
    <TabsList aria-label="T">
      <TabsTrigger value="a">One</TabsTrigger>
      <TabsTrigger value="a">Two</TabsTrigger>
    </TabsList>
  </Tabs>
{:else if which === "orphan"}
  <TabsTrigger value="a">One</TabsTrigger>
{/if}
