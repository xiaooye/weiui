"use client";

import {
  type Command,
  canPlace,
  catalog,
  childrenOf,
  type Document as DesignDocument,
  type DesignNode,
  type Field,
  fieldsOf,
  type Issue,
  isView,
  type Language,
  type LayerStep,
  LIVE_FIELDS,
  parentOf,
  type Value,
} from "@weiui/composer-engine";
import type { RoomSize } from "@weiui/core";
import type { PropType } from "@weiui/genui";
import { Button, Input, SelectItem, Switch, Textarea } from "@weiui/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { type ComposerMessages, composerMessages } from "../../../i18n/composer";
import { format } from "../../../i18n/format";
import { Choice } from "./Choice";
import { NodeDiagnostics } from "./Diagnostics";
import type { Diagnostic } from "./diagnostics-model";
import { LayoutFields } from "./LayoutFields";
import { editsText, textOf } from "./model";
import { atCommand, inheritedAt, MotionFields, ShowFields, SIZES, sizedFields } from "./RoomFields";

type Commit = (commands: readonly Command[], verb?: string) => Issue | undefined;
const UNSET = "\u0000unset";

/** A value read from data or computed: no field here edits it, and none loses it. */
const isBound = (value: unknown) =>
  typeof value === "object" && value !== null && ("ref" in value || "op" in value);

/** A closed list of values a field takes: its `enum`, or an integer's small range. */
function optionsOf(type: PropType): readonly (string | number)[] | undefined {
  if (type.type === "string" || type.type === "number" || type.type === "integer") {
    if (type.enum) return type.enum;
  }
  if (type.type !== "integer") return undefined;
  const { minimum: low, maximum: high } = type;
  if (low === undefined || high === undefined || high - low > 24) return undefined;
  return Array.from({ length: high - low + 1 }, (_, i) => i + low);
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** A value as the text of an input. */
function textValue(type: PropType, value: Value | undefined): string {
  if (value === undefined) return "";
  if (type.type === "array" && Array.isArray(value)) return value.join(", ");
  if (typeof value === "object" && !Array.isArray(value)) return JSON.stringify(value);
  return String(value);
}

/** The input's text as the field's value; an empty input goes back to the default. */
function parse(type: PropType, text: string): Value | undefined {
  const raw = text.trim();
  if (raw === "") return undefined;
  if (type.type === "number" || type.type === "integer") {
    const number = Number(raw);
    return Number.isFinite(number) ? number : raw;
  }
  if (type.type === "array") {
    const items = raw
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    return type.items.type === "number" || type.items.type === "integer"
      ? items.map((item) => (Number.isFinite(Number(item)) ? Number(item) : item))
      : items;
  }
  return text;
}

function inputType(type: PropType): string {
  if (type.type === "number" || type.type === "integer") return "number";
  if (type.type === "string" && (type.format === "url" || type.format === "image")) return "url";
  if (type.type === "string" && type.format === "date") return "date";
  return "text";
}

/** A list of rows (a table's data or columns, a chart's data): an object per row, the JSON says. */
const holdsRows = (type: PropType) => type.type === "array" && type.items.type === "record";

/**
 * Rows as JSON, written when the textarea is left, Apply is pressed or Ctrl+Enter: what the
 * engine refuses shows under the field as any field's refusal does. Text that is no JSON is
 * refused here, with `notJson`.
 */
function RowsInput({
  id,
  value,
  describedBy,
  invalid,
  t,
  field,
  write,
  notJson,
}: {
  id: string;
  value: Value | undefined;
  describedBy?: string;
  invalid: boolean;
  t: ComposerMessages;
  field: string;
  write(value: Value | undefined): void;
  notJson(): void;
}) {
  const shown = value === undefined ? "" : JSON.stringify(value, null, 2);
  const [draft, setDraft] = useState(shown);
  /** The text last sent: leaving the box for Apply sends it once. */
  const sent = useRef<string | undefined>(undefined);
  useEffect(() => {
    setDraft(shown);
    sent.current = undefined;
  }, [shown]);
  const apply = () => {
    if (draft === shown || draft === sent.current) return;
    sent.current = draft;
    if (draft.trim() === "") return write(undefined);
    let parsed: unknown;
    try {
      parsed = JSON.parse(draft);
    } catch {
      return notJson();
    }
    // Its shape and its type are the engine's to check: a refusal shows under the field.
    write(parsed as Value);
  };
  return (
    <>
      <Textarea
        id={id}
        rows={6}
        className="wc-rows"
        value={draft}
        onValueChange={setDraft}
        onBlur={apply}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.nativeEvent.isComposing) {
            e.preventDefault();
            apply();
          }
        }}
        invalid={invalid}
        aria-describedby={describedBy}
        spellCheck={false}
      />
      <Button
        variant="outline"
        size="sm"
        className="wc-rows-apply"
        aria-label={format(t.rowsApplyField, { field })}
        onClick={apply}
      >
        {t.rowsApply}
      </Button>
    </>
  );
}

/** An input that writes when it is left or Enter is pressed, and shows what it holds until then. */
function Typed({
  id,
  type,
  value,
  describedBy,
  invalid,
  placeholder,
  write,
}: {
  id: string;
  type: PropType;
  value: Value | undefined;
  describedBy?: string;
  invalid: boolean;
  placeholder?: string;
  write(value: Value | undefined): void;
}) {
  const shown = textValue(type, value);
  const [draft, setDraft] = useState(shown);
  useEffect(() => setDraft(shown), [shown]);
  const commit = () => {
    if (draft !== shown) write(parse(type, draft));
  };
  const numeric = type.type === "number" || type.type === "integer";
  return (
    <Input
      id={id}
      type={inputType(type)}
      value={draft}
      onValueChange={setDraft}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.nativeEvent.isComposing) {
          e.preventDefault();
          commit();
        }
      }}
      min={numeric ? type.minimum : undefined}
      max={numeric ? type.maximum : undefined}
      step={numeric ? (type.type === "integer" ? 1 : "any") : undefined}
      maxLength={type.type === "string" ? type.maxLength : undefined}
      pattern={type.type === "string" ? type.pattern : undefined}
      placeholder={placeholder}
      invalid={invalid}
      aria-describedby={describedBy}
      spellCheck={false}
    />
  );
}

function FieldEditor({
  node,
  ids,
  field: own,
  size,
  t,
  commit,
}: {
  node: DesignNode;
  /** Edits what the field is from this size of the room up (`at`), over the node's own. */
  size?: RoomSize;
  /** Every node the change applies to: the selection, when it is all one component. */
  ids: readonly string[];
  field: Field;
  t: ComposerMessages;
  commit: Commit;
}) {
  const inherited = size ? inheritedAt(node, size, own.key) : undefined;
  const { required: _, ...optional } = own;
  // What a size leaves unset shows what it would be: a smaller size's, or the node's own.
  const field: Field = size
    ? {
        ...optional,
        ...(inherited === undefined || typeof inherited === "object" ? {} : { default: inherited }),
      }
    : own;
  const value = size
    ? (node.at?.[size]?.[field.key] as Value | undefined)
    : node.props?.[field.key];
  const [issue, setIssue] = useState<Issue>();
  const id = `wc-${size ? "at" : "field"}-${field.key}`;
  const type = field.type;
  const rows = holdsRows(type) ? `${id}-rows` : undefined;
  const help = field.description ? `${id}-help` : undefined;
  const error = issue ? `${id}-error` : undefined;
  const describedBy = [rows, help, error].filter(Boolean).join(" ") || undefined;
  const write = (next: Value | undefined) => {
    if (same(next, value)) {
      setIssue(undefined);
      return;
    }
    setIssue(
      commit(
        size
          ? [atCommand(node, size, field.key, next)]
          : ids.map((id) => ({ type: "prop", id, key: field.key, value: next })),
        size ? t.updated : undefined,
      ),
    );
  };
  const bound = size ? undefined : node.bind?.[field.key];
  if (bound !== undefined || isBound(value))
    return (
      <div className="wc-field" data-bound="">
        <span className="wc-label">{field.key}</span>
        <p className="wc-help">
          {t.data.bound} <code>{JSON.stringify(bound ?? value)}</code>
        </p>
      </div>
    );
  const over = size ? [] : SIZES.filter((each) => node.at?.[each]?.[field.key] !== undefined);
  const options = optionsOf(type);
  let control: ReactNode;
  if (type.type === "boolean")
    control = (
      <Switch
        id={id}
        label={field.key}
        checked={(value ?? field.default ?? false) === true}
        onCheckedChange={(checked) => write(checked)}
        aria-describedby={describedBy}
      />
    );
  else if (options)
    control = (
      <Choice
        id={id}
        label={field.key}
        value={value === undefined ? UNSET : String(value)}
        describedBy={describedBy}
        onValueChange={(raw) =>
          write(raw === UNSET ? undefined : type.type === "string" ? raw : Number(raw))
        }
      >
        <SelectItem className="wui-select__item" value={UNSET}>
          {field.default === undefined
            ? t.unset
            : format(t.defaultOption, { value: String(field.default) })}
        </SelectItem>
        {options.map((option) => (
          <SelectItem className="wui-select__item" key={option} value={String(option)}>
            {String(option)}
          </SelectItem>
        ))}
      </Choice>
    );
  else if (rows)
    control = (
      <>
        <label htmlFor={id} className="wc-label">
          {field.key}
          {field.required && <span aria-hidden="true"> *</span>}
        </label>
        <RowsInput
          id={id}
          value={value}
          describedBy={describedBy}
          invalid={!!issue}
          t={t}
          field={field.key}
          write={write}
          notJson={() =>
            setIssue({
              code: "invalid-json",
              path: field.key,
              message: t.rowsNotJson,
              hint: t.rowsHint,
              severity: "error",
            })
          }
        />
        <p id={rows} className="wc-help">
          {t.rowsHint}
        </p>
      </>
    );
  else if (type.type === "dateOrRange") {
    const start =
      typeof value === "string"
        ? value
        : value && "start" in (value as object)
          ? (value as { start: string }).start
          : "";
    const end = value && typeof value === "object" && "end" in value ? value.end : "";
    const date = { type: "string", format: "date" } as const;
    control = (
      <>
        <label htmlFor={id} className="wc-label">
          {field.key}
        </label>
        <Typed
          id={id}
          type={date}
          value={start || undefined}
          describedBy={describedBy}
          invalid={!!issue}
          write={(next) =>
            write(next === undefined ? undefined : end ? { start: String(next), end } : next)
          }
        />
        <label htmlFor={`${id}-end`} className="wc-label">
          {t.rangeEnd}
        </label>
        <Typed
          id={`${id}-end`}
          type={date}
          value={end || undefined}
          describedBy={describedBy}
          invalid={!!issue}
          write={(next) =>
            write(next === undefined ? start || undefined : { start, end: String(next) })
          }
        />
      </>
    );
  } else
    control = (
      <>
        <label htmlFor={id} className="wc-label">
          {field.key}
          {field.required && <span aria-hidden="true"> *</span>}
        </label>
        <Typed
          id={id}
          type={type}
          value={value}
          describedBy={describedBy}
          invalid={!!issue}
          placeholder={
            type.type === "array"
              ? t.listHint
              : field.default !== undefined
                ? String(field.default)
                : undefined
          }
          write={write}
        />
      </>
    );
  return (
    <div className="wc-field" data-invalid={issue ? "" : undefined}>
      {control}
      {help && (
        <p id={help} className="wc-help" lang="en">
          {field.required && `${t.required} · `}
          {field.description}
        </p>
      )}
      <div className="wc-row wc-field-state">
        <span className="wc-help">
          {value === undefined
            ? field.default === undefined
              ? t.unset
              : format(t.defaultIs, { value: String(field.default) })
            : t.set}
          {over.length > 0 && ` · ${format(t.rooms.changesAt, { sizes: over.join(", ") })}`}
        </span>
        {value !== undefined && (
          <Button
            variant="ghost"
            size="sm"
            aria-label={format(t.reset, { field: field.key })}
            onClick={() => write(undefined)}
          >
            {t.resetShort}
          </Button>
        )}
      </div>
      {issue && (
        <p id={error} className="wc-issue" role="alert">
          <span aria-hidden="true">⚠ </span>
          <span>
            <strong>{issue.message}</strong> {issue.hint}
          </span>
        </p>
      )}
    </div>
  );
}

function TextContent({
  node,
  t,
  commit,
}: {
  node: DesignNode;
  t: ComposerMessages;
  commit: Commit;
}) {
  const shown = textOf(node) ?? "";
  const [draft, setDraft] = useState(shown);
  const [issue, setIssue] = useState<Issue>();
  useEffect(() => setDraft(shown), [shown]);
  return (
    <div className="wc-field">
      <label htmlFor="wc-content" className="wc-label">
        {t.content}
      </label>
      <Textarea
        id="wc-content"
        rows={3}
        value={draft}
        onValueChange={setDraft}
        aria-describedby={issue ? "wc-content-error" : undefined}
        onBlur={() => {
          if (draft !== shown) setIssue(commit([{ type: "text", id: node.id, value: draft }]));
        }}
      />
      {issue && (
        <p id="wc-content-error" className="wc-issue" role="alert">
          <span aria-hidden="true">⚠ </span>
          <span>
            <strong>{issue.message}</strong> {issue.hint}
          </span>
        </p>
      )}
    </div>
  );
}

/** What a view's node reads and does, as written: kept, and shown so that it is known. */
function LiveNote({ node, t }: { node: DesignNode; t: ComposerMessages }) {
  const said = LIVE_FIELDS.filter((field) => field !== "bind" && node[field] !== undefined);
  if (!said.length) return null;
  return (
    <section className="wc-layout-fields" aria-labelledby="wc-live-title">
      <h3 id="wc-live-title" className="wc-layout-title">
        {t.data.live}
      </h3>
      <p className="wc-help">{t.data.liveHint}</p>
      {said.map((field) => (
        <p key={field} className="wc-help">
          <code>{`${field}: ${JSON.stringify(node[field])}`}</code>
        </p>
      ))}
    </section>
  );
}

/** The fields that differ from the size on the canvas up, before the node's own. */
function SizedFields({
  node,
  size,
  t,
  commit,
}: {
  node: DesignNode;
  size: RoomSize;
  t: ComposerMessages;
  commit: Commit;
}) {
  const fields = sizedFields(node);
  return (
    <section className="wc-sized" aria-labelledby="wc-sized-title">
      <h3 id="wc-sized-title">{format(t.rooms.from_, { size })}</h3>
      <p className="wc-help">{fields.length ? t.rooms.fromHint : t.rooms.none}</p>
      {fields.map((field) => (
        <FieldEditor
          key={`${node.id}:${size}:${field.key}`}
          node={node}
          ids={[node.id]}
          field={field}
          size={size}
          t={t}
          commit={commit}
        />
      ))}
    </section>
  );
}

/** Generated from the catalog entry: one control per field by its type. For several nodes of
 * one component, the same fields, applied to all of them; of different ones, their actions. */
export function Inspector({
  nodes,
  doc,
  locale,
  dir,
  hidden,
  size,
  diagnostics = [],
  commit,
  onStep,
  onRemove,
}: {
  nodes: readonly DesignNode[];
  doc: DesignDocument;
  locale: Language;
  /** The design's writing direction. */
  dir?: "ltr" | "rtl";
  hidden: boolean;
  /** The size on the canvas, from which up the sized fields are edited; none: the node's own. */
  size?: RoomSize;
  /** The accessibility problems of the node shown (one node selected). */
  diagnostics?: readonly Diagnostic[];
  commit: Commit;
  onStep(direction: LayerStep): void;
  onRemove(): void;
}) {
  const t = composerMessages(locale);
  const node = nodes[0] as DesignNode;
  const entry = catalog[node.component];
  const fields = fieldsOf(node.component, isView(doc));
  const ids = nodes.map((each) => each.id);
  const same = nodes.every((each) => each.component === node.component);
  const parent = parentOf(doc, node.id);
  const siblings = parent ? childrenOf(parent) : [];
  const index = siblings.indexOf(node.id);
  if (nodes.length > 1)
    return (
      <section className="wc-inspector" aria-labelledby="wc-inspector-title">
        <h2 id="wc-inspector-title">
          {t.properties} · {format(t.selectedCount, { count: nodes.length })}
        </h2>
        <p className="wc-notice" role="note">
          {same
            ? format(t.sameComponents, { count: nodes.length, component: node.component })
            : format(t.mixedComponents, { count: nodes.length })}
        </p>
        {same &&
          fields.map((field) => (
            <FieldEditor
              key={`${ids.join(" ")}:${field.key}`}
              node={node}
              ids={ids}
              field={field}
              t={t}
              commit={(commands) => commit(commands, t.updated)}
            />
          ))}
        <h3>{t.position}</h3>
        <div className="wc-row">
          <Button variant="outline" onClick={() => onStep("previous")}>
            {t.earlier}
          </Button>
          <Button variant="outline" onClick={() => onStep("next")}>
            {t.later}
          </Button>
          <Button color="destructive" variant="outline" onClick={onRemove}>
            {t.remove}
          </Button>
        </div>
      </section>
    );
  const hosts = parent
    ? doc.nodes.filter(
        (item) =>
          item.id === parent.id ||
          canPlace(doc, { parent: item.id, index: childrenOf(item).length }, node.id),
      )
    : [];
  const move = (at: { parent: string; index: number }) =>
    commit([{ type: "move", id: node.id, at }]);
  return (
    <section className="wc-inspector" aria-labelledby="wc-inspector-title">
      <h2 id="wc-inspector-title">
        {t.properties} · <code>{node.component}</code> <span className="wc-help">{node.id}</span>
      </h2>
      <p className="wc-help" lang="en">
        {entry.description}
      </p>
      {hidden && (
        <p className="wc-notice" role="note">
          <span aria-hidden="true">ⓘ </span>
          {t.hidden}
        </p>
      )}
      <NodeDiagnostics node={node} diagnostics={diagnostics} t={t} />
      {size && <SizedFields node={node} size={size} t={t} commit={commit} />}
      {size && <h3>{t.rooms.own}</h3>}
      {editsText(node) && <TextContent node={node} t={t} commit={commit} />}
      {fields.length === 0 && <p className="wc-help">{t.noFields}</p>}
      {fields.map((field) => (
        <FieldEditor
          key={`${node.id}:${field.key}`}
          node={node}
          ids={ids}
          field={field}
          t={t}
          commit={commit}
        />
      ))}
      <LayoutFields node={node} doc={doc} t={t} {...(dir ? { dir } : {})} commit={commit} />
      <ShowFields node={node} t={t} commit={commit} />
      <MotionFields node={node} t={t} commit={commit} />
      <LiveNote node={node} t={t} />
      <h3>{t.position}</h3>
      {parent ? (
        <>
          <Choice
            id="wc-move-to"
            label={t.moveTo}
            value={parent.id}
            onValueChange={(id) => {
              const host = hosts.find((item) => item.id === id);
              if (host && host.id !== parent.id)
                move({ parent: host.id, index: childrenOf(host).length });
            }}
          >
            {hosts.map((host) => (
              <SelectItem className="wui-select__item" key={host.id} value={host.id}>
                {`${host.component} · ${host.id}`}
              </SelectItem>
            ))}
          </Choice>
          <div className="wc-row">
            <Button
              variant="outline"
              disabled={index < 1}
              onClick={() => move({ parent: parent.id, index: index - 1 })}
            >
              {t.earlier}
            </Button>
            <Button
              variant="outline"
              disabled={index >= siblings.length - 1}
              onClick={() => move({ parent: parent.id, index: index + 2 })}
            >
              {t.later}
            </Button>
            <Button color="destructive" variant="outline" onClick={onRemove}>
              {t.remove}
            </Button>
          </div>
        </>
      ) : (
        <p className="wc-help">{t.rootNote}</p>
      )}
    </section>
  );
}
