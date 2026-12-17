# @weiui/vue

WeiUI for Vue 3. State, ARIA and keyboard behavior come from `@weiui/core`; Vue owns rendering,
slots, `v-model`, provide/inject and Teleport. Styles are `@weiui/css`'s classes.

## Install

```sh
pnpm add @weiui/vue @weiui/css vue
```

```ts
import "@weiui/css";
```

## `v-model` and named models

The primary state of a component is `v-model` (`modelValue`): the selected tab, the chosen option,
the open accordion items. Other state has a named model: `v-model:open` (Dialog, Popover),
`v-model:checked` (Checkbox, Switch, MenuCheckboxItem), `v-model:inputValue` (Combobox). Leave a
model out and the component keeps that state itself, starting from `default-value`,
`default-open` or `default-checked`.

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Checkbox, Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@weiui/vue";

const open = ref(false);
const accepted = ref(false);
</script>

<template>
  <Checkbox v-model:checked="accepted" label="Accept the terms" name="terms" />
  <Dialog v-model:open="open">
    <DialogTrigger>Edit profile</DialogTrigger>
    <DialogContent>
      <DialogTitle>Edit profile</DialogTitle>
      <DialogClose>Done</DialogClose>
    </DialogContent>
  </Dialog>
</template>
```

## Compound parts

Interactive components are a root and its parts, with the same part names as `@weiui/react`. The
root provides its controller; a part rendered outside its root throws.

```vue
<template>
  <Select v-model="fruit" name="fruit">
    <SelectTrigger aria-label="Fruit"><SelectValue placeholder="Pick a fruit" /></SelectTrigger>
    <SelectContent>
      <SelectItem v-for="f in fruits" :key="f" :value="f">{{ f }}</SelectItem>
    </SelectContent>
  </Select>

  <Tabs default-value="profile">
    <TabsList aria-label="Account">
      <TabsTrigger value="profile">Profile</TabsTrigger>
      <TabsTrigger value="billing">Billing</TabsTrigger>
    </TabsList>
    <TabsContent value="profile">…</TabsContent>
    <TabsContent value="billing">…</TabsContent>
  </Tabs>
</template>
```

## Slots and scoped slots

Every part takes a default slot. Roots and stateful parts pass their state to it:

```vue
<template>
  <Accordion type="multiple" v-slot="{ value }">
    <p>{{ value.length }} open</p>
    <AccordionItem value="shipping" v-slot="{ open }">
      <AccordionTrigger>Shipping {{ open ? "−" : "+" }}</AccordionTrigger>
      <AccordionContent>Ships in two days.</AccordionContent>
    </AccordionItem>
  </Accordion>

  <Checkbox v-slot="{ checked }">{{ checked ? "On" : "Off" }}</Checkbox>
</template>
```

## Attributes and events

Attributes you set fall through onto the part's own element and win over WeiUI's; `class` is added
to WeiUI's. Your event handlers run before WeiUI's, and `event.preventDefault()` in one stops
WeiUI's handler for that event. In `style`, the properties WeiUI computes win. Checkbox and Switch
put `class`/`style` on their root and every other attribute (`name`, `value`, `required`) on the
native input.

The same rules are exported for components of your own: `useCoreController(create, dispose?)`
creates a Core controller once, keeps its state in a `shallowRef` and lets go of it on unmount;
`partProps(core.getXProps(), attrs)` turns Core's props into Vue's.

## Server rendering

Every component renders with `renderToString` and hydrates without a mismatch. IDs come from
Vue's `useId()`, so they match on server and client; nothing touches `window` or `document` until
the component is mounted.

`DialogContent` is teleported to `body` by default (`to` changes it, `inline` keeps it in place).
Vue's server renderer collects teleported markup in `ssrContext.teleports`, keyed by the target,
for the page to place; teleporting to `body` cannot be hydrated, so on a page rendered on the
server give the dialog a container of its own:

```vue
<DialogContent to="#overlays">…</DialogContent>
```

```ts
const context = {};
const html = await renderToString(app, context);
// <div id="app">${html}</div><div id="overlays">${context.teleports["#overlays"] ?? ""}</div>
```
