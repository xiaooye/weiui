"use client";

import type { Command, Document as DesignDocument, Issue } from "@weiui/composer-engine";
import { Button, Textarea } from "@weiui/react";
import { useEffect, useState } from "react";
import type { ComposerMessages } from "../../../i18n/composer";

/**
 * The data a view is drawn with here, as JSON: an application gives its own. Written by Apply or
 * Ctrl+Enter, as one step that can be undone; with none, what reads data shows nothing.
 */
export function SampleData({
  doc,
  t,
  commit,
}: {
  doc: DesignDocument;
  t: ComposerMessages;
  commit(commands: readonly Command[], verb?: string): Issue | undefined;
}) {
  const d = t.data;
  const shown = doc.data === undefined ? "" : JSON.stringify(doc.data, null, 2);
  const [draft, setDraft] = useState(shown);
  const [issue, setIssue] = useState<{ message: string; hint: string }>();
  useEffect(() => {
    setDraft(shown);
    setIssue(undefined);
  }, [shown]);
  const apply = () => {
    let value: unknown = null;
    if (draft.trim() !== "") {
      try {
        value = JSON.parse(draft);
      } catch {
        value = undefined;
      }
      if (typeof value !== "object" || value === null || Array.isArray(value)) {
        setIssue({ message: d.notObject, hint: d.hint });
        return;
      }
    }
    setIssue(
      commit([{ type: "data", value: value as Readonly<Record<string, unknown>> | null }], d.set),
    );
  };
  return (
    <details className="wc-data">
      <summary>{d.title}</summary>
      <div className="wc-field" data-invalid={issue ? "" : undefined}>
        <label htmlFor="wc-data" className="wc-label">
          {d.label}
        </label>
        <Textarea
          id="wc-data"
          className="wc-rows"
          rows={8}
          value={draft}
          onValueChange={setDraft}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || !(e.ctrlKey || e.metaKey) || e.nativeEvent.isComposing) return;
            e.preventDefault();
            apply();
          }}
          invalid={!!issue}
          aria-describedby={issue ? "wc-data-help wc-data-error" : "wc-data-help"}
          spellCheck={false}
        />
        <p id="wc-data-help" className="wc-help">
          {d.hint}
        </p>
        {issue && (
          <p id="wc-data-error" className="wc-issue" role="alert">
            <span aria-hidden="true">⚠ </span>
            <span>
              <strong>{issue.message}</strong> {issue.hint}
            </span>
          </p>
        )}
        <Button variant="outline" className="wc-rows-apply" onClick={apply}>
          {d.apply}
        </Button>
      </div>
    </details>
  );
}
