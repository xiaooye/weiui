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

A component is an element when it has behavior a page cannot write in HTML: a controller, a page
behavior, a listener, an effect. A component that is only classes and attributes (a badge, a card,
a stack) has no element: you write it as HTML with its classes, listed at the end of the reference.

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
  page cannot stand in every entry. Style each through its classes and `data-*` attributes.
- **A slot given as nothing.** Where other runtimes take a slot given as `null` (an alert's icon),
  write an empty element for it, `<span slot="icon"></span>`: what holds the slot is left out.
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
- Attributes: `confirmation-title`, `description`, `destructive`, `status`, `streaming`, `approve-label`, `deny-label`, `edit-label`, `presentation`, `focus-on-appear`, `initial-focus`, `announce`.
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
- Attributes: `label`, `labelled-by`, `count`, `total`, `more-history`, `loading-history`, `history-threshold`, `stick-threshold`, `announce`.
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
- Events: `value-change`, `stop`.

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

### `<wui-auto-complete>` — AutoComplete

`import { defineAutoComplete } from "@weiui/elements/autocomplete";` Class `WuiAutoCompleteElement`. A form control (`ElementInternals`): its value is submitted under `name`.

- The element is AutoComplete's root (`div` in other runtimes).
- AutoCompleteList: `data-part="list"` on a `<div>`.
- Written by the element as needed: `<button data-part="clearTrigger" class="wui-autocomplete__clear">`, `<input data-part="hiddenInput">`.
- Attributes: `open-on-focus`, `auto-highlight`, `allow-custom-value`, `disabled`, `loading`, `loop`, `empty-text`, `name`, `required`, `form`, `label`, `placeholder`, `clearable`, `input-value`, `value`, `open`.
- Events: `input-value-change`, `value-change`, `open-change`.

```html
<wui-auto-complete id="fruit" label="Fruit" name="fruit" clearable></wui-auto-complete>
<script type="module">
  document.getElementById("fruit").options = [{ value: "apple", label: "Apple" }, { value: "banana", label: "Banana" }, { value: "blueberry", label: "Blueberry" }, { value: "cherry", label: "Cherry" }, { value: "durian", label: "Durian" }];
</script>
```

### `<wui-avatar>` — Avatar

`import { defineAvatar } from "@weiui/elements/avatar";` Class `WuiAvatarElement`.

- The element is Avatar's root (`span` in other runtimes).
- AvatarImage: `data-part="image"` on a `<img>`.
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
- BreadcrumbItem: `data-part="item"` on a `<li>`; active `data-active`.
- BreadcrumbSeparator: `data-part="separator"` on a `<span>`.
- BreadcrumbEllipsis: `data-part="ellipsis"` on a `<li>`.
- Written by the element as needed: `<span>`.
- Attributes: `max-items`.

```html
<wui-breadcrumb>
  <ol>
    <li data-part="item">
      <a class="wui-link" href="#home">Home</a>
    </li>
    <span data-part="separator"></span>
    <li data-part="item">
      <a class="wui-link" href="#products">Products</a>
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
- Attributes: `size`, `disabled`, `loading`, `icon-only`, `variant`, `color`, `full-width`.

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
- Attributes: `mode`, `min`, `max`, `disabled`, `first-day-of-week`, `label`, `month-choice`, `auto-focus`, `locale`, `value`.
- Events: `value-change`.

```html
<wui-calendar id="delivery" label="Delivery date" value="2025-03-14"></wui-calendar>
<script type="module">
  document.getElementById("delivery").isDateDisabled = date=>date.getTime()===march(19).getTime();
</script>
```

### `<wui-checkbox>` — Checkbox

`import { defineCheckbox } from "@weiui/elements/checkbox";` Class `WuiCheckboxElement`.

- The element is Checkbox's root (`div` in other runtimes).
- Written by the element as needed: `<p data-part="error" class="wui-checkbox__error">`.
- Attributes: `indeterminate`, `disabled`, `label`, `invalid`, `description`, `error`, `size`, `color`, `checked`.
- Events: `checked-change`.

```html
<wui-checkbox>
  <input type="checkbox" name="terms">
  <label>Accept terms</label>
</wui-checkbox>
<wui-checkbox default-indeterminate>
  <input type="checkbox" name="all">
  <label>Select all</label>
</wui-checkbox>
<wui-checkbox>
  <input type="checkbox" name="news" disabled>
  <label>Subscribe</label>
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
- Events: `input-value-change`, `value-change`, `open-change`.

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
- Written by the element as needed: `<div class="wui-command__input-wrapper">`, `<span class="wui-command__icon">`, `<input data-part="input" class="wui-command__input">`, `<div data-part="list" class="wui-command__list">`, `<div class="wui-command-palette__loading">`, `<span>`, `<span class="wui-command-palette__loading-label">`.
- Attributes: `loading`, `label`, `placeholder`, `empty-text`, `loading-label`, `to`, `inline`, `open`.
- Events: `open-change`.

```html
<wui-command-palette id="commands" label="Commands">
  <dialog></dialog>
</wui-command-palette>
<script type="module">
  document.getElementById("commands").items = [{ id: "new", label: "New file", group: "File" }, { id: "open", label: "Open file", group: "File" }, { id: "save", label: "Save", group: "File", shortcut: "mod+s" }, { id: "copy", label: "Copy", group: "Edit" }, { id: "paste", label: "Paste", group: "Edit", disabled: true }, { id: "find", label: "Find", group: "Edit" }];
</script>
```

### `<wui-date-picker>` — DatePicker

`import { defineDatePicker } from "@weiui/elements/date-picker";` Class `WuiDatePickerElement`. A form control (`ElementInternals`): its value is submitted under `name`.

- The element is DatePicker's root (`div` in other runtimes).
- DatePickerContent: `data-part="content"` on a `<div>`.
- Written by the element as needed: `<input data-part="input" class="wui-date-picker__input">`, `<button data-part="clear" class="wui-date-picker__clear">`, `<div class="wui-date-picker__trigger-row">`, `<span class="wui-date-picker__placeholder">`, `<input data-part="hiddenInput">`, `<div data-part="presets" class="wui-date-picker__presets">`.
- Attributes: `mode`, `disabled`, `label`, `clearable`, `min`, `max`, `variant`, `placeholder`, `first-day-of-week`, `month-choice`, `name`, `form`, `locale`, `value`.
- Events: `value-change`.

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
- DialogContent: `data-part="content"` on a `<dialog>`; size `data-size`, to `data-to`, inline `data-inline`.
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
- DrawerContent: `data-part="content"` on a `<dialog>`; to `data-to`, inline `data-inline`.
- DrawerHeader: `data-part="header"` on a `<div>`.
- DrawerFooter: `data-part="footer"` on a `<div>`.
- DrawerClose: `data-part="close"` on a `<button>`.
- Attributes: `side`, `open`.
- Events: `open-change`, `interact-outside`, `escape-key-down`.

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

### `<wui-field>` — Field

`import { defineField } from "@weiui/elements/field";` Class `WuiFieldElement`.

- The element is Field's root (`div` in other runtimes).
- FieldLabel: `data-part="label"` on a `<label>`.
- FieldDescription: `data-part="description"` on a `<p>`.
- FieldControl: `data-part="control"` on a `<div>`.
- Written by the element as needed: `<p data-part="error" class="wui-field__error">`, `<p data-part="success" class="wui-field__success">`, `<p data-part="validating" class="wui-field__validating">`, `<span data-part="required" class="wui-label__required">`, `<[object Object] data-part="control">`.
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
- Attributes: `accept`, `multiple`, `max-size`, `max-files`, `disabled`, `label`, `thumbnails`, `hint`, `name`, `form`, `required`, `files`.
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

### `<wui-input>` — Input

`import { defineInput } from "@weiui/elements/input";` Class `WuiInputElement`.

- The element is Input's root (`div` in other runtimes).
- Written by the element as needed: `<span data-part="count" class="wui-input-group__count">`, `<button data-part="clear" class="wui-input-group__clear">`, `<button data-part="reveal" class="wui-input-group__reveal">`.
- Attributes: `type`, `purpose`, `max-length`, `clearable`, `show-count`, `revealable`, `invalid`, `disabled`, `read-only`, `size`, `value`.
- Events: `value-change`.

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

### `<wui-menu>` — Menu

`import { defineMenu } from "@weiui/elements/menu";` Class `WuiMenuElement`.

- Menu renders no element of its own: the element holds its parts.
- MenuTrigger: `data-part="trigger"` on a `<button>`.
- MenuContent: `data-part="content"` on a `<div>`; to `data-to`, inline `data-inline`.
- MenuItem: `data-part="item"` on a `<div>`; disabled `data-disabled`, shortcut `data-shortcut`.
- MenuCheckboxItem: `data-part="checkbox-item"` on a `<div>`; disabled `data-disabled`, shortcut `data-shortcut`, defaultChecked `data-default-checked`; starts checked with `data-checked`.
- MenuRadioItem: `data-part="radio-item"` on a `<div>`; disabled `data-disabled`, shortcut `data-shortcut`, value `data-value`, checked `data-checked`.
- MenuGroup: `data-part="group"` on a `<div>`.
- MenuLabel: `data-part="label"` on a `<div>`, inside its MenuGroup.
- MenuSeparator: `data-part="separator"` on a `<div>`.
- Written by the element as needed: `<span class="wui-menu__shortcut">`, `<span>`, `<span class="wui-sr-only">`, `<span data-part="itemIndicator" class="wui-menu__indicator">`.
- Attributes: `side`, `align`, `offset`, `open`.
- Events: `open-change`, `select`, `checked-change`.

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
- Events: `value-change`.

```html
<wui-multi-select id="toppings" label="Toppings" name="toppings" value="cheese"></wui-multi-select>
<script type="module">
  document.getElementById("toppings").options = [{ value: "cheese", label: "Cheese" }, { value: "mushrooms", label: "Mushrooms" }, { value: "olives", label: "Olives", disabled: true }, { value: "peppers", label: "Peppers" }, { value: "pineapple", label: "Pineapple" }];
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

### `<wui-radio-group>` — RadioGroup

`import { defineRadioGroup } from "@weiui/elements/radio-group";` Class `WuiRadioGroupElement`.

- The element is RadioGroup's root (`div` in other runtimes).
- RadioGroupItem: `data-part="item"` on a `<div>`; value `data-value`, label `data-label`, description `data-description`, disabled `data-disabled`.
- Attributes: `name`, `orientation`, `disabled`, `required`, `invalid`, `size`, `value`.
- Events: `value-change`.

```html
<wui-radio-group aria-label="Delivery" name="delivery" value="standard">
  <div data-part="item">
    <input type="radio" value="standard">
    <label>Standard</label>
  </div>
  <div data-part="item">
    <input type="radio" value="express">
    <label>Express</label>
    <p data-part="description">Arrives tomorrow.</p>
  </div>
  <div data-part="item">
    <input type="radio" value="pickup" disabled>
    <label>Pickup</label>
  </div>
  <div data-part="item">
    <input type="radio" value="overnight">
    <label>Overnight</label>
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

### `<wui-select>` — Select

`import { defineSelect } from "@weiui/elements/select";` Class `WuiSelectElement`. A form control (`ElementInternals`): its value is submitted under `name`.

- The element is Select's root (`div` in other runtimes).
- SelectTrigger: `data-part="trigger"` on a `<button>`.
- SelectValue: `data-part="value"` on a `<span>`; placeholder `data-placeholder`.
- SelectContent: `data-part="content"` on a `<div>`.
- SelectItem: `data-part="item"` on a `<div>`; value `data-value`, disabled `data-disabled`.
- Written by the element as needed: `<input data-part="hiddenInput">`.
- Attributes: `loop`, `name`, `required`, `form`, `disabled`, `value`, `open`.
- Events: `value-change`, `open-change`.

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

### `<wui-sidebar>` — Sidebar

`import { defineSidebar } from "@weiui/elements/sidebar";` Class `WuiSidebarElement`.

- The element is Sidebar's root (`aside` in other runtimes).
- SidebarHeader: `data-part="header"` on a `<div>`.
- SidebarContent: `data-part="content"` on a `<div>`.
- SidebarFooter: `data-part="footer"` on a `<div>`.
- SidebarTrigger: `data-part="trigger"` on a `<button>`.
- SidebarItem: `data-part="item"` on a `<button>`; active `data-active`, tooltip `data-tooltip`.
- SidebarGroup: `data-part="group"` on a `<div>`.
- SidebarGroupLabel: `data-part="group-label"` on a `<div>`.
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

### `<wui-slider>` — Slider

`import { defineSlider } from "@weiui/elements/slider";` Class `WuiSliderElement`. A form control (`ElementInternals`): its value is submitted under `name`.

- The element is Slider's root (`div` in other runtimes).
- SliderMark: `data-part="mark"` on a `<div>`; value `data-value`.
- Written by the element as needed: `<div data-part="range" class="wui-slider__fill">`, `<div data-part="thumb" class="wui-slider__thumb">`, `<span data-part="tooltip" class="wui-slider__tooltip">`, `<input data-part="hiddenInput">`.
- Attributes: `min`, `max`, `step`, `disabled`, `orientation`, `label`, `show-tooltip`, `name`, `form`, `value`.
- Events: `value-change`.

```html
<wui-slider label="Volume" value="40" name="volume"></wui-slider>
```

### `<wui-speed-dial>` — SpeedDial

`import { defineSpeedDial } from "@weiui/elements/speed-dial";` Class `WuiSpeedDialElement`.

- The element is SpeedDial's root (`div` in other runtimes).
- SpeedDialMenu: `data-part="menu"` on a `<div>`.
- SpeedDialAction: `data-part="action"` on a `<span>`; label `data-label`.
- Attributes: `label`, `direction`, `trigger`, `close-delay`, `open`.
- Events: `open-change`.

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
- Attributes: `disabled`, `invalid`, `label`, `size`, `checked`.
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
- TabsList: `data-part="list"` on a `<div>`.
- TabsTrigger: `data-part="trigger"` on a `<button>`; value `data-value`, disabled `data-disabled`.
- TabsContent: `data-part="content"` on a `<div>`; value `data-value`.
- Attributes: `orientation`, `loop`, `activation-mode`, `value`.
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
- Attributes: `max-length`, `autosize`, `min-rows`, `max-rows`, `invalid`, `disabled`, `show-count`, `size`, `value`.
- Events: `value-change`.

```html
<label for="comment">Comment</label>
<wui-textarea show-count>
  <textarea id="comment" name="comment" maxlength="140"></textarea>
</wui-textarea>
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

- The element is Toaster's root (`div` in other runtimes).
- Written by the element as needed: `<div data-part="announcer" class="wui-sr-only">`.
- Attributes: `position`.

```html
<wui-toaster></wui-toaster>
```

### `<wui-toggle-group>` — ToggleGroup

`import { defineToggleGroup } from "@weiui/elements/toggle-group";` Class `WuiToggleGroupElement`.

- The element is ToggleGroup's root (`div` in other runtimes).
- ToggleGroupItem: `data-part="item"` on a `<button>`; value `data-value`, disabled `data-disabled`.
- Attributes: `type`, `disabled`, `orientation`, `label`, `name`, `form`, `required`, `size`, `value`.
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
- TooltipTrigger: `data-part="trigger"` on a `<[object Object]>`.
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

### Written as HTML: no element

These components have no behavior a page cannot write: each is an element of yours with WeiUI's classes, and `data-*` for what its variants say.

#### AspectRatio

- AspectRatio: `<div>` with `wui-aspect-ratio`; inline style `aspect-ratio`.

#### Code

- Code: `<code>` with `wui-code`.
- Code: `<pre>` with `wui-code-block`.

#### Container

- Container: `<div>` with `wui-container`; inline style `max-inline-size`.

#### Divider

- Divider: `<hr>` with `wui-divider`, `wui-divider--vertical` (when Divider says so).

#### EmptyState

- EmptyState: `<div>` with `wui-empty-state`, `wui-empty-state--{size}` (when EmptyState says so), `wui-empty-state--horizontal` (when EmptyState says so).

#### Grid

- Grid: `<div>` with `wui-grid`; inline style `grid-template-columns`, `gap`.

#### Heading

- Heading: `<h{level}>` with `wui-heading`, `wui-heading--{level}`.

#### Kbd

- Kbd: `<kbd>` with `wui-kbd`.

#### Label

- Label: `<label>` with `wui-label`, `wui-label--{size}` (when Label says so), `wui-label--disabled` (when Label says so).

#### ProgressBar

- ProgressBar: `<div>` with `wui-progress`, `wui-progress--{size}` (when ProgressBar says so), `wui-progress--{color}` (when ProgressBar says so), `wui-progress--indeterminate` (when ProgressBar says so), `wui-progress--with-label` (when ProgressBar says so).

#### Skeleton

- Skeleton: `<div>` with `wui-skeleton`, `wui-skeleton--text` (when Skeleton says so), `wui-skeleton--circle` (when Skeleton says so); inline style `inline-size`, `block-size`.

#### Spacer

- Spacer: `<div>` with `wui-spacer`.

#### Spinner

- Spinner: `<div>` with `wui-spinner`, `wui-spinner--{color}` (when Spinner says so); inline style `width`, `height`.

#### Text

- Text: `<{as}>` with `wui-text`, `wui-text--{size}`, `wui-text--weight-{weight}`, `wui-text--{color}` (when Text says so).

#### Timeline

- Timeline: `<ol>` with `wui-timeline`.
- TimelineItem: `<li>` with `wui-timeline-item`.

#### VisuallyHidden

- VisuallyHidden: `<span>` with `wui-sr-only`.

#### Badge

- Badge: `<span>` with `wui-badge`; variant: `solid` → `wui-badge--solid`, `soft` → `wui-badge--soft`, `outline` → `wui-badge--outline`; color: `primary` (no class), `destructive` → `wui-badge--destructive`, `success` → `wui-badge--success`, `warning` → `wui-badge--warning`; size: `sm` → `wui-badge--sm`, `md` (no class), `lg` → `wui-badge--lg`; `data-variant`, `data-size`.

#### AppBar

- AppBar: `<header>` with `wui-app-bar`.
- AppBarBrand: `<div>` with `wui-app-bar__brand`.
- AppBarNav: `<nav>` with `wui-app-bar__nav`.
- AppBarLink: `<button>` with `wui-app-bar__link`.
- AppBarActions: `<div>` with `wui-app-bar__actions`.

#### Link

- Link: `<a>` with `wui-link`.

#### ButtonGroup

- ButtonGroup: `<div>` with `wui-button-group`, `wui-button-group--vertical` (when ButtonGroup says so), `wui-button-group--spaced` (when ButtonGroup says so).

#### Card

- Card: `<div>` with `wui-card`; variant: `elevated` (no class), `outlined` → `wui-card--outlined`, `filled` → `wui-card--filled`; `data-variant`.
- CardHeader: `<div>` with `wui-card__header`.
- CardContent: `<div>` with `wui-card__content`.
- CardFooter: `<div>` with `wui-card__footer`.

#### SearchInput

#### Stack

- Stack: `<div>` with `wui-stack`; direction: `column` (no class), `row` → `wui-stack--row`; wrap: `true` → `wui-stack--wrap`, `false` (no class); inline style `gap`.

<!-- /generated -->
