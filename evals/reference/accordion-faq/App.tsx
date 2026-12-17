import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@weiui/react";

export default function App() {
  return (
    <Accordion type="single">
      <AccordionItem value="shipping">
        <AccordionTrigger>Shipping</AccordionTrigger>
        <AccordionContent>Ships in two days.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="returns">
        <AccordionTrigger>Returns</AccordionTrigger>
        <AccordionContent>Free within 30 days.</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
