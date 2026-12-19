/*
 * The shape of a component's machine-readable specification. Every entry is generated from the
 * Core controller that implements the component (`pnpm spec:update`), never written by hand: the
 * parts come from calling the controller's `get<Part>Props` methods in the states listed in
 * `samples.ts`, the options and methods from its TypeScript declarations.
 */

/** Whether a component's contract is promised (`stable`) or may still change (`preview`). */
export type ComponentStability = "stable" | "preview";

/** One attribute a part was seen to carry. */
export interface SpecAttribute {
  readonly name: string;
  /**
   * The values seen, for an attribute that takes one of a few words (`data-state`,
   * `aria-orientation`, a boolean): sorted. Absent for free values — IDs, labels, numbers.
   */
  readonly values?: readonly string[];
}

/** One part of a component: an element its runtime renders and Core describes. */
export interface SpecPart {
  /** Its `data-part`; for props that mark no part of their own, the name of the method. */
  readonly name: string;
  /**
   * The part whose element holds it; `null` for a top-level part (`root`, or a sibling of it such
   * as an overlay). From `src/spec/parents.ts`; absent on an unmarked part, which has no element
   * of its own.
   */
  readonly parent?: string | null;
  /**
   * The parts that may sit between it and its `parent`, one of them at a time and each optional:
   * wrappers the owner may put it in or leave out (a menu's item in a `group`, or straight in the
   * `content`). `parent` stays the part it must be inside; the element around it is that part or
   * one of these, and the one of these sits in `parent` itself. From `src/spec/parents.ts`;
   * absent where nothing may come between.
   */
  readonly via?: readonly string[];
  /** The controller methods that give its props. */
  readonly methods: readonly string[];
  /** Whether it carries no `data-part`: props a runtime merges onto an element of another part. */
  readonly unmarked?: true;
  /** The `role`s it was seen with, sorted. */
  readonly roles: readonly string[];
  /** Every other attribute it was seen with, `data-part` and `data-wui-component` aside; sorted. */
  readonly attributes: readonly SpecAttribute[];
  /** The events it listens to, sorted. */
  readonly listeners: readonly string[];
  /** The style properties it sets, sorted. */
  readonly style: readonly string[];
}

/** One option of the controller's factory. */
export interface SpecOption {
  readonly name: string;
  /** Its type, as the declaration writes it. */
  readonly type: string;
  readonly optional: boolean;
  /** Its `@default` tag, when it has one. */
  readonly default?: string;
  readonly description?: string;
}

/** One method of the controller other than its part props and `getState`/`subscribe`. */
export interface SpecMethod {
  readonly name: string;
  readonly description?: string;
}

/** A key, pressed on a part, and what it does. */
export interface SpecKeyboardScenario {
  readonly part: string;
  readonly keys: readonly string[];
  readonly effect: string;
}

/**
 * What is true of a component that its controller cannot tell by being called. Written by hand in
 * `facts.ts` and copied into the specification; empty until the work that establishes each fact
 * (ROADMAP K: behavior scenarios across runtimes; server rendering) fills it in.
 */
export interface ComponentFacts {
  /** The keys the component answers to, part by part. */
  readonly keyboard?: readonly SpecKeyboardScenario[];
  /**
   * The behavior scenarios every runtime runs for it, by id (`packages/scenarios`): each one a
   * user's action and what assistive technology must then find, guaranteed by every runtime that
   * passes it. A runtime's known failures are listed with its run, not here.
   */
  readonly scenarios?: readonly string[];
  /** Whether its parts render on the server as they hydrate, and what to know when they do not. */
  readonly serverRendering?: { readonly safe: boolean; readonly note?: string };
}

/** One Core controller, as its specification. */
export interface ComponentSpec {
  /** The controller's name: its factory's, without `create` and `Controller`. */
  readonly name: string;
  /** The factory that creates it. */
  readonly factory: string;
  /** The `data-wui-component` its parts carry; `null` for props that mark no part. */
  readonly component: string | null;
  /** From the registry's status for the component: `stable` there is stable here. */
  readonly stability: ComponentStability;
  readonly options: readonly SpecOption[];
  readonly methods: readonly SpecMethod[];
  readonly parts: readonly SpecPart[];
  readonly facts: ComponentFacts;
}
