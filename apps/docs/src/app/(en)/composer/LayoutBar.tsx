"use client";

import {
  type Command,
  catalog,
  type Document as DesignDocument,
  type DesignNode,
  type Field,
  type Issue,
  type Language,
  type Layout,
  type LayoutPatch,
  type Value,
} from "@weiui/composer-engine";
import { boxlessReason } from "@weiui/genui/layout";
import { Button, Kbd, Popover, PopoverContent, PopoverTrigger, SelectItem } from "@weiui/react";
import { type ReactNode, useState } from "react";
import { composerMessages } from "../../../i18n/composer";
import { format } from "../../../i18n/format";
import { Choice } from "./Inspector";
import {
  AlignPad,
  type LayoutMessages,
  LengthInput,
  padValueLabel,
  Refusal,
  roveKeys,
  Segmented,
} from "./LayoutFields";
import {
  ARRANGEMENTS,
  type Arrangement,
  arrangementOf,
  barControlOf,
  PAD_PLACES,
  padCellOf,
  padKeysOf,
  propCommands,
  rearrange,
  WRAP_KEY,
  wrapToggleOf,
} from "./layout-model";
import { nodeOf } from "./model";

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
 * The props of a flow container the bar shows, besides its arrangement, its wrapping and its
 * children's alignment: the ones a design changes most. Every other prop is in the inspector, each
 * from its type in the catalog, as these are.
 */
export const BAR_KEYS: readonly string[] = ["gap", "columns"];

/** How a container aligns its children, in words: its pad cell, else what is set, else "not set". */
function alignmentText(l: LayoutMessages, node: DesignNode): string {
  const keys = padKeysOf(node);
  if (!keys) return l.alignUnset;
  const cell = padCellOf(keys, node.props);
  if (cell)
    return format(l.cell, { row: l.cellRows[cell.row], column: l.cellColumns[cell.column] });
  const set = [keys.block, keys.inline].flatMap((key) => {
    const value = node.props?.[key];
    return value === undefined ? [] : [{ key, value: String(value) }];
  });
  if (set.length === 0) return l.alignUnset;
  return set
    .map(({ key, value }) =>
      format(l.alignOther, { prop: propLabel(l, key), value: padValueLabel(l, value) }),
    )
    .join(" · ");
}

/** The pad in small: nine dots, the one the children are at filled. */
function AlignGlyph({ node, dir }: { node: DesignNode; dir?: "ltr" | "rtl" }) {
  const keys = padKeysOf(node);
  const cell = keys ? padCellOf(keys, node.props) : undefined;
  return (
    <span className="wc-align-glyph" aria-hidden="true" dir={dir}>
      {PAD_PLACES.flatMap((row) =>
        PAD_PLACES.map((column) => (
          <span
            key={`${row}-${column}`}
            data-on={cell?.row === row && cell.column === column ? "" : undefined}
          />
        )),
      )}
    </span>
  );
}

/**
 * The bar over the canvas for the selected node: for a flow container, how it lays out its
 * children (row, column or grid; its own props, read from its catalog entry; padding and the
 * alignment pad); for any other node with a box, hug or fill each way; and, for the selection,
 * wrapping it in a row, a column or a grid, or unwrapping a container. The pad and the padding
 * open from a button that names the alignment; the bar is one line of the same height whatever
 * is selected (composer.css), so choosing a node never moves the canvas under it.
 */
export function LayoutBar({
  doc,
  selection,
  selected,
  locale,
  solo = false,
  dir,
  commit,
  wrap,
  unwrap,
}: {
  doc: DesignDocument;
  selection: readonly string[];
  selected: string;
  locale: Language;
  solo?: boolean;
  /** The design's writing direction: the pad is drawn in it. */
  dir?: "ltr" | "rtl";
  commit: BarCommit;
  wrap(layout: Layout): void;
  unwrap(): void;
}) {
  const t = composerMessages(locale);
  const l = t.layoutPanel;
  const [refused, setRefused] = useState<{ id: string; key: string; issue: Issue }>();
  const node = selection.length === 1 ? nodeOf(doc, selected) : undefined;
  const entry = node ? catalog[node.component] : undefined;
  const kind = entry?.flow;
  const arrangement = node ? arrangementOf(node) : undefined;
  const boxed = node !== undefined && boxlessReason(node.component) === undefined;
  const issueOf = (key: string) =>
    refused && node && refused.id === node.id && refused.key === key ? refused.issue : undefined;

  const writeProps = (key: string, values: Readonly<Record<string, Value | undefined>>) => {
    if (!node) return;
    const commands = propCommands(node, values);
    if (commands.length === 0) return;
    const issue = commit(commands, { verb: l.updated, select: node.id });
    setRefused(issue ? { id: node.id, key, issue } : undefined);
  };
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
    const found = rearrange(doc, node.id, to);
    if ("blocked" in found) return;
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
      </div>
    );
  };

  const wrappers: readonly [Layout, string, string][] = [
    ["row", t.wrapRow, "alt+r"],
    ["column", t.wrapColumn, "alt+c"],
    ["grid", t.wrapGrid, "alt+g"],
  ];
  const wrapping = node ? wrapToggleOf(node) : undefined;
  const wrapField = entry?.fields.find((field) => field.key === WRAP_KEY);
  // A refusal of a field on the bar itself (the pad's and the padding's show in their panel).
  const floating =
    refused && node && refused.id === node.id && refused.key !== "pad" && refused.key !== "padding"
      ? refused
      : undefined;
  // What the bar is about: the node, else how many are selected, else what to do.
  const target = node ? (
    <>
      <code>{node.component}</code> {node.id}
    </>
  ) : selection.length > 1 ? (
    format(t.selectedCount, { count: selection.length })
  ) : selection.length === 0 ? (
    l.nothing
  ) : null;
  // One line of a fixed height whatever is selected: what does not fit scrolls sideways, and the
  // alignment pad opens from a button. A refusal floats under the bar (composer.css), so choosing
  // another node never moves the canvas.
  return (
    <section className="wc-layoutbar" aria-label={l.bar}>
      <div className="wc-layoutbar-strip">
        <div className="wc-layoutbar-row">
          {target !== null && <span className="wc-help wc-layoutbar-target">{target}</span>}
          {node && kind !== undefined && (
            <>
              <div className="wc-layoutbar-item">
                <Segmented<Arrangement>
                  id="wc-bar-arrangement"
                  label={l.arrangement}
                  value={arrangement}
                  options={ARRANGEMENTS.map((value) => ({ value, label: l.arrangements[value] }))}
                  onPick={(next) => {
                    if (next !== arrangement) arrange(next);
                  }}
                />
              </div>
              {entry?.fields.filter((field) => BAR_KEYS.includes(field.key)).map(fieldControl)}
              {wrapping && wrapField && (
                <div
                  className="wc-layoutbar-item"
                  data-invalid={issueOf(WRAP_KEY) ? "" : undefined}
                >
                  <Button
                    id="wc-bar-wrap"
                    size="sm"
                    variant={wrapping.on ? "soft" : "ghost"}
                    aria-pressed={wrapping.on}
                    aria-describedby={issueOf(WRAP_KEY) ? "wc-bar-wrap-error" : undefined}
                    onClick={() => writeProp(wrapField, wrapping.next)}
                  >
                    {propLabel(l, WRAP_KEY)}
                  </Button>
                </div>
              )}
              <div
                className="wc-layoutbar-item"
                data-invalid={issueOf("pad") || issueOf("padding") ? "" : undefined}
              >
                <span className="wc-label" aria-hidden="true">
                  {l.children}
                </span>
                <Popover side="bottom" align="start">
                  <PopoverTrigger asChild>
                    <Button
                      id="wc-bar-align"
                      size="sm"
                      variant="outline"
                      className="wc-align-trigger"
                      aria-label={format(l.alignOpen, { value: alignmentText(l, node) })}
                    >
                      <AlignGlyph node={node} {...(dir ? { dir } : {})} />
                      <span>{alignmentText(l, node)}</span>
                      <span aria-hidden="true">▾</span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="wc-align-pop" aria-label={l.alignPanel}>
                    <AlignPad
                      id="wc-bar-pad"
                      node={node}
                      {...(dir ? { dir } : {})}
                      issue={issueOf("pad")}
                      l={l}
                      onWrite={(values) => writeProps("pad", values)}
                    />
                    <LengthInput
                      id="wc-bar-padding"
                      label={l.padding}
                      value={
                        typeof node.layout?.padding === "object" ? undefined : node.layout?.padding
                      }
                      issue={issueOf("padding")}
                      l={l}
                      onWrite={(next) => writeLayout("padding", { padding: next })}
                    />
                  </PopoverContent>
                </Popover>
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
                  </div>
                );
              })}
            </fieldset>
          )}
          {!solo && (
            <fieldset className="wc-seg-field wc-layoutbar-wrap">
              <legend className="wc-visually-hidden">{l.wrapGroup}</legend>
              <div className="wc-seg" data-rove-group="">
                {wrappers.map(([layout, label, shortcut], index) => (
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
        </div>
      </div>
      {floating && (
        <div className="wc-layoutbar-refusal">
          <Refusal id={`wc-bar-${floating.key}-error`} issue={floating.issue} />
        </div>
      )}
    </section>
  );
}
