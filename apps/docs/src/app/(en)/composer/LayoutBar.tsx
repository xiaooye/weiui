"use client";

import {
  type Command,
  catalog,
  type Document as DesignDocument,
  type Field,
  type Issue,
  type Language,
  type Layout,
  type LayoutPatch,
  type Value,
} from "@weiui/composer-engine";
import { boxlessReason } from "@weiui/genui/layout";
import { Button, Kbd, SelectItem } from "@weiui/react";
import { type ReactNode, useState } from "react";
import { format, messagesOf } from "../../../i18n";
import { Choice } from "./Inspector";
import {
  AlignPad,
  type LayoutMessages,
  LengthInput,
  Refusal,
  roveKeys,
  Segmented,
} from "./LayoutFields";
import {
  ARRANGEMENTS,
  type Arrangement,
  arrangementOf,
  barControlOf,
  DIRECTION_KEY,
  rearrange,
} from "./layout-model";
import { freshId, nodeOf } from "./model";

const UNSET = "\u0000unset";

type BarCommit = (
  commands: readonly Command[],
  options?: { verb?: string; select?: string },
) => Issue | undefined;

/** A value as the bar names it: its translation when there is one, else as written. */
function valueLabel(l: LayoutMessages, value: Value | undefined): string {
  const key = String(value);
  return Object.hasOwn(l.values, key) ? l.values[key as keyof typeof l.values] : key;
}

const propLabel = (l: LayoutMessages, key: string) =>
  Object.hasOwn(l.props, key) ? l.props[key as keyof typeof l.props] : key;

/**
 * The bar over the canvas for the selected node: for a flow container, how it lays out its
 * children (row, column or grid; its own props, read from its catalog entry; padding and the
 * alignment pad); for any other node with a box, hug or fill each way; and, for the selection,
 * wrapping it in a row, a column or a grid, or unwrapping a container.
 */
export function LayoutBar({
  doc,
  selection,
  selected,
  locale,
  solo = false,
  commit,
  wrap,
  unwrap,
  notify,
}: {
  doc: DesignDocument;
  selection: readonly string[];
  selected: string;
  locale: Language;
  solo?: boolean;
  commit: BarCommit;
  wrap(layout: Layout): void;
  unwrap(): void;
  notify(text: string): void;
}) {
  const t = messagesOf(locale).composer;
  const l = t.layoutPanel;
  const [refused, setRefused] = useState<{ id: string; key: string; issue: Issue }>();
  const node = selection.length === 1 ? nodeOf(doc, selected) : undefined;
  const entry = node ? catalog[node.component] : undefined;
  const kind = entry?.flow;
  const arrangement = node ? arrangementOf(node) : undefined;
  const boxed = node !== undefined && boxlessReason(node.component) === undefined;
  const issueOf = (key: string) =>
    refused && node && refused.id === node.id && refused.key === key ? refused.issue : undefined;

  const writeLayout = (key: string, patch: LayoutPatch) => {
    if (!node) return;
    const issue = commit([{ type: "layout", id: node.id, layout: patch }], {
      verb: l.updated,
      select: node.id,
    });
    setRefused(issue ? { id: node.id, key, issue } : undefined);
  };
  const writeProp = (field: Field, value: Value | undefined) => {
    if (!node) return;
    const issue = commit([{ type: "prop", id: node.id, key: field.key, value }], {
      verb: format(l.propChanged, {
        field: propLabel(l, field.key),
        value: valueLabel(l, value ?? field.default),
      }),
      select: node.id,
    });
    setRefused(issue ? { id: node.id, key: field.key, issue } : undefined);
  };
  const arrange = (to: Arrangement) => {
    if (!node) return;
    const found = rearrange(doc, node.id, to, freshId(doc));
    if ("blocked" in found) {
      if (found.blocked === "root") notify(l.rootRearrange);
      return;
    }
    commit(found.commands, { verb: l.rearranged, select: found.select });
  };

  const fieldControl = (field: Field) => {
    const control = barControlOf(field.type);
    if (!control || !node) return null;
    const id = `wc-bar-${field.key}`;
    const label = propLabel(l, field.key);
    const value = node.props?.[field.key];
    const issue = issueOf(field.key);
    const error = issue ? `${id}-error` : undefined;
    let shown: ReactNode;
    if (control.kind === "toggle") {
      const on = (value ?? field.default ?? false) === true;
      shown = (
        <Button
          id={id}
          size="sm"
          variant={on ? "soft" : "ghost"}
          aria-pressed={on}
          aria-describedby={error}
          onClick={() => writeProp(field, !on)}
        >
          {label}
        </Button>
      );
    } else if (control.options.length <= 4)
      shown = (
        <Segmented
          id={id}
          label={label}
          value={
            value === undefined
              ? field.default === undefined
                ? undefined
                : String(field.default)
              : String(value)
          }
          describedBy={error}
          invalid={!!issue}
          options={control.options.map((option) => ({
            value: String(option),
            label: valueLabel(l, option),
          }))}
          onPick={(raw) => {
            const option = control.options.find((each) => String(each) === raw);
            if (option !== undefined && option !== value) writeProp(field, option);
          }}
        />
      );
    else
      shown = (
        <Choice
          id={id}
          label={label}
          value={value === undefined ? UNSET : String(value)}
          describedBy={error}
          onValueChange={(raw) => {
            const option = control.options.find((each) => String(each) === raw);
            writeProp(field, raw === UNSET ? undefined : option);
          }}
        >
          <SelectItem className="wui-select__item" value={UNSET}>
            {field.default === undefined
              ? t.unset
              : format(t.defaultOption, { value: String(field.default) })}
          </SelectItem>
          {control.options.map((option) => (
            <SelectItem className="wui-select__item" key={option} value={String(option)}>
              {String(option)}
            </SelectItem>
          ))}
        </Choice>
      );
    return (
      <div key={field.key} className="wc-layoutbar-item" data-invalid={issue ? "" : undefined}>
        {shown}
        {issue && error && <Refusal id={error} issue={issue} />}
      </div>
    );
  };

  const wrapping: readonly [Layout, string, string][] = [
    ["row", t.wrapRow, "alt+r"],
    ["column", t.wrapColumn, "alt+c"],
    ["grid", t.wrapGrid, "alt+g"],
  ];
  return (
    <section className="wc-layoutbar" aria-label={l.bar}>
      {node && (
        <span className="wc-help wc-layoutbar-target">
          <code>{node.component}</code> {node.id}
        </span>
      )}
      {node && kind !== undefined && (
        <>
          <Segmented<Arrangement>
            id="wc-bar-arrangement"
            label={l.arrangement}
            value={arrangement}
            options={ARRANGEMENTS.map((value) => ({ value, label: l.arrangements[value] }))}
            onPick={(next) => {
              if (next !== arrangement) arrange(next);
            }}
          />
          {entry?.fields.filter((field) => field.key !== DIRECTION_KEY).map(fieldControl)}
          <div className="wc-layoutbar-item">
            <LengthInput
              id="wc-bar-padding"
              label={l.padding}
              value={typeof node.layout?.padding === "object" ? undefined : node.layout?.padding}
              issue={issueOf("padding")}
              l={l}
              onWrite={(next) => writeLayout("padding", { padding: next })}
            />
          </div>
          <div className="wc-layoutbar-item">
            <AlignPad
              id="wc-bar-pad"
              flow={arrangement ?? "column"}
              kind={kind}
              layout={node.layout}
              issue={issueOf("pad")}
              l={l}
              onWrite={(patch) => writeLayout("pad", patch)}
            />
          </div>
        </>
      )}
      {node && kind === undefined && boxed && (
        <fieldset className="wc-layoutbar-item wc-layoutbar-size">
          <legend className="wc-visually-hidden">{l.sizeGroup}</legend>
          {(["width", "height"] as const).map((axis) => {
            const value = node.layout?.[axis];
            const quick = value === "hug" || value === "fill" ? value : undefined;
            const issue = issueOf(axis);
            const error = issue ? `wc-bar-${axis}-error` : undefined;
            return (
              <div key={axis} data-invalid={issue ? "" : undefined}>
                <Segmented<"hug" | "fill">
                  id={`wc-bar-${axis}`}
                  label={l[axis]}
                  value={quick}
                  describedBy={error}
                  invalid={!!issue}
                  options={[
                    { value: "hug", label: l.sizes.hug },
                    { value: "fill", label: l.sizes.fill },
                  ]}
                  // The pressed one again takes it off: the component's own size.
                  onPick={(next) => writeLayout(axis, { [axis]: next === quick ? null : next })}
                />
                {issue && error && <Refusal id={error} issue={issue} />}
              </div>
            );
          })}
        </fieldset>
      )}
      {!solo && (
        <fieldset className="wc-seg-field wc-layoutbar-wrap">
          <legend className="wc-visually-hidden">{l.wrapGroup}</legend>
          <div className="wc-seg" data-rove-group="">
            {wrapping.map(([layout, label, shortcut], index) => (
              <Button
                key={layout}
                size="sm"
                variant="outline"
                tabIndex={index === 0 ? 0 : -1}
                data-rove=""
                onKeyDown={(e) => roveKeys(e)}
                onClick={() => wrap(layout)}
              >
                {label} <Kbd shortcut={shortcut} />
              </Button>
            ))}
            <Button
              size="sm"
              variant="outline"
              tabIndex={-1}
              data-rove=""
              onKeyDown={(e) => roveKeys(e)}
              onClick={unwrap}
            >
              {t.unwrap} <Kbd shortcut="alt+u" />
            </Button>
          </div>
        </fieldset>
      )}
    </section>
  );
}
