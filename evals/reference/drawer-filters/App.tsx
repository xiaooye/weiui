import {
  Checkbox,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTrigger,
} from "@weiui/react";

export default function App() {
  return (
    <Drawer side="right">
      <DrawerTrigger>Filters</DrawerTrigger>
      <DrawerContent aria-label="Filters">
        <DrawerHeader>Filters</DrawerHeader>
        <Checkbox label="In stock" />
        <Checkbox label="On sale" />
        <DrawerClose>Done</DrawerClose>
      </DrawerContent>
    </Drawer>
  );
}
