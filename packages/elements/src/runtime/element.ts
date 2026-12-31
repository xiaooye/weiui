/*
 * The core every WeiUI element ships: it reads props from attributes and properties, renders the
 * family's compiled plan over the consumer's light DOM (`render.ts`, `patch.ts`), watches the
 * subtree, and takes everything off as it disconnects. It never replaces, moves or reorders a
 * consumer's node, and it knows no component by name.
 *
 * Everything else is a capability the family's table names only where its plan has it, each a
 * module of its own, so that an element pays for what it does: the controller and the models
 * (`cb`, `models.ts`), parts beyond the root (`pd`, `parts.ts`), days as attributes (`dy`,
 * `day.ts`), the page behaviors (`layer.ts`, `focus.ts`, `effects.ts`…), collections, forms.
 *
 * Its names are short on purpose: every element on a page ships them, and every generated module
 * repeats them. Each is documented where it is declared.
 */
import {
  consumerAttribute,
  GENERATED,
  held,
  isOwnWrite,
  noteConsumerChange,
  patch,
  unpatch,
} from "./patch.js";

/**
 * A value of Core's the generated code reads by name: a controller, what its methods give, a
 * prop. Typed loosely on purpose: the blueprint, checked against Core's specification, is what
 * makes each access right.
 */
export type Dyn = { readonly [key: string]: Dyn } & ((...args: unknown[]) => Dyn);

/** `HTMLElement` in a page; under Node a bare class, so that importing defines and touches nothing. */
const Base: typeof HTMLElement =
  typeof HTMLElement === "undefined" ? (class {} as unknown as typeof HTMLElement) : HTMLElement;

/* ── What a family module gives ──────────────────────────────────────────────────────────────── */

/**
 * A plan element as the consumer's nodes are searched for it: its tag, its specification part
 * (`data-part`), and whether it is the part's own element.
 */
export type Match = readonly [tag: string, part?: string, own?: 1];

/**
 * A prop: its kinds (bits: 1 boolean, 2 string, 4 number, 8 array; 16 a property only; 32 a day;
 * 64 waited for, see `models.ts`), its value while absent, the text it is read from, the model it
 * starts.
 */
export type PropSpec = readonly [kinds: number, absent?: unknown, text?: Match, model?: string];

/**
 * A model of the root: its kinds, its change event, Core's value of it, the prop it starts from,
 * and what starts it again in Core as it becomes true.
 */
export type Model = readonly [
  kinds: number,
  event: string,
  current: (x: X) => unknown,
  from?: string,
  renewed?: (x: X) => unknown,
];

/** A page behavior, made once per part instance with its spec. */
export type Behavior = (s: State, n: Inst, spec: never) => Run;

export interface Run {
  /** Before the parts render. */
  before?(): void;
  /** After every render. */
  after?(): void;
  /** As the part goes, or the element disconnects. */
  dispose(): void;
}

/**
 * Where rendering is: the node it writes into (`c`), the node after which a made node goes (`k`),
 * whether the element made the container (`m`: everything in it is the element's).
 */
export interface Place {
  readonly c: Node;
  k: Node | null;
  readonly m: boolean;
}

/** A part of the plan, compiled. */
export interface Part {
  /** Its name in the plan. */
  readonly n: string;
  /** Renders it. */
  readonly r?: (x: X, pl: Place) => void;
  /** Its props. */
  readonly p?: Readonly<Record<string, PropSpec>>;
  /**
   * The parts around it whose props and models it reads (`item`): the nearest of them gives them;
   * and those it gives, its own values among them (`ov`, each read as the part's own).
   */
  readonly w?: string | readonly string[];
  readonly pv?: readonly string[];
  readonly ov?: Readonly<Record<string, (x: X) => unknown>>;
  /** Its own models: name → its change event and the prop it starts from. */
  readonly lm?: Readonly<Record<string, readonly [event: string, from?: string]>>;
  /** A root's own element where it is not a container; the element the consumer's attributes go to. */
  readonly o?: Match;
  readonly fw?: Match;
  /** The elements it names (`ref`), found before it renders; `0`: its own. */
  readonly rf?: readonly (readonly [string, Match | 0])[];
  /** Its page behaviors, each with its spec. */
  readonly b?: readonly (readonly [Behavior, unknown])[];
  /** It renders beside its own element too: from the consumer's node on, in its parent. */
  readonly fr?: 1;
  /** Rendered only while this holds; otherwise its node is hidden. */
  readonly when?: (x: X) => unknown;
  /** Each slot's surrounding plan elements, innermost first; every plan element it renders. */
  readonly sl?: Readonly<Record<string, readonly Match[]>>;
  readonly pe?: readonly Match[];
}

/**
 * The controller and the models (`models.ts`), as the core asks: whether it waits for a prop, the
 * controller, parts came or went, before and after the parts render, a model's value, a complex
 * prop given, disconnected.
 */
export interface Binding {
  w(s: State): boolean;
  e(s: State): unknown;
  d(s: State): void;
  b(s: State): void;
  a(s: State): void;
  mv(s: State, name: string): unknown;
  g(s: State): void;
  o(s: State): void;
}

/** A day as an attribute writes it (`day.ts`): read, and written. */
export interface Days {
  p(raw: string): unknown;
  t(value: unknown): string | undefined;
}

export interface Family {
  /** Host names and descriptions handled by the plan, including conditional fallbacks. */
  readonly names?: readonly string[];
  /** Its `data-wui-component`, which its IDs start with. */
  readonly t: string;
  /** Every `data-part` it finds among the consumer's nodes. */
  readonly k?: readonly string[];
  /** Root props named as an attribute every element takes (`title`), each to its public name. */
  readonly al?: Readonly<Record<string, string>>;
  readonly root: Part;
  /** The public parts by their `data-part`, and how they are found (`parts.ts`). */
  readonly parts?: Readonly<Record<string, Part>>;
  readonly pd?: (s: State) => boolean;
  readonly models?: Readonly<Record<string, Model>>;
  /** Creates the controller; the controller and models' binding (`models.ts`). */
  readonly ctl?: (x: X) => unknown;
  readonly cb?: Binding;
  /** Days as attributes (`day.ts`). */
  readonly dy?: Days;
  /** Before the parts render (collections, fragments); after they rendered (the form value). */
  readonly pre?: (s: State) => void;
  readonly post?: (s: State) => void;
  /** Hears the consumer's listeners on the element (`listens.ts`). */
  readonly h?: (s: State, type: string, listener: unknown, on: boolean) => void;
}

/* ── Small helpers ───────────────────────────────────────────────────────────────────────────── */

export const kebab = (text: string) => text.replace(/(?<=[a-z0-9])(?=[A-Z])/g, "-").toLowerCase();
/** Tags whose element a custom element stands in for: the element itself is the root. */
export const CONTAINERS = /^(div|span|section|nav|header|footer|aside|article|main|ul|ol|li|p)$/;
/** Form controls: found among the consumer's nodes by their tag when no `data-part` names them. */
const BY_TAG = /^(input|select|textarea|label)$/;
/** Text nodes an element wrote into a consumer's node. */
export const madeText = new WeakSet<Node>();

export const isGen = (node: Node) =>
  madeText.has(node) || (node.nodeType === 1 && (node as Element).hasAttribute(GENERATED));

/**
 * The element that owns `node`: the nearest `wui-*` element around it; for a node marked as a
 * part, the nearest whose family finds that part (a sidebar's item inside its submenu), else the
 * nearest.
 */
export function ownerOf(node: Element, part?: string | null): Element | null {
  let nearest: Element | null = null;
  for (let up = node.parentElement; up; up = up.parentElement)
    if (up.localName.startsWith("wui-")) {
      if (!part) return up;
      nearest ??= up;
      const known = (customElements.get(up.localName) as { family?: Family } | undefined)?.family
        ?.k;
      if (!known || known.includes(part)) return up;
    }
  return nearest;
}

/** What a consumer wrote in `node` as text, without what an element wrote there. */
export function ctext(node: Node): string {
  let text = "";
  for (const child of Array.from(node.childNodes))
    if (!isGen(child)) text += child.nodeType === 3 ? (child as Text).data : ctext(child);
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Core's `textContentOf` as Elements reads it: an element the plan names may be the consumer's
 * node its content stands in for (a chip's label, where the consumer wrote the text in the chip),
 * which holds what the element made beside that content too (the remove button): not its text.
 */
export const otext = (node: Node | null | undefined): string =>
  !node ? "" : isGen(node) ? (node.textContent ?? "").trim() : ctext(node);

/** Parses an attribute's text as a prop of `kinds`; a day through the family's `dy`. */
function parse(raw: string | null, kinds: number, absent: unknown, days?: Days): unknown {
  if (raw === null) return absent;
  if (kinds & 32) return days?.p(raw) ?? absent;
  const number = raw.trim() === "" ? Number.NaN : Number(raw);
  if (kinds & 1) {
    if (raw === "false") return false;
    if (raw === "" || raw === "true") return true;
    return kinds & 2 ? raw : kinds & 4 && !Number.isNaN(number) ? number : true;
  }
  if (kinds & 8) {
    // A list's words; a list of numbers (8 | 4) reads each as one.
    const words = raw.split(/\s+/).filter(Boolean);
    return kinds & 4
      ? words.map((word) => (Number.isNaN(Number(word)) ? word : Number(word)))
      : words;
  }
  if (kinds & 2) return raw;
  return kinds & 4 && !Number.isNaN(number) ? number : absent;
}

/** The root's props and models a page reads and sets as properties. */
const publicNames = (f: Family) => [
  ...Object.keys(f.root.p ?? {}).filter((name) => name !== "id" && !/^default[A-Z]/.test(name)),
  ...Object.keys(f.models ?? {}),
];

/** The complex values given to the parts an element made (`nest.ts` `part`), by their node. */
export const given = new WeakMap<Element, Readonly<Record<string, unknown>>>();

/** A root prop's or model's name as a page uses it: its property, its attribute in kebab case. */
const publicOf = (f: Family, name: string) => f.al?.[name] ?? name;

let sequence = 0;

/* ── One part on the page ────────────────────────────────────────────────────────────────────── */

export interface Inst {
  /** Its part's plan. */
  readonly d: Part;
  /** The consumer's node marked as the part (the element itself for the root). */
  readonly e: HTMLElement;
  /** The part around it that provides what it reads (`within`). */
  u: Inst | undefined;
  /** Its place among its kind (`index()`). */
  i: number | undefined;
  /** Its own models' values, once changed. */
  readonly l: Map<string, unknown>;
  /** Its own values (`own`). */
  readonly v: Map<string, unknown>;
  /** The elements it names (`ref`). */
  readonly r: Map<string, Element>;
  /** Its own element, and the one the consumer's attributes go to. */
  o: Element | null;
  f: Element | null;
  /** The nodes it made, by their place in the plan, and the places rendered now. */
  readonly m: Map<string, Node>;
  readonly k: Set<string>;
  /** The nodes that are an element of the plan in this render. */
  readonly c: Set<Element>;
  /** The nodes written in this render, and every node written while it lives. */
  readonly a: Set<Element>;
  readonly w: Set<Element>;
  /** Listeners kept per node between renders: form resets, refused events. */
  readonly h: Map<string, (() => void) & { n?: Element }>;
  /** Its page behaviors, running. */
  readonly b: Run[];
  /** The props read in this render. */
  readonly p: Map<string, unknown>;
}

/** What a part's code reads while it renders, and its listeners as they run. */
export class X {
  declare readonly s: State;
  declare readonly n: Inst;
  /** What an `each` names. */
  declare readonly i?: ReadonlyMap<string, unknown>;
  /** The event a listener runs for. */
  declare readonly v?: Event;
  /** The props a part of another plan it renders (`use`) is given. */
  declare readonly g?: (name: string) => unknown;
  constructor(
    s: State,
    n: Inst,
    i?: ReadonlyMap<string, unknown>,
    v?: Event,
    g?: (name: string) => unknown,
  ) {
    Object.assign(this, { s, n, i, v, g });
  }
  /** The controller. */
  get c(): Dyn {
    return this.s.c as Dyn;
  }
  /** The part's prop. */
  p(name: string): Dyn {
    return (this.g ? this.g(name) : this.s.p(this.n, name)) as Dyn;
  }
  /** The same, with `items` named too. */
  at(items: ReadonlyMap<string, unknown>): X {
    return new X(this.s, this.n, items, this.v, this.g);
  }
  /** An element the plan names. */
  ref(name: string): Element | undefined {
    return this.n.r.get(name) ?? this.s.R.get(name);
  }
  /** Sets one of the part's own values (`setOwn`). */
  so(name: string, value: unknown): void {
    if (this.n.v.has(name) && Object.is(this.n.v.get(name), value)) return;
    this.n.v.set(name, value);
    this.s.u();
  }
  /** Dispatches a part's event on its element. */
  emit(type: string, detail?: unknown): void {
    this.n.e.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }
}

/** A part's attribute as the consumer wrote it, on the element its attributes go to. */
export const attr = (x: X, name: string, root?: 1) => {
  // Or, from another part, as the consumer wrote it on the root (`rootAttr`).
  const n = root ? x.s.r : x.n;
  return consumerAttribute(n.f ?? n.e, name) ?? undefined;
};

/**
 * The attributes that name and describe an element. Written on `<wui-x>`, they are the control's:
 * the element the consumer's attributes go to (`fa`), where that is not the element itself (an
 * input's `<input>`, a button's `<button>`), as the other runtimes put them there; or Core's, where
 * the controller reads them (a number input's label). The element itself then has them empty,
 * which names and describes nothing: not taken off, so that the consumer taking one off is a change
 * the element hears, while the consumer's value stays readable (`consumerAttribute`).
 */
const NAMING = ["aria-label", "aria-labelledby", "aria-describedby"] as const;

/** The elements whose render now wrote their root's `fa` element: they are not the control. */
const forwarding = new WeakSet<State>();

/** The naming attributes `<wui-x>` has that are not its own (`NAMING`): emptied on it. */
function notOwnNames(s: State, all: boolean): string[] {
  return NAMING.filter(
    (name) => consumerAttribute(s.h, name) !== null && (all || s.f.names?.includes(name)),
  );
}

/** What `w` writes beside Core's props. */
export interface Extra {
  /** Attributes under the consumer's own (`type="button"`), and over Core's. */
  readonly d?: Readonly<Record<string, unknown>>;
  readonly a?: Readonly<Record<string, unknown>>;
  readonly s?: Readonly<Record<string, unknown>>;
  /** The plan's listeners: they run before Core's, each skipped once the event is prevented. */
  readonly on?: Readonly<Record<string, (event: Event) => void>>;
  /** It holds DOM properties: written again after the browser changes them (a checkbox). */
  readonly pc?: 1;
  /**
   * The root's element the consumer's attributes go to, not the element itself (an `<input>`):
   * the naming attributes written on the element are its (`NAMING`), over Core's.
   */
  readonly fa?: 1;
  /** The element itself as the root's outermost element, which the consumer's attributes do not go to. */
  readonly hn?: 1;
}

const TYPED = /^(button|input)$/;

/** Writes Core's props (`core`), the plan's classes and `extra` onto `node`, as the part's. */
export function w(
  x: X,
  node: Element,
  core: unknown,
  classes: readonly unknown[],
  extra?: Extra,
): void {
  const props = (core ?? {}) as {
    attributes?: object;
    style?: object;
    listeners?: Record<string, (event: Event) => void>;
  };
  const attributes: Record<string, unknown> = {};
  // A button's own `type` is not given to an element of another tag the consumer wrote for it.
  for (const [name, value] of Object.entries(extra?.d ?? {}))
    if (consumerAttribute(node, name) === null && (name !== "type" || TYPED.test(node.localName)))
      attributes[name] = value;
  Object.assign(attributes, props.attributes, extra?.a);
  const { s } = x;
  if (x.n === s.r && node !== s.h && extra?.fa) {
    // A name the controller reads it writes itself, where it belongs.
    for (const name of NAMING) {
      const value = consumerAttribute(s.h, name);
      if (value !== null && !s.f.names?.includes(name) && consumerAttribute(node, name) === null)
        attributes[name] = value;
    }
    forwarding.add(s);
  } else if (x.n === s.r && node === s.h)
    for (const name of notOwnNames(s, extra?.hn === 1))
      if (attributes[name] === undefined) attributes[name] = "";
  const listeners: Record<string, (event: Event) => void> = {};
  const on = extra?.on ?? {};
  for (const type of new Set([
    ...Object.keys(props.listeners ?? {}),
    ...Object.keys(on),
    ...(extra?.pc ? ["change"] : []),
  ]))
    listeners[type] = (event) => {
      if (!event.defaultPrevented) on[type]?.(event);
      if (!event.defaultPrevented) props.listeners?.[type]?.(event);
    };
  patch(
    node,
    { attributes, listeners, style: { ...props.style, ...extra?.s } },
    classes.filter((each): each is string => typeof each === "string"),
    () => x.s.u(),
  );
  x.n.a.add(node);
  x.n.w.add(node);
}

/* ── An element's state ──────────────────────────────────────────────────────────────────────── */

const states = new WeakMap<object, State>();

/** The state of a WeiUI element, for the helpers that work on it. */
export const stateOf = (element: object) => states.get(element);

export const variants = new WeakMap<
  Element,
  Readonly<Record<string, Readonly<Record<string, unknown>>>>
>();
const NONE: ReadonlySet<Element> = new Set();

export class State {
  /** The controller (`models.ts`). */
  c: unknown;
  /** The root part. */
  r: Inst;
  /** Every part on the page, in document order, by its node. */
  readonly I = new Map<Element, Inst>();
  /** The elements the parts name, shared between them. */
  readonly R = new Map<string, Element>();
  /** What the helpers keep between renders (collections told, fragments made): the controller's. */
  readonly k = new Map<string, unknown>();
  /** The models' values the page set (a property, or an attribute changed later). */
  readonly L = new Map<string, unknown>();
  /**
   * The models' values the element holds otherwise: Core's at first, then each change a user
   * asked for and the page let through (`models.ts`).
   */
  readonly H = new Map<string, unknown>();
  /** Props given as properties: complex values (and a form-associated element's `disabled`). */
  readonly G = new Map<string, unknown>();
  /** Elements whose controller reads this one's (`context`): they update after it. */
  readonly D = new Set<State>();
  /** What it uses beyond itself (a page's announcer): told as it connects and disconnects. */
  readonly y = new Set<{ on(): void; off(): void }>();
  #id: string | undefined;
  #on = false;
  #ready = false;
  #obs: MutationObserver | undefined;
  #busy = false;
  /** `u`, as one function: what a listener that is running waits to run once (`held`). */
  readonly #later = () => this.u();
  #again = false;

  constructor(
    /** The element. */
    readonly h: HTMLElement,
    /** Its family's compiled plan. */
    readonly f: Family,
  ) {
    this.r = this.a(f.root, h);
  }

  /** The ID Core derives the parts' IDs from: the element's own, or one made once. */
  id(): string {
    this.#id ??= this.h.id || `wui-${this.f.t}-${++sequence}`;
    return this.#id;
  }

  /** Connected. */
  on(): void {
    // Put in again by a move that left it as it was (`disconnectedCallback`).
    if (this.#on) {
      this.u();
      return;
    }
    if (!this.#ready) {
      // A model's attribute written in the HTML (a command palette's `open`), heard before the
      // element was ready, is the page's value, as the same attribute changed later is (`attr`).
      // Not where a prop it starts from reads that attribute (a dialog's `open`, its
      // `defaultOpen`): there the attribute is where the model starts, not a value held.
      for (const [model, [kinds, , , from]] of Object.entries(this.f.models ?? {})) {
        const attribute = kebab(publicOf(this.f, model));
        const raw = consumerAttribute(this.h, attribute);
        // A complex value (a file list) is the property alone.
        if (raw === null || kinds & 16 || this.L.has(model)) continue;
        const read = from === undefined ? undefined : (this.f.root.p?.[from]?.[3] ?? from);
        if (read !== undefined && kebab(publicOf(this.f, read)) === attribute) continue;
        this.L.set(model, parse(raw, kinds, undefined, this.f.dy));
      }
      // A property a page set before the element was defined shadows the class's accessor.
      const own = this.h as unknown as Record<string, unknown>;
      for (const name of publicNames(this.f).map((each) => publicOf(this.f, each)))
        if (Object.hasOwn(own, name)) {
          const value = own[name];
          delete own[name];
          own[name] = value;
        }
      this.#ready = true;
    }
    this.#on = true;
    for (const each of this.y) each.on();
    // Initial generated children are already accounted for by the render loop.
    // Still observe synchronous changes made by a consumer's connected callback.
    const changedByConsumer = (records: MutationRecord[], initial = false) => {
      let changed = false;
      for (const record of records) {
        const { attributeName: name, target } = record;
        if (name === null) {
          if (
            initial &&
            (isGen(target) ||
              (record.type === "childList" &&
                [...record.addedNodes, ...record.removedNodes].every(isGen)))
          )
            continue;
          changed = true;
        } else if (name !== "style" && name !== "class" && !isOwnWrite(target as Element, name)) {
          noteConsumerChange(target as Element, name);
          changed = true;
        }
      }
      return changed;
    };
    this.#obs = new MutationObserver((records) => {
      if (changedByConsumer(records)) this.u();
    });
    this.#obs.observe(this.h, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
    });
    this.u();
    if (this.#on && changedByConsumer(this.#obs.takeRecords(), true)) this.u();
  }

  /** Disconnected: everything written taken off but what the consumer's nodes keep. */
  off(): void {
    this.#on = false;
    this.#obs?.disconnect();
    for (const n of this.I.values()) this.rl(n, false);
    this.I.clear();
    this.r = this.a(this.f.root, this.h);
    this.f.cb?.o(this);
    this.k.clear();
    for (const each of this.y) each.off();
  }

  /** Brings every part up to date. Synchronous; a call while it runs is folded into it. */
  u(): void {
    if (!this.#on) return;
    if (held.depth > 0) {
      held.queue.add(this.#later);
      return;
    }
    if (this.#busy) {
      this.#again = true;
      return;
    }
    this.#busy = true;
    try {
      for (let round = 0; round < 10; round++) {
        this.#again = false;
        this.#render();
        if (this.#again) continue;
        // Effects run once the render has settled: a part made in it (a confirmation's buttons,
        // rendered in the round after their holder was made) is on the page for them. What they
        // change is rendered in another round.
        for (const n of this.I.values()) for (const run of n.b) run.after?.();
        if (!this.#again) break;
      }
    } finally {
      this.#busy = false;
    }
    for (const dependent of this.D)
      if (dependent.h.isConnected) dependent.u();
      else this.D.delete(dependent);
  }

  #render(): void {
    const f = this.f;
    const b = f.cb;
    if (b?.w(this)) return;
    if (f.pd?.(this)) b?.d(this);
    this.R.clear();
    for (const n of this.I.values()) {
      n.p.clear();
      n.r.clear();
      n.o = this.#own(n);
      n.f = (n.d.fw && this.m(n, n.d.fw)) || n.o;
    }
    // What the controller is created with (the items it collects) is known before it is.
    if (this.c === undefined) f.pre?.(this);
    b?.e(this);
    for (const n of this.I.values()) {
      for (const [name, m] of n.d.rf ?? []) {
        const node = m === 0 ? n.o : this.m(n, m);
        if (node) {
          n.r.set(name, node);
          this.R.set(name, node);
        }
      }
    }
    f.pre?.(this);
    b?.b(this);
    for (const n of this.I.values()) {
      if (n.b.length === 0)
        for (const [behavior, spec] of n.d.b ?? [])
          n.b.push((behavior as (s: State, n: Inst, spec: unknown) => Run)(this, n, spec));
      for (const run of n.b) run.before?.();
    }
    forwarding.delete(this);
    for (const n of this.I.values()) {
      n.a.clear();
      n.c.clear();
      n.k.clear();
      const x = new X(this, n);
      // A part rendered only while its `when` holds stays on the page, hidden: the consumer wrote it.
      if (n.d.when && !n.d.when(x)) w(x, n.e, { attributes: { hidden: true } }, []);
      else
        n.d.r?.(
          x,
          n.d.fr && n.e.parentNode
            ? { c: n.e.parentNode, k: n.e.previousSibling, m: false }
            : { c: n.e, k: null, m: false },
        );
      // The element, where nothing of the root is written on it (an input's): the names that are
      // the control's are taken off it (`NAMING`).
      if (n === this.r && !n.a.has(this.h)) {
        const off = notOwnNames(this, forwarding.has(this));
        if (off.length > 0)
          w(x, this.h, { attributes: Object.fromEntries(off.map((name) => [name, ""])) }, []);
      }
      // What it wrote before and not now is taken off; what it made and renders no more goes.
      for (const node of n.w)
        if (!n.a.has(node)) {
          // A node it made goes as it is: an event on its way up still reads what it was.
          unpatch(node, !isGen(node));
          n.w.delete(node);
        }
      for (const [key, node] of [...n.m])
        if (!n.k.has(key)) {
          n.m.delete(key);
          node.parentNode?.removeChild(node);
        }
    }
    f.post?.(this);
    b?.a(this);
  }

  /** Takes a part off the page: its listeners always, and with `again` what it wrote. */
  rl(n: Inst, again: boolean): void {
    for (const run of n.b) run.dispose();
    n.b.length = 0;
    for (const off of n.h.values()) off();
    n.h.clear();
    for (const node of n.w) unpatch(node, again);
    n.w.clear();
    for (const node of n.m.values()) node.parentNode?.removeChild(node);
    n.m.clear();
  }

  /* ── Props ───────────────────────────────────────────────────────────────────────────────── */

  /**
   * A part's prop: for the root, its property, its attribute, else its own element's; for any
   * other part, `data-<name>` on its element, else that element's own attribute.
   */
  p(n: Inst, name: string): unknown {
    if (n.p.has(name)) return n.p.get(name);
    const spec = n.d.p?.[name];
    let value: unknown;
    // A root model read as a prop: the page's value, where the page holds it (a prompt's
    // attachments, which the page sets as it uploads them).
    if (!spec && n === this.r && this.f.models?.[name]) value = this.L.get(name);
    if (spec) {
      const [kinds, absent, text, model] = spec;
      const key = model ?? name;
      let raw: string | null = null;
      if (n === this.r) {
        if (this.G.has(name)) value = this.G.get(name);
        else raw = consumerAttribute(this.h, kebab(publicOf(this.f, key)));
        const own = n.f ?? n.o;
        if (raw === null && own && own !== this.h && key in own)
          raw = consumerAttribute(own, key.toLowerCase());
      } else if (given.get(n.e) && key in (given.get(n.e) as object))
        // A part it made, given a value no attribute can carry (a task list's task).
        value = (given.get(n.e) as Record<string, unknown>)[key];
      else
        for (const node of new Set([n.e, n.f ?? n.e])) {
          raw = consumerAttribute(node, `data-${kebab(key)}`);
          if (raw === null && key in node) raw = consumerAttribute(node, key.toLowerCase());
          if (raw !== null) break;
        }
      if (raw === null && text) {
        const node = this.m(n, text);
        raw = node ? ctext(node) || null : null;
      }
      if (value === undefined)
        value =
          raw === null
            ? (variants.get(this.h)?.[n.d.n]?.[name] ?? absent)
            : parse(raw, kinds, absent, this.f.dy);
    }
    n.p.set(name, value);
    return value;
  }

  /** A root prop or a model, as its property reads it. */
  get(name: string): unknown {
    if (this.f.models?.[name]) return this.f.cb?.mv(this, name);
    this.r.p.delete(name);
    return this.p(this.r, name);
  }

  /** Sets a root prop or a model, as its property does: a model without an event. */
  set(name: string, value: unknown): void {
    const spec = this.f.root.p?.[name];
    if (this.f.models?.[name]) this.L.set(name, value);
    // A complex value (a function, an object) is the property alone.
    else if (!spec || spec[0] & 16) {
      this.G.set(name, value);
      this.f.cb?.g(this);
    } else {
      // A scalar is its attribute, as a native element's reflected property is.
      // Written only when it changes: a write is a mutation, and the element around a nested
      // one (a date picker's calendar, given a new `Date` each render) would render again for it.
      const attribute = kebab(publicOf(this.f, name));
      if (value === undefined || value === null || value === false) {
        if (this.h.hasAttribute(attribute)) this.h.removeAttribute(attribute);
      } else {
        // A list by spaces, a day as a date (`day.ts`).
        const text = value === true ? "" : (this.f.dy?.t(value) ?? [value].flat().join(" "));
        if (this.h.getAttribute(attribute) !== text) this.h.setAttribute(attribute, text);
      }
    }
    this.u();
  }

  /** An attribute changed: a model's sets the model, as a property does, and dispatches nothing. */
  attr(name: string, value: string | null): void {
    if (!this.#ready) return;
    for (const [model, [kinds]] of Object.entries(this.f.models ?? {}))
      if (kebab(model) === name) this.L.set(model, parse(value, kinds, undefined, this.f.dy));
    this.u();
  }

  /* ── Finding the parts ───────────────────────────────────────────────────────────────────── */

  /** A part on the page: `e`, as the part `d`. */
  a(d: Part, e: HTMLElement): Inst {
    const n: Inst = {
      d,
      e,
      u: undefined,
      i: undefined,
      l: new Map(),
      v: new Map(),
      r: new Map(),
      o: null,
      f: null,
      m: new Map(),
      k: new Set(),
      c: new Set(),
      a: new Set(),
      w: new Set(),
      h: new Map(),
      b: [],
      p: new Map(),
    };
    this.I.set(e, n);
    return n;
  }

  /** The part instance whose node is the nearest around `node`. */
  #nearest(node: Element): Inst | undefined {
    for (let up = node.parentElement; up; up = up.parentElement) {
      const n = this.I.get(up);
      if (n) return n;
    }
    return undefined;
  }

  /**
   * The consumer's node a plan element is: one marked with its specification part, or a form
   * control of its tag (or a root's own element) that no `data-part` marks, among the part's own
   * content, not one of `claimed`.
   */
  m(n: Inst, [tag, part, own]: Match, claimed = NONE): Element | null {
    // By its tag too: the root's own element, and the one the root forwards to (a chip's button,
    // which the consumer writes, carrying what is forwarded).
    const byTag =
      BY_TAG.test(tag) ||
      (own === 1 && n === this.r) ||
      (n === this.r && n.d.fw !== undefined && n.d.fw[0] === tag && n.d.fw[1] === part);
    if (!part && !byTag) return null;
    for (const node of Array.from(n.e.querySelectorAll(part ? "*" : tag))) {
      const marked = consumerAttribute(node, "data-part");
      // What it is, before whose it is: that walks up the page, for each node of a long list.
      if (!(part && marked === part) && !(byTag && marked === null && node.localName === tag))
        continue;
      if (claimed.has(node) || this.I.has(node) || isGen(node)) continue;
      if (ownerOf(node, marked) === this.h && this.#nearest(node) === n) return node;
    }
    return null;
  }

  /** The node that is a part's own element before it renders: rendering may set another. */
  #own(n: Inst): Element | null {
    return n !== this.r ? n.e : (n.d.o && this.m(n, n.d.o)) || this.h;
  }
}

/* ── The element ─────────────────────────────────────────────────────────────────────────────── */

/**
 * The base of every element. A generated family class sets `static family`; its properties are
 * defined from the family as it is registered (`define`); everything else is the state's.
 */
export class WuiElement<Events extends object = HTMLElementEventMap> extends Base {
  /** The family's parts, models and controller (set by each generated class). */
  static readonly family: Family;

  override addEventListener<Type extends keyof Events>(
    type: Type,
    listener: (this: this, event: Events[Type]) => unknown,
    options?: boolean | AddEventListenerOptions,
  ): void;
  override addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  override addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void {
    super.addEventListener(type, listener, options);
    this.#hear(type, listener, true);
  }
  override removeEventListener<Type extends keyof Events>(
    type: Type,
    listener: (this: this, event: Events[Type]) => unknown,
    options?: boolean | EventListenerOptions,
  ): void;
  override removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
  override removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void {
    super.removeEventListener(type, listener, options);
    this.#hear(type, listener, false);
  }

  #hear(type: string, listener: unknown, on: boolean): void {
    const s = states.get(this);
    s?.f.h?.(s, type, listener, on);
  }

  constructor() {
    super();
    states.set(this, new State(this, (this.constructor as typeof WuiElement).family));
  }

  attributeChangedCallback(name: string, before: string | null, after: string | null): void {
    if (before !== after) states.get(this)?.attr(name, after);
  }

  connectedCallback(): void {
    states.get(this)?.on();
  }

  disconnectedCallback(): void {
    // On the page still: Core moved the page's toasts (`hosted.ts`) in a browser without
    // `moveBefore`. A toast's timer goes on, and it is not read out a second time.
    if (this.isConnected && this.closest("[data-wui-toast-host]")) return;
    states.get(this)?.off();
  }

  /** Moved in one piece (`moveBefore`): nothing in it starts over; what is around it may differ. */
  connectedMoveCallback(): void {
    states.get(this)?.u();
  }

  /** Brings every part up to date with its controller and the page. */
  update(): void {
    states.get(this)?.u();
  }
}

/**
 * Registers `tag` as `element`, unless the page has no custom elements or already has `tag`; its
 * properties first, one per root prop and model, each read and set through the state, and its
 * observed attributes: those of its scalar props and of its models.
 */
export function define(
  tag: string,
  element: CustomElementConstructor & { readonly family: Family },
): void {
  if (typeof customElements === "undefined" || customElements.get(tag)) return;
  const f = element.family;
  Object.defineProperty(element, "observedAttributes", {
    value: publicNames(f)
      .filter((name) => f.models?.[name] || (f.root.p?.[name]?.[0] ?? 0) & 15)
      .map((name) => kebab(publicOf(f, name))),
  });
  // A member the element has already (a form control's `form`) stays; its attribute still counts.
  for (const name of publicNames(f))
    if (!(publicOf(f, name) in element.prototype))
      Object.defineProperty(element.prototype, publicOf(f, name), {
        configurable: true,
        get(this: HTMLElement) {
          return states.get(this)?.get(name);
        },
        set(this: HTMLElement, value: unknown) {
          states.get(this)?.set(name, value);
        },
      });
  customElements.define(tag, element);
}
