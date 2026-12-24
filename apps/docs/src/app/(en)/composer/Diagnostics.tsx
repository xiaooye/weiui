"use client";

/*
 * The design's accessibility diagnostics in the workbench: when they are worked out (once the canvas
 * has drawn, when the page is idle), the entry that counts them and lists them all, and a node's
 * own in the properties panel. Every judgement is Core's `inspect`; see `diagnostics-model.ts`.
 */
import type { DesignNode, Document, Language } from "@weiui/composer-engine";
import { inspect } from "@weiui/core/inspect";
import { Button, Popover, PopoverContent, PopoverTrigger } from "@weiui/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type ComposerMessages, composerMessages } from "../../../i18n/composer";
import { format } from "../../../i18n/format";
import {
  closedLayers,
  type Diagnosed,
  type Diagnostic,
  diagnose,
  fieldFor,
  isInspectCode,
  ofRevision,
  shownOf,
} from "./diagnostics-model";
import { nodeOf } from "./model";

/** How long the canvas stays still before a run is asked for; it then waits for an idle moment. */
const QUIET_MS = 150;
/** A run happens within this long even on a page that is never idle. */
const IDLE_LIMIT_MS = 1000;

const same = (a: Diagnosed | undefined, b: Diagnosed) =>
  !!a && JSON.stringify(a) === JSON.stringify(b);

/**
 * Runs Core's `inspect` over the page after the canvas has drawn a revision (`drawn`), once it has
 * been still for a moment and the page is idle, and keeps the result with the revision it is of.
 *
 * - `shown` is what the workbench shows (`shownOf`): the last result, kept while `doc` is checked
 *   again and replaced whole when the new one comes; a node `doc` no longer has has no problems.
 * - `checking` says a newer revision than `shown`'s is still to be checked.
 * - `now` is the result of the revision on screen and of no other (`ofRevision`): the last one
 *   when it is that revision's, else one worked out at once; undefined when the canvas has not
 *   drawn that revision (Copy for agent then hands on `null`, never an older list).
 */
export function useDiagnostics(revision: string, doc: Document) {
  const [result, setResult] = useState<Diagnosed>();
  const latest = useRef(revision);
  latest.current = revision;
  const canvas = useRef<{
    design: Element;
    shown: Document;
    revision: string;
    locale: Language;
  }>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const idle = useRef<() => void>(undefined);

  const cancel = useCallback(() => {
    clearTimeout(timer.current);
    idle.current?.();
    idle.current = undefined;
  }, []);
  const run = useCallback((): Diagnosed | undefined => {
    const at = canvas.current;
    if (!at?.design.isConnected || at.revision !== latest.current) return undefined;
    const start = performance.now();
    const next: Diagnosed = {
      revision: at.revision,
      diagnostics: diagnose(inspect(document), at.design, at.shown, at.locale),
      closed: closedLayers(at.shown),
    };
    performance.measure("wc-diagnostics", { start, end: performance.now() });
    setResult((last) => (same(last, next) ? last : next));
    return next;
  }, []);
  const drawn = useCallback(
    (design: Element, shown: Document, locale: Language) => {
      canvas.current = { design, shown, revision: latest.current, locale };
      cancel();
      timer.current = setTimeout(() => {
        if (typeof requestIdleCallback === "function") {
          const handle = requestIdleCallback(() => run(), { timeout: IDLE_LIMIT_MS });
          idle.current = () => cancelIdleCallback(handle);
        } else {
          const handle = setTimeout(run, 0);
          idle.current = () => clearTimeout(handle);
        }
      }, QUIET_MS);
    },
    [cancel, run],
  );
  useEffect(() => cancel, [cancel]);
  const shown = useMemo(() => shownOf(result, doc), [result, doc]);
  const checking = result?.revision !== revision;
  const now = useCallback(() => ofRevision(result, latest.current) ?? run(), [result, run]);
  return { shown, checking, drawn, now };
}

const countText = (d: ComposerMessages["diagnostics"], count: number) =>
  count === 0 ? d.none : count === 1 ? d.one : format(d.some, { count });

/** What a code means and how to fix it, in the workbench's language; Core's own text otherwise. */
function textOf(d: ComposerMessages["diagnostics"], diagnostic: Diagnostic) {
  if (isInspectCode(diagnostic.code)) return d.codes[diagnostic.code];
  return { what: diagnostic.message, fix: "" };
}

/**
 * The workbench's entry to the design's diagnostics: always in the bar, as wide whatever it says,
 * so that a count that changes moves nothing. It opens the list of them all; Escape closes it and
 * focus goes back to the entry.
 *
 * `result` is what is shown (`shownOf`): while a change is checked again (`checking`) the count and
 * the list stay as they were and the entry is only marked busy (`aria-busy` around it, and a line
 * drawn over its edge that takes no room). "Checking" is said only before there has been any
 * result. A new result is said politely, once, when its count differs from the one shown until
 * then.
 */
export function DiagnosticsEntry({
  result,
  checking,
  doc,
  locale,
  onSelect,
}: {
  result: Diagnosed | undefined;
  checking: boolean;
  doc: Document;
  locale: Language;
  onSelect(id: string): void;
}) {
  const d = composerMessages(locale).diagnostics;
  const [open, setOpen] = useState(false);
  const count = result?.diagnostics.length;
  const label = count === undefined ? d.checking : countText(d, count);
  // `told` follows the count shown; it is said only when a finished check changed it. A count
  // that drops while checking (a node removed) is taken in quietly, and so is the first one.
  const [said, setSaid] = useState("");
  const told = useRef<number>(undefined);
  useEffect(() => {
    if (count === undefined) return;
    if (!checking && told.current !== undefined && told.current !== count)
      setSaid(countText(d, count));
    told.current = count;
  }, [count, checking, d]);
  const closed = result?.closed ?? [];
  return (
    // Busy around the entry and what it says (a Button keeps `aria-busy` for its own `loading`).
    <span className="wc-diagnostics" aria-busy={checking || undefined}>
      <Popover open={open} onOpenChange={setOpen} side="bottom" align="end">
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="wc-diagnostics-entry"
            data-count={count}
            data-checked={count === undefined ? "checking" : count ? "issues" : "clear"}
          >
            {/* Every text the entry can say, in one cell: it is as wide as the widest of them. */}
            <span className="wc-diagnostics-face">
              <span className="wc-diagnostics-reserve" aria-hidden="true">
                <span>{`⚠ ${format(d.some, { count: 999 })}`}</span>
                <span>{`✓ ${d.none}`}</span>
                <span>{`… ${d.checking}`}</span>
              </span>
              <span className="wc-diagnostics-label">
                <span aria-hidden="true">{count === undefined ? "… " : count ? "⚠ " : "✓ "}</span>
                {label}
              </span>
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="wc-diagnostics-pop" aria-label={d.listLabel}>
          <p className="wc-diagnostics-head">
            <strong>{label}</strong>
          </p>
          {closed.length > 0 && (
            <p className="wc-help" data-closed={closed.length}>
              <span aria-hidden="true">ⓘ </span>
              {format(d.closedNote, { count: closed.length })}
            </p>
          )}
          {result && result.diagnostics.length > 0 && (
            <ul className="wc-diagnostics-list">
              {result.diagnostics.map((each) => (
                <li key={`${each.nodeId}:${each.code}:${each.component}:${each.part}`}>
                  <Button
                    variant="ghost"
                    className="wc-diagnostic-item"
                    data-diagnostic={each.code}
                    data-node={each.nodeId}
                    onClick={() => {
                      setOpen(false);
                      onSelect(each.nodeId);
                    }}
                  >
                    <code>{each.code}</code>
                    <span>
                      {`${nodeOf(doc, each.nodeId)?.component ?? each.component} · ${each.nodeId}: `}
                      {textOf(d, each).what}
                    </span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </PopoverContent>
      </Popover>
      <span className="wc-visually-hidden" role="status" data-diagnostics-said="">
        {said}
      </span>
    </span>
  );
}

/** A node's own diagnostics, in its properties panel: what, how to fix it, the docs, its field. */
export function NodeDiagnostics({
  node,
  diagnostics,
  t,
}: {
  node: DesignNode;
  diagnostics: readonly Diagnostic[];
  t: ComposerMessages;
}) {
  const d = t.diagnostics;
  if (diagnostics.length === 0) return null;
  return (
    <section className="wc-node-diagnostics" aria-labelledby="wc-node-diagnostics-title">
      <h3 id="wc-node-diagnostics-title">
        <span aria-hidden="true">⚠ </span>
        {countText(d, diagnostics.length)}
      </h3>
      <ul>
        {diagnostics.map((each) => {
          const text = textOf(d, each);
          const field = fieldFor(node, each);
          return (
            <li key={`${each.code}:${each.component}:${each.part}`} data-diagnostic={each.code}>
              <p>
                <code>{each.code}</code> {text.what}
              </p>
              {text.fix && <p className="wc-help">{text.fix}</p>}
              <div className="wc-row">
                <a className="wc-diagnostic-docs" href={each.docs} target="_blank" rel="noreferrer">
                  {format(d.docs, { code: each.code })}
                  <span className="wc-visually-hidden"> {d.newTab}</span>
                </a>
                {field && (
                  <Button
                    size="sm"
                    variant="outline"
                    data-fill={field}
                    onClick={() => document.getElementById(field)?.focus()}
                  >
                    {d.fill}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
