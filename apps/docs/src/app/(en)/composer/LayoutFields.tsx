"use client";

import {
  type Command,
  catalog,
  type Document as DesignDocument,
  type DesignNode,
  flowIn,
  type Issue,
  type LayoutPatch,
  parentOf,
  type Value,
} from "@weiui/composer-engine";
import {
  boxlessReason,
  type LayoutAlign,
  type LayoutLength,
  type LayoutSides,
} from "@weiui/genui/layout";
import { Button, Input } from "@weiui/react";
import { type KeyboardEvent, type ReactNode, useEffect, useState } from "react";
import type { ComposerMessages } from "../../../i18n/composer";
import { format } from "../../../i18n/format";
import {
  canvasUnit,
  DIRECTION_KEY,
  flowPatch,
  type LengthUnit,
  lengthOf,
  lengthParts,
  measureFree,
  measureSize,
  PAD_PLACES,
  padCellOf,
  padExtrasOf,
  padKeysOf,
  padValues,
  pixelsOf,
  propCommands,
  reversedOf,
  type SizeMode,
  sizeModeOf,
  UNIT_PX,
} from "./layout-model";

type Commit = (commands: readonly Command[], verb?: string) => Issue | undefined;
export type LayoutMessages = ComposerMessages["layoutPanel"];

const ROVE_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"]);

/**
 * Arrow keys on a button move the focus within its `data-rove-group` of buttons (Tab enters and leaves it at one button);
 * with `columns`, up and down move by a row of that many. Left and right follow the writing
 * direction.
 */
export function roveKeys(e: KeyboardEvent<HTMLElement>, columns = 0) {
  if (!ROVE_KEYS.has(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
  const group = e.currentTarget.closest<HTMLElement>("[data-rove-group]") ?? e.currentTarget;
  const items = [...group.querySelectorAll<HTMLElement>("[data-rove]:not(:disabled)")];
  const at = items.indexOf(document.activeElement as HTMLElement);
  if (at < 0) return;
  const rtl = getComputedStyle(group).direction === "rtl";
  const last = items.length - 1;
  let next = at;
  if (e.key === "Home") next = 0;
  else if (e.key === "End") next = last;
  else if (columns > 0 && (e.key === "ArrowUp" || e.key === "ArrowDown"))
    next = at + (e.key === "ArrowUp" ? -columns : columns);
  else {
    const forward = e.key === "ArrowDown" || e.key === (rtl ? "ArrowLeft" : "ArrowRight");
    next = columns > 0 ? at + (forward ? 1 : -1) : (at + (forward ? 1 : last)) % items.length;
  }
  e.preventDefault();
  items[Math.min(last, Math.max(0, next))]?.focus();
}

/** Which of a group's buttons Tab lands on: the pressed one, or the first. */
const tabOf = (pressed: boolean, index: number, anyPressed: boolean) =>
  pressed || (!anyPressed && index === 0) ? 0 : -1;

/** An engine refusal under the field it is about, in the workbench's language (`commit` gives it so). */
export function Refusal({ id, issue }: { id: string; issue: Issue }) {
  return (
    <p id={id} className="wc-issue" role="alert">
      <span aria-hidden="true">⚠ </span>
      <span>
        <strong>{issue.message}</strong> {issue.hint}
      </span>
    </p>
  );
}

/** Pressed buttons, one of which is chosen: arrow keys between them, one Tab stop. */
export function Segmented<T extends string>({
  id,
  label,
  hideLabel = false,
  value,
  options,
  describedBy,
  invalid,
  onPick,
}: {
  id: string;
  label: string;
  hideLabel?: boolean;
  value: T | undefined;
  options: readonly { value: T; label: string }[];
  describedBy?: string;
  invalid?: boolean;
  onPick(value: T): void;
}) {
  const any = options.some((option) => option.value === value);
  return (
    <fieldset
      id={id}
      className="wc-seg-field"
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
    >
      <legend id={`${id}-label`} className={hideLabel ? "wc-visually-hidden" : "wc-label"}>
        {label}
      </legend>
      <div className="wc-seg" data-rove-group="">
        {options.map((option, index) => {
          const pressed = option.value === value;
          return (
            <Button
              key={option.value}
              size="sm"
              variant={pressed ? "soft" : "ghost"}
              aria-pressed={pressed}
              tabIndex={tabOf(pressed, index, any)}
              data-rove=""
              data-value={option.value}
              onKeyDown={(e) => roveKeys(e)}
              onClick={() => onPick(option.value)}
            >
              {option.label}
            </Button>
          );
        })}
      </div>
    </fieldset>
  );
}

const sameLength = (a: LayoutLength | null | undefined, b: LayoutLength | undefined) =>
  (a ?? undefined) === b;

/** A length: a number in units or percent; written when it is left or Enter is pressed. */
export function LengthInput({
  id,
  label,
  value,
  issue,
  l,
  onWrite,
}: {
  id: string;
  label: string;
  value: LayoutLength | undefined;
  issue?: Issue;
  l: LayoutMessages;
  onWrite(next: LayoutLength | null): void;
}) {
  const parts = lengthParts(value);
  const [amount, setAmount] = useState(parts.amount);
  const [unit, setUnit] = useState<LengthUnit>(parts.unit);
  useEffect(() => {
    setAmount(parts.amount);
    setUnit(parts.unit);
  }, [parts.amount, parts.unit]);
  const write = (text: string, as: LengthUnit) => {
    const next = lengthOf(text, as);
    if (!sameLength(next, value)) onWrite(next);
  };
  const number = Number(amount);
  const showPixels = unit === "units" && amount.trim() !== "" && Number.isFinite(number);
  // One unit as the canvas draws it now (a theme may change it): measured after each render that
  // shows the pixels, so a change of theme shows at the next one.
  const [unitPx, setUnitPx] = useState(UNIT_PX);
  useEffect(() => {
    if (showPixels) setUnitPx(canvasUnit());
  });
  const pixels = showPixels ? `${id}-px` : undefined;
  const error = issue ? `${id}-error` : undefined;
  return (
    <div className="wc-length" data-invalid={issue ? "" : undefined}>
      <label htmlFor={id} className="wc-label">
        {label}
      </label>
      <div className="wc-row wc-length-row">
        <Input
          id={id}
          className="wc-length-amount"
          type="number"
          inputMode="numeric"
          step={1}
          min={0}
          value={amount}
          onValueChange={setAmount}
          onBlur={() => write(amount, unit)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              write(amount, unit);
            }
          }}
          invalid={!!issue}
          aria-describedby={[pixels, error].filter(Boolean).join(" ") || undefined}
        />
        <Segmented
          id={`${id}-unit`}
          label={format(l.unit, { field: label })}
          hideLabel
          value={unit}
          options={[
            { value: "units", label: l.units.units },
            { value: "percent", label: l.units.percent },
          ]}
          onPick={(next) => {
            setUnit(next);
            if (amount.trim() !== "") write(amount, next);
          }}
        />
        {value !== undefined && (
          <Button
            size="sm"
            variant="ghost"
            aria-label={format(l.clear, { field: label })}
            onClick={() => onWrite(null)}
          >
            {l.clearShort}
          </Button>
        )}
      </div>
      {showPixels && (
        <p id={pixels} className="wc-help">
          {format(l.pixels, { units: number, px: pixelsOf(number, unitPx), unit: unitPx })}
        </p>
      )}
      {issue && error && <Refusal id={error} issue={issue} />}
    </div>
  );
}

/** A whole number, or nothing: written when it is left or Enter is pressed. */
export function CountInput({
  id,
  label,
  value,
  min,
  max,
  issue,
  onWrite,
}: {
  id: string;
  label: string;
  value: number | undefined;
  min: number;
  max: number;
  issue?: Issue;
  onWrite(next: number | null): void;
}) {
  const shown = value === undefined ? "" : String(value);
  const [draft, setDraft] = useState(shown);
  useEffect(() => setDraft(shown), [shown]);
  const write = () => {
    if (draft.trim() === shown) return;
    onWrite(draft.trim() === "" ? null : Number(draft));
  };
  const error = issue ? `${id}-error` : undefined;
  return (
    <div className="wc-length" data-invalid={issue ? "" : undefined}>
      <label htmlFor={id} className="wc-label">
        {label}
      </label>
      <Input
        id={id}
        className="wc-length-amount"
        type="number"
        inputMode="numeric"
        step={1}
        min={min}
        max={max}
        value={draft}
        onValueChange={setDraft}
        onBlur={write}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
            e.preventDefault();
            write();
          }
        }}
        invalid={!!issue}
        aria-describedby={error}
      />
      {issue && error && <Refusal id={error} issue={issue} />}
    </div>
  );
}

/** What a value of the pad is called: its own name when it has one, else as written. */
export function padValueLabel(l: LayoutMessages, value: string): string {
  return Object.hasOwn(l.padValues, value) ? l.padValues[value as keyof typeof l.padValues] : value;
}

/**
 * A 3 × 3 pad for a container's children, drawn in the design's writing direction: a cell is where
 * the children are drawn, and it sets the container's props `padKeysOf` names (a stack's
 * `justifyContent` and `alignItems`, a grid's `justifyItems` and `alignItems`). Beside it, the
 * values of those props it has no cell for (distribution, stretch, baseline) and clearing them.
 */
export function AlignPad({
  id,
  node,
  dir,
  issue,
  l,
  onWrite,
}: {
  id: string;
  node: DesignNode;
  dir?: "ltr" | "rtl";
  issue?: Issue;
  l: LayoutMessages;
  onWrite(values: Readonly<Record<string, Value | undefined>>): void;
}) {
  const keys = padKeysOf(node);
  if (!keys) return null;
  const cell = padCellOf(keys, node.props);
  const extras = padExtrasOf(node.component, keys);
  const error = issue ? `${id}-error` : undefined;
  const set = [keys.inline, keys.block].some((key) => node.props?.[key] !== undefined);
  return (
    <fieldset
      id={id}
      className="wc-pad-field"
      aria-describedby={error}
      aria-invalid={issue ? true : undefined}
      data-invalid={issue ? "" : undefined}
    >
      <legend className="wc-label">{l.children}</legend>
      <div className="wc-pad" data-rove-group="" dir={dir}>
        {PAD_PLACES.flatMap((row, r) =>
          PAD_PLACES.map((column, c) => {
            const pressed = cell?.row === row && cell.column === column;
            return (
              <button
                key={`${row}-${column}`}
                type="button"
                className="wc-pad-cell"
                aria-label={format(l.cell, { row: l.cellRows[row], column: l.cellColumns[column] })}
                aria-pressed={pressed}
                tabIndex={tabOf(pressed, r * 3 + c, cell !== undefined)}
                data-rove=""
                data-cell={`${row}-${column}`}
                onKeyDown={(e) => roveKeys(e, 3)}
                onClick={() => onWrite(padValues(keys, row, column))}
              >
                <span aria-hidden="true" className="wc-pad-dot" />
              </button>
            );
          }),
        )}
      </div>
      <div className="wc-row wc-pad-extras">
        {extras.map(({ value, keys: those }) => {
          const pressed = those.every((key) => node.props?.[key] === value);
          return (
            <Button
              key={value}
              size="sm"
              variant={pressed ? "soft" : "ghost"}
              aria-pressed={pressed}
              data-pad-value={value}
              onClick={() =>
                onWrite(Object.fromEntries(those.map((key) => [key, pressed ? undefined : value])))
              }
            >
              {padValueLabel(l, value)}
            </Button>
          );
        })}
        {set && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onWrite({ [keys.inline]: undefined, [keys.block]: undefined })}
          >
            {l.clearAlign}
          </Button>
        )}
      </div>
      {issue && error && <Refusal id={error} issue={issue} />}
    </fieldset>
  );
}

const SIDES = ["top", "bottom", "start", "end"] as const;

/** Sides with one changed; `null` when none is left. */
function withSide(
  sides: LayoutSides | undefined,
  side: (typeof SIDES)[number],
  next: LayoutLength | null,
): LayoutSides | null {
  const out: Record<string, LayoutLength> = { ...sides };
  if (next === null) delete out[side];
  else out[side] = next;
  return Object.keys(out).length ? out : null;
}

/** A width or a height: hug, fill or fixed, and the fixed length. */
function SizeField({
  axis,
  node,
  doc,
  l,
  issue,
  write,
}: {
  axis: "width" | "height";
  node: DesignNode;
  doc: DesignDocument;
  l: LayoutMessages;
  issue?: Issue;
  write(patch: LayoutPatch): void;
}) {
  const value = node.layout?.[axis];
  const mode = sizeModeOf(value);
  const id = `wc-layout-${axis}`;
  const error = issue && mode !== "fixed" ? `${id}-error` : undefined;
  return (
    <div className="wc-field" data-invalid={issue ? "" : undefined}>
      <div className="wc-row wc-field-state">
        <Segmented<SizeMode>
          id={id}
          label={l[axis]}
          value={mode}
          describedBy={error}
          invalid={!!error}
          options={[
            { value: "hug", label: l.sizes.hug },
            { value: "fill", label: l.sizes.fill },
            { value: "fixed", label: l.sizes.fixed },
          ]}
          onPick={(next) => {
            if (next === mode) return;
            if (next !== "fixed") write({ [axis]: next });
            else write({ [axis]: measureSize(doc, node.id, axis) ?? "100%" });
          }}
        />
        {value !== undefined && (
          <Button
            size="sm"
            variant="ghost"
            aria-label={format(l.clear, { field: l[axis] })}
            onClick={() => write({ [axis]: null })}
          >
            {l.clearShort}
          </Button>
        )}
      </div>
      {mode === "fixed" && (
        <LengthInput
          id={`${id}-amount`}
          label={format(l.amount, { field: l[axis] })}
          value={value as LayoutLength}
          issue={issue}
          l={l}
          onWrite={(next) => write({ [axis]: next })}
        />
      )}
      {issue && error && <Refusal id={error} issue={issue} />}
    </div>
  );
}

/**
 * The layout of one node, as fields: its size, its place in its parent (in flow or placed freely)
 * and, for a flow container, how it places its children. Every change is one `layout` command; a
 * refusal shows under the field that made it.
 */
export function LayoutFields({
  node,
  doc,
  t,
  dir,
  commit,
}: {
  node: DesignNode;
  doc: DesignDocument;
  t: ComposerMessages;
  /** The design's writing direction: the pad is drawn in it. */
  dir?: "ltr" | "rtl";
  commit: Commit;
}) {
  const l = t.layoutPanel;
  const [refused, setRefused] = useState<{ key: string; issue: Issue }>();
  const [note, setNote] = useState<string>();
  const reason = boxlessReason(node.component);
  const heading = (
    <h3 id="wc-layout-title" className="wc-layout-title">
      {l.title}
    </h3>
  );
  if (reason)
    return (
      <section className="wc-layout-fields" aria-labelledby="wc-layout-title">
        {heading}
        <p className="wc-notice" role="note" data-boxless="">
          {l.boxless} <span lang="en">{reason}.</span>
        </p>
      </section>
    );
  const layout = node.layout;
  const kind = catalog[node.component].flow;
  const parent = parentOf(doc, node.id);
  const parentFlow = flowIn(parent).flow;
  const free = layout?.position === "absolute";
  const write = (key: string, patch: LayoutPatch) => {
    setNote(undefined);
    const issue = commit([{ type: "layout", id: node.id, layout: patch }], l.updated);
    setRefused(issue ? { key, issue } : undefined);
  };
  const writeProps = (key: string, values: Readonly<Record<string, Value | undefined>>) => {
    setNote(undefined);
    const commands = propCommands(node, values);
    if (commands.length === 0) return;
    const issue = commit(commands, l.updated);
    setRefused(issue ? { key, issue } : undefined);
  };
  const reversed = reversedOf(node);
  const issueOf = (key: string) => (refused?.key === key ? refused.issue : undefined);
  const sideLength = (
    key: "inset" | "padding",
    sides: LayoutSides | undefined,
    side: (typeof SIDES)[number],
  ): ReactNode => (
    <LengthInput
      key={`${key}-${side}`}
      id={`wc-layout-${key}-${side}`}
      label={`${key === "inset" ? l.inset : l.paddingSides} · ${l.sides[side]}`}
      value={sides?.[side]}
      issue={issueOf(`${key}.${side}`)}
      l={l}
      onWrite={(next) => write(`${key}.${side}`, { [key]: withSide(sides, side, next) })}
    />
  );
  const padding = layout?.padding;
  const paddingSides: LayoutSides | undefined =
    padding === undefined
      ? undefined
      : typeof padding === "object"
        ? padding
        : { top: padding, bottom: padding, start: padding, end: padding };
  return (
    <section className="wc-layout-fields" aria-labelledby="wc-layout-title">
      {heading}
      <SizeField
        axis="width"
        node={node}
        doc={doc}
        l={l}
        issue={issueOf("width")}
        write={(patch) => write("width", patch)}
      />
      <SizeField
        axis="height"
        node={node}
        doc={doc}
        l={l}
        issue={issueOf("height")}
        write={(patch) => write("height", patch)}
      />
      <details className="wc-layout-more">
        <summary>{l.more}</summary>
        {(["minWidth", "maxWidth", "minHeight", "maxHeight"] as const).map((key) => (
          <LengthInput
            key={key}
            id={`wc-layout-${key}`}
            label={l[key]}
            value={layout?.[key]}
            issue={issueOf(key)}
            l={l}
            onWrite={(next) => write(key, { [key]: next })}
          />
        ))}
      </details>
      <div className="wc-field" data-invalid={issueOf("position") ? "" : undefined}>
        <Segmented<"flow" | "free">
          id="wc-layout-position"
          label={l.placement}
          value={free ? "free" : "flow"}
          describedBy={
            [issueOf("position") && "wc-layout-position-error", note && "wc-layout-position-note"]
              .filter(Boolean)
              .join(" ") || undefined
          }
          invalid={!!issueOf("position")}
          options={[
            { value: "flow", label: l.placements.flow },
            { value: "free", label: l.placements.free },
          ]}
          onPick={(next) => {
            if (next === (free ? "free" : "flow")) return;
            if (next === "flow") {
              write("position", flowPatch);
              return;
            }
            if (!parent) {
              setNote(l.freeRoot);
              return;
            }
            const patch = measureFree(doc, node.id);
            if (!patch) setNote(l.freeUnmeasured);
            else write("position", patch);
          }}
        />
        {note && (
          <p id="wc-layout-position-note" className="wc-help" role="status">
            {note}
          </p>
        )}
        {issueOf("position") && (
          <Refusal id="wc-layout-position-error" issue={issueOf("position") as Issue} />
        )}
      </div>
      {free ? (
        <div className="wc-field">
          {SIDES.map((side) => sideLength("inset", layout?.inset, side))}
          <CountInput
            id="wc-layout-layer"
            label={l.layer}
            value={layout?.layer}
            min={0}
            max={10}
            issue={issueOf("layer")}
            onWrite={(next) => write("layer", { layer: next })}
          />
        </div>
      ) : (
        <>
          <div className="wc-field" data-invalid={issueOf("align") ? "" : undefined}>
            <div className="wc-row wc-field-state">
              <Segmented<LayoutAlign>
                id="wc-layout-align"
                label={l.align}
                value={layout?.align}
                describedBy={issueOf("align") ? "wc-layout-align-error" : undefined}
                invalid={!!issueOf("align")}
                options={(["start", "center", "end", "stretch"] as const).map((value) => ({
                  value,
                  label: l.aligns[value],
                }))}
                onPick={(next) => write("align", { align: next })}
              />
              {layout?.align !== undefined && (
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={format(l.clear, { field: l.align })}
                  onClick={() => write("align", { align: null })}
                >
                  {l.clearShort}
                </Button>
              )}
            </div>
            {issueOf("align") && (
              <Refusal id="wc-layout-align-error" issue={issueOf("align") as Issue} />
            )}
          </div>
          {parentFlow === "grid" && (
            <div className="wc-field">
              {(["columns", "rows"] as const).map((way) => (
                <CountInput
                  key={way}
                  id={`wc-layout-span-${way}`}
                  label={way === "columns" ? l.spanColumns : l.spanRows}
                  value={layout?.span?.[way]}
                  min={1}
                  max={12}
                  issue={issueOf(`span.${way}`)}
                  onWrite={(next) => {
                    const span: Record<string, number> = { ...layout?.span };
                    if (next === null) delete span[way];
                    else span[way] = next;
                    write(`span.${way}`, { span: Object.keys(span).length ? span : null });
                  }}
                />
              ))}
            </div>
          )}
        </>
      )}
      {kind !== undefined && (
        <div className="wc-field">
          <span className="wc-label">{l.container}</span>
          <LengthInput
            id="wc-layout-padding"
            label={l.padding}
            value={typeof padding === "object" ? undefined : padding}
            issue={issueOf("padding")}
            l={l}
            onWrite={(next) => write("padding", { padding: next })}
          />
          {typeof padding === "object" && <p className="wc-help">{l.paddingMixed}</p>}
          <details className="wc-layout-more">
            <summary>{l.paddingSides}</summary>
            {SIDES.map((side) => sideLength("padding", paddingSides, side))}
          </details>
          {reversed && (
            <div className="wc-row" data-invalid={issueOf("reverse") ? "" : undefined}>
              <Button
                id="wc-layout-reverse"
                size="sm"
                variant={reversed.on ? "soft" : "ghost"}
                aria-pressed={reversed.on}
                aria-describedby={issueOf("reverse") ? "wc-layout-reverse-error" : undefined}
                onClick={() => writeProps("reverse", { [DIRECTION_KEY]: reversed.next })}
              >
                {flowIn(node).flow === "row" ? l.reverseRow : l.reverseColumn}
              </Button>
              {issueOf("reverse") && (
                <Refusal id="wc-layout-reverse-error" issue={issueOf("reverse") as Issue} />
              )}
            </div>
          )}
          <AlignPad
            id="wc-layout-pad"
            node={node}
            {...(dir ? { dir } : {})}
            issue={issueOf("pad")}
            l={l}
            onWrite={(values) => writeProps("pad", values)}
          />
        </div>
      )}
    </section>
  );
}
