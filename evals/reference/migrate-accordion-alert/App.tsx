import { Accordion, AccordionContent, AccordionItem, AccordionTrigger, Alert } from "@weiui/react";

export default function App() {
  return (
    <div>
      <Alert color="warning">Orders after 5pm ship tomorrow.</Alert>
      <Accordion type="multiple" defaultValue={["shipping"]}>
        <AccordionItem value="shipping">
          <AccordionTrigger>Shipping</AccordionTrigger>
          <AccordionContent>Ships in two days.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="returns">
          <AccordionTrigger>Returns</AccordionTrigger>
          <AccordionContent>Free within 30 days.</AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
