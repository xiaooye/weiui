# @weiui/svelte

WeiUI's components for Svelte 5. `@weiui/core` owns their behavior — state, keyboard, ARIA — and
`@weiui/css` their look; this package binds Core to Svelte with runes and renders it with the
classes of `@weiui/css`. It passes the same behavior scenarios as `@weiui/react`.

## Install

```sh
pnpm add @weiui/svelte @weiui/css svelte
```

```svelte
<script lang="ts">
  import "@weiui/css";
</script>
```

Requires Svelte 5.29 or later (runes, snippets, `$props.id()`, attachments). The package ships its
components as `.svelte` sources (TypeScript in `<script lang="ts">`) under the `svelte` export
condition, as Svelte libraries do: your Svelte compiles them with the rest of your app. SvelteKit and
`@sveltejs/vite-plugin-svelte` pick that condition up by themselves. Component prop types come from
the components (through the Svelte language tools, `svelte-check`); each `…Props` type is exported as
well.

## Owner-held state: `bind:`

A piece of state you may hold yourself is `x` / `defaultX` / `onXChange`, as in Core: bind `x` to
hold it, give `defaultX` to let the component hold it, listen with `onXChange` either way.

```svelte
<script lang="ts">
  import { Checkbox, Tabs, TabsContent, TabsList, TabsTrigger } from "@weiui/svelte";

  let tab = $state("profile");
  let agreed = $state(false);
</script>

<Tabs bind:value={tab} onValueChange={(value) => console.log(value)}>
  <TabsList aria-label="Account">
    <TabsTrigger value="profile">Profile</TabsTrigger>
    <TabsTrigger value="billing">Billing</TabsTrigger>
  </TabsList>
  <TabsContent value="profile">…</TabsContent>
  <TabsContent value="billing">…</TabsContent>
</Tabs>

<Checkbox bind:checked={agreed} label="Accept the terms" />
```

`bind:value` — Accordion (`string[]`), Tabs, Select, Combobox (and `bind:inputValue`, the text in
its field); `bind:open` — Dialog, Popover; `bind:checked` — Checkbox, Switch, MenuCheckboxItem;
`bind:indeterminate` — Checkbox (a click clears it).

## Compound parts and snippets

Each part is a component of its own, as in React; the root shares its Core controller with its parts
through Svelte context. Content is a snippet: the children between the tags.

```svelte
<script lang="ts">
  import {
    Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger,
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  } from "@weiui/svelte";

  let open = $state(false);
</script>

<Dialog bind:open>
  <DialogTrigger>Edit profile</DialogTrigger>
  <DialogContent>
    <DialogTitle>Edit profile</DialogTitle>
    <DialogDescription>Change your name, then save.</DialogDescription>
    <label>Name <input type="text" /></label>
    <DialogClose>Cancel</DialogClose>
  </DialogContent>
</Dialog>

<Select name="fruit" defaultValue="apple">
  <SelectTrigger aria-label="Fruit"><SelectValue placeholder="Pick a fruit" /></SelectTrigger>
  <SelectContent>
    <SelectItem value="apple">Apple</SelectItem>
    <SelectItem value="cherry" disabled>Cherry</SelectItem>
  </SelectContent>
</Select>
```

A trigger renders its own `<button>`; to render another element in its place, pass a `child`
snippet and spread the props it is given:

```svelte
<TooltipTrigger>
  {#snippet child({ props })}
    <a href="/help" {...props}>Help</a>
  {/snippet}
</TooltipTrigger>
```

The components: Accordion (`AccordionItem`, `AccordionTrigger`, `AccordionContent`), Checkbox,
Switch, Combobox (`ComboboxInput`, `ComboboxContent`, `ComboboxItem`, `ComboboxEmpty`), Dialog
(`DialogTrigger`, `DialogContent`, `DialogTitle`, `DialogDescription`, `DialogClose`), Menu
(`MenuTrigger`, `MenuContent`, `MenuItem`, `MenuCheckboxItem`, `MenuSeparator`), Popover
(`PopoverTrigger`, `PopoverContent`, `PopoverClose`), Select (`SelectTrigger`, `SelectValue`,
`SelectContent`, `SelectItem`), Tabs (`TabsList`, `TabsTrigger`, `TabsContent`), Tooltip
(`TooltipTrigger`, `TooltipContent`); and the visual ones — Button, Badge, Card, Divider, Skeleton,
Spinner, Container, Stack, Grid, AspectRatio — which take `variant` and `size`.

Every part passes the attributes and handlers you give it to its element. Yours win over Core's,
except that one left `undefined` keeps Core's; for the same event yours runs first, and
`event.preventDefault()` in it keeps Core's from running.

## Your own parts: the binding

`bindController(create)` creates a Core controller once for the calling component, keeps its state
in a rune, and ends its subscription with the component; `partProps(dom, own)` turns Core's
`{ attributes, listeners, style }` into props to spread, with the precedence above. The package's
components are built on these two and nothing else.

```svelte
<script lang="ts">
  import { createDisclosureController } from "@weiui/core";
  import { bindController } from "@weiui/svelte";

  const disclosure = bindController(() =>
    createDisclosureController({ id: "faq", component: "disclosure" }),
  );
  const trigger = $derived(disclosure.part((c) => c.getTriggerProps()));
  const content = $derived(disclosure.part((c) => c.getContentProps()));
</script>

<button {...trigger}>What is WeiUI?</button>
<div {...content}>One design system, several native runtimes.</div>
```

## Server rendering

Every component renders with `svelte/server`'s `render` and reads no browser global while it does:
Core is import-safe, IDs come from `$props.id()` (the same on the server and in the hydrated page),
and everything that needs the page — focus, presses outside, the list of a select's options as the
page orders them — runs in effects, which the server does not run. Dialog, Popover and Tooltip
content is rendered only while open; a closed Select, Combobox or Menu list is rendered `hidden`.

One difference from the browser: on the server, `SelectValue` sits before the options it would
read its text from, so a select rendered with a chosen value shows the placeholder until it
hydrates. Its options, and the value a form submits, are right from the start.
