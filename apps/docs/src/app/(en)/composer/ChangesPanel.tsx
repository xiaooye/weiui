"use client";

import type { Change, Document, Language } from "@weiui/composer-engine";
import { Button } from "@weiui/react";
import type { RefObject } from "react";
import { type ComposerMessages, composerMessages } from "../../../i18n/composer";
import { format } from "../../../i18n/format";
import { nodeOf } from "./model";

/** One change a load made, said in the workbench's language. */
export function describeChange(change: Change, t: ComposerMessages): string {
  const show = (value: unknown) =>
    value === undefined ? t.none : typeof value === "string" ? value : JSON.stringify(value);
  const kinds = t.changeKinds;
  switch (change.type) {
    case "added":
      return format(kinds.added, { component: change.component, id: change.id });
    case "removed":
      return format(kinds.removed, { component: change.component, id: change.id });
    case "moved":
      return format(kinds.moved, {
        id: change.id,
        parent: change.parent,
        position: change.index + 1,
      });
    case "prop":
      return format(kinds.prop, {
        id: change.id,
        key: change.key,
        before: show(change.before),
        after: show(change.after),
      });
    case "text":
      return format(kinds.text, { id: change.id, before: change.before, after: change.after });
    case "layout":
      return format(kinds.layout, { id: change.id });
    case "field":
      return format(kinds.prop, {
        id: change.id,
        key: change.field,
        before: change.before === undefined ? show(undefined) : JSON.stringify(change.before),
        after: change.after === undefined ? show(undefined) : JSON.stringify(change.after),
      });
    case "replaced":
      return format(kinds.replaced, {
        id: change.id,
        before: change.before,
        after: change.after,
      });
    default:
      return format(kinds.document, {
        key: change.key,
        before: show(change.before),
        after: show(change.after),
      });
  }
}

/**
 * What the last load changed: each change, a node that is still there a button that selects it;
 * undoing the load while nothing came after it; Escape closes it.
 */
export function ChangesPanel({
  changes,
  doc,
  selection,
  locale,
  canUndoLoad,
  titleRef,
  onUndoLoad,
  onClose,
  onSelect,
}: {
  changes: readonly Change[];
  doc: Document;
  selection: readonly string[];
  locale: Language;
  canUndoLoad: boolean;
  titleRef?: RefObject<HTMLHeadingElement | null>;
  onUndoLoad(): void;
  onClose(): void;
  onSelect(id: string): void;
}) {
  const t = composerMessages(locale);
  return (
    <section
      className="wc-changes"
      aria-labelledby="wc-changes-title"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onClose();
        }
      }}
    >
      <div className="wc-row wc-changes-head">
        <h2 id="wc-changes-title" ref={titleRef} tabIndex={-1}>
          {t.changes}
        </h2>
        <div className="wc-row">
          <Button
            variant="outline"
            disabled={!canUndoLoad}
            aria-describedby={canUndoLoad ? undefined : "wc-undo-load-note"}
            onClick={onUndoLoad}
          >
            {t.undoLoad}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {t.closeChanges}
          </Button>
        </div>
      </div>
      {!canUndoLoad && (
        <p id="wc-undo-load-note" className="wc-help">
          {t.undoLoadLater}
        </p>
      )}
      <p className="wc-help">
        {changes.length ? format(t.changesCount, { count: changes.length }) : t.noChanges}
      </p>
      <ul>
        {changes.map((change) => {
          const text = describeChange(change, t);
          const id = "id" in change ? change.id : undefined;
          return (
            <li
              key={`${change.type}:${id ?? ""}:${"key" in change ? change.key : ""}`}
              data-change={change.type}
            >
              {id && change.type !== "removed" && nodeOf(doc, id) ? (
                <Button
                  variant="ghost"
                  className="wc-change"
                  aria-current={selection.includes(id) ? "true" : undefined}
                  onClick={() => onSelect(id)}
                >
                  <span aria-hidden="true">{change.type === "added" ? "＋" : "±"} </span>
                  {text}
                </Button>
              ) : (
                <span className="wc-change">
                  <span aria-hidden="true">− </span>
                  {text}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
