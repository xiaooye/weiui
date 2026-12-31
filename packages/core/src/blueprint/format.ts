/*
 * The blueprint format: how one component is built from its Core controller, said once, for every
 * runtime. A blueprint names the public parts a consumer writes (`Accordion`, `AccordionItem`, …)
 * and, for each, the element it renders, the controller method that gives that element its props
 * and with which arguments, its classes, what it renders inside, and which page behaviors it needs
 * (a top layer, focus moves, presses outside). Runtimes generate their components from it:
 * `docs/design/blueprints.md`.
 *
 * What the specification (`../spec`) already knows is never written here: option types, defaults
 * and descriptions, part parents, which methods exist. A blueprint only refers to them, by name,
 * and the validator (`plan.ts`) checks every name against the specification.
 *
 * Values are written with the helpers at the end of this file (`prop("value")`, `call("isOpen")`):
 * plain data, readable, and the same for every runtime. Each runtime's generator says how it reads
 * `prop("value")` in its own language.
 */

/* ── Expressions ─────────────────────────────────────────────────────────────────────────────── */

/** A literal: text, a number, a flag, `null`, or an object of expressions (`{ label: prop("x") }`). */
export type Literal = string | number | boolean | null | { readonly [key: string]: Expr };

/** A value a part reads as it renders. Built with the helpers below, never by hand. */
export type Expr = Literal | Ref;

/** A reference: everything that is not a literal carries `$`, its kind. */
export type Ref =
  /** This part's own prop (on the root: the root's). */
  | { readonly $: "prop"; readonly name: string }
  /** A prop of the root, read by one of its parts. */
  | { readonly $: "rootProp"; readonly name: string }
  /**
   * What the nearest enclosing part that `provides` it gives (`AccordionItem`'s `value`). With
   * `optional` (added 2026-12-17): nothing where no part around it gives it (a menu's label outside
   * a group); the provider is then any part of the blueprint that provides it.
   */
  | { readonly $: "item"; readonly name: string; readonly optional?: true }
  /** A model's current value: the owner's while it holds one, the component's own otherwise. */
  | { readonly $: "model"; readonly name: string }
  /** A field of the controller's state. */
  | { readonly $: "state"; readonly name: string }
  /** A controller method, called. */
  | { readonly $: "call"; readonly method: string; readonly args: readonly Expr[] }
  /** A controller method, as a function to hand on (a slot's `close`, a dismissal). */
  | { readonly $: "method"; readonly name: string }
  /** `key` of `of`; nothing when `of` is nothing. */
  | { readonly $: "get"; readonly of: Expr; readonly key: string }
  | { readonly $: "not"; readonly of: Expr }
  | { readonly $: "and"; readonly of: readonly Expr[] }
  /** The first that is truthy (`||`). */
  | { readonly $: "or"; readonly of: readonly Expr[] }
  /** The first that is not nothing (`??`). */
  | { readonly $: "fallback"; readonly of: readonly Expr[] }
  | { readonly $: "eq"; readonly a: Expr; readonly b: Expr }
  /** Whether `of` is something (not `undefined`). */
  | { readonly $: "defined"; readonly of: Expr }
  /** Whether the list `of` is empty. */
  | { readonly $: "empty"; readonly of: Expr }
  | { readonly $: "ifElse"; readonly test: Expr; readonly yes: Expr; readonly no: Expr }
  /** Text joined from its pieces; nothing when any piece is nothing. */
  | { readonly $: "concat"; readonly of: readonly Expr[] }
  /** Nothing: `undefined`. */
  | { readonly $: "none" }
  /**
   * Whether the consumer gave content for the slot `name`. With `cleared` (added 2026-12-17):
   * whether the consumer gave it as nothing on purpose (React's `null`), which takes away what
   * holds it (an alert's icon); `false` in a runtime whose slots cannot say so.
   */
  | { readonly $: "slotted"; readonly name: string; readonly cleared?: true }
  /**
   * An attribute the consumer wrote on the part, handed to Core instead of the element: it is
   * not forwarded as written (`aria-describedby` that Core extends).
   */
  | { readonly $: "attr"; readonly name: string }
  /**
   * An attribute the consumer wrote on the root, read by another part (added 2026-12-19): a name
   * written on the component that belongs to the part with the role (a select's trigger). The
   * root's element does not carry it.
   */
  | { readonly $: "rootAttr"; readonly name: string }
  /** A rendered element: one a part shares with `ref`, or `"self"`, the part's own. */
  | { readonly $: "element"; readonly name: string }
  /** Core's `labelOf`: how an element is named, for content named as it is. */
  | { readonly $: "labelOf"; readonly of: Expr }
  /** The part's position among the items its collecting part numbers (`collect.by: "index"`). */
  | { readonly $: "index" }
  /**
   * A function that emits the part's event `event`; with `detail` (added 2026-12-17), the event
   * carries that value (a menu's radio item reports its `value`).
   */
  | { readonly $: "emit"; readonly event: string; readonly detail?: Expr }
  /**
   * Sets a model and tells the owner: a part's own model (`model` on the part), or a model of the
   * controller that has no `on<Name>Change` of its own. Without `value`, a function of the new
   * value, to hand on (`onCheckedChange`); with it, done at once (in a listener).
   */
  | { readonly $: "update"; readonly model: string; readonly value?: Expr }
  /** A function of the runtime's own (`actions` below), with its arguments. */
  | { readonly $: "action"; readonly name: RuntimeAction; readonly args: readonly Expr[] }
  /** In a listener (`on`): the value of the element the event is for. */
  | { readonly $: "targetValue" }
  /** In a listener (`on`): keep the browser's default action from happening. */
  | { readonly $: "preventDefault" }
  /** An entry of one of Core's string tables (`fieldStrings.validating`): `<table>Strings`. */
  | { readonly $: "string"; readonly table: string; readonly key: string }
  /** The controller of the enclosing component `component` (another blueprint), or nothing. */
  | { readonly $: "context"; readonly component: string }
  /** Whether the consumer's content holds the public part `part`. */
  | { readonly $: "has"; readonly part: string }
  /** A page service a controller is given as an option (`measure: service("measureElement")`). */
  | { readonly $: "service"; readonly name: PageService }
  /*
   * Added 2026-12-17 (docs/design/blueprints.md §8): the provider, pure functions, measurement,
   * collected items.
   */
  /**
   * What the runtime's provider (`WeiUIProvider`) gives every component inside it: the locale, the
   * writing direction, a group of the strings table (`group`: `"chip"`, `"ai"`), the announce mode,
   * the announcer, whether the user asked for reduced motion. Outside a provider: the defaults.
   */
  | { readonly $: "provided"; readonly name: ProvidedName; readonly group?: string }
  /** A function value (a strings-table entry, an item's handler), called with `args`. */
  | { readonly $: "invoke"; readonly of: Expr; readonly args: readonly Expr[] }
  /**
   * A pure function `@weiui/core` exports, called with `args` (`formatShortcut`): Core's logic
   * that is not a controller's. The generators check that Core exports it.
   */
  | { readonly $: "core"; readonly name: string; readonly args: readonly Expr[] }
  /** Arithmetic and comparison on numbers (`math("round", x)`, `math("<", a, b)`). */
  | { readonly $: "math"; readonly op: MathOp; readonly args: readonly Expr[] }
  /** The numbers `1` to `count`, as a list (Skeleton's lines, Rating's stars). */
  | { readonly $: "range"; readonly count: Expr }
  /** A list of the values given, in order. */
  | { readonly $: "list"; readonly of: readonly Expr[] }
  /** In an effect: the document the part is on. */
  | { readonly $: "page" }
  /** In a `measure`'s `style`: what its `into` method answered (`key` of it, when given). */
  | { readonly $: "measured"; readonly key?: string }
  /**
   * The items a part's `collect` gathered with `by: "props"`: one object per declared item, of
   * its `fields` props, in order. Read by a root option (`panels: from(collected("SplitterPanel"))`).
   */
  | { readonly $: "collected"; readonly part: string }
  /**
   * Whether the consumer listens to the part's `event` (added 2026-12-17): a chip that offers a
   * remove button only to an owner who removes it.
   */
  | { readonly $: "listens"; readonly event: string }
  /**
   * Whether the consumer hears of a model's change (added 2026-12-17): React's `on<Model>Change`,
   * Vue's `update:<model>`, each runtime's own name for it. Steps that can be picked while the owner
   * hears of a pick.
   */
  | { readonly $: "listensChange"; readonly model: string }
  /** A value the part keeps for itself, declared in its `own` (added 2026-12-17): an image that failed. */
  | { readonly $: "own"; readonly name: string }
  /** Sets a value of the part's `own` (added 2026-12-17); in a listener, done at once. */
  | { readonly $: "setOwn"; readonly name: string; readonly value: Expr }
  /**
   * The kinds of the parts registered with a `registry`, in page order (added 2026-12-17): the
   * part's own registry, or the one it `registers` with. Empty on the server and until mounted.
   */
  | { readonly $: "registry" }
  /** Where the part is in the registry it `registers` with: -1 until it is on the page (added 2026-12-17). */
  | { readonly $: "registeredAt" }
  /**
   * An ID of this instance of the part, the same in the server's render and on the page, unique
   * on the page (added 2026-12-17): a menu group's key, which its label's ID is made from.
   */
  | { readonly $: "partId" };

/** What a provider gives (`provided`). */
export type ProvidedName =
  | "locale"
  | "dir"
  | "strings"
  | "announce"
  | "announcer"
  | "reducedMotion"
  /** The locale's rules (`formatFor(locale)`), for a strings-table function. */
  | "format"
  /** The platform a shortcut is written for: `"unknown"` on the server and until hydrated. */
  | "platform";

/** The operations of `math`: binary arithmetic, comparison, and rounding. */
export type MathOp = "+" | "-" | "*" | "/" | "<" | "<=" | ">" | ">=" | "min" | "max" | "round";

/**
 * What a controller asks of the page and does not read itself, called only while an event is
 * handled: `measureElement(element)`, the element's box in the coordinates pointer events use;
 * `readDirection(element)`, the writing direction it is laid out in.
 */
export type PageService = "measureElement" | "readDirection";

/**
 * What a runtime does on the page for a part, by name: each runtime implements every one once, in
 * its binding layer.
 *
 * - `clearInput(element)`: empty a native text input as a typed deletion would (its `input` and
 *   `change` events), and put focus back in it.
 * - `focusAfterRender(target)`: once the page has rendered what this change caused, focus
 *   `target` — an element, or the ID of one (`call("focusAfterRemove", id)`); nothing when it is
 *   nothing or not on the page.
 * - `openFilePicker(element)`: open the file chooser of a native file input.
 * - `scrollBy(element, instruction)`: carry out a controller's scroll instruction (`{ top }` or
 *   `{ to: "end" }`) on a scrolling element.
 */
export type RuntimeAction = "clearInput" | "focusAfterRender" | "openFilePicker" | "scrollBy";

/* ── Rendering ───────────────────────────────────────────────────────────────────────────────── */

/**
 * The element a part renders: a tag (`"button"`), a tag with a prop in it (`"h{headingLevel}"`:
 * `h3` for `headingLevel` 3), or the consumer's own single child, which takes the part's props
 * instead of an element of the part's (React's `asChild`, Vue's and Svelte's equivalent).
 */
export type Tag = string | { readonly child: true };

/**
 * A class list: names, each written always, or `{ class, when }`, written while `when` holds.
 * `{prop}` in a name is the prop's value (`"wui-badge--{variant}"`), and the name is left out
 * while that prop is nothing.
 */
export type ClassList = readonly (string | { readonly class: string; readonly when: Expr })[];

/** What an element (or a part, which is one) is. */
export interface ElementSpec {
  readonly tag: Tag;
  /**
   * The specification part the element is: its props come from that part's method (`method`, or
   * the part's first) called with `args`. Absent: an element no part of Core describes (a row, a
   * wrapper).
   */
  readonly part?: string;
  readonly method?: string;
  readonly args?: readonly Expr[];
  readonly class?: ClassList;
  /**
   * Visual variants: for each prop, the class each of its values adds (`size: { sm:
   * "wui-badge--sm", md: "" }`). The prop's type is the union of the values; `true`/`false` keys
   * make it a flag.
   */
  readonly variants?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  /** The value each variant prop has while the consumer gives none (tailwind-variants' word). */
  readonly defaultVariants?: Readonly<Record<string, string | boolean>>;
  /**
   * The name a variant prop's type is exported under, by prop (`{ size: "DialogSize" }`), for a
   * runtime that exports types (added 2026-12-17). The type is the union of the values still.
   */
  readonly variantTypes?: Readonly<Record<string, string>>;
  /**
   * The WeiUI data attributes of a component without a controller (`data-variant`, `data-size`;
   * `data-disabled`, `data-state`, `data-orientation` added 2026-12-17), as Core's `semanticPart`
   * writes them.
   */
  readonly data?: Readonly<{
    variant?: Expr;
    size?: Expr;
    disabled?: Expr;
    state?: Expr;
    orientation?: Expr;
  }>;
  /** Attributes written under the consumer's: the consumer's own win (`type: "button"`). */
  readonly defaults?: Readonly<Record<string, Expr>>;
  /** Attributes written over the consumer's (`maxlength` that a prop sets). */
  readonly attrs?: Readonly<Record<string, Expr>>;
  /** Inline style properties, each left out while it is nothing. */
  readonly style?: Readonly<Record<string, Expr>>;
  /**
   * Listeners added after the consumer's, by DOM event name. Each runs only when the consumer's
   * own listener for the event has not called `preventDefault()`.
   */
  readonly on?: Readonly<Record<string, Expr>>;
  /**
   * Events refused while their expression holds (added 2026-12-17): neither the consumer's
   * listener nor Core's runs, and the browser's default action is prevented (a loading button's
   * click, and so its form's submit).
   */
  readonly refuse?: Readonly<Record<string, Expr>>;
  /** Shares the element with the other parts under this name (`element("trigger")`). */
  readonly ref?: string;
  /**
   * In an `each`: a `list` of all that decides what it shows, the entry's key first. While each
   * of them is the same, a runtime that renders whole components again (React) leaves it alone.
   */
  readonly kept?: Expr;
  /**
   * DOM properties the element keeps in step with the controller — after each render, and after
   * each `change` the browser makes on its own (a native checkbox toggles itself):
   * `indeterminate`, `checked`; `defaultValue`/`defaultChecked`, what a form reset returns to.
   */
  readonly properties?: Readonly<Record<string, Expr>>;
  /** Called (a `call`) when the element's form is reset, before the browser resets its controls. */
  readonly formReset?: Expr;
  /**
   * The element a person uses of a composite control (a select's trigger, a radio group) shows its
   * validity (added 2026-12-17): its props pass through Core's `fieldValidityProps` with `field`,
   * the field it sits in, and `invalid`, whether its form found its value invalid.
   */
  readonly validity?: {
    readonly field: Expr;
    readonly invalid: Expr;
    /** Names and descriptions to apply before Core composes the field's description and error. */
    readonly naming?: Readonly<Record<string, Expr>>;
  };
  /**
   * What is rendered inside. Default: on a part's own element, the consumer's default slot; on any
   * other element, nothing.
   */
  readonly children?: readonly Node[];
}

/** A step a part asks its consumer about first (`PartSpec.asks`). (Added 2026-12-17.) */
export type AskKind = "outsidePress" | "escapeKey" | "focusIn" | "focusBack";
export interface AskSpec {
  readonly before: AskKind;
  readonly description: string;
  /** The root renders this part itself and accepts the callback on its behalf. */
  readonly fromRoot?: true;
}

/** What a part renders inside its element. */
export type Node =
  /** Static text. */
  | string
  | ({ readonly $: "el" } & ElementSpec)
  /**
   * The consumer's content: the default slot, or a named one. `scope` is what the consumer's slot
   * receives; `fallback` renders while the consumer gave none. The default slot in an `each` is a
   * function of its scope, a row for an index, and one that is on the page is not rendered again
   * for a render that hands it the same scope and the same function. In Elements that function is
   * the element's `content` property. It takes no fallback.
   */
  | {
      readonly $: "slot";
      readonly name?: string;
      readonly scope?: Readonly<Record<string, Expr>>;
      readonly fallback?: readonly Node[];
    }
  | { readonly $: "text"; readonly value: Expr }
  /** A fixed glyph, by name (`"close"`, `"check"`, `"chevron-down"`), hidden from assistive technology by its element. */
  | { readonly $: "icon"; readonly name: IconName }
  | {
      readonly $: "when";
      readonly test: Expr;
      /** What is rendered while `test` holds. (Not `then`: an object with one reads as a promise.) */
      readonly show: readonly Node[];
      readonly otherwise?: readonly Node[];
    }
  /**
   * `children` once for each entry of the list `of`, each read as `item(as)`. A named `each`
   * (`recursive`) can be rendered again inside itself by `recurse`: a tree.
   */
  | {
      readonly $: "each";
      readonly of: Expr;
      readonly as: string;
      readonly key?: Expr;
      readonly children: readonly Node[];
      /** Its name, for a `recurse` inside it. (Added 2026-12-17.) */
      readonly recursive?: string;
      /**
       * The name each entry's position in the list (from 0) is read by, as `item(at)`: an option
       * whose props Core gives by its index (added 2026-12-17).
       */
      readonly at?: string;
    }
  /** A hand-written fragment of each runtime's own (the escape hatch: `escape-hatch.ts`). */
  | { readonly $: "fragment"; readonly name: string }
  /*
   * Added 2026-12-17 (docs/design/blueprints.md §8).
   */
  /**
   * The enclosing `each` named `each` rendered again, over the list `of` (a node's children):
   * recursion over a tree, as deep as the data goes.
   */
  | { readonly $: "recurse"; readonly each: string; readonly of: Expr }
  /**
   * A public part of a blueprint (this one's, or another's: `DatePicker` renders a `Calendar`), as
   * a consumer would write it: `props` are its props (a model's owner value under the model's
   * name), `on` handlers of its events (`select`) and of its models' changes (`valueChange`: a
   * function of the new value), `children` its default slot.
   */
  | {
      readonly $: "use";
      readonly part: string;
      readonly props?: Readonly<Record<string, Expr>>;
      readonly on?: Readonly<Record<string, Expr>>;
      readonly children?: readonly Node[];
      /** What it is given for its named slots (added 2026-12-17): a search input's magnifier. */
      readonly slots?: Readonly<Record<string, readonly Node[]>>;
    };

/** The glyphs a blueprint names. Each runtime renders them; `@weiui/icons` will, once runtimes may use it. */
export type IconName =
  | "close"
  | "check"
  | "chevron-down"
  // Back, and what opens upwards.
  | "chevron-left"
  | "chevron-up"
  | "eye"
  | "eye-off"
  | "search"
  // The prompt's icon-only buttons (AI): send, stop, attach a file, remove one, retry an upload.
  | "send"
  | "stop"
  | "attach"
  | "remove"
  | "retry";

/* ── Behaviors on the page ───────────────────────────────────────────────────────────────────── */

/** How an overlay part is shown: Core's `openLayer`, in the top layer where the browser has one. */
export interface LayerSpec {
  /** While what holds. @default `call("isOpen")` */
  readonly open?: Expr;
  /** The element it is placed against. */
  readonly anchor?: Expr;
  /** Placed against the control that names it (`aria-controls`, `aria-describedby`). */
  readonly anchored?: boolean;
  readonly side?: "top" | "bottom" | "start" | "end";
  readonly align?: "start" | "center" | "end";
  readonly offset?: number;
  /** At least as wide as its anchor. */
  readonly matchWidth?: boolean;
  /** Shown modally (`showModal()`): the page behind is inert. */
  readonly modal?: Expr;
  /** Keeps the page behind from scrolling while it is shown. */
  readonly lockScroll?: Expr;
  /** Called when the browser dismisses it (Escape on a modal `<dialog>`). */
  readonly dismiss?: Expr;
  /** The specification part rendered before it where the browser has no top layer (a dimming overlay). */
  readonly backdrop?: string;
  /**
   * The backdrop's class, where it is not `wui-<component>__<backdrop>` (a drawer's
   * `wui-drawer-overlay`). (Added 2026-12-17.)
   */
  readonly backdropClass?: string;
  /** Where the browser has no top layer, it is moved to the end of the page (a portal). */
  readonly portal?: boolean;
  /**
   * The side it opens on, read as it opens, over `side`: a side that follows a prop (a speed
   * dial's actions fly out the way its `direction` says). (Added 2026-12-17.)
   */
  readonly sideFrom?: Expr;
  /** Where it lines up along its side, read as it opens, over `align` (added 2026-12-17). */
  readonly alignFrom?: Expr;
  /** The gap to its anchor in pixels, read as it opens, over `offset` (added 2026-12-17). */
  readonly offsetFrom?: Expr;
  /**
   * How close to the viewport's edges a measured placement may come, in pixels, read as it opens
   * (Core's `padding`; added 2026-12-17).
   */
  readonly paddingFrom?: Expr;
}

/** How focus moves with an overlay part. */
export interface FocusSpec {
  /** Moves into it as it opens, to its first focusable element. @default true */
  readonly enter?: boolean;
  /**
   * Where focus returns as it closes: an element by its ref, or a choice between two (`ifElse`),
   * where `none` stands for the default. @default where it was as it opened
   */
  readonly back?: Expr;
  /** Return focus only when it went with the content, not when a press took it elsewhere. */
  readonly onlyWhenLost?: boolean;
  /** Tab and Shift+Tab stay inside while this holds. */
  readonly trap?: Expr;
  /** Focus follows the highlighted item (`[data-highlighted]` among the `item` parts), else the part. */
  readonly followsHighlight?: boolean;
  /**
   * Tab leaves as if from this element (the trigger), not from an item about to be gone. A choice
   * between two as well, `none` for the one that had focus as it opened.
   */
  readonly tabFrom?: Expr;
  /**
   * After each render in which `when` holds, focus goes into the part: `call`, a controller
   * method, is handed the part's element and moves focus itself (Calendar's `applyFocus`);
   * without one, `target` is focused (an element, or an ID), else the part's element.
   * (Added 2026-12-17.)
   */
  readonly apply?: { readonly when: Expr; readonly call?: string; readonly target?: Expr };
}

/**
 * What the page measures of a part's element and hands its controller (added 2026-12-17). The
 * runtime reads it after each render (and, with `resize`, as the element's box changes) while
 * `while` holds, calls `into` with the reading, and writes `style` onto the element directly,
 * reading the method's answer as `measured()`.
 */
export interface MeasureSpec {
  /**
   * What is read:
   * - `"contentHeight"`: `{ scrollHeight, lineHeight, paddingY, borderY }`, the height its
   *   content needs, read with its own height released (a textarea that grows).
   * - `"overflow"`: `{ scrollWidth, clientWidth }`.
   * - `"scroll"`: `{ scrollTop, scrollHeight, clientHeight }`.
   */
  readonly read: Measurement;
  /** The controller method the reading is handed to. */
  readonly into: string;
  /** Read only while this holds. @default always */
  readonly while?: Expr;
  /** Read again as the element's box changes (`ResizeObserver`). */
  readonly resize?: boolean;
  /** Style properties written onto the element from what `into` answered (`measured()`). */
  readonly style?: Readonly<Record<string, Expr>>;
}

export type Measurement = "contentHeight" | "overflow" | "scroll";

/** A part whose content holds items it tells the controller of, before any of them renders. */
export interface CollectSpec {
  /** The public parts that are items. */
  readonly parts: readonly string[];
  /**
   * The controller method that takes the list; with `by: "props"`, the method or the option
   * (`panels`) that reads it, the option bound `from(collected(part))`.
   */
  readonly into: string;
  /**
   * `"declared"`: each item's `value`, `disabled` and the text it reads (Select's options).
   * `"index"`: each by its position, read by the item as `index()` (a menu's items).
   * `"props"` (added 2026-12-17): each by its position, as `"index"`, and with its `fields` props
   * gathered into one object per item, read as `collected(part)` (Splitter's panels).
   */
  readonly by: "declared" | "index" | "props";
  /** With `by: "props"` (or `"declared"`, beside value and label): the item props gathered. */
  readonly fields?: readonly string[];
  /**
   * With `by: "index"` (added 2026-12-17): public parts whose content holds items too, numbered in
   * page order with the rest (a menu's groups). Only these are looked into, besides the part's own
   * content.
   */
  readonly through?: readonly string[];
}

/* ── Props, models, options ──────────────────────────────────────────────────────────────────── */

/** A prop's type, for a prop that is not an option of the controller (whose type is the specification's). */
export type PropType =
  | "string"
  | "number"
  | "boolean"
  | "string[]"
  /** A list of numbers (added 2026-12-17): a pagination's page sizes. */
  | "number[]"
  /** A flag, or a message that says it (added 2026-12-17): a checkbox's `error`. */
  | "boolean | string"
  /** A count or a CSS value as written (added 2026-12-17): a grid's `columns`, a skeleton's `width`. */
  | "string | number"
  /** One of these values. */
  | { readonly oneOf: readonly (string | number)[] }
  /**
   * A type Core exports, written as Core writes it (`"Task"`, `"readonly SourcePart[]"`): a value
   * of Core's shape a part is given, such as the task a task list's item shows. (Added 2026-12-17.)
   */
  | { readonly core: string };

/** A prop a part declares itself. */
export interface PropSpec {
  readonly type: PropType;
  readonly required?: boolean;
  readonly default?: string | number | boolean;
  /**
   * Its absence means something (another value is followed): the prop stays `undefined` rather
   * than taking its type's empty value (`false`).
   */
  readonly optional?: boolean;
  readonly description?: string;
  /**
   * The name it takes where the component is the host element itself (a custom element), when
   * its own name is a member every HTML element has (`title`, `role`): the attribute and property
   * would otherwise be the host's (a tooltip, an ARIA role). Kebab case, component first
   * (`toast-title`). (Added 2026-12-17.)
   */
  readonly hostName?: string;
}

/**
 * How one option of the controller reaches it. Every option in the specification is accounted
 * for: a new one makes the validator fail until it is listed.
 *
 * Derived, and not listed: `id` (a prop; generated where the controller requires one), the change
 * callback and `default…` of a model, and `locale`/`strings` (a runtime's provider gives them).
 */
export type OptionBinding =
  /**
   * An optional `id` the runtime generates when the consumer gives none (added 2026-12-17): for a
   * controller whose ID is optional to its other callers, where the component needs one (the
   * control a form sends a person back to).
   */
  | { readonly $: "generatedId" }
  /** A prop of the root, of the option's type, default and description. */
  | {
      readonly $: "prop";
      readonly default?: string | number | boolean;
      /**
       * It stays `undefined` while not given, and the specification's default is not written on
       * the prop: Core's own applies (a string of the strings table, a derived text). (The second
       * half added 2026-12-17.)
       */
      readonly optional?: boolean;
      /** The consumer must give it (a list's items). (Added 2026-12-17.) */
      readonly required?: boolean;
      /**
       * Its type as written, over the specification's (added 2026-12-17): one that names the
       * blueprint's `typeParameters` (a form's `schema` is its `Schema`).
       */
      readonly type?: string;
      /**
       * The name it takes where the component is the host element itself (a custom element), when
       * its own name is a member every HTML element has (`title`, `role`): the attribute and property
       * would otherwise be the host's (a tooltip, an ARIA role). Kebab case, component first
       * (`toast-title`). (Added 2026-12-17.)
       */
      readonly hostName?: string;
      /**
       * A callback a custom element also reports as an event of this name (kebab case), for a
       * page written as markup alone, which sets no property (added 2026-12-19): dispatched on the
       * element each time the controller calls the callback, before it calls the one the page
       * set, carrying the first argument by its name and the second's fields (`{ value,
       * attachments }`); it bubbles and is not cancelable. The callback's answer is the page's, as
       * without it. Vue, Svelte and React have the prop alone. Only for a callback whose absence
       * the controller takes as an answer of `undefined` (`options.onSubmit?.(…)`): the element
       * hands the controller a function whether or not one is set. The name may not be one a
       * native event bubbling out of the component's own elements has (`submit`).
       */
      readonly event?: string;
      /**
       * With `event`: the controller offers something for the callback being there (a button on a
       * name). The element then hands one over only while the page listens for the event on it, or
       * has set the callback.
       */
      readonly offeredIfHeard?: true;
    }
  /**
   * Owner-held state: the option `name`, `default<Name>` and `on<Name>Change` together are one
   * model (`v-model`, `bind:`, attribute and event). `current` reads its value while the owner
   * holds none. @default `state(name)`. A controller with no `on<Name>Change` has the blueprint
   * report changes itself, with `update(name, value)` in a listener. Core starts it again each time
   * `renewedBy` becomes true (a search, as its palette opens): a runtime that holds what a user set
   * lets go of it then.
   */
  | { readonly $: "model"; readonly current?: Expr; readonly renewedBy?: Expr }
  /** Always this value, in every runtime, for the reason given. */
  | { readonly $: "fixed"; readonly value: Expr; readonly reason: string }
  /** Computed from something else the runtime knows (a context, the consumer's content). */
  | { readonly $: "from"; readonly value: Expr }
  /** Not offered, for the reason given. A model's whole family goes with it. */
  | { readonly $: "omit"; readonly reason: string };

/** Owner-held state of one part, not the controller's (a menu's checkbox item). */
export interface PartModel {
  readonly type: PropType;
  readonly description?: string;
}

/* ── Parts and the component ─────────────────────────────────────────────────────────────────── */

/** One public part: a component the consumer writes. */
export interface PartSpec extends Partial<ElementSpec> {
  /** What the consumer supplies as the default slot, for its documentation. */
  readonly childrenDescription?: string;
  /** Documentation of visual variant props declared by this part. */
  readonly variantDescriptions?: Readonly<Record<string, string>>;
  /** What it is, for its documentation. */
  readonly description?: string;
  /**
   * Instead of `tag` and the element fields: what it renders, for a part that is not one element
   * (an input that is wrapped only when it has decorations).
   */
  readonly render?: readonly Node[];
  /**
   * The element (by its `ref`) that takes the consumer's attributes and listeners; `class` and
   * `style` stay on the outermost element. @default the part's own element
   */
  readonly forward?: string;
  /**
   * It offers `asChild` though its element holds more than the consumer's children (added
   * 2026-12-17): the consumer's single child takes the element's place and props and keeps its
   * own content, and what the part renders around the children (a button's spinner and icons) is
   * left out. A part whose element holds exactly the children offers it without saying so.
   */
  readonly asChild?: true;
  /**
   * The part is another public part with some of what it takes given (added 2026-12-17): a search
   * input is an Input of type "search", clearable unless told otherwise, with a magnifier before
   * it. It takes every prop of that part but the ones given here (a prop it declares itself, as
   * `clearable`, it still takes, and gives on), and passes them, the consumer's attributes and
   * its own element's reference on. A preset part has no `tag` nor `render` of its own.
   */
  readonly preset?: {
    readonly part: string;
    readonly props?: Readonly<Record<string, Expr>>;
    readonly slots?: Readonly<Record<string, readonly Node[]>>;
  };
  /** Elements around the part's own, outermost first: no part of Core (a heading around a trigger). */
  readonly wrap?: readonly { readonly tag: string; readonly class?: ClassList }[];
  /** Rendered only while this holds. */
  readonly when?: Expr;
  readonly props?: Readonly<Record<string, PropSpec>>;
  /** Owner-held state of this part (`checked` of a menu's checkbox item): `x`, `defaultX`, a change event. */
  readonly model?: Readonly<Record<string, PartModel>>;
  /** Events it emits, by name (`select`). */
  readonly events?: readonly string[];
  /**
   * Props it gives the parts inside it, read there as `item(name)`: its props, its model, or
   * (added 2026-12-17) a value of its `own`.
   */
  readonly provides?: readonly string[];
  readonly collect?: CollectSpec;
  /**
   * The public parts among its content it numbers by their place, read there as `index()`,
   * without telling Core of them (a stepper's steps, a speed dial's actions): `collect.by:
   * "index"` for a controller with no method that takes the list. (Added 2026-12-17.)
   */
  readonly numbers?: readonly string[];
  readonly layer?: LayerSpec;
  /**
   * `"toasts"`: once on the page, its element is rendered where Core's `toastPlace` says, in the
   * element an open modal takes in; until then, and on the server, where it is written.
   */
  readonly host?: "toasts";
  readonly focus?: FocusSpec;
  /** Reports presses outside it (and outside these elements) to the controller's `interactOutside`. */
  readonly outsidePress?: readonly Expr[];
  /**
   * Callbacks the consumer is asked through before the part does something of its own, by prop
   * (added 2026-12-17): each receives the DOM event and refuses the step with `preventDefault()`.
   * `outsidePress` (a `MouseEvent`, before a press outside dismisses it; the part needs
   * `outsidePress`), `escapeKey` (a `KeyboardEvent`, before Escape dismisses it), `focusIn` and
   * `focusBack` (an `Event`, before focus moves in as it opens and back as it closes; the part
   * needs `focus`).
   */
  readonly asks?: Readonly<Record<string, AskSpec>>;
  /**
   * While open, each scroll of anything its element is not in goes to the controller's method of
   * this name (added 2026-12-17): a popover anchored to what scrolled decides whether it closes.
   */
  readonly scrollOutside?: string;
  /** While `while` holds, every key pressed anywhere on the page goes to the controller's `call`. */
  readonly documentKeys?: { readonly while: Expr; readonly call: string };
  /**
   * Controller methods kept in step with a value the controller cannot read itself: once mounted,
   * and each time the value changes, `method(value)` (`syncTasks: prop("tasks")`). A `list(...)`
   * is handed as the method's arguments, in order (`syncUsage: list(prop("used"), prop("max"))`;
   * added 2026-12-17).
   */
  readonly syncs?: Readonly<Record<string, Expr>>;
  /** While `while` holds, once mounted, `start` runs; as it stops holding or the part goes, `stop`. */
  readonly active?: { readonly while: Expr; readonly start: string; readonly stop: string };
  /** A controller method called as the part goes (a delay still pending). */
  readonly dispose?: string;
  /** Hand-written fragments run as it renders, after its items are collected (the escape hatch). */
  readonly fragments?: readonly string[];
  /** What the page measures of its element for the controller (added 2026-12-17). */
  readonly measure?: MeasureSpec;
  /** What is done on the page as the part lives (added 2026-12-17): see `EffectSpec`. */
  readonly effects?: readonly EffectSpec[];
  /**
   * Values the part keeps for itself, no owner's and no controller's, by name, with what each
   * starts as (added 2026-12-17): read with `own`, set with `setOwn`.
   */
  readonly own?: Readonly<Record<string, Expr>>;
  /**
   * Keeps, in page order, the parts that register with it (added 2026-12-17), read as
   * `registry()`: how a part learns what its content holds without reading the content (which a
   * Svelte snippet does not allow), on the page only.
   */
  readonly registry?: true;
  /**
   * Registers, once on the page, with the nearest part `with` around it (one with a `registry`,
   * of this blueprint or another), under `kind` (added 2026-12-17). @default kind: its name
   */
  readonly registers?: { readonly with: string; readonly kind?: string };
}

/**
 * Something done on the page, never on the server (added 2026-12-17). Without `while` or `rises`,
 * `run` is done once the part is on the page (a controller's `appear`).
 */
export interface EffectSpec {
  /**
   * While this holds, once on the page, `run` is done; the function it gives back, if any, is
   * called as it stops holding or the part goes (`preparePageAnnouncer`'s release).
   */
  readonly while?: Expr;
  /** Each time this turns from not holding to holding, once on the page, `run` is done. */
  readonly rises?: Expr;
  /**
   * Once on the page, and each time this changes, `run` is done (added 2026-12-17): a native file
   * input given the files a file upload holds. The function `run` gives back, if any, is called
   * before it is done again and as the part goes (a field's `connect` to its form).
   */
  readonly follows?: Expr;
  /**
   * Once on the page, and after each render, `run` is done (added 2026-12-17): a chip that names
   * its remove button by its label's text, read from the page.
   */
  readonly afterRender?: true;
  /**
   * `run` measures its element, or moves it, before the page is painted: a part whose place on the
   * page decides how the others are drawn. In React a layout effect; the other runtimes run every
   * effect then. For `while` and `follows`.
   */
  readonly beforePaint?: true;
  /**
   * What is done: a call, a Core function, an action, or a `list` of them, in order. An action
   * among the arguments of a call or a Core function is a callback for it to call, whenever that
   * is: `call("placeDock", element("self"), prop("player"), emit("expand"))`.
   */
  readonly run: Expr;
}

/** One component: its public parts, the first being the root, which creates the controller. */
export interface Blueprint {
  /** The public name, the prefix of its parts' names: `Accordion`. */
  readonly name: string;
  /** The Core controller it binds, by its specification name (`Choice` for Checkbox). Absent: visual. */
  readonly controller?: string;
  /**
   * The controller's type parameters as the component fixes them, by name (`{ Item:
   * "CommandPaletteItem" }`): each is written in its place in the specification's option types,
   * which name the parameter (`Live<readonly Item[]>`). (Added 2026-12-17.) `Content` in one
   * names what the runtime renders (`CommandPaletteItem<Content>`, a command's icon): React's
   * `ReactNode`, Vue's `VNodeChild`, `string` where a runtime renders text (added 2026-12-17).
   */
  readonly typeArguments?: Readonly<Record<string, string>>;
  /**
   * The component's own type parameters (added 2026-12-17), for a runtime whose components can
   * be generic (React's `<Form schema={…}>` infers what its submit receives): `typeArguments` and
   * an option's `type` may name them. The plan writes each one as its `extends` in every type,
   * and keeps the type that names it beside (`PropPlan.generic`).
   */
  readonly typeParameters?: Readonly<
    Record<string, { readonly extends: string; readonly default: string }>
  >;
  /** For a component without a controller: its `data-wui-component`. @default its name in kebab case */
  readonly component?: string;
  /**
   * The entry point it belongs to (added 2026-12-17): `"ai"`, the AI components, whose
   * controllers and helpers come from `@weiui/core/ai` and which a runtime exports from its own
   * `ai` entry. @default the runtime's main entry
   */
  readonly entry?: "ai";
  /**
   * The runtime's provider of this group (`AiProvider`), rendered around the component when no
   * provider is above it, given the root's `announce`: the component then owns the announcer and
   * its live regions (a MessageList on its own). (Added 2026-12-17.)
   */
  readonly provider?: "ai";
  /**
   * Methods of the controller the component's owner calls on the component: a list that is scrolled
   * to one of its rows. They are on its reference in React and Vue, on its instance in Svelte, and
   * on the element itself where it is one.
   */
  readonly exposes?: readonly string[];
  /** How each option of the controller is offered. */
  readonly options?: Readonly<Record<string, OptionBinding>>;
  readonly parts: Readonly<Record<string, PartSpec>>;
  /** Parts of the specification no public part renders, each with the reason. */
  readonly unrendered?: Readonly<Record<string, string>>;
}

/* ── Helpers: how a blueprint is written ─────────────────────────────────────────────────────── */

/** Declares a blueprint; only for its type. */
export const blueprint = (spec: Blueprint): Blueprint => spec;

export const prop = (name: string): Ref => ({ $: "prop", name });
export const rootProp = (name: string): Ref => ({ $: "rootProp", name });
export const item = (name: string, options: { readonly optional?: true } = {}): Ref =>
  options.optional ? { $: "item", name, optional: true } : { $: "item", name };
export const model = (name: string): Ref => ({ $: "model", name });
export const state = (name: string): Ref => ({ $: "state", name });
export const call = (method: string, ...args: Expr[]): Ref => ({ $: "call", method, args });
export const method = (name: string): Ref => ({ $: "method", name });
export const get = (of: Expr, key: string): Ref => ({ $: "get", of, key });
export const not = (of: Expr): Ref => ({ $: "not", of });
export const and = (...of: Expr[]): Ref => ({ $: "and", of });
export const or = (...of: Expr[]): Ref => ({ $: "or", of });
export const fallback = (...of: Expr[]): Ref => ({ $: "fallback", of });
export const eq = (a: Expr, b: Expr): Ref => ({ $: "eq", a, b });
export const defined = (of: Expr): Ref => ({ $: "defined", of });
export const empty = (of: Expr): Ref => ({ $: "empty", of });
export const ifElse = (test: Expr, then: Expr, otherwise: Expr): Ref => ({
  $: "ifElse",
  test,
  yes: then,
  no: otherwise,
});
export const concat = (...of: Expr[]): Ref => ({ $: "concat", of });
export const none: Ref = { $: "none" };
export const slotted = (name = "default"): Ref => ({ $: "slotted", name });
/** Whether the consumer gave the slot `name` as nothing on purpose (added 2026-12-17). */
export const cleared = (name: string): Ref => ({ $: "slotted", name, cleared: true });
export const attr = (name: string): Ref => ({ $: "attr", name });
export const rootAttr = (name: string): Ref => ({ $: "rootAttr", name });
export const element = (name: string): Ref => ({ $: "element", name });
export const labelOf = (of: Expr): Ref => ({ $: "labelOf", of });
export const index: Ref = { $: "index" };
export const emit = (event: string, detail?: Expr): Ref =>
  detail === undefined ? { $: "emit", event } : { $: "emit", event, detail };
export const update = (modelName: string, value?: Expr): Ref =>
  value === undefined
    ? { $: "update", model: modelName }
    : { $: "update", model: modelName, value };
export const action = (name: RuntimeAction, ...args: Expr[]): Ref => ({ $: "action", name, args });
export const targetValue: Ref = { $: "targetValue" };
export const preventDefault: Ref = { $: "preventDefault" };
export const string = (table: string, key: string): Ref => ({ $: "string", table, key });
export const context = (component: string): Ref => ({ $: "context", component });
export const has = (part: string): Ref => ({ $: "has", part });
export const service = (name: PageService): Ref => ({ $: "service", name });
export const provided = (name: ProvidedName, group?: string): Ref =>
  group === undefined ? { $: "provided", name } : { $: "provided", name, group };
export const invoke = (of: Expr, ...args: Expr[]): Ref => ({ $: "invoke", of, args });
export const core = (name: string, ...args: Expr[]): Ref => ({ $: "core", name, args });
export const math = (op: MathOp, ...args: Expr[]): Ref => ({ $: "math", op, args });
export const range = (count: Expr): Ref => ({ $: "range", count });
export const list = (...of: Expr[]): Ref => ({ $: "list", of });
export const measured = (key?: string): Ref =>
  key === undefined ? { $: "measured" } : { $: "measured", key };
export const collected = (part: string): Ref => ({ $: "collected", part });
export const page: Ref = { $: "page" };
export const listens = (event: string): Ref => ({ $: "listens", event });
export const listensChange = (model: string): Ref => ({ $: "listensChange", model });
export const own = (name: string): Ref => ({ $: "own", name });
export const registry: Ref = { $: "registry" };
export const registeredAt: Ref = { $: "registeredAt" };
export const partId: Ref = { $: "partId" };
export const setOwn = (name: string, value: Expr): Ref => ({ $: "setOwn", name, value });

export const el = (tag: Tag, spec: Omit<ElementSpec, "tag"> = {}): Node => ({
  $: "el",
  tag,
  ...spec,
});
export const slot = (
  spec: { name?: string; scope?: Readonly<Record<string, Expr>>; fallback?: readonly Node[] } = {},
): Node => ({ $: "slot", ...spec });
export const text = (value: Expr): Node => ({ $: "text", value });
export const icon = (name: IconName): Node => ({ $: "icon", name });
export const when = (test: Expr, then: readonly Node[], otherwise?: readonly Node[]): Node =>
  otherwise === undefined
    ? { $: "when", test, show: then }
    : { $: "when", test, show: then, otherwise };
export const each = (
  of: Expr,
  as: string,
  children: readonly Node[],
  key?: Expr,
  recursive?: string,
): Node => ({
  $: "each",
  of,
  as,
  children,
  ...(key === undefined ? {} : { key }),
  ...(recursive === undefined ? {} : { recursive }),
});
/** `each`, with each entry's position read as `item(at)` (added 2026-12-17). */
export const eachAt = (
  of: Expr,
  as: string,
  at: string,
  children: readonly Node[],
  key?: Expr,
): Node => ({ $: "each", of, as, at, children, ...(key === undefined ? {} : { key }) });
export const fragment = (name: string): Node => ({ $: "fragment", name });
export const recurse = (eachName: string, of: Expr): Node => ({ $: "recurse", each: eachName, of });
export const use = (
  part: string,
  spec: {
    props?: Readonly<Record<string, Expr>>;
    on?: Readonly<Record<string, Expr>>;
    children?: readonly Node[];
    slots?: Readonly<Record<string, readonly Node[]>>;
  } = {},
): Node => ({ $: "use", part, ...spec });

export const asProp = (
  options: {
    default?: string | number | boolean;
    optional?: boolean;
    required?: boolean;
    type?: string;
    hostName?: string;
    event?: string;
    offeredIfHeard?: true;
  } = {},
): OptionBinding => ({ $: "prop", ...options });
export const asModel = (options: { current?: Expr; renewedBy?: Expr } = {}): OptionBinding => ({
  $: "model",
  ...options,
});
/** An optional `id` option, generated when the consumer gives none. (Added 2026-12-17.) */
export const generatedId = (): OptionBinding => ({ $: "generatedId" });
export const fixed = (value: Expr, reason: string): OptionBinding => ({
  $: "fixed",
  value,
  reason,
});
export const from = (value: Expr): OptionBinding => ({ $: "from", value });
export const omit = (reason: string): OptionBinding => ({ $: "omit", reason });

/** Whether `value` is a reference rather than a literal. */
export function isRef(value: unknown): value is Ref {
  return typeof value === "object" && value !== null && "$" in value;
}
