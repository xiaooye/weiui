# @weiui/elements

WeiUI's behavior on plain HTML. You write the markup — real buttons, headings, inputs, panels — and
each `wui-*` element upgrades it in place with `@weiui/core`'s state, keyboard handling and ARIA,
styled by `@weiui/css`. There is no Shadow DOM and nothing is re-rendered: the elements find their
parts by `data-part`, write Core's attributes and listeners onto those very nodes, and never
replace, move or reorder one of yours.

That is what makes this package fit server-rendered pages: the HTML is readable, and where HTML
allows usable, before any JavaScript runs (or if it never does), and needs no hydration step when
it does.

```js
import "@weiui/css";
import { defineAccordion } from "@weiui/elements/accordion";
import { defineDialog } from "@weiui/elements/dialog";

defineAccordion();
defineDialog();
```

## Generated from Core's blueprints

No element is written by hand. Each component's rendering knowledge lives in its Core blueprint
(`packages/core/src/blueprint`); `scripts/generate.ts` compiles each plan to code
(`src/<family>.ts`): each part's render as a function, the controller's factory call, the models,
the page behaviors its parts name. A family imports only what its table uses: the core every
element ships (`src/runtime/element.ts`: props, rendering over your nodes with `render.ts` and
`patch.ts`, the subtree watched), and a module per capability its plan has — the controller and
models (`models.ts`), parts beyond the root (`parts.ts`), days as attributes (`day.ts`), each page
behavior (`layer.ts`, `focus.ts`, `outside.ts`, `effects.ts`…), collections, forms, contexts —
and each Core function by name, so a page pays only for what its elements do. The Custom Elements Manifest (`custom-elements.json`), the
`HTMLElementTagNameMap` typings, the subpath exports and the reference below come from the same
plans. A change to Core needs only `pnpm --filter @weiui/elements generate`.

Every component is an element. One that is only classes and attributes around your content (a
badge, a card, a stack, a heading) is a visual element: it writes its classes and attributes on
itself and on your nodes, from its attributes, over a runtime of its own of about 2 kB
(`src/runtime/visual.ts`), and shares nothing with the interactive elements' runtime. One that
makes nodes of its own (a spinner, a progress bar, a timeline) is compiled as the interactive ones
are. `<wui-portal>` is written by hand. The same classes written on your own HTML style the same.

## Without JavaScript

Before an element is defined, or where scripts do not run, a page shows the HTML as written: the
native controls, links and text inside each element work as they are. What each data-driven
element shows then:

- `<wui-message-list>` and `<wui-message>`: the messages are the page's own HTML (each message's
  body is written inside it), so they read without JavaScript. The element adds the author's name,
  each message's place, the history status and Jump to latest; only a message's `error` is a
  property.
- `<wui-streaming-text>`: its text is the `text` attribute, rendered as Markdown, so nothing shows
  without JavaScript. It has no slot: text written inside it stays beside what it renders.
- `<wui-tree-view>`: its tree is the `nodes` property (and `loadChildren`), set by script, so
  nothing shows without JavaScript; a list written inside it stays beside the tree.
- `<wui-calendar>`: the element draws the month grid from its attributes (`value`, `min`, `max`
  as `YYYY-MM-DD`); `range`, `isDateDisabled`, `onRangeChange` and `yearRange` are properties.
  Without JavaScript there is no grid; text written inside it stays beside the grid.

So for the last three, give a no-script reader its own fallback outside the element (a
`<noscript>`, or text the page removes once the element is defined), not inside it.

The AI components are their own entry, `@weiui/elements/ai` (`defineAllAi()`), one subpath each
(`@weiui/elements/ai/message-list`).

## Registration

Importing registers nothing and touches no page global, so the package is safe to import on a
server. Each family has its subpath and its `define…()`; `defineAll()` (the root) registers every
one. Each is duplicate-safe (a tag already defined is left as it is), and a subpath carries only
its own element and the behaviors it uses.

## How the elements work

- **Parts.** A part is a descendant marked `data-part="…"` that belongs to the element — not to a
  `wui-*` element nested inside it. Parts added or removed later are picked up (a
  `MutationObserver` watches the subtree), so content may stream in after the element connects. A
  form control inside (`input`, `select`, `textarea`, `label`) is found by its tag where no
  `data-part` names it.
- **What you write is kept.** Your classes, `data-*`, `aria-label` and the rest stay as written.
  Core's own attributes (`role`, `aria-expanded`, the `id`s it links parts with, `hidden` on a
  closed panel, `data-state`…) are written and diffed; an attribute the plan only defaults
  (`type="button"`) is yours when you write it.
- **Nodes the element makes.** A few things a plan renders have no consumer counterpart: an icon,
  an error message, a character count, a clear button. The element makes them, marked
  `data-wui-generated`, next to your nodes, and takes them away when the plan stops rendering them.
- **Props are attributes**, named in kebab case from Core's specification (`open-delay`,
  `activation-mode`); complex values (functions, objects) are properties only. A part's props are
  `data-*` attributes on the part (`data-value`, `data-disabled`) or the part's own native attribute
  (`disabled` on a button). An element you write for a part may be of another tag than the plan's
  (an `<a>` as a trigger): it takes the part's props, but not the `type="button"` the plan gives a
  button.
- **Names every element has.** A root prop named as a member of every HTML element (`title`,
  `role`) would read and write the element's own, so its blueprint names it for the host
  (`hostName`, the plan's `PropPlan.hostName`): that name is its attribute and, in camel case, its
  property (`toast-title` and `toastTitle`, `message-role` and `messageRole`, `tool-call-title`,
  `confirmation-title`, `response-error-title`). `id` stays the element's own. The generator reads
  the name from the plan and derives none itself; a Core test holds every blueprint to having one.
- **A slot for each entry is the element's.** Where other runtimes take a slot rendered once per
  entry, with that entry as its scope (a calendar's `day`, an autocomplete's `option`, a rating's
  `icon`, a message's `part`, a prompt trigger popup's `item`), the element renders its own
  content: what you write once in the
  page cannot stand in every entry. Style each through its classes and `data-*` attributes. A
  VirtualList has nothing of its own to put in a row: give its `content` property a function of
  `{ index }` that returns the row's node.
- **A slot given as nothing.** Where other runtimes take a slot given as `null` (an alert's icon),
  write an empty element for it, `<span slot="icon"></span>`: what holds the slot is left out.
- **AI language.** Set the container's `lang` and call `connectAiStrings(container, zhCN.strings.ai)`
  from `@weiui/elements/ai` with the pack from `@weiui/core/locales/zh-CN` before registration.
  The nearest container's table wins. Omitted keys use Core's defaults. Call the returned
  function to detach the table. A shadow tree needs a container of its own.
- **Announcements.** The AI elements speak through the live regions (`data-wui-component=
  "announcer"`) of the nearest `<wui-message-list>` around them, which makes its own; where there
  is none, through one pair the page shares, made at the end of `<body>`.
- **Models** (`value`, `open`, `checked`, `input-value`) are properties. The attribute of the same
  name is where it starts, and what a form reset returns to; setting the property or the attribute
  later changes it and dispatches nothing.
- **Events** bubble, cross shadow roots (`composed`) and carry the new value in `detail`:
  `<model>-change` (`value-change`, `open-change`, `checked-change`, `input-value-change`), and a
  part's own events (`select`, with the radio item's value where it is one). A model's change is
  cancelable: `preventDefault()` keeps it as it was.
- **Asked first.** Where other runtimes take a callback that may refuse a step (`onEscapeKeyDown`,
  `onInteractOutside`, `onOpenAutoFocus`, `onCloseAutoFocus`), the part's element dispatches a
  cancelable event before it (`escape-key-down`, `interact-outside`, `open-auto-focus`,
  `close-auto-focus`), the DOM event in `detail`: `preventDefault()` keeps the dialog, drawer or
  popover open, or focus where it is.
- **Validity.** The element a person uses of a composite control (a select's trigger, a radio
  group) shows its verdict: the nearest `<wui-field>`'s (`aria-invalid`, `aria-errormessage`,
  `aria-describedby`), else whether the nearest `<wui-form>` found its value invalid.
- **Forms.** A family that submits a value under its own `name` (Select, Combobox) is
  form-associated (`ElementInternals`: form value, `required` validity, reset, restore, a disabled
  fieldset). The others upgrade native controls, which take part in forms themselves.
- **Disconnecting** removes every listener, page listener and timer the element added; connecting
  again wires it up anew, with its state kept.

## Server-rendered pages

Render the HTML as it is, from any server or static generator; load the stylesheet and one module
script:

```html
<link rel="stylesheet" href="/weiui.css">
<script type="module">
  import { defineAll } from "/vendor/@weiui/elements/index.js";
  defineAll();
</script>
```

Elements already in the page upgrade when they are defined; elements added later upgrade as they
connect. To keep closed panels from flashing before the script runs, hide them until then, where
hiding is right for a visitor without JavaScript too:

```css
wui-dialog:not(:defined) [data-part="content"] {
  display: none;
}
```

## Examples

Each family's entry in the reference below ends with its example. None is written by hand: the
markup helper (`scripts/markup.ts`) prints it from the family's anatomy, which the generator
derives from the plan (`scripts/anatomy.generated.ts`), and the example's data
(`scripts/examples.ts`: the family, its props, its parts and their content). The same data are
the fixtures this package's tests upgrade, so an example that no longer fits its plan fails the
generator before it reaches this page. To print one:

```sh
pnpm --filter @weiui/elements example Tabs
```

A combobox's list is the items you leave visible: filter it in your page by setting `hidden` on
the items that do not match (on `input-value-change`); hidden items are not in the list Core
walks.

## Reference

<!-- generated: reference (pnpm --filter @weiui/elements generate) -->

### `<wui-accordion>` — Accordion

`import { defineAccordion } from "@weiui/elements/accordion";` Class `WuiAccordionElement`.

- The element is Accordion's root (`div` in other runtimes).
- AccordionItem: `data-part="item"` on a `<div>`; value `data-value`, disabled `data-disabled`, open `data-open`.
- AccordionTrigger: `data-part="trigger"` on a `<h{headingLevel}>`, inside its AccordionItem; disabled `data-disabled`, headingLevel `data-heading-level`.
- AccordionContent: `data-part="content"` on a `<div>`, inside its AccordionItem.
- Written by the element as needed: `<span class="wui-accordion__icon">`.
- Attributes: `type`, `value`.
- Events: `value-change`.

```html
<wui-accordion type="single">
  <div data-part="item" data-value="shipping">
    <h3>
      <button data-part="trigger" type="button">Shipping</button>
    </h3>
    <div data-part="content">Ships in two days.</div>
  </div>
  <div data-part="item" data-value="returns">
    <h3>
      <button data-part="trigger" type="button">Returns</button>
    </h3>
    <div data-part="content">Returns are free for 30 days.</div>
  </div>
  <div data-part="item" data-value="warranty" data-disabled>
    <h3>
      <button data-part="trigger" type="button">Warranty</button>
    </h3>
    <div data-part="content">Two years of cover.</div>
  </div>
</wui-accordion>
```

### `<wui-citations>` — Citations

`import { defineCitations } from "@weiui/elements/ai/citations";` Class `WuiCitationsElement`.

- Citations renders no element of its own: the element holds its parts.
- CitationMarker: `data-part="anchor"` on a `<span>`; sourceId `data-source-id`.
- CitationSources: `data-part="sources"` on a `<section>`; headingLevel `data-heading-level`.
- CitationSource: `data-part="source"` on a `<li>`; sourceId `data-source-id`.
- Written by the element as needed: `<sup>`, `<span data-part="preview">`, `<span data-part="previewTitle">`, `<span data-part="previewHost">`, `<span data-part="previewSnippet">`, `<h{headingLevel} data-part="sourcesHeading">`, `<a data-part="sourceLink">`, `<span data-part="newTab">`, `<span data-part="sourceLink">`, `<span data-part="sourceHost">`, `<span data-part="sourceKind">`.
- Attributes: `link-target`, `allowed-protocols`.

```html
<wui-citations id="citations">
  <p>Paris is the capital of France
    <span data-part="anchor" data-source-id="s1"></span>
    <span data-part="anchor" data-source-id="s2"></span>
    <span data-part="anchor" data-source-id="gone"></span>.</p>
  <section data-part="sources"></section>
</wui-citations>
<script type="module">
  document.getElementById("citations").sources = [{ type: "source", sourceId: "s1", title: "Paris — Wikipedia", url: "https://en.wikipedia.org/wiki/Paris", snippet: "Paris is the capital of France." }, { type: "source", sourceId: "s2", title: "France facts", url: "https://example.com/france" }];
  document.getElementById("citations").numbers = new Map([["s1", 1], ["s2", 2], ["gone", 3]]);
</script>
```

### `<wui-code-block>` — CodeBlock

`import { defineCodeBlock } from "@weiui/elements/ai/code-block";` Class `WuiCodeBlockElement`.

- The element is CodeBlock's root (`div` in other runtimes).
- CodeBlockHeader: `data-part="header"` on a `<div>`.
- CodeBlockLanguage: `data-part="language"` on a `<span>`.
- CodeBlockCopy: `data-part="copy"` on a `<button>`.
- CodeBlockWrap: `data-part="wrap"` on a `<button>`.
- CodeBlockCode: `data-part="code"` on a `<pre>`.
- Written by the element as needed: `<code>`.
- Attributes: `code`, `language`, `streaming`, `copied-duration`, `wrap`.
- Events: `wrap-change`, `copy`.

```html
<wui-code-block language="typescript" code="const greeting = &quot;hello&quot;;"></wui-code-block>
```

### `<wui-confirmation>` — Confirmation

`import { defineConfirmation } from "@weiui/elements/ai/confirmation";` Class `WuiConfirmationElement`.

- The element is Confirmation's root (`div` in other runtimes).
- ConfirmationTitle: `data-part="title"` on a `<h{headingLevel}>`; headingLevel `data-heading-level`.
- ConfirmationDescription: `data-part="description"` on a `<p>`.
- ConfirmationDetails: `data-part="details"` on a `<div>`.
- ConfirmationActions: `data-part="actions"` on a `<div>`.
- ConfirmationDeny: `data-part="deny"` on a `<button>`.
- ConfirmationEdit: `data-part="edit"` on a `<button>`.
- ConfirmationApprove: `data-part="approve"` on a `<button>`.
- ConfirmationEditor: `data-part="editor"` on a `<div>`.
- ConfirmationResult: `data-part="result"` on a `<p>`.
- Attributes: `confirmation-title`, `description`, `destructive`, `status`, `streaming`, `approve-label`, `deny-label`, `edit-label`, `presentation`, `focus-on-appear`, `initial-focus`, `announce`, `variant`.
- Events: `approve`, `deny`, `edit`.

```html
<wui-confirmation confirmation-title="Send the email" description="To the whole team." status="pending">
  <div data-part="details">
    <label>
      <input type="checkbox"> Always allow</label>
  </div>
</wui-confirmation>
```

### `<wui-message>` — Message

`import { defineMessage } from "@weiui/elements/ai/message";` Class `WuiMessageElement`.

- The element is Message's root (`article` in other runtimes).
- MessageAuthor: `data-part="author"` on a `<div>`.
- MessageAvatar: `data-part="avatar"` on a `<img>`; src `data-src`.
- MessageStatus: `data-part="status"` on a `<div>`.
- MessageActions: `data-part="actions"` on a `<div>`.
- MessageTime: `data-part="time"` on a `<time>`; dateTime `data-date-time`.
- MessageBody: `data-part="body"` on a `<div>`; parts `data-parts`.
- Attributes: `message-role`, `status`, `author-name`, `index`, `announce`.

### `<wui-message-feedback>` — MessageFeedback

`import { defineMessageFeedback } from "@weiui/elements/ai/message-feedback";` Class `WuiMessageFeedbackElement`.

- The element is MessageFeedback's root (`div` in other runtimes).
- MessageFeedbackReasons: `data-part="form"` on a `<div>`.
- Written by the element as needed: `<p data-part="thanks">`, `<p data-part="reasonLabel">`, `<div data-part="reasons">`, `<textarea data-part="comment">`, `<button data-part="submit">`.
- Attributes: `ask-reason-for`, `comment`, `value`.
- Events: `value-change`, `submit`.

```html
<wui-message-feedback id="feedback"></wui-message-feedback>
<script type="module">
  document.getElementById("feedback").reasons = [{ value: "wrong", label: "Not accurate" }, { value: "long", label: "Too long" }];
</script>
```

### `<wui-message-list>` — MessageList

`import { defineMessageList } from "@weiui/elements/ai/message-list";` Class `WuiMessageListElement`.

- The element is MessageList's root (`div` in other runtimes).
- Written by the element as needed: `<div data-part="historyStatus">`.
- Attributes: `count`, `total`, `more-history`, `loading-history`, `history-threshold`, `stick-threshold`, `label`, `labelled-by`, `announce`.
- Events: `loadHistory`, `stuckChange`, `requestVisible`, `leave`.

```html
<wui-message-list count="2">
  <div data-part="scroller">
    <div data-part="content">
      <wui-message id="c1" message-role="user" index="0">
        <div data-part="author"></div>
        <div data-part="body">
          <wui-streaming-text text="What is WeiUI?" markdown="false"></wui-streaming-text>
        </div>
        <div data-part="status"></div>
      </wui-message>
      <wui-message id="c2" message-role="assistant" index="1">
        <div data-part="author"></div>
        <div data-part="body">
          <wui-streaming-text text="A design system." markdown></wui-streaming-text>
        </div>
        <div data-part="status"></div>
        <div data-part="actions">
          <button type="button">Copy message</button>
        </div>
      </wui-message>
    </div>
  </div>
</wui-message-list>
```

### `<wui-prompt-attachments>` — PromptAttachments

`import { definePromptAttachments } from "@weiui/elements/ai/prompt-attachments";` Class `WuiPromptAttachmentsElement`.

- PromptAttachments renders no element of its own: the element holds its parts.
- PromptAttachmentsPick: `data-part="pick"` on a `<button>`.
- PromptAttachmentsList: `data-part="list"` on a `<ul>`.
- PromptAttachment: `data-part="item"` on a `<li>`; attachment `data-attachment`.
- PromptAttachmentName: `data-part="itemName"` on a `<span>`, inside its PromptAttachment.
- PromptAttachmentProgress: `data-part="itemProgress"` on a `<div>`, inside its PromptAttachment.
- PromptAttachmentError: `data-part="itemError"` on a `<div>`, inside its PromptAttachment.
- PromptAttachmentRetry: `data-part="itemRetry"` on a `<button>`, inside its PromptAttachment.
- PromptAttachmentRemove: `data-part="itemRemove"` on a `<button>`, inside its PromptAttachment.
- PromptAttachmentsDropOverlay: `data-part="dropOverlay"` on a `<div>`.
- PromptAttachmentsRejections: `data-part="rejections"` on a `<div>`.
- Attributes: `accept`, `max-size`, `max-files`, `multiple`, `disabled`, `attachments`.
- Events: `attachments-change`, `filesAccepted`, `reject`, `retry`.

```html
<wui-prompt-attachments accept="image/*,text/plain" max-size="1048576" max-files="3">
  <wui-prompt-input>
    <form>
      <ul data-part="list"></ul>
      <div data-part="rejections"></div>
      <textarea data-part="textarea"></textarea>
      <div data-part="dropOverlay"></div>
      <div data-part="toolbar">
        <button data-part="pick" type="button"></button>
        <button data-part="submit"></button>
      </div>
    </form>
  </wui-prompt-input>
</wui-prompt-attachments>
```

### `<wui-prompt-input>` — PromptInput

`import { definePromptInput } from "@weiui/elements/ai/prompt-input";` Class `WuiPromptInputElement`.

- The element holds PromptInput's own `<form>`, which the consumer writes inside it.
- PromptInputTextarea: `data-part="textarea"` on a `<textarea>`; hint `data-hint`.
- PromptInputHint: `data-part="hint"` on a `<div>`.
- PromptInputToolbar: `data-part="toolbar"` on a `<div>`.
- PromptInputSubmit: `data-part="submit"` on a `<button>`.
- Attributes: `label`, `streaming`, `submit-while-streaming`, `submit-key`, `attached`, `attachments-pending`, `min-rows`, `max-rows`, `max-length`, `disabled`, `clear-on-submit`, `value`.
- Events: `value-change`, `prompt-submit`, `stop`.

```html
<wui-prompt-input>
  <form>
    <textarea data-part="textarea"></textarea>
    <div data-part="toolbar">
      <button data-part="submit"></button>
    </div>
  </form>
</wui-prompt-input>
```

### `<wui-prompt-suggestions>` — PromptSuggestions

`import { definePromptSuggestions } from "@weiui/elements/ai/prompt-suggestions";` Class `WuiPromptSuggestionsElement`.

- The element is PromptSuggestions's root (`div` in other runtimes).
- PromptSuggestion: `data-part="item"` on a `<button>`; index `data-index`.
- Attributes: `action`, `label`.
- Events: `select`.

```html
<wui-prompt-suggestions id="suggestions" action="fill"></wui-prompt-suggestions>
<script type="module">
  document.getElementById("suggestions").items = [{ value: "plan", label: "Plan a trip" }, { value: "explain", label: "Explain a concept" }];
</script>
```

### `<wui-prompt-trigger>` — PromptTrigger

`import { definePromptTrigger } from "@weiui/elements/ai/prompt-trigger";` Class `WuiPromptTriggerElement`.

- PromptTrigger renders no element of its own: the element holds its parts.
- PromptTriggerPopup: `data-part="popup"` on a `<div>`.
- PromptTriggerItem: `data-part="item"` on a `<div>`; index `data-index`.
- PromptTriggerEmpty: `data-part="status"` on a `<div>`.
- Attributes: `loop`.
- Events: `queryChange`.

```html
<wui-prompt-trigger id="triggers">
  <wui-prompt-input>
    <form>
      <textarea data-part="textarea"></textarea>
      <div data-part="popup"></div>
      <div data-part="toolbar">
        <button data-part="submit"></button>
      </div>
    </form>
  </wui-prompt-input>
</wui-prompt-trigger>
<script type="module">
  document.getElementById("triggers").triggers = [{ char: "/", kind: "command", label: "Commands", items: [{ value: "summarize", label: "summarize", description: "Summarize the conversation" }, { value: "translate", label: "translate" }, { value: "shorten", label: "shorten" }] }, { char: "@", kind: "mention", label: "People", items: [{ value: "ada", label: "Ada Lovelace" }, { value: "alan", label: "Alan Turing" }, { value: "grace", label: "Grace Hopper" }] }];
</script>
```

### `<wui-reasoning>` — Reasoning

`import { defineReasoning } from "@weiui/elements/ai/reasoning";` Class `WuiReasoningElement`.

- The element is Reasoning's root (`div` in other runtimes).
- ReasoningTrigger: `data-part="trigger"` on a `<button>`.
- ReasoningContent: `data-part="content"` on a `<div>`.
- Written by the element as needed: `<span data-part="elapsed">`, `<p data-part="redacted">`.
- Attributes: `streaming`, `started-at`, `duration`, `redacted`, `open`.
- Events: `open-change`.

```html
<wui-reasoning streaming>
  <button data-part="trigger" type="button"></button>
  <div data-part="content">
    <p>Considering the options.</p>
  </div>
</wui-reasoning>
```

### `<wui-response-error>` — ResponseError

`import { defineResponseError } from "@weiui/elements/ai/response-error";` Class `WuiResponseErrorElement`.

- The element is ResponseError's root (`div` in other runtimes).
- ResponseErrorRetry: `data-part="retry"` on a `<button>`.
- ResponseErrorDetails: `data-part="detailsTrigger"` on a `<button>`.
- Written by the element as needed: `<h{headingLevel} data-part="title">`, `<p data-part="message">`.
- Attributes: `response-error-title`, `message`, `details`, `retryable`, `retrying`, `announce`, `heading-level`, `open`.
- Events: `open-change`, `retry`.

```html
<wui-response-error message="The model is overloaded." details="HTTP 529: overloaded_error"></wui-response-error>
```

### `<wui-source-card>` — SourceCard

`import { defineSourceCard } from "@weiui/elements/ai/source-card";` Class `WuiSourceCardElement`.

- The element holds SourceCard's own `<a>`, which the consumer writes inside it.
- Written by the element as needed: `<span data-part="title">`, `<span data-part="kind">`, `<span data-part="host">`, `<span data-part="newTab">`.
- Attributes: `link-target`, `allowed-protocols`.
- Events: `open`.

```html
<wui-source-card id="guide"></wui-source-card>
<script type="module">
  document.getElementById("guide").source = { type: "source", sourceId: "guide", title: "WeiUI guide", url: "https://docs.example.com/guide" };
</script>
```

### `<wui-streaming-text>` — StreamingText

`import { defineStreamingText } from "@weiui/elements/ai/streaming-text";` Class `WuiStreamingTextElement`.

- The element is StreamingText's root (`div` in other runtimes).
- Written by the element as needed: `<span data-part="caret">`.
- Attributes: `streaming`, `markdown`, `heading-offset`, `link-target`, `allowed-protocols`, `link-host`, `announce-interval`, `announce-pause`, `text`, `announce`.

```html
<wui-streaming-text text="Read [the docs](https://example.com/docs)."></wui-streaming-text>
```

### `<wui-task-list>` — TaskList

`import { defineTaskList } from "@weiui/elements/ai/task-list";` Class `WuiTaskListElement`.

- The element is TaskList's root (`div` in other runtimes).
- TaskListItem: `data-part="item"` on a `<li>`; task `data-task`.
- Written by the element as needed: `<div data-part="header">`, `<h{headingLevel} data-part="heading">`, `<span data-part="progress">`, `<span data-part="itemIcon">`, `<span data-part="itemStatus">`, `<span data-part="itemTitle">`, `<span data-part="itemDetail">`, `<ol data-part="sublist">`.
- Attributes: `label`, `announce`, `heading-level`.

```html
<wui-task-list id="plan"></wui-task-list>
<script type="module">
  document.getElementById("plan").tasks = [{ id: "read", title: "Read the files", status: "done" }, { id: "write", title: "Write the fix", status: "in-progress", children: [{ id: "parser", title: "Parser", status: "done" }, { id: "tests", title: "Tests", status: "pending" }] }, { id: "pr", title: "Open a pull request", status: "pending" }];
</script>
```

### `<wui-tool-call>` — ToolCall

`import { defineToolCall } from "@weiui/elements/ai/tool-call";` Class `WuiToolCallElement`.

- The element is ToolCall's root (`div` in other runtimes).
- ToolCallTrigger: `data-part="trigger"` on a `<button>`.
- ToolCallStatus: `data-part="status"` on a `<span>`.
- ToolCallContent: `data-part="content"` on a `<div>`.
- ToolCallInput: `data-part="input"` on a `<section>`; headingLevel `data-heading-level`.
- ToolCallOutput: `data-part="output"` on a `<section>`; headingLevel `data-heading-level`.
- ToolCallApproval: `data-part="approval"` on a `<div>`.
- Written by the element as needed: `<span data-part="statusIcon">`, `<p data-part="truncated">`, `<button data-part="showAll">`, `<h{headingLevel} data-part="inputLabel">`, `<pre data-part="inputValue">`, `<h{headingLevel} data-part="outputLabel">`, `<pre data-part="outputValue">`.
- Attributes: `name`, `tool-call-title`, `status`, `input-summary`, `error`, `max-chars`, `open`.
- Events: `open-change`.

```html
<wui-tool-call id="weather" name="get_weather" tool-call-title="Get weather" status="succeeded"></wui-tool-call>
<script type="module">
  document.getElementById("weather").input = { city: "Paris" };
  document.getElementById("weather").output = "<b>21°C</b> sunny";
</script>
```

### `<wui-usage-meter>` — UsageMeter

`import { defineUsageMeter } from "@weiui/elements/ai/usage-meter";` Class `WuiUsageMeterElement`.

- The element is UsageMeter's root (`div` in other runtimes).
- Written by the element as needed: `<span data-part="label">`, `<span data-part="track">`, `<span data-part="bar">`, `<span data-part="value">`, `<span data-part="level">`.
- Attributes: `used`, `max`, `label`, `value-text`, `compact`.

```html
<wui-usage-meter used="150000" max="200000" label="Context used"></wui-usage-meter>
```

### `<wui-working-status>` — WorkingStatus

`import { defineWorkingStatus } from "@weiui/elements/ai/working-status";` Class `WuiWorkingStatusElement`.

- The element is WorkingStatus's root (`div` in other runtimes).
- Written by the element as needed: `<span data-part="indicator">`, `<span data-part="status">`, `<span data-part="elapsed">`.
- Attributes: `label`, `active`, `started-at`, `show-elapsed`, `remind-every`, `min-label-interval`.

```html
<wui-working-status label="Reading files" show-elapsed></wui-working-status>
```

### `<wui-alert>` — Alert

`import { defineAlert } from "@weiui/elements/alert";` Class `WuiAlertElement`.

- The element is Alert's root (`div` in other runtimes).
- AlertTitle: `data-part="title"` on a `<h5>`.
- AlertDescription: `data-part="description"` on a `<p>`.
- Written by the element as needed: `<button data-part="close" class="wui-alert__close">`.
- Attributes: `color`, `dismissible`.
- Events: `dismiss`.

```html
<wui-alert dismissible color="destructive">
  <div data-part="body">
    <h5 data-part="title">Payment failed</h5>
    <p data-part="description">Your card was declined.</p>
  </div>
</wui-alert>
```

### `<wui-app-shell>` — AppShell

`import { defineAppShell } from "@weiui/elements/app-shell";` Class `WuiAppShellElement`.

- The element is AppShell's root (`div` in other runtimes).
- AppShellNav: `data-part="nav"` on a `<nav>`.
- AppShellNavItem: `data-part="navItem"` on a `<div>`; value `data-value`, label `data-label`, note `data-note`, badge `data-badge`, dot `data-dot`, href `data-href`, current `data-current`, separated `data-separated`.
- AppShellBar: `data-part="bar"` on a `<header>`.
- AppShellIndex: `data-part="index"` on a `<nav>`; presentation `data-presentation`, expandLabel `data-expand-label`.
- AppShellIndexGroup: `data-part="indexGroup"` on a `<div>`; label `data-label`.
- AppShellIndexItem: `data-part="indexItem"` on a `<div>`, inside its AppShellIndex; value `data-value`, label `data-label`, note `data-note`, tail `data-tail`, action `data-action`, current `data-current`.
- AppShellMain: `data-part="main"` on a `<main>`.
- AppShellPane: `data-part="pane"` on a `<section>`; open `data-open`, kind `data-kind`, level `data-level`, label `data-label`, backLabel `data-back-label`, flush `data-flush`.
- AppShellDock: `data-part="dock"` on a `<section>`; player `data-player`.
- AppShellActions: `data-part="actions"` on a `<section>`.
- Written by the element as needed: `<a data-part="skip" class="wui-app-shell__skip">`, `<span class="wui-app-shell__nav-dot">`, `<span class="wui-app-shell__nav-label">`, `<span class="wui-app-shell__nav-name">`, `<span class="wui-app-shell__nav-badge">`, `<span class="wui-app-shell__nav-away">`, `<span class="wui-app-shell__nav-note">`, `<button data-part="indexExpand" class="wui-app-shell__index-expand">`, `<div class="wui-app-shell__index-group-label">`, `<span class="wui-app-shell__index-label">`, `<span class="wui-app-shell__index-note">`, `<span class="wui-app-shell__index-tail">`, `<button data-part="indexAction" class="wui-app-shell__index-action">`, `<button data-part="paneBack" class="wui-app-shell__pane-back">`, `<span class="wui-app-shell__pane-back-label">`.
- Attributes: `solo`, `hysteresis`, `keyboard`, `skip-label`.
- Events: `layout-change`, `select`, `expand`, `action`, `back`, `pull`.

```html
<wui-app-shell>
  <nav data-part="nav">
    <div data-part="navItems">
      <div data-part="navItem" data-label="Home" data-href="#home" data-current>
        <a data-part="navLink">
          <span slot="icon" aria-hidden="true">⌂</span>
        </a>
      </div>
      <div data-part="navItem" data-label="Music" data-href="#music" data-note="2 new albums" data-dot>
        <a data-part="navLink">
          <span slot="icon" aria-hidden="true">♪</span>
        </a>
      </div>
      <div data-part="navItem" data-label="Inbox" data-href="#inbox" data-badge="3" data-separated></div>
    </div>
    <div data-part="navPinned">
      <div data-part="navItem" data-label="Settings" data-href="#settings"></div>
    </div>
  </nav>
  <header data-part="bar">
    <strong>Home</strong>
  </header>
  <nav data-part="index">
    <div data-part="indexList">
      <div data-part="indexItem" data-value="all" data-label="All" data-tail="128" data-current></div>
      <div data-part="indexGroup" data-label="Sources">
        <div data-part="indexItem" data-value="harbour" data-label="Harbour news" data-tail="12"></div>
        <div data-part="indexItem" data-value="letters" data-label="Letters" data-action="Sign in"></div>
      </div>
    </div>
  </nav>
  <main data-part="main">
    <p>The harbour master finds a map.</p>
  </main>
  <section data-part="pane" data-open data-kind="read" data-label="Pilot" data-back-label="Home">
    <div data-part="paneBody">
      <p>Low water is at ten.</p>
    </div>
  </section>
  <section data-part="dock" data-player aria-label="Player">
    <button type="button">Play</button>
  </section>
  <wui-app-shell-notice></wui-app-shell-notice>
</wui-app-shell>
```

### `<wui-app-shell-notice>` — AppShellNotice

`import { defineAppShellNotice } from "@weiui/elements/app-shell-notice";` Class `WuiAppShellNoticeElement`.

- The element is AppShellNotice's root (`div` in other runtimes). Where the browser has a top layer it shows at the end of the page instead, or in the modal on top, in an element that takes the class, the style and the attributes written on it: what its toasts dispatch reaches `document`, not this element.
- Written by the element as needed: `<div data-part="body" class="wui-app-shell-notice__body">`, `<button data-part="action" class="wui-app-shell-notice__action">`.
- Attributes: `open`, `label`, `action`, `urgent`.
- Events: `action`, `hold`.

```html
<wui-app-shell-notice open label="Saved to Later." action="Undo"></wui-app-shell-notice>
```

### `<wui-auto-complete>` — AutoComplete

`import { defineAutoComplete } from "@weiui/elements/autocomplete";` Class `WuiAutoCompleteElement`. A form control (`ElementInternals`): its value is submitted under `name`.

- The element is AutoComplete's root (`div` in other runtimes).
- AutoCompleteList: `data-part="list"` on a `<div>`.
- Written by the element as needed: `<button data-part="clearTrigger" class="wui-autocomplete__clear">`, `<input data-part="hiddenInput">`.
- Attributes: `open-on-focus`, `auto-highlight`, `allow-custom-value`, `disabled`, `loading`, `loop`, `empty-text`, `name`, `required`, `form`, `label`, `placeholder`, `clearable`, `input-value`, `value`, `open`.
- Events: `input-value-change`, `value-change`, `open-change`, `interact-outside`.

```html
<wui-auto-complete id="fruit" label="Fruit" name="fruit" clearable></wui-auto-complete>
<script type="module">
  document.getElementById("fruit").options = [{ value: "apple", label: "Apple" }, { value: "banana", label: "Banana" }, { value: "blueberry", label: "Blueberry" }, { value: "cherry", label: "Cherry" }, { value: "durian", label: "Durian" }];
</script>
```

### `<wui-avatar>` — Avatar

`import { defineAvatar } from "@weiui/elements/avatar";` Class `WuiAvatarElement`.

- The element is Avatar's root (`span` in other runtimes).
- AvatarImage: `data-part="image"` on a `<img>`; alt `data-alt`.
- AvatarFallback: `data-part="fallback"` on a `<span>`.
- Written by the element as needed: `<img class="wui-avatar__image">`.
- Attributes: `name`, `color-from-name`, `src`, `alt`, `size`.

### `<wui-avatar-group>` — AvatarGroup

`import { defineAvatarGroup } from "@weiui/elements/avatar-group";` Class `WuiAvatarGroupElement`.

- The element is AvatarGroup's root (`div` in other runtimes).
- Written by the element as needed: `<span class="wui-avatar wui-avatar--overflow">`.
- Attributes: `max`.

```html
<wui-avatar-group max="2">
  <wui-avatar name="Ada Lovelace"></wui-avatar>
  <wui-avatar name="Alan Turing"></wui-avatar>
  <wui-avatar name="Grace Hopper"></wui-avatar>
</wui-avatar-group>
```

### `<wui-bottom-nav>` — BottomNav

`import { defineBottomNav } from "@weiui/elements/bottom-nav";` Class `WuiBottomNavElement`.

- The element is BottomNav's root (`nav` in other runtimes).
- BottomNavItem: `data-part="item"` on a `<button>`; label `data-label`, value `data-value`, active `data-active`.
- Written by the element as needed: `<span class="wui-bottom-nav__label">`.
- Attributes: `show-labels`, `value`.
- Events: `value-change`.

```html
<wui-bottom-nav value="home">
  <button data-part="item" type="button" data-value="home" data-label="Home">
    <span slot="icon" aria-hidden="true">⌂</span>
  </button>
  <button data-part="item" type="button" data-value="search" data-label="Search">
    <span slot="icon" aria-hidden="true">⌕</span>
    <span slot="badge" aria-hidden="true">3</span>
  </button>
  <button data-part="item" type="button" data-value="profile" data-label="Profile">
    <span slot="icon" aria-hidden="true">☺</span>
  </button>
</wui-bottom-nav>
```

### `<wui-breadcrumb>` — Breadcrumb

`import { defineBreadcrumb } from "@weiui/elements/breadcrumb";` Class `WuiBreadcrumbElement`.

- The element is Breadcrumb's root (`nav` in other runtimes).
- BreadcrumbItem: `data-part="item"` on a `<li>`; active `data-active`, lines `data-lines`.
- BreadcrumbSeparator: `data-part="separator"` on a `<span>`.
- BreadcrumbEllipsis: `data-part="ellipsis"` on a `<li>`.
- Written by the element as needed: `<span>`.
- Attributes: `max-items`.

```html
<wui-breadcrumb>
  <ol>
    <li data-part="item">
      <wui-link>
        <a href="#home">Home</a>
      </wui-link>
    </li>
    <span data-part="separator"></span>
    <li data-part="item">
      <wui-link>
        <a href="#products">Products</a>
      </wui-link>
    </li>
    <span data-part="separator"></span>
    <li data-part="item" data-active>Laptop</li>
  </ol>
</wui-breadcrumb>
```

### `<wui-button>` — Button

`import { defineButton } from "@weiui/elements/button";` Class `WuiButtonElement`.

- The element holds Button's own `<button>`, which the consumer writes inside it.
- Written by the element as needed: `<span class="wui-button-icon">`.
- Attributes: `lines`, `size`, `disabled`, `dim`, `loading`, `icon-only`, `dot`, `variant`, `color`, `shape`, `full-width`.

```html
<wui-button>
  <button type="button">Save</button>
</wui-button>
<wui-button>
  <button type="button" aria-pressed="false">Bold</button>
</wui-button>
<wui-button>
  <button type="button" disabled>Delete</button>
</wui-button>
<wui-button>
  <button type="button">Upload</button>
</wui-button>
<wui-button>
  <button type="button">Finish upload</button>
</wui-button>
```

### `<wui-calendar>` — Calendar

`import { defineCalendar } from "@weiui/elements/calendar";` Class `WuiCalendarElement`.

- The element is Calendar's root (`div` in other runtimes).
- Written by the element as needed: `<div data-part="header" class="wui-calendar__header">`, `<button data-part="previousTrigger" class="wui-calendar__nav">`, `<div class="wui-calendar__dropdowns">`, `<select data-part="monthSelect" class="wui-calendar__select">`, `<select data-part="yearSelect" class="wui-calendar__select">`, `<span data-part="title" class="wui-calendar__title">`, `<button data-part="nextTrigger" class="wui-calendar__nav">`, `<thead>`, `<tr>`.
- Attributes: `mode`, `granularity`, `open-ended`, `min`, `max`, `disabled`, `first-day-of-week`, `label`, `month-choice`, `auto-focus`, `locale`, `value`.
- Events: `value-change`.

```html
<wui-calendar id="delivery" label="Delivery date" value="2025-03-14"></wui-calendar>
<script type="module">
  document.getElementById("delivery").isDateDisabled = date=>date.getTime()===new Date(2025,2,19).getTime();
</script>
```

### `<wui-checkbox>` — Checkbox

`import { defineCheckbox } from "@weiui/elements/checkbox";` Class `WuiCheckboxElement`.

- The element is Checkbox's root (`div` in other runtimes).
- Written by the element as needed: `<p data-part="error" class="wui-checkbox__error">`.
- Attributes: `indeterminate`, `disabled`, `label`, `wrap`, `invalid`, `description`, `error`, `size`, `color`, `checked`.
- Events: `checked-change`.

```html
<wui-checkbox>
  <div>
    <input type="checkbox" name="terms">
    <label>Accept terms</label>
  </div>
</wui-checkbox>
<wui-checkbox default-indeterminate>
  <div>
    <input type="checkbox" name="all">
    <label>Select all</label>
  </div>
</wui-checkbox>
<wui-checkbox>
  <div>
    <input type="checkbox" name="news" disabled>
    <label>Subscribe</label>
  </div>
</wui-checkbox>
```

### `<wui-chip>` — Chip

`import { defineChip } from "@weiui/elements/chip";` Class `WuiChipElement`.

- The element is Chip's root (`span` in other runtimes).
- Written by the element as needed: `<button class="wui-chip__remove">`.
- Attributes: `disabled`, `color`, `size`, `variant`.
- Events: `remove`.

```html
<wui-chip id="design">Design</wui-chip>
<wui-chip id="vegan">
  <button type="button" aria-pressed="false">Vegan</button>
</wui-chip>
```

### `<wui-code>` — Code

`import { defineCode } from "@weiui/elements/code";` Class `WuiCodeElement`.

- The element holds Code's own `<code>`, which the consumer writes inside it.
- Attributes: `inline`.

```html
<wui-code>
  <code>npm install</code>
</wui-code>
```

### `<wui-collapse>` — Collapse

`import { defineCollapse } from "@weiui/elements/collapse";` Class `WuiCollapseElement`.

- The element is Collapse's root (`div` in other runtimes).
- Attributes: `open`, `discard`, `max-animated`.

```html
<wui-collapse open>What it shows while it is open.</wui-collapse>
```

### `<wui-color-picker>` — ColorPicker

`import { defineColorPicker } from "@weiui/elements/color-picker";` Class `WuiColorPickerElement`.

- The element is ColorPicker's root (`div` in other runtimes).
- Written by the element as needed: `<div data-part="preview" class="wui-color-picker__preview">`, `<div data-part="area" class="wui-color-picker__sv">`, `<div data-part="areaThumb" class="wui-color-picker__sv-thumb">`, `<input data-part="slider" class="wui-color-picker__hue">`, `<input data-part="slider" class="wui-color-picker__alpha">`, `<div data-part="formatGroup" class="wui-color-picker__format">`, `<input data-part="input" class="wui-color-picker__input">`, `<div data-part="liveRegion">`, `<div data-part="swatchGroup" class="wui-color-picker__swatches">`, `<input>`.
- Attributes: `disabled`, `label`, `show-alpha`, `format`, `swatches`, `show-format-toggle`, `name`, `form`, `variant`, `value`.
- Events: `value-change`.

```html
<wui-color-picker variant="inline" label="Accent" value="#ff0000" swatches="#ff0000 #00ff00 #0000ff" show-format-toggle show-alpha></wui-color-picker>
```

### `<wui-combobox>` — Combobox

`import { defineCombobox } from "@weiui/elements/combobox";` Class `WuiComboboxElement`. A form control (`ElementInternals`): its value is submitted under `name`.

- The element is Combobox's root (`div` in other runtimes).
- ComboboxInput: `data-part="input"` on a `<input>`.
- ComboboxContent: `data-part="content"` on a `<div>`.
- ComboboxItem: `data-part="item"` on a `<div>`; value `data-value`, disabled `data-disabled`.
- ComboboxEmpty: `data-part="empty"` on a `<div>`.
- Written by the element as needed: `<input data-part="hiddenInput">`.
- Attributes: `open-on-focus`, `auto-highlight`, `disabled`, `loop`, `name`, `required`, `form`, `input-value`, `value`, `open`.
- Events: `input-value-change`, `value-change`, `open-change`, `interact-outside`.

```html
<wui-combobox name="fruit">
  <input data-part="input" type="text" aria-label="Fruit">
  <div data-part="content">
    <div data-part="item" data-value="apple">Apple</div>
    <div data-part="item" data-value="banana">Banana</div>
    <div data-part="item" data-value="blueberry">Blueberry</div>
    <div data-part="item" data-value="cherry" data-disabled>Cherry</div>
    <div data-part="item" data-value="durian">Durian</div>
  </div>
</wui-combobox>
```

### `<wui-command-palette>` — CommandPalette

`import { defineCommandPalette } from "@weiui/elements/command-palette";` Class `WuiCommandPaletteElement`.

- The element holds CommandPalette's own `<dialog>`, which the consumer writes inside it.
- Written by the element as needed: `<div class="wui-command__input-wrapper">`, `<span class="wui-command__icon">`, `<input data-part="input" class="wui-command__input">`, `<button data-part="close" class="wui-command__close">`, `<div data-part="list" class="wui-command__list">`, `<div data-part="status" class="wui-command__status">`, `<div class="wui-command-palette__loading">`, `<span>`, `<span class="wui-command-palette__loading-label">`.
- Attributes: `embedded`, `hotkey`, `numbered`, `loop`, `loading`, `label`, `modal`, `placeholder`, `empty-text`, `auto-focus`, `closable`, `show-status`, `loading-label`, `to`, `inline`, `open`, `query`.
- Events: `open-change`, `query-change`, `interact-outside`.

```html
<wui-command-palette id="commands" label="Commands">
  <dialog></dialog>
</wui-command-palette>
<script type="module">
  document.getElementById("commands").items = [{ id: "new", label: "New file", group: "File" }, { id: "open", label: "Open file", group: "File" }, { id: "save", label: "Save", group: "File", shortcut: "mod+s" }, { id: "copy", label: "Copy", group: "Edit" }, { id: "paste", label: "Paste", group: "Edit", disabled: true }, { id: "find", label: "Find", group: "Edit" }];
</script>
```

### `<wui-comment-thread>` — CommentThread

`import { defineCommentThread } from "@weiui/elements/comment-thread";` Class `WuiCommentThreadElement`.

- The element is CommentThread's root (`section` in other runtimes).
- Written by the element as needed: `<div class="wui-comment-thread__header wui-comment-thread__header--branch">`, `<button data-part="all" class="wui-comment__button">`, `<div class="wui-comment-thread__header">`, `<span class="wui-comment-thread__count">`, `<div data-part="sorts" class="wui-comment-thread__sorts">`, `<button data-part="next" class="wui-comment-thread__next">`.
- Attributes: `label`, `open-levels`, `first-reply`, `overscan`, `branches`, `hide-next`, `hide-header`, `folds`, `sort`, `branch`.
- What an entry holds is its `content` property: a function of what the entry is.
- Methods: `scrollToComment`, `jump`.
- Events: `folds-change`, `sort-change`, `branch-change`, `author-press`, `load-more`, `reachEnd`.

```html
<wui-scroll-area label="Comments">
  <div data-part="viewport">
    <div data-part="content">
      <wui-comment-thread id="comments"></wui-comment-thread>
    </div>
  </div>
</wui-scroll-area>
<script type="module">
  document.getElementById("comments").comments = [{ id: "1", author: "Mara", text: "It froze in one night.", replies: [{ id: "2", author: "Jon", text: "As it did in 1963.", writer: true }] }, { id: "3", author: "Ines", text: "Is the ferry running?" }];
</script>
```

### `<wui-date-picker>` — DatePicker

`import { defineDatePicker } from "@weiui/elements/date-picker";` Class `WuiDatePickerElement`. A form control (`ElementInternals`): its value is submitted under `name`.

- The element is DatePicker's root (`div` in other runtimes).
- DatePickerContent: `data-part="content"` on a `<div>`.
- Written by the element as needed: `<input data-part="input" class="wui-date-picker__input">`, `<button data-part="clear" class="wui-date-picker__clear">`, `<div class="wui-date-picker__trigger-row">`, `<span class="wui-date-picker__placeholder">`, `<input data-part="hiddenInput">`, `<div data-part="presets" class="wui-date-picker__presets">`, `<div class="wui-date-picker__presets">`, `<button data-part="openEnd" class="wui-date-picker__preset">`.
- Attributes: `mode`, `granularity`, `open-ended`, `disabled`, `read-only`, `placeholder`, `clearable`, `min`, `max`, `variant`, `label`, `first-day-of-week`, `month-choice`, `name`, `form`, `locale`, `value`.
- Events: `value-change`, `interact-outside`.

```html
<wui-date-picker id="due" label="Due date" name="due" clearable value="2025-03-14"></wui-date-picker>
<script type="module">
  document.getElementById("due").presets = [{ label: "End of March", value: new Date("2025-03-31") }];
</script>
```

### `<wui-dialog>` — Dialog

`import { defineDialog } from "@weiui/elements/dialog";` Class `WuiDialogElement`.

- Dialog renders no element of its own: the element holds its parts.
- DialogTrigger: `data-part="trigger"` on a `<button>`.
- DialogContent: `data-part="content"` on a `<dialog>`; padding `data-padding`, tone `data-tone`, keepDock `data-keep-dock`, swipeable `data-swipeable`, size `data-size`, placement `data-placement`, to `data-to`, inline `data-inline`.
- DialogOverlay: `data-part="overlay"` on a `<div>`.
- DialogTitle: `data-part="title"` on a `<h2>`.
- DialogDescription: `data-part="description"` on a `<p>`.
- DialogClose: `data-part="close"` on a `<button>`.
- Attributes: `modal`, `open`.
- Events: `open-change`, `interact-outside`, `escape-key-down`.

```html
<wui-dialog>
  <button data-part="trigger" type="button">Edit profile</button>
  <div data-part="overlay"></div>
  <dialog data-part="content">
    <h2 data-part="title">Edit profile</h2>
    <p data-part="description">Change your name, then save.</p>
    <label>Name
      <input type="text" name="name"></label>
    <button data-part="close" type="button">Cancel</button>
  </dialog>
</wui-dialog>
```

### `<wui-drawer>` — Drawer

`import { defineDrawer } from "@weiui/elements/drawer";` Class `WuiDrawerElement`.

- Drawer renders no element of its own: the element holds its parts.
- DrawerTrigger: `data-part="trigger"` on a `<button>`.
- DrawerContent: `data-part="content"` on a `<dialog>`; title `data-title`, titleLines `data-title-lines`, discard `data-discard`, step `data-step`, size `data-size`, to `data-to`, inline `data-inline`.
- DrawerHandle: `data-part="handle"` on a `<button>`.
- DrawerBody: `data-part="body"` on a `<div>`.
- DrawerHeader: `data-part="header"` on a `<div>`.
- DrawerFooter: `data-part="footer"` on a `<div>`.
- DrawerClose: `data-part="close"` on a `<button>`.
- Written by the element as needed: `<div data-part="bar" class="wui-drawer__bar">`, `<button data-part="back" class="wui-drawer__back">`, `<h2 data-part="title" class="wui-drawer__title">`.
- Attributes: `side`, `wide`, `anchor`, `anchor-side`, `anchor-align`, `back-on-dismiss`, `dirty`, `wide-from`, `drag-from`, `modal`, `snap`, `open`.
- Events: `snap-change`, `open-change`, `dismissBlocked`, `interact-outside`, `escape-key-down`, `back`.

```html
<wui-drawer>
  <button data-part="trigger" type="button">Filters</button>
  <dialog data-part="content" aria-label="Filters">
    <label>Search
      <input type="text"></label>
    <wui-menu>
      <button data-part="trigger" type="button">Sort</button>
      <div data-part="content">
        <div data-part="item">Newest</div>
        <div data-part="item">Oldest</div>
      </div>
    </wui-menu>
    <button data-part="close" type="button">Close</button>
  </dialog>
</wui-drawer>
```

### `<wui-empty-state>` — EmptyState

`import { defineEmptyState } from "@weiui/elements/empty-state";` Class `WuiEmptyStateElement`.

- The element is EmptyState's root (`div` in other runtimes).
- Written by the element as needed: `<h3 class="wui-empty-state__title">`, `<p class="wui-empty-state__description">`.
- Attributes: `empty-state-title`, `description`, `size`, `orientation`.

```html
<wui-empty-state empty-state-title="No results" description="Try another search.">
  <span slot="action">
    <button type="button">Clear filters</button>
  </span>
</wui-empty-state>
```

### `<wui-feed-card>` — FeedCard

`import { defineFeedCard } from "@weiui/elements/feed-card";` Class `WuiFeedCardElement`.

- The element is FeedCard's root (`article` in other runtimes).
- Written by the element as needed: `<div data-part="action" class="wui-list-item__action">`, `<span class="wui-list-item__action-label">`, `<span class="wui-sr-only">`, `<button data-part="more" class="wui-feed-card__more">`, `<span class="wui-feed-card__label">`, `<div class="wui-feed-card__progress">`.
- Attributes: `disabled`, `href`, `external`, `selected`, `current`, `expanded`, `feed-card-title`, `title-lines`, `title-room`, `heading-level`, `plain`, `author`, `source`, `time`, `text`, `text-lines`, `media-ratio`, `media-width`, `flush-media`, `media-label`, `progress`, `facts`, `padding`, `read`, `tint`, `density`, `text-open`.
- Events: `text-open-change`, `select`.

```html
<wui-feed-card href="#harbour" feed-card-title="The harbour freezes over" author="Mara Holt" time="2 hours ago" text="The first boats are stuck, and the ferry waits outside the breakwater." facts="128 points, 42 comments"></wui-feed-card>
```

### `<wui-field>` — Field

`import { defineField } from "@weiui/elements/field";` Class `WuiFieldElement`.

- The element is Field's root (`div` in other runtimes).
- FieldLabel: `data-part="label"` on a `<label>`.
- FieldDescription: `data-part="description"` on a `<p>`.
- FieldControl: `data-part="control"` on a `<div>`.
- Written by the element as needed: `<p data-part="error" class="wui-field__error">`, `<p data-part="success" class="wui-field__success">`, `<p data-part="validating" class="wui-field__validating">`, `<span data-part="required" class="wui-label__required">`.
- Attributes: `error`, `success`, `validating`, `required`, `disabled`, `name`.

```html
<wui-field required>
  <label data-part="label">Username</label>
  <wui-input>
    <input type="text"></wui-input>
  <p data-part="description">Letters and digits only.</p>
</wui-field>
```

### `<wui-file-upload>` — FileUpload

`import { defineFileUpload } from "@weiui/elements/file-upload";` Class `WuiFileUploadElement`.

- The element is FileUpload's root (`div` in other runtimes).
- Written by the element as needed: `<div data-part="dropzone" class="wui-file-upload__dropzone">`, `<span class="wui-file-upload__text">`, `<span class="wui-file-upload__hint">`, `<div data-part="list" class="wui-file-upload__list">`, `<div data-part="errors" class="wui-file-upload__errors">`.
- Attributes: `accept`, `multiple`, `max-size`, `max-files`, `disabled`, `thumbnails`, `label`, `hint`, `name`, `form`, `required`, `files`.
- Events: `files-change`.

```html
<wui-file-upload label="Attachments" hint="Images or PDF, up to 1 MB" multiple accept="image/*,.pdf" max-size="1048576" max-files="2" name="attachments"></wui-file-upload>
```

### `<wui-form>` — Form

`import { defineForm } from "@weiui/elements/form";` Class `WuiFormElement`.

- The element holds Form's own `<form>`, which the consumer writes inside it.
- FormErrorSummary: `data-part="summary"` on a `<div>`; title `data-title`.
- Written by the element as needed: `<div data-part="status" class="wui-sr-only">`, `<ul class="wui-form-summary__list">`.
- Attributes: `native-constraints`, `first-check`.

```html
<wui-form>
  <form aria-label="Sign up">
    <div data-part="summary"></div>
    <wui-field name="name">
      <label data-part="label">Name</label>
      <wui-input>
        <input name="name" required></wui-input>
    </wui-field>
    <wui-field name="email">
      <label data-part="label">Email</label>
      <wui-input>
        <input name="email" type="email" required></wui-input>
    </wui-field>
    <button type="submit">Sign up</button>
    <button type="reset">Clear</button>
  </form>
</wui-form>
```

### `<wui-hero-card>` — HeroCard

`import { defineHeroCard } from "@weiui/elements/hero-card";` Class `WuiHeroCardElement`.

- The element is HeroCard's root (`section` in other runtimes).
- Written by the element as needed: `<div class="wui-hero-card__progress">`.
- Attributes: `hero-card-title`, `heading-level`, `eyebrow`, `description`, `progress`, `progress-label`, `size`, `leading-width`, `soft`, `tint`.

```html
<wui-hero-card hero-card-title="Harbour lights" description="The harbour master finds a map." progress="0.4" progress-label="12 minutes left" tint="teal">
  <span slot="actions">
    <wui-button>
      <button type="button">Continue</button>
    </wui-button>
  </span>
</wui-hero-card>
```

### `<wui-image>` — Image

`import { defineImage } from "@weiui/elements/image";` Class `WuiImageElement`.

- The element is Image's root (`span` in other runtimes).
- Written by the element as needed: `<span class="wui-image__placeholder">`, `<span class="wui-image__message">`, `<span class="wui-image__words">`, `<button data-part="retry" class="wui-image__retry">`, `<span class="wui-sr-only">`, `<span class="wui-image__scrim">`, `<span class="wui-image__progress">`.
- Attributes: `src`, `src-set`, `placeholder`, `sizes`, `alt`, `ratio`, `fit`, `position`, `loading`, `priority`, `width`, `fallback-text`, `fallback-direction`, `fallback-tone`, `badge`, `badge-tone`, `progress`, `soft`, `scrim`, `radius`, `fade`, `ground`.
- Events: `retry`, `badge`.

```html
<wui-image src="/lake.jpg" alt="A lake at dusk" ratio="16 / 9" progress="0.4">
  <span data-part="layer">
    <button type="button">Play</button>
  </span>
</wui-image>
<wui-image ratio="3 / 4" width="120" fallback-text="Sea charts" fallback-tone="name" badge="New"></wui-image>
```

### `<wui-input>` — Input

`import { defineInput } from "@weiui/elements/input";` Class `WuiInputElement`.

- The element is Input's root (`div` in other runtimes).
- Written by the element as needed: `<span data-part="count" class="wui-input-group__count">`, `<button data-part="clear" class="wui-input-group__clear">`, `<button data-part="reveal" class="wui-input-group__reveal">`.
- Attributes: `type`, `purpose`, `max-length`, `clearable`, `show-count`, `revealable`, `invalid`, `disabled`, `read-only`, `size`, `variant`, `value`.
- Events: `value-change`, `enter`, `escape`.

```html
<label for="search">Search</label>
<wui-input clearable>
  <input id="search" name="q"></wui-input>
<label for="password">Password</label>
<wui-input revealable>
  <input type="password" id="password" name="password"></wui-input>
```

### `<wui-input-number>` — InputNumber

`import { defineInputNumber } from "@weiui/elements/input-number";` Class `WuiInputNumberElement`.

- The element is InputNumber's root (`div` in other runtimes).
- Written by the element as needed: `<button data-part="decrementTrigger" class="wui-input-number__btn">`, `<button data-part="incrementTrigger" class="wui-input-number__btn">`, `<input>`.
- Attributes: `min`, `max`, `step`, `disabled`, `name`, `required`, `form`, `locale`, `value`.
- Events: `value-change`.

```html
<wui-input-number aria-label="Quantity" name="quantity" min="1" max="50" step="1" value="2"></wui-input-number>
```

### `<wui-input-otp>` — InputOTP

`import { defineInputOTP } from "@weiui/elements/input-otp";` Class `WuiInputOTPElement`.

- The element is InputOTP's root (`div` in other runtimes).
- Written by the element as needed: `<input>`.
- Attributes: `length`, `pattern`, `groups`, `disabled`, `name`, `required`, `form`, `value`.
- Events: `value-change`.

```html
<wui-input-otp aria-label="Verification code" name="code" length="6" pattern="numeric"></wui-input-otp>
```

### `<wui-kbd>` — Kbd

`import { defineKbd } from "@weiui/elements/kbd";` Class `WuiKbdElement`.

- The element holds Kbd's own `<kbd>`, which the consumer writes inside it.
- Written by the element as needed: `<span>`, `<span class="wui-sr-only">`.
- Attributes: `shortcut`.

```html
<wui-kbd>
  <kbd>Esc</kbd>
</wui-kbd>
```

### `<wui-label>` — Label

`import { defineLabel } from "@weiui/elements/label";` Class `WuiLabelElement`.

- The element holds Label's own `<label>`, which the consumer writes inside it.
- Written by the element as needed: `<span class="wui-label__required">`.
- Attributes: `required`, `size`, `disabled`.

```html
<wui-label required>
  <label for="email">Email</label>
</wui-label>
<input id="email" type="email">
```

### `<wui-link>` — Link

`import { defineLink } from "@weiui/elements/link";` Class `WuiLinkElement`.

- The element holds Link's own `<a>`, which the consumer writes inside it.
- Written by the element as needed: `<span class="wui-link__external-icon">`.
- Attributes: `href`, `external`, `underline`, `show-external-icon`.

```html
<wui-link>
  <a href="#details">Details</a>
</wui-link>
<wui-link>
  <a href="https://example.com/docs">Docs</a>
</wui-link>
<wui-link>
  <a href="#home" aria-current="page">Home</a>
</wui-link>
```

### `<wui-list>` — List

`import { defineList } from "@weiui/elements/list";` Class `WuiListElement`.

- The element is List's root (`div` in other runtimes).
- Attributes: `density`, `label`.
- Events: `reorder`.

```html
<wui-list label="Recent">
  <wui-list-item href="#lights" list-item-title="Harbour lights" description="Opened today"></wui-list-item>
  <wui-list-item href="#tides" list-item-title="Tide tables" current></wui-list-item>
  <wui-list-item href="#charts" list-item-title="Sea charts" read></wui-list-item>
</wui-list>
```

### `<wui-list-group>` — ListGroup

`import { defineListGroup } from "@weiui/elements/list-group";` Class `WuiListGroupElement`.

- The element is ListGroup's root (`div` in other runtimes).
- Attributes: `label`, `arrived`, `description`.

```html
<wui-list-group label="Playback">
  <div data-part="items">
    <wui-list-item list-item-title="Quality">
      <span slot="trailing">1080p</span>
    </wui-list-item>
    <wui-list-item list-item-title="Subtitles" description="Shown when a language is not yours.">
      <span slot="trailing">
        <wui-switch>
          <input type="checkbox" aria-label="Subtitles" name="subtitles"></wui-switch>
      </span>
    </wui-list-item>
  </div>
</wui-list-group>
```

### `<wui-list-item>` — ListItem

`import { defineListItem } from "@weiui/elements/list-item";` Class `WuiListItemElement`.

- The element is ListItem's root (`div` in other runtimes).
- Written by the element as needed: `<div data-part="action" class="wui-list-item__action">`, `<span class="wui-list-item__action-label">`, `<span class="wui-sr-only">`, `<div class="wui-list-item__trailing wui-list-item__setting">`, `<span class="wui-list-item__value">`, `<span class="wui-list-item__switch">`, `<span class="wui-list-item__chevron">`, `<div class="wui-list-item__trailing wui-list-item__choice">`, `<fieldset data-part="choices" class="wui-list-item__choices">`, `<legend class="wui-sr-only">`, `<label class="wui-list-item__select">`, `<select data-part="select">`, `<button data-part="handle" class="wui-list-item__handle">`.
- Attributes: `choice`, `href`, `external`, `checked`, `disabled`, `selected`, `current`, `expanded`, `list-item-title`, `description`, `value`, `handle`, `arrived`, `chevron`, `title-lines`, `description-lines`, `padding`, `read`, `unlined`, `density`, `status`, `meta-width`, `trailing-width`, `variant`, `color`.
- Events: `select`, `checkedChange`, `choiceChange`.

```html
<wui-list label="Episodes">
  <wui-menu align="end">
    <div data-part="contextTrigger">
      <wui-list-item href="#pilot" list-item-title="Pilot" description="The harbour master finds a map." selected>
        <span slot="leading">
          <wui-image ratio="16 / 9" width="88" fallback-text="Pilot"></wui-image>
        </span>
        <span slot="meta">42 min</span>
        <span slot="trailing">
          <button data-part="trigger" type="button" aria-label="More for Pilot">…</button>
        </span>
      </wui-list-item>
    </div>
    <div data-part="content" data-narrow="sheet" data-title="Pilot">
      <div data-part="sheet">
        <div data-part="item">
          <span data-part="itemIcon">☆</span>Save</div>
        <div data-part="item" data-color="destructive">Remove</div>
      </div>
    </div>
  </wui-menu>
  <wui-list-item list-item-title="Low water" description="Not out yet." disabled>
    <div data-part="content">
      <p>It is announced here first.</p>
    </div>
  </wui-list-item>
</wui-list>
```

### `<wui-lyrics>` — Lyrics

`import { defineLyrics } from "@weiui/elements/lyrics";` Class `WuiLyricsElement`.

- The element is Lyrics's root (`div` in other runtimes).
- Written by the element as needed: `<button data-part="resume" class="wui-lyrics__resume">`, `<span>`.
- Attributes: `position`, `rate`, `track-key`, `offset`, `eye`, `label`, `found-line`, `large`.
- Methods: `resume`.
- Events: `seek`, `followChange`, `eyeLineChange`.

```html
<wui-lyrics id="lyrics" position="0"></wui-lyrics>
<script type="module">
  document.getElementById("lyrics").lines = [{ text: "Low water", at: 0 }, { text: "Only the lamps move", at: 4 }];
</script>
```

### `<wui-media-bar>` — MediaBar

`import { defineMediaBar } from "@weiui/elements/media-bar";` Class `WuiMediaBarElement`.

- The element is MediaBar's root (`div` in other runtimes).
- Written by the element as needed: `<span class="wui-sr-only">`, `<div class="wui-media-bar__time">`, `<span>`, `<div class="wui-media-bar__line">`.
- Attributes: `position`, `duration`, `rate`, `track-key`, `media-bar-title`, `description`, `open-label`, `cover-size`, `show-time`.
- Events: `open`, `previous`, `next`, `seek`.

```html
<wui-media-bar media-title="Low water" description="The Lamps" position="30" duration="180"></wui-media-bar>
```

### `<wui-media-viewer>` — MediaViewer

`import { defineMediaViewer } from "@weiui/elements/media-viewer";` Class `WuiMediaViewerElement`.

- The element is MediaViewer's root (`div` in other runtimes).
- Written by the element as needed: `<div data-part="space" class="wui-media-viewer__space">`, `<button data-part="pages" class="wui-media-viewer__button">`, `<button data-part="play" class="wui-media-viewer__button">`, `<button data-part="close" class="wui-media-viewer__button">`, `<button data-part="previous" class="wui-media-viewer__button wui-media-viewer__turn">`, `<button data-part="next" class="wui-media-viewer__button wui-media-viewer__turn wui-media-viewer__turn--next">`, `<input data-part="scrub" class="wui-media-viewer__scrub">`.
- Attributes: `layout`, `rtl`, `cover-alone`, `panes`, `strip-step`, `strip-speed`, `paused`, `preload`, `interval`, `chrome-delay`, `apart`, `tap-sides`, `quick-tap`, `label`, `ambient`, `framed`, `strip-gap`, `strip-start`, `strip-end`, `rail`, `scrubber`, `pages`, `slideshow`, `at`, `scale`, `overview`, `playing`, `chrome`.
- What an entry holds is its `content` property: a function of what the entry is.
- Methods: `goTo`, `turn`, `zoomTo`, `close`, `getPlace`, `getScroller`, `setChrome`.
- Events: `at-change`, `scale-change`, `overview-change`, `playing-change`, `chrome-change`, `place-change`, `large-change`, `past-end`, `close`.

```html
<wui-media-viewer id="pictures"></wui-media-viewer>
<script type="module">
  document.getElementById("pictures").items = [{ id: "1", src: "/harbour.webp", alt: "The harbour at dawn", ratio: 1.5 }, { id: "2", src: "/ice.webp", alt: "Boats in the ice", ratio: 0.8 }];
</script>
```

### `<wui-menu>` — Menu

`import { defineMenu } from "@weiui/elements/menu";` Class `WuiMenuElement`.

- Menu renders no element of its own: the element holds its parts.
- MenuTrigger: `data-part="trigger"` on a `<button>`.
- MenuContextTrigger: `data-part="contextTrigger"` on a `<div>`.
- MenuContent: `data-part="content"` on a `<div>`; narrow `data-narrow`, title `data-title`, wholeTitle `data-whole-title`, to `data-to`, inline `data-inline`.
- MenuItem: `data-part="item"` on a `<div>`; disabled `data-disabled`, dim `data-dim`, description `data-description`, closeOnSelect `data-close-on-select`, shortcut `data-shortcut`, color `data-color`.
- MenuCheckboxItem: `data-part="checkbox-item"` on a `<div>`; disabled `data-disabled`, closeOnSelect `data-close-on-select`, shortcut `data-shortcut`, defaultChecked `data-default-checked`; starts checked with `data-checked`.
- MenuRadioItem: `data-part="radio-item"` on a `<div>`; disabled `data-disabled`, shortcut `data-shortcut`, value `data-value`, checked `data-checked`, closeOnSelect `data-close-on-select`.
- MenuGroup: `data-part="group"` on a `<div>`.
- MenuLabel: `data-part="label"` on a `<div>`, inside its MenuGroup.
- MenuSeparator: `data-part="separator"` on a `<div>`.
- Written by the element as needed: `<span class="wui-menu__grip">`, `<div data-part="title" class="wui-menu__title">`, `<span class="wui-menu__description">`, `<span class="wui-menu__shortcut">`, `<span>`, `<span class="wui-sr-only">`, `<span data-part="itemIndicator" class="wui-menu__indicator">`.
- Attributes: `more-after`, `step`, `side`, `align`, `offset`, `open`.
- Events: `open-change`, `action`, `stepChange`, `interact-outside`, `select`, `checked-change`.

```html
<wui-menu>
  <button data-part="trigger" type="button">Actions</button>
  <div data-part="content">
    <div data-part="item">Copy</div>
    <div data-part="item" data-disabled>Cut</div>
    <div data-part="item">Paste</div>
    <div data-part="item">Delete</div>
    <div data-part="item">Duplicate</div>
    <div data-part="separator"></div>
    <div data-part="checkbox-item">Word wrap</div>
  </div>
</wui-menu>
```

### `<wui-multi-select>` — MultiSelect

`import { defineMultiSelect } from "@weiui/elements/multi-select";` Class `WuiMultiSelectElement`.

- The element is MultiSelect's root (`div` in other runtimes).
- MultiSelectList: `data-part="list"` on a `<div>`.
- Written by the element as needed: `<span class="wui-multi-select__placeholder">`, `<input data-part="input" class="wui-multi-select__search">`, `<div class="wui-multi-select__loading">`, `<span>`, `<div data-part="content">`, `<div data-part="selectAll" class="wui-multi-select__option wui-multi-select__option--all">`, `<div data-part="create" class="wui-multi-select__option wui-multi-select__option--create">`.
- Attributes: `label`, `max`, `creatable`, `disabled`, `loading`, `loop`, `grouped`, `name`, `form`, `required`, `placeholder`, `select-all`, `value`.
- Events: `value-change`, `interact-outside`.

```html
<wui-multi-select id="toppings" label="Toppings" name="toppings" value="cheese"></wui-multi-select>
<script type="module">
  document.getElementById("toppings").options = [{ value: "cheese", label: "Cheese" }, { value: "mushrooms", label: "Mushrooms" }, { value: "olives", label: "Olives", disabled: true }, { value: "peppers", label: "Peppers" }, { value: "pineapple", label: "Pineapple" }];
</script>
```

### `<wui-paged-text>` — PagedText

`import { definePagedText } from "@weiui/elements/paged-text";` Class `WuiPagedTextElement`.

- The element is PagedText's root (`div` in other runtimes).
- Written by the element as needed: `<span class="wui-paged-text__probe">`.
- Attributes: `layout`, `font-size`, `line-height`, `font-family`, `measure`, `margin`, `indent`, `tap-zones`, `line`, `hit`, `pace`, `speed`, `paused`, `label`.
- What an entry holds is its `content` property: a function of what the entry is.
- Methods: `turn`, `goTo`, `goToShare`, `getPlace`, `getProgress`, `clearSelection`.
- Events: `place-change`, `reading-progress`, `need-chapter`, `past-end`, `middle-press`, `mark-press`.

```html
<wui-paged-text id="book" label="Harbour lights"></wui-paged-text>
<script type="module">
  document.getElementById("book").chapters = [{ id: "1", title: "Fog", blocks: [{ id: "1-1", text: "It froze in one night, and in the morning the harbour was still." }, { id: "1-2", text: "Nobody had seen that since 1963." }] }];
</script>
```

### `<wui-pagination>` — Pagination

`import { definePagination } from "@weiui/elements/pagination";` Class `WuiPaginationElement`.

- The element is Pagination's root (`nav` in other runtimes).
- Written by the element as needed: `<span class="wui-pagination__total">`, `<button data-part="first" class="wui-pagination__btn">`, `<button data-part="previous" class="wui-pagination__btn">`, `<button data-part="next" class="wui-pagination__btn">`, `<button data-part="last" class="wui-pagination__btn">`, `<label class="wui-pagination__page-size">`, `<span class="wui-pagination__page-size-label">`, `<select data-part="pageSizeSelect" class="wui-pagination__page-size-select">`, `<span class="wui-pagination__jump">`, `<span class="wui-pagination__jump-label">`, `<input data-part="jumpInput" class="wui-pagination__jump-input">`.
- Attributes: `total-pages`, `sibling-count`, `total`, `size`, `show-first-last`, `show-total`, `jump-input`, `page-size-options`, `page`, `page-size`.
- Events: `page-change`, `page-size-change`.

```html
<wui-pagination page="1" total-pages="10" show-first-last jump-input show-total total="95" page-size="10" page-size-options="10 25 50"></wui-pagination>
```

### `<wui-playing-mark>` — PlayingMark

`import { definePlayingMark } from "@weiui/elements/playing-mark";` Class `WuiPlayingMarkElement`.

- The element is PlayingMark's root (`span` in other runtimes).
- Written by the element as needed: `<span>`.
- Attributes: `paused`.

```html
<wui-playing-mark></wui-playing-mark>
```

### `<wui-popover>` — Popover

`import { definePopover } from "@weiui/elements/popover";` Class `WuiPopoverElement`.

- Popover renders no element of its own: the element holds its parts.
- PopoverTrigger: `data-part="trigger"` on a `<button>`.
- PopoverContent: `data-part="content"` on a `<div>`.
- PopoverClose: `data-part="close"` on a `<button>`.
- PopoverArrow: `data-part="arrow"` on a `<span>`; size `data-size`.
- Attributes: `modal`, `sticky-on-scroll`, `side`, `align`, `offset`, `collision-padding`, `open`.
- Events: `open-change`, `interact-outside`, `escape-key-down`, `open-auto-focus`, `close-auto-focus`.

```html
<wui-popover>
  <button data-part="trigger" type="button">Settings</button>
  <div data-part="content" aria-label="Display settings">
    <label>Width
      <input type="text" name="width"></label>
    <button data-part="close" type="button">Done</button>
  </div>
</wui-popover>
```

### `<wui-poster-card>` — PosterCard

`import { definePosterCard } from "@weiui/elements/poster-card";` Class `WuiPosterCardElement`.

- The element is PosterCard's root (`div` in other runtimes).
- Written by the element as needed: `<span class="wui-sr-only">`, `<div class="wui-poster-card__drawn">`, `<div class="wui-poster-card__progress">`, `<div class="wui-poster-card__description">`.
- Attributes: `disabled`, `href`, `external`, `selected`, `current`, `poster-card-title`, `title-lines`, `title-room`, `show-action`, `read`, `lift`, `title-at`, `description`, `ratio`, `badge`, `progress`.
- Events: `select`.

```html
<wui-poster-card href="#harbour" poster-card-title="Harbour lights" description="Played yesterday" progress="0.4"></wui-poster-card>
```

### `<wui-progress-bar>` — ProgressBar

`import { defineProgressBar } from "@weiui/elements/progress-bar";` Class `WuiProgressBarElement`.

- The element is ProgressBar's root (`div` in other runtimes).
- Written by the element as needed: `<div class="wui-progress__bar">`, `<span class="wui-progress__label">`.
- Attributes: `value`, `max`, `size`, `color`, `indeterminate`, `label`, `show-label`.

```html
<wui-progress-bar value="40" label="Upload"></wui-progress-bar>
```

### `<wui-prose>` — Prose

`import { defineProse } from "@weiui/elements/prose";` Class `WuiProseElement`.

- The element is Prose's root (`div` in other runtimes).
- Attributes: `wrap`, `font-family`, `leading`, `size`, `measure`, `indent`.
- Events: `phrase-press`.

```html
<wui-prose size="lg" measure="36em">
  <h2>Low water</h2>
  <p>By ten the last boat is in. After that, only the lamps move.</p>
</wui-prose>
```

### `<wui-radio-group>` — RadioGroup

`import { defineRadioGroup } from "@weiui/elements/radio-group";` Class `WuiRadioGroupElement`.

- The element is RadioGroup's root (`div` in other runtimes).
- RadioGroupItem: `data-part="item"` on a `<div>`; value `data-value`, label `data-label`, wrap `data-wrap`, description `data-description`, disabled `data-disabled`.
- Attributes: `name`, `orientation`, `disabled`, `required`, `invalid`, `size`, `value`.
- Events: `value-change`.

```html
<wui-radio-group aria-label="Delivery" name="delivery" value="standard">
  <div data-part="item">
    <div>
      <input type="radio" value="standard">
      <label>Standard</label>
    </div>
  </div>
  <div data-part="item">
    <div>
      <input type="radio" value="express">
      <label>Express</label>
    </div>
    <p data-part="description">Arrives tomorrow.</p>
  </div>
  <div data-part="item">
    <div>
      <input type="radio" value="pickup" disabled>
      <label>Pickup</label>
    </div>
  </div>
  <div data-part="item">
    <div>
      <input type="radio" value="overnight">
      <label>Overnight</label>
    </div>
  </div>
</wui-radio-group>
```

### `<wui-rating>` — Rating

`import { defineRating } from "@weiui/elements/rating";` Class `WuiRatingElement`.

- The element is Rating's root (`div` in other runtimes).
- Written by the element as needed: `<input>`.
- Attributes: `max`, `disabled`, `read-only`, `allow-half`, `allow-clear`, `label`, `name`, `required`, `form`, `value`.
- Events: `value-change`.

```html
<wui-rating label="Quality" name="quality" value="3"></wui-rating>
```

### `<wui-reader-progress>` — ReaderProgress

`import { defineReaderProgress } from "@weiui/elements/reader-progress";` Class `WuiReaderProgressElement`.

- The element is ReaderProgress's root (`div` in other runtimes).
- Written by the element as needed: `<div class="wui-reader-progress__words">`, `<span class="wui-reader-progress__chapter">`, `<span class="wui-reader-progress__remaining">`, `<span class="wui-reader-progress__share">`, `<input data-part="line" class="wui-reader-progress__line">`, `<div data-part="line" class="wui-reader-progress__line">`.
- Attributes: `value`, `step`, `chapter`, `remaining`, `quiet`.
- Events: `seek-share`, `pull-share`.

```html
<wui-reader-progress value="0.42" chapter="Chapter 12" remaining="8 minutes left"></wui-reader-progress>
```

### `<wui-scroll-area>` — ScrollArea

`import { defineScrollArea } from "@weiui/elements/scroll-area";` Class `WuiScrollAreaElement`.

- The element is ScrollArea's root (`div` in other runtimes).
- Written by the element as needed: `<button data-part="previous" class="wui-scroll-area__control wui-scroll-area__control--previous">`, `<button data-part="next" class="wui-scroll-area__control wui-scroll-area__control--next">`, `<div data-part="refresh" class="wui-scroll-area__refresh">`.
- Attributes: `axis`, `restore-key`, `pull`, `reach-margin`, `label`, `inset`, `gap`, `inset-block`, `align`, `item-height`, `item-width`, `max-height`, `fade`, `fade-size`, `gutter`, `snap`, `controls`.
- Events: `pull-down`, `anchor`, `reachEnd`, `followChange`.

```html
<wui-scroll-area axis="x" label="Seasons" controls fade inset="3">
  <div data-part="viewport">
    <div data-part="content">
      <a href="#spring" data-keep="spring">Spring</a>
      <a href="#summer" data-keep="summer">Summer</a>
      <a href="#autumn" data-keep="autumn">Autumn</a>
      <a href="#winter" data-keep="winter">Winter</a>
    </div>
  </div>
</wui-scroll-area>
```

### `<wui-search-input>` — SearchInput

`import { defineSearchInput } from "@weiui/elements/search-input";` Class `WuiSearchInputElement`.

- The element is SearchInput's root (`div` in other runtimes).
- Written by the element as needed: `<span data-part="count" class="wui-input-group__count">`, `<button data-part="clear" class="wui-input-group__clear">`, `<button data-part="reveal" class="wui-input-group__reveal">`.
- Attributes: `type`, `purpose`, `max-length`, `clearable`, `show-count`, `revealable`, `invalid`, `disabled`, `read-only`, `size`, `variant`, `value`.
- Events: `value-change`, `enter`, `escape`.

```html
<wui-search-input>
  <input aria-label="Search products"></wui-search-input>
```

### `<wui-select>` — Select

`import { defineSelect } from "@weiui/elements/select";` Class `WuiSelectElement`. A form control (`ElementInternals`): its value is submitted under `name`.

- The element is Select's root (`div` in other runtimes).
- SelectTrigger: `data-part="trigger"` on a `<button>`.
- SelectValue: `data-part="value"` on a `<span>`; placeholder `data-placeholder`.
- SelectContent: `data-part="content"` on a `<div>`.
- SelectItem: `data-part="item"` on a `<div>`; value `data-value`, disabled `data-disabled`.
- Written by the element as needed: `<input data-part="hiddenInput">`.
- Attributes: `loop`, `name`, `required`, `form`, `disabled`, `value`, `open`.
- Events: `value-change`, `open-change`, `interact-outside`.

```html
<wui-select name="fruit">
  <button data-part="trigger" type="button" aria-label="Fruit">
    <span data-part="value" data-placeholder="Pick a fruit">Pick a fruit</span>
  </button>
  <div data-part="content">
    <div data-part="item" data-value="apple">Apple</div>
    <div data-part="item" data-value="banana">Banana</div>
    <div data-part="item" data-value="blueberry">Blueberry</div>
    <div data-part="item" data-value="cherry" data-disabled>Cherry</div>
    <div data-part="item" data-value="durian">Durian</div>
  </div>
</wui-select>
```

### `<wui-shelf>` — Shelf

`import { defineShelf } from "@weiui/elements/shelf";` Class `WuiShelfElement`.

- The element is Shelf's root (`div` in other runtimes).
- Attributes: `min-item-width`, `max-lanes`, `lanes`, `gap`, `overscan`, `current`, `label`, `heading-level`, `folds`.
- What an entry holds is its `content` property: a function of what the entry is.
- Methods: `scrollToKey`.
- Events: `folds-change`, `reachEnd`.

```html
<wui-scroll-area label="Games" max-height="24rem">
  <div data-part="viewport">
    <div data-part="content">
      <wui-shelf id="games" label="Games" lanes="3"></wui-shelf>
    </div>
  </div>
</wui-scroll-area>
<script type="module">
  document.getElementById("games").sections = [{ id: "web", items: ["Harbour lights", "Low water"] }, { id: "desk", title: "On the desk", collapsible: true, items: ["Ice"] }];
  document.getElementById("games").content = ({id})=>{const cover=document.createElement("a");cover.href=`#${id}`;cover.textContent=id;return cover};
</script>
```

### `<wui-sidebar>` — Sidebar

`import { defineSidebar } from "@weiui/elements/sidebar";` Class `WuiSidebarElement`.

- The element is Sidebar's root (`aside` in other runtimes).
- SidebarHeader: `data-part="header"` on a `<div>`.
- SidebarContent: `data-part="content"` on a `<div>`.
- SidebarFooter: `data-part="footer"` on a `<div>`.
- SidebarTrigger: `data-part="trigger"` on a `<button>`.
- SidebarItem: `data-part="item"` on a `<button>`; active `data-active`, tooltip `data-tooltip`.
- SidebarGroup: `data-part="group"` on a `<div>`.
- SidebarGroupLabel: `data-part="groupLabel"` on a `<div>`, inside its SidebarGroup.
- Attributes: `collapsed`.
- Events: `collapsed-change`.

```html
<wui-sidebar>
  <div data-part="header">
    <button data-part="trigger" type="button"></button>
  </div>
  <div data-part="content">
    <nav aria-label="Main">
      <button data-part="item" type="button" data-active>Dashboard</button>
      <button data-part="item" type="button">Projects</button>
      <button data-part="item" type="button">Settings</button>
      <wui-sidebar-sub-menu label="Reports">
        <div data-part="submenuContent">
          <button data-part="item" type="button">Monthly</button>
          <button data-part="item" type="button">Yearly</button>
        </div>
      </wui-sidebar-sub-menu>
    </nav>
  </div>
</wui-sidebar>
```

### `<wui-sidebar-sub-menu>` — SidebarSubMenu

`import { defineSidebarSubMenu } from "@weiui/elements/sidebar-submenu";` Class `WuiSidebarSubMenuElement`.

- The element is SidebarSubMenu's root (`div` in other runtimes).
- Written by the element as needed: `<span data-part="submenuIndicator" class="wui-sidebar__submenu-chevron">`.
- Attributes: `label`, `open`.
- Events: `open-change`.

### `<wui-skeleton>` — Skeleton

`import { defineSkeleton } from "@weiui/elements/skeleton";` Class `WuiSkeletonElement`.

- Skeleton renders no element of its own: the element holds its parts.
- Attributes: `variant`, `visible`, `width`, `height`, `count`.

```html
<wui-skeleton variant="text" count="3"></wui-skeleton>
```

### `<wui-slider>` — Slider

`import { defineSlider } from "@weiui/elements/slider";` Class `WuiSliderElement`. A form control (`ElementInternals`): its value is submitted under `name`.

- The element is Slider's root (`div` in other runtimes).
- SliderMark: `data-part="mark"` on a `<div>`; value `data-value`.
- Written by the element as needed: `<div data-part="line" class="wui-slider__line">`, `<div data-part="buffered" class="wui-slider__buffered">`, `<div data-part="range" class="wui-slider__played">`, `<div data-part="range" class="wui-slider__fill">`, `<div data-part="thumb" class="wui-slider__grip">`, `<div data-part="handle" class="wui-slider__handle">`, `<div data-part="thumb" class="wui-slider__thumb">`, `<span data-part="tooltip" class="wui-slider__tooltip">`, `<span class="wui-slider__clock">`, `<span class="wui-slider__duration">`, `<input data-part="hiddenInput">`.
- Attributes: `min`, `max`, `step`, `origin`, `disabled`, `read-only`, `orientation`, `variant`, `buffered`, `rate`, `track-key`, `line-width`, `handle-size`, `label`, `show-tooltip`, `name`, `form`, `handle`, `value`.
- Events: `value-change`, `valueCommit`.

```html
<wui-slider label="Volume" value="40" name="volume"></wui-slider>
```

### `<wui-sparkline>` — Sparkline

`import { defineSparkline } from "@weiui/elements/sparkline";` Class `WuiSparklineElement`.

- The element is Sparkline's root (`div` in other runtimes).
- Written by the element as needed: `<div data-part="plot" class="wui-sparkline__plot">`, `<div data-part="lowest" class="wui-sparkline__lowest">`, `<div data-part="mark" class="wui-sparkline__mark">`, `<div data-part="readout" class="wui-sparkline__readout">`, `<span>`, `<div data-part="target" class="wui-sparkline__target">`, `<span class="wui-sparkline__target-label">`.
- Attributes: `values`, `labels`, `shape`, `interactive`, `target`, `target-step`, `target-snap`, `target-label`, `floor`, `bare`, `label`, `height`, `color`, `mark-lowest`, `filled`.
- Events: `targetChange`.

```html
<wui-sparkline id="price" values="12 11 13 9 10" label="Price"></wui-sparkline>
```

### `<wui-speed-dial>` — SpeedDial

`import { defineSpeedDial } from "@weiui/elements/speed-dial";` Class `WuiSpeedDialElement`.

- The element is SpeedDial's root (`div` in other runtimes).
- SpeedDialMenu: `data-part="menu"` on a `<div>`.
- SpeedDialAction: `data-part="action"` on a `<span>`; label `data-label`.
- Attributes: `label`, `direction`, `trigger`, `close-delay`, `open`.
- Events: `open-change`, `interact-outside`.

```html
<wui-speed-dial label="Quick actions" trigger="click">
  <div data-part="menu">
    <span>
      <button data-part="action" type="button" data-label="Share">S</button>
    </span>
    <span>
      <button data-part="action" type="button" data-label="Print">P</button>
    </span>
    <span>
      <button data-part="action" type="button" data-label="Download">D</button>
    </span>
  </div>
</wui-speed-dial>
```

### `<wui-spinner>` — Spinner

`import { defineSpinner } from "@weiui/elements/spinner";` Class `WuiSpinnerElement`.

- The element is Spinner's root (`div` in other runtimes).
- Written by the element as needed: `<span class="wui-sr-only">`.
- Attributes: `size`, `label`, `color`.

```html
<wui-spinner></wui-spinner>
```

### `<wui-splitter>` — Splitter

`import { defineSplitter } from "@weiui/elements/splitter";` Class `WuiSplitterElement`.

- The element is Splitter's root (`div` in other runtimes).
- SplitterPanel: `data-part="panel"` on a `<div>`; minSize `data-min-size`, maxSize `data-max-size`, defaultSize `data-default-size`, collapsible `data-collapsible`, collapsedSize `data-collapsed-size`, label `data-label`.
- Written by the element as needed: `<div class="wui-splitter__handle-dot">`.
- Attributes: `orientation`, `sizes`.
- Events: `sizes-change`.

```html
<wui-splitter>
  <div data-part="panel" data-default-size="30" data-min-size="20" data-max-size="60" data-collapsible>Navigation pane</div>
  <div data-part="panel" data-min-size="10" data-max-size="90">Content pane</div>
</wui-splitter>
```

### `<wui-stack-item>` — StackItem

`import { defineStackItem } from "@weiui/elements/stack-item";` Class `WuiStackItemElement`.

- The element is StackItem's root (`div` in other runtimes).
- Attributes: `grow`, `shrink`, `basis`, `align-self`.

```html
<wui-stack direction="row" gap="4" align-items="center">
  <wui-stack-item grow="1">Takes the free space</wui-stack-item>
  <wui-stack-item basis="24" shrink="0">Stays 96px wide</wui-stack-item>
</wui-stack>
```

### `<wui-step>` — Step

`import { defineStep } from "@weiui/elements/stepper";` Class `WuiStepElement`.

- The element is Step's root (`div` in other runtimes).
- Step: `data-part="step"` on a `<div>`; index `data-index`, label `data-label`, description `data-description`, error `data-error`.
- StepSeparator: `data-part="separator"` on a `<div>`; index `data-index`.
- Attributes: `orientation`, `active-step`.
- Events: `active-step-change`.

```html
<wui-step active-step="1">
  <div data-part="step" data-label="Account"></div>
  <div data-part="step" data-label="Shipping"></div>
  <div data-part="step" data-label="Payment"></div>
</wui-step>
```

### `<wui-switch>` — Switch

`import { defineSwitch } from "@weiui/elements/switch";` Class `WuiSwitchElement`.

- The element is Switch's root (`div` in other runtimes).
- Attributes: `disabled`, `invalid`, `label`, `wrap`, `size`, `checked`.
- Events: `checked-change`.

```html
<wui-switch>
  <input type="checkbox" name="wifi">
  <label>Wi-Fi</label>
</wui-switch>
<wui-switch>
  <input type="checkbox" name="airplane" disabled>
  <label>Airplane mode</label>
</wui-switch>
```

### `<wui-tabs>` — Tabs

`import { defineTabs } from "@weiui/elements/tabs";` Class `WuiTabsElement`.

- The element is Tabs's root (`div` in other runtimes).
- TabsList: `data-part="list"` on a `<div>`; overflow `data-overflow`.
- TabsTrigger: `data-part="trigger"` on a `<button>`; padding `data-padding`, value `data-value`, disabled `data-disabled`.
- TabsContent: `data-part="content"` on a `<div>`; padding `data-padding`, value `data-value`.
- Attributes: `orientation`, `loop`, `activation-mode`, `detached`, `variant`, `value`.
- Events: `value-change`.

```html
<wui-tabs value="profile">
  <div data-part="list" aria-label="Account">
    <button data-part="trigger" type="button" data-value="profile">Profile</button>
    <button data-part="trigger" type="button" data-value="password">Password</button>
    <button data-part="trigger" type="button" data-value="billing" data-disabled>Billing</button>
    <button data-part="trigger" type="button" data-value="notifications">Notifications</button>
  </div>
  <div data-part="content" data-value="profile">Profile panel</div>
  <div data-part="content" data-value="password">Password panel</div>
  <div data-part="content" data-value="billing">Billing panel</div>
  <div data-part="content" data-value="notifications">Notifications panel</div>
</wui-tabs>
```

### `<wui-textarea>` — Textarea

`import { defineTextarea } from "@weiui/elements/textarea";` Class `WuiTextareaElement`.

- The element is Textarea's root (`div` in other runtimes).
- Written by the element as needed: `<span data-part="count" class="wui-textarea__count">`.
- Attributes: `max-length`, `autosize`, `min-rows`, `max-rows`, `invalid`, `disabled`, `show-count`, `size`, `variant`, `value`.
- Events: `value-change`, `enter`, `escape`.

```html
<label for="comment">Comment</label>
<wui-textarea show-count>
  <textarea id="comment" name="comment" maxlength="140"></textarea>
</wui-textarea>
```

### `<wui-time-picker>` — TimePicker

`import { defineTimePicker } from "@weiui/elements/time-picker";` Class `WuiTimePickerElement`. A form control (`ElementInternals`): its value is submitted under `name`.

- The element is TimePicker's root (`div` in other runtimes).
- TimePickerContent: `data-part="content"` on a `<div>`.
- Written by the element as needed: `<input data-part="input" class="wui-time-picker__input">`, `<button data-part="clear" class="wui-time-picker__button">`, `<button data-part="trigger" class="wui-time-picker__button">`, `<input data-part="hiddenInput">`, `<div data-part="list" class="wui-time-picker__list">`.
- Attributes: `min`, `max`, `step`, `clearable`, `disabled`, `read-only`, `placeholder`, `label`, `required`, `name`, `form`, `locale`, `value`.
- Events: `value-change`.

```html
<wui-time-picker id="start" label="Starts at" name="start" clearable value="14:30"></wui-time-picker>
```

### `<wui-timeline>` — Timeline

`import { defineTimeline } from "@weiui/elements/timeline";` Class `WuiTimelineElement`.

- The element is Timeline's root (`ol` in other runtimes).
- TimelineItem: `data-part="item"` on a `<li>`; title `data-title`, description `data-description`, time `data-time`, color `data-color`.
- Written by the element as needed: `<div class="wui-timeline-item__dot">`, `<div class="wui-timeline-item__line">`.
- Attributes: `mode`.

```html
<wui-timeline>
  <li data-part="item" data-title="Ordered" data-time="9:00"></li>
  <li data-part="item" data-title="Shipped" data-description="Left the warehouse."></li>
  <li data-part="item" data-title="Delivered"></li>
</wui-timeline>
```

### `<wui-toast>` — Toast

`import { defineToast } from "@weiui/elements/toast";` Class `WuiToastElement`.

- The element is Toast's root (`div` in other runtimes).
- Written by the element as needed: `<button data-part="action" class="wui-toast__action">`, `<button data-part="close" class="wui-toast__close">`.
- Attributes: `duration`, `variant`, `toast-title`, `description`, `action-label`, `index`, `total`, `expanded`.
- Events: `dismiss`, `action`.

```html
<wui-toast toast-title="Saved" description="Your changes are saved." variant="success" duration="0"></wui-toast>
```

### `<wui-toaster>` — Toaster

`import { defineToaster } from "@weiui/elements/toaster";` Class `WuiToasterElement`.

- The element is Toaster's root (`div` in other runtimes). Where the browser has a top layer it shows at the end of the page instead, or in the modal on top, in an element that takes the class, the style and the attributes written on it: what its toasts dispatch reaches `document`, not this element.
- Written by the element as needed: `<div data-part="announcer" class="wui-sr-only">`.
- Attributes: `position`.

```html
<wui-toaster></wui-toaster>
```

### `<wui-toggle-group>` — ToggleGroup

`import { defineToggleGroup } from "@weiui/elements/toggle-group";` Class `WuiToggleGroupElement`.

- The element is ToggleGroup's root (`div` in other runtimes).
- ToggleGroupItem: `data-part="item"` on a `<button>`; value `data-value`, disabled `data-disabled`.
- Attributes: `type`, `deselectable`, `disabled`, `orientation`, `label`, `name`, `form`, `required`, `variant`, `size`, `full-width`, `value`.
- Events: `value-change`.

```html
<wui-toggle-group type="single" label="Alignment" name="align" value="left">
  <button data-part="item" type="button" data-value="left">Left</button>
  <button data-part="item" type="button" data-value="center">Center</button>
  <button data-part="item" type="button" data-value="justify" data-disabled>Justify</button>
  <button data-part="item" type="button" data-value="right">Right</button>
</wui-toggle-group>
```

### `<wui-tooltip>` — Tooltip

`import { defineTooltip } from "@weiui/elements/tooltip";` Class `WuiTooltipElement`.

- Tooltip renders no element of its own: the element holds its parts.
- TooltipTrigger: `data-part="trigger"` on the consumer's own element.
- TooltipContent: `data-part="content"` on a `<span>`; to `data-to`, inline `data-inline`.
- TooltipArrow: `data-part="arrow"` on a `<span>`; size `data-size`.
- Attributes: `open-delay`, `close-delay`, `side`, `align`, `offset`, `open`.
- Events: `open-change`.

```html
<wui-tooltip>
  <button type="button" data-part="trigger">Save</button>
  <span data-part="content">Save changes</span>
</wui-tooltip>
```

### `<wui-tooltip-provider>` — TooltipProvider

`import { defineTooltipProvider } from "@weiui/elements/tooltip-provider";` Class `WuiTooltipProviderElement`.

- TooltipProvider renders no element of its own: the element holds its parts.
- Attributes: `open-delay`, `skip-delay-duration`.

```html
<wui-tooltip-provider open-delay="500">
  <wui-tooltip>
    <button type="button" data-part="trigger">Bold</button>
    <span data-part="content">Bold text</span>
  </wui-tooltip>
  <wui-tooltip>
    <button type="button" data-part="trigger">Italic</button>
    <span data-part="content">Italic text</span>
  </wui-tooltip>
</wui-tooltip-provider>
```

### `<wui-transfer>` — Transfer

`import { defineTransfer } from "@weiui/elements/transfer";` Class `WuiTransferElement`.

- The element is Transfer's root (`div` in other runtimes).
- Written by the element as needed: `<div data-part="source" class="wui-transfer__list">`, `<div class="wui-transfer__header">`, `<label class="wui-transfer__header-label">`, `<span>`, `<div class="wui-transfer__search-wrap">`, `<input data-part="search" class="wui-transfer__search">`, `<div data-part="list" class="wui-transfer__items">`, `<div data-part="controls" class="wui-transfer__actions">`, `<button data-part="moveTrigger" class="wui-transfer__move-btn">`, `<div data-part="target" class="wui-transfer__list">`.
- Attributes: `source-title`, `target-title`, `name`, `form`, `required`, `searchable`, `search-placeholder`, `target-values`.
- Events: `target-values-change`.

```html
<wui-transfer id="fruit" searchable target-values="elderberry"></wui-transfer>
<script type="module">
  document.getElementById("fruit").sourceItems = [{ value: "apple", label: "Apple" }, { value: "banana", label: "Banana" }, { value: "cherry", label: "Cherry", disabled: true }, { value: "durian", label: "Durian" }, { value: "elderberry", label: "Elderberry" }];
</script>
```

### `<wui-tree-view>` — TreeView

`import { defineTreeView } from "@weiui/elements/tree-view";` Class `WuiTreeViewElement`.

- The element is TreeView's root (`ul` in other runtimes).
- Attributes: `selection-mode`, `checkboxes`, `label`, `expanded`, `selected`, `selected-ids`.
- Events: `expanded-change`, `selected-change`, `selected-ids-change`.

```html
<wui-tree-view id="files" label="Files"></wui-tree-view>
<script type="module">
  document.getElementById("files").nodes = [{ id: "documents", label: "Documents", children: [{ id: "reports", label: "Reports", children: [{ id: "q1", label: "Q1" }, { id: "q2", label: "Q2" }] }, { id: "invoices", label: "Invoices" }] }, { id: "downloads", label: "Downloads", children: [{ id: "setup", label: "Setup" }] }, { id: "drafts", label: "Drafts", disabled: true }, { id: "music", label: "Music" }];
</script>
```

### `<wui-virtual-list>` — VirtualList

`import { defineVirtualList } from "@weiui/elements/virtual-list";` Class `WuiVirtualListElement`.

- The element is VirtualList's root (`div` in other runtimes).
- Attributes: `count`, `estimate-size`, `lanes`, `min-lane-width`, `max-lanes`, `gap`, `row-gap`, `overscan`, `label`.
- What an entry holds is its `content` property: a function of what the entry is.
- Methods: `scrollToKey`.
- Events: `reachEnd`, `reorder`.

```html
<wui-scroll-area label="Episodes" max-height="20rem">
  <div data-part="viewport">
    <div data-part="content">
      <wui-virtual-list id="episodes" count="1000" estimate-size="44"></wui-virtual-list>
    </div>
  </div>
</wui-scroll-area>
<script type="module">
  document.getElementById("episodes").content = ({index})=>{const episode=document.createElement("a");episode.href=`#${index+1}`;episode.textContent=`Episode ${index+1}`;return episode};
</script>
```

### Visual elements

These components have no behavior: each element writes its component's classes and attributes on itself and on its parts, from its attributes, and makes no node. They share none of the interactive elements' runtime. The classes written by hand on your own elements (`<div class="wui-card">`) style the same.

#### `<wui-app-bar>` — AppBar

`import { defineAppBar } from "@weiui/elements/app-bar";` Class `WuiAppBarElement`.

- The element is AppBar's root.
- AppBarBrand: `data-part="brand"` on a `<div>`.
- AppBarNav: `data-part="nav"` on a `<nav>`.
- AppBarLink: `data-part="link"` on a `<button>`; active `data-active`.
- AppBarActions: `data-part="actions"` on a `<div>`.
- Attributes: `padding`, `position`, `color`.

```html
<wui-app-bar>
  <div data-part="brand">Acme</div>
  <nav data-part="nav" aria-label="Main">
    <button data-part="link" data-active>Overview</button>
    <button data-part="link">Pricing</button>
    <button data-part="link">Blog</button>
  </nav>
</wui-app-bar>
```

#### `<wui-aspect-ratio>` — AspectRatio

`import { defineAspectRatio } from "@weiui/elements/aspect-ratio";` Class `WuiAspectRatioElement`.

- The element is AspectRatio's root.
- Attributes: `ratio`.

```html
<wui-aspect-ratio ratio="1.7777777777777777">Chart area</wui-aspect-ratio>
```

#### `<wui-badge>` — Badge

`import { defineBadge } from "@weiui/elements/badge";` Class `WuiBadgeElement`.

- The element is Badge's root.
- Attributes: `variant`, `color`, `size`.

```html
<wui-badge variant="soft">New</wui-badge>
```

#### `<wui-button-group>` — ButtonGroup

`import { defineButtonGroup } from "@weiui/elements/button-group";` Class `WuiButtonGroupElement`.

- The element is ButtonGroup's root.
- Attributes: `orientation`, `variant`, `size`.

```html
<wui-button-group aria-label="History">
  <wui-button>
    <button type="button">Undo</button>
  </wui-button>
  <wui-button>
    <button type="button" disabled>Redo</button>
  </wui-button>
  <wui-button>
    <button type="button">Repeat</button>
  </wui-button>
</wui-button-group>
```

#### `<wui-card>` — Card

`import { defineCard } from "@weiui/elements/card";` Class `WuiCardElement`.

- The element is Card's root.
- CardHeader: `data-part="header"` on a `<div>`.
- CardContent: `data-part="content"` on a `<div>`.
- CardFooter: `data-part="footer"` on a `<div>`.
- Its picture: `slot="picture"` on a child.
- Attributes: `tint`, `scheme`, `padding`, `flush`, `variant`.

```html
<wui-card variant="outlined">
  <div data-part="header">
    <h3>Plan</h3>
  </div>
  <div data-part="content">Everything in Free, plus priority support.</div>
  <div data-part="footer">
    <wui-button>
      <button type="button">Upgrade</button>
    </wui-button>
  </div>
</wui-card>
```

#### `<wui-container>` — Container

`import { defineContainer } from "@weiui/elements/container";` Class `WuiContainerElement`.

- The element is Container's root.
- Attributes: `padding`, `max-width`.

```html
<wui-container max-width="40rem">Content</wui-container>
```

#### `<wui-divider>` — Divider

`import { defineDivider } from "@weiui/elements/divider";` Class `WuiDividerElement`.

- The element is Divider's root.
- Attributes: `orientation`.

```html
<wui-divider></wui-divider>
```

#### `<wui-grid>` — Grid

`import { defineGrid } from "@weiui/elements/grid";` Class `WuiGridElement`.

- The element is Grid's root.
- Attributes: `columns`, `rows`, `template-columns`, `template-rows`, `template-areas`, `auto-flow`, `auto-columns`, `auto-rows`, `gap`, `row-gap`, `column-gap`, `padding-inline`, `padding-block`, `justify-items`, `align-items`, `justify-content`, `align-content`, `at`, `inline`.

```html
<wui-grid columns="2" gap="2">
  <wui-text>
    <p>Revenue</p>
  </wui-text>
  <wui-text>
    <p>Costs</p>
  </wui-text>
</wui-grid>
```

#### `<wui-grid-item>` — GridItem

`import { defineGridItem } from "@weiui/elements/grid-item";` Class `WuiGridItemElement`.

- The element is GridItem's root.
- Attributes: `column`, `row`, `column-span`, `row-span`, `area`, `justify-self`, `align-self`, `at`.

```html
<wui-grid columns="3" gap="4">
  <wui-grid-item column="1 / -1">Spans every column</wui-grid-item>
  <wui-grid-item column-span="2">Spans two columns</wui-grid-item>
  <wui-grid-item justify-self="end">At the end of its column</wui-grid-item>
</wui-grid>
```

#### `<wui-heading>` — Heading

`import { defineHeading } from "@weiui/elements/heading";` Class `WuiHeadingElement`.

- The element holds Heading's own `<h1>`, `<h2>`, `<h3>`, `<h4>`, `<h5>`, `<h6>`, which the consumer writes inside it.
- Attributes: `level`, `size`, `at`, `lines`, `wrap`, `align`.

```html
<wui-heading>
  <h2>Dashboard</h2>
</wui-heading>
```

#### `<wui-icon-tile>` — IconTile

`import { defineIconTile } from "@weiui/elements/icon-tile";` Class `WuiIconTileElement`.

- The element is IconTile's root.
- Attributes: `color`, `size`, `shape`, `variant`.

```html
<wui-icon-tile color="#0a7d5a">Aa</wui-icon-tile>
```

#### `<wui-spacer>` — Spacer

`import { defineSpacer } from "@weiui/elements/spacer";` Class `WuiSpacerElement`.

- The element is Spacer's root.

```html
<wui-spacer></wui-spacer>
```

#### `<wui-stack>` — Stack

`import { defineStack } from "@weiui/elements/stack";` Class `WuiStackElement`.

- The element is Stack's root.
- Attributes: `direction`, `wrap`, `gap`, `row-gap`, `column-gap`, `padding-inline`, `padding-block`, `justify-content`, `align-items`, `align-content`, `at`, `inline`, `tone`.

```html
<wui-stack direction="row">
  <wui-text>
    <p>Left</p>
  </wui-text>
  <wui-spacer></wui-spacer>
  <button type="button">Right</button>
</wui-stack>
```

#### `<wui-text>` — Text

`import { defineText } from "@weiui/elements/text";` Class `WuiTextElement`.

- The element holds Text's own `<p>`, `<span>`, `<div>`, which the consumer writes inside it.
- Attributes: `size`, `color`, `weight`, `leading`, `numeric`, `strike`, `padding`, `lines`, `wrap`, `align`, `text-focus`, `as`.

```html
<wui-text size="sm" color="muted">
  <p>Version 2.0 is out.</p>
</wui-text>
```

#### `<wui-visually-hidden>` — VisuallyHidden

`import { defineVisuallyHidden } from "@weiui/elements/visually-hidden";` Class `WuiVisuallyHiddenElement`.

- The element is VisuallyHidden's root.

```html
<wui-visually-hidden>(opens the documentation)</wui-visually-hidden>
```

### Runtime primitives

#### `<wui-portal>` — Portal

`import { definePortal } from "@weiui/elements/portal";` Class `WuiPortalElement`.

- While it is in the page, the element moves the nodes written in it to the end of its target, and those written in it later; `disabled`, or out of the page, it takes back the ones still there. It makes no node of its own.
- Before it is defined, and with no JavaScript, its content is where it is written.
- Attributes: `to`, `disabled`.
- Properties: `container` (The target element, over `to`).

```html
<wui-portal>
  <p>In body</p>
</wui-portal>
```

<!-- /generated -->
