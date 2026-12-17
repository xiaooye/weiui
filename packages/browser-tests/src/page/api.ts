/*
 * What a fixture page and the Playwright side say to each other. Types only: the page imports
 * them, and so do the tests in Node.
 */

/** A role query a scenario made, as the browser's accessibility tree is asked it again. */
export interface QueryRecord {
  /** `getByRole`, `queryByRole` or `getAllByRole`. */
  readonly how: string;
  readonly role: string;
  /** The name asked for: text, or a pattern's `source` and `flags`. */
  readonly name?: string | { readonly source: string; readonly flags: string };
  /** The element the query was limited to (an index into `window.__wuiRefs`). */
  readonly within?: number;
  /** What the scenarios' own accessibility code found (indexes into `window.__wuiRefs`). */
  readonly results: readonly number[];
}

/** What the page asks of Playwright: real input, the real accessibility tree, an audit. */
export type HostCall =
  /** A real key press: a Playwright key (`"Shift+Tab"`, `"Space"`, `"a"`). */
  | { readonly kind: "key"; readonly key: string }
  /** A real pointer at a point of the viewport: a click (a tap on a touch project) or a move. */
  | {
      readonly kind: "pointer";
      readonly action: "click" | "move";
      readonly x: number;
      readonly y: number;
    }
  /** Moves the page's clock (Playwright's `page.clock`). */
  | { readonly kind: "advance"; readonly ms: number }
  /** Asks the browser's accessibility tree the queries made since the last call. */
  | { readonly kind: "check"; readonly queries: readonly QueryRecord[] }
  /** The page reached a state not seen before: audit it (axe, target sizes, reflow…). */
  | { readonly kind: "audit"; readonly label: string; readonly initial: boolean };

/** An interactive element too small for a finger, measured from layout. */
export interface SmallTarget {
  readonly who: string;
  readonly width: number;
  readonly height: number;
}

/** What breaks when the page is narrow and its text large. */
export interface ReflowReport {
  /** How far the page is wider than the viewport, in CSS pixels (0: no horizontal scrolling). */
  readonly overflow: number;
  /** The outermost elements that stick out of the viewport. */
  readonly outside: readonly string[];
  /** Elements whose text is cut off by an ancestor that does not scroll. */
  readonly clipped: readonly string[];
}

/** What a scenario run in the page came to. */
export type RunResult = { readonly ok: true } | { readonly ok: false; readonly error: string };

/** `window.__wui`: what a fixture page offers the tests. */
export interface FixturePage {
  readonly runtime: string;
  /** The fixtures this runtime has. */
  readonly fixtures: readonly string[];
  /** Whether the page's text follows the browser's text size (see `?text=`). */
  readonly textFollowsBrowser: boolean;
  /** Runs the scenario `Component/id`; with `audit`, every new state it reaches is audited. */
  run(key: string, options?: { audit?: boolean }): Promise<RunResult>;
  /**
   * Mounts `fixture` and audits it, then runs every scenario on it, auditing each state they
   * reach. Returns the scenarios that failed on the way (they are reported by the scenario run).
   */
  visit(fixture: string): Promise<Record<string, string>>;
  /** Mounts `fixture` and leaves it. */
  show(fixture: string): Promise<void>;
  /** `role "name"` of an element, as the scenarios describe it. */
  describe(element: Element): string;
  smallTargets(minimum: number): SmallTarget[];
  reflow(): ReflowReport;
  /** Interactive controls with no border or outline of their own in forced colors. */
  boundaryless(): string[];
  /** Focusable elements that show no outline when focused from the keyboard. */
  focusWithoutIndicator(): string[];
  /** Movement (transform, position, size) animated since the last call. */
  takeMotion(): string[];
}

declare global {
  interface Window {
    __wui?: FixturePage;
    __wuiHost?: (call: HostCall) => Promise<unknown>;
    __wuiRefs?: Element[];
  }
}
