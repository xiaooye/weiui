<script lang="ts">
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../../../index.ts";

let { type }: { type: "single" | "multiple" } = $props();
</script>

<Accordion {type}>
  <AccordionItem value="shipping">
    <AccordionTrigger>Shipping</AccordionTrigger>
    <AccordionContent>Ships in two days.</AccordionContent>
  </AccordionItem>
  <AccordionItem value="returns">
    <AccordionTrigger>Returns</AccordionTrigger>
    <AccordionContent>Returns are free for 30 days.</AccordionContent>
  </AccordionItem>
  <AccordionItem value="warranty" disabled>
    <AccordionTrigger>Warranty</AccordionTrigger>
    <AccordionContent>Two years of cover.</AccordionContent>
  </AccordionItem>
</Accordion>
<button type="button">After</button>
