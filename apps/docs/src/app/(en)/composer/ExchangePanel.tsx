"use client";

import type { Language } from "@weiui/composer-engine";
import {
  type ExchangeChange,
  type ExchangeIssue,
  type ExchangeProposal,
  type JsonValue,
  type Projection,
  type ProjectionNode,
  proposeChanges,
  readProjection,
  readProposal,
} from "@weiui/genui/exchange";
import { Badge, Button, Input, Textarea } from "@weiui/react";
import dynamic from "next/dynamic";
import { type FormEvent, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { type ComposerMessages, composerMessages } from "../../../i18n/composer";
import { format } from "../../../i18n/format";
import styles from "./exchange.module.css";
import {
  accept,
  caption,
  changedValue,
  describeChange,
  downloadJson,
  FILE_LIMIT,
  fieldValue,
  move,
  nodeOf,
  parentOf,
  redo,
  type Session,
  selectedProposal,
  startSession,
  TARGETS,
  undo,
  unpackProposal,
  valueText,
} from "./exchange-model";
import { musicHost, type SampleHost } from "./exchange-sample";

const SamplePreview = dynamic(() =>
  import("../../../components/workflows").then((m) => m.Workflows),
);

type Words = ComposerMessages["exchange"];
interface Pending {
  proposal: ExchangeProposal;
  selected: number[];
  source: string;
}

/** Readable structure only. Never dispatch actions, evaluate bindings or load media from a file. */
function NodeCard({
  node,
  byId,
  selected,
  select,
  t,
  captions,
  sortable = false,
  depth = 0,
}: {
  node: ProjectionNode;
  byId: ReadonlyMap<string, ProjectionNode>;
  selected: string;
  select(id: string): void;
  t: Words;
  captions?: Readonly<Record<string, string>>;
  sortable?: boolean;
  depth?: number;
}) {
  const title = captions && Object.hasOwn(captions, node.id) ? captions[node.id] : caption(node);
  return (
    <li
      className={styles.node}
      data-protected={node.locked ? "" : undefined}
      data-deep={depth >= 4 ? "" : undefined}
    >
      <Button
        variant={selected === node.id ? "soft" : "ghost"}
        className={styles.nodeButton}
        aria-current={selected === node.id ? "true" : undefined}
        onClick={() => select(node.id)}
      >
        <span className={styles.nodeCaption}>
          <strong>{title ?? node.component}</strong>
          <code>{[node.id, title ? node.component : node.slot].filter(Boolean).join(" · ")}</code>
        </span>
        {node.locked ? (
          <Badge variant="outline">{sortable ? t.reorderOnly : t.locked}</Badge>
        ) : null}
      </Button>
      {!!node.children?.length && (
        <ul className={styles.tree}>
          {node.children.map((id) => {
            const child = byId.get(id);
            return child ? (
              <NodeCard
                key={id}
                node={child}
                sortable={
                  node.editable.includes("children") &&
                  (node.children?.length ?? 0) > 1 &&
                  !child.slot &&
                  child.component !== "ProtectedView"
                }
                byId={byId}
                selected={selected}
                select={select}
                t={t}
                captions={captions}
                depth={depth + 1}
              />
            ) : null;
          })}
        </ul>
      )}
    </li>
  );
}

function LayoutPreview({
  projection,
  selected,
  select,
  t,
  captions,
}: {
  projection: Projection;
  selected: string;
  select(id: string): void;
  t: Words;
  captions?: Readonly<Record<string, string>>;
}) {
  const byId = useMemo(
    () => new Map(projection.nodes.map((node) => [node.id, node])),
    [projection],
  );
  const root = byId.get(projection.root);
  return (
    <section className={styles.preview} aria-label={t.preview}>
      <h3>{t.preview}</h3>
      <p className="wc-help">{t.previewHint}</p>
      {root && (
        <ul className={styles.tree}>
          <NodeCard
            node={root}
            byId={byId}
            selected={selected}
            select={select}
            t={t}
            captions={captions}
          />
        </ul>
      )}
    </section>
  );
}

function FieldEditor({
  node,
  path,
  t,
  disabled,
  propose,
  invalid,
}: {
  node: ProjectionNode;
  path: string;
  t: Words;
  disabled: boolean;
  propose(change: ExchangeChange): void;
  invalid(): void;
}) {
  const original = fieldValue(node, path);
  const choices = node.choices?.[path];
  const plainLabels = choices?.every(
    (item) => typeof item === "string" && item.trim() === item && item !== "",
  );
  const inputId = useId();
  const [value, setValue] = useState(original === undefined ? "" : JSON.stringify(original));
  return (
    <form
      className={styles.field}
      onSubmit={(event) => {
        event.preventDefault();
        try {
          const parsed: JsonValue = JSON.parse(value);
          propose({ op: "set", node: node.id, path, value: parsed });
        } catch {
          invalid();
        }
      }}
    >
      <label htmlFor={inputId}>
        <code>{path}</code>
        {original === undefined && <span className="wc-help">{t.missing}</span>}
        {choices ? (
          <select
            id={inputId}
            className={styles.select}
            value={value}
            onChange={(event) => setValue(event.currentTarget.value)}
            disabled={disabled}
          >
            {original === undefined && (
              <option value="" disabled>
                {t.choose}
              </option>
            )}
            {choices.map((choice) => {
              const encoded = JSON.stringify(choice);
              return (
                <option key={encoded} value={encoded}>
                  {plainLabels ? String(choice) : encoded}
                </option>
              );
            })}
          </select>
        ) : (
          <Input
            id={inputId}
            value={value}
            onValueChange={setValue}
            spellCheck={false}
            disabled={disabled}
            placeholder={t.fieldValue}
          />
        )}
      </label>
      <div className="wc-row">
        <Button
          type="submit"
          disabled={disabled || !value.trim() || value === JSON.stringify(original)}
          variant="outline"
        >
          {t.set}
        </Button>
        {/* Clear an explicit value only. An absent field is already clear. */}
        <Button
          type="button"
          disabled={disabled || original === undefined}
          variant="ghost"
          onClick={() => propose({ op: "unset", node: node.id, path })}
        >
          {t.unset}
        </Button>
      </div>
    </form>
  );
}

function Inspector({
  projection,
  node,
  t,
  disabled,
  propose,
  invalid,
}: {
  projection: Projection;
  node: ProjectionNode;
  t: Words;
  disabled: boolean;
  propose(change: ExchangeChange): void;
  invalid(): void;
}) {
  const earlier = move(projection, node.id, -1);
  const later = move(projection, node.id, 1);
  const parent = parentOf(projection, node.id);
  const fields = node.locked
    ? []
    : node.editable.filter((path) => path.startsWith("props.") || path.startsWith("layout."));
  const options = Object.keys(projection.insertable ?? {});
  const canInsert = !node.locked && node.editable.includes("children") && options.length > 0;
  const canRemove =
    !node.locked &&
    !node.slot &&
    node.component !== "ProtectedView" &&
    !node.children?.length &&
    node.editable.includes("remove") &&
    parent?.editable.includes("children");
  const [component, setComponent] = useState(options[0] ?? "");
  const [newId, setNewId] = useState("");
  const newIdInput = useId();
  function add(event: FormEvent) {
    event.preventDefault();
    propose({ op: "insert", parent: node.id, node: { id: newId.trim(), component } });
  }
  return (
    <section className={styles.inspector} aria-label={t.properties}>
      <h3>{t.properties}</h3>
      <p className={styles.nodeName}>
        <strong>{node.component}</strong>
        <code>{node.id}</code>
        {node.slot && <code>{node.slot}</code>}
        {node.locked && (
          <Badge variant="outline">{earlier || later ? t.reorderOnly : t.locked}</Badge>
        )}
      </p>
      <div className="wc-row">
        <Button
          variant="outline"
          disabled={disabled || !earlier}
          onClick={() => earlier && propose(earlier)}
        >
          {t.earlier}
        </Button>
        <Button
          variant="outline"
          disabled={disabled || !later}
          onClick={() => later && propose(later)}
        >
          {t.later}
        </Button>
        {canRemove && parent && (
          <Button
            color="destructive"
            variant="outline"
            disabled={disabled}
            onClick={() => propose({ op: "remove", node: node.id, parent: parent.id })}
          >
            {t.remove}
          </Button>
        )}
      </div>
      {fields.length ? (
        fields.map((path) => (
          <FieldEditor
            key={path}
            node={node}
            path={path}
            t={t}
            disabled={disabled}
            propose={propose}
            invalid={invalid}
          />
        ))
      ) : (
        <p className="wc-help">{t.noFields}</p>
      )}
      {canInsert && (
        <form className={styles.field} onSubmit={add}>
          <label>
            {t.addComponent}
            <select
              className={styles.select}
              value={component}
              disabled={disabled}
              onChange={(event) => setComponent(event.currentTarget.value)}
            >
              {options.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label htmlFor={newIdInput}>
            {t.newId}
            <Input id={newIdInput} value={newId} onValueChange={setNewId} disabled={disabled} />
          </label>
          <Button
            variant="outline"
            type="submit"
            disabled={disabled || !newId.trim() || !component}
          >
            {t.insert}
          </Button>
        </form>
      )}
    </section>
  );
}

function Diagnostics({ issues, t }: { issues: readonly ExchangeIssue[]; t: Words }) {
  return (
    <section className={styles.diagnostics} aria-label={t.diagnostics}>
      <h3>{t.diagnostics}</h3>
      {issues.length ? (
        <ul className={styles.list}>
          {issues.map((issue, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: repeated findings have no identity
            <li key={index}>
              <code>{[issue.target, issue.node, issue.path].filter(Boolean).join(" / ")}</code>
              <span>
                {issue.message} {issue.hint}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="wc-help">{t.noDiagnostics}</p>
      )}
    </section>
  );
}

function TargetResults({ projection, t }: { projection: Projection; t: Words }) {
  return (
    <section className={styles.targets} aria-label={t.targetTitle}>
      <h3>{t.targetTitle}</h3>
      <p className="wc-help">{t.targetHint}</p>
      <p className="wc-help">{t.codeExportHint}</p>
      <ul className={styles.list}>
        {Object.entries(TARGETS).map(([target, name]) => {
          const missing = projection.nodes.filter((node) => !node.targets?.includes(target));
          return (
            <li key={target}>
              <strong>{name}</strong>
              {missing.length ? (
                <span>
                  {t.targetMissing} · <code>{missing.map((node) => node.id).join(", ")}</code>
                </span>
              ) : (
                <span>{t.targetListed}</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function parse(text: string) {
  if (text.length > FILE_LIMIT) return { ok: false, large: true } as const;
  try {
    const input: unknown = JSON.parse(text);
    return { ok: true, input } as const;
  } catch {
    return { ok: false, large: false } as const;
  }
}

/** Kept within Composer and mounted after opening once, with its own in-memory history. */
export function ExchangePanel({
  locale,
  visible,
  initialFile,
}: {
  locale: Language;
  visible: boolean;
  initialFile?: File;
}) {
  const words = composerMessages(locale);
  const t = words.exchange;
  const [session, setSession] = useState<Session>();
  const [selected, setSelected] = useState("");
  const [pending, setPending] = useState<Pending>();
  const [sample, setSample] = useState<SampleHost>();
  const [motion, setMotion] = useState<Record<string, JsonValue>>();
  const [showPreview, setShowPreview] = useState(false);
  const [sampleVerification, setSampleVerification] = useState<{
    message: string;
    issues: ExchangeIssue[];
    ok: boolean;
  }>();
  const [draft, setDraft] = useState("");
  const [issues, setIssues] = useState<ExchangeIssue[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const openInput = useRef<HTMLInputElement>(null);
  const proposalInput = useRef<HTMLInputElement>(null);
  const draftInputId = useId();
  const reviewTitle = useRef<HTMLHeadingElement>(null);
  const opening = useRef(0);
  const readingProposal = useRef(0);
  const [reading, setReading] = useState(false);
  const [fromFile, setFromFile] = useState(false);
  const cancelRead = useCallback(() => {
    readingProposal.current++;
    setReading(false);
  }, []);
  useEffect(() => {
    if (!visible) {
      opening.current++;
      cancelRead();
    }
  }, [visible, cancelRead]);
  const sessionRef = useRef(session);
  const pendingRef = useRef(pending);
  sessionRef.current = session;
  pendingRef.current = pending;
  const projection = session?.current.projection;
  const reviewed = useMemo(() => {
    if (!session || !pending) return;
    const result = selectedProposal(session, pending.proposal, pending.selected);
    if (!result.ok || !sample || !pending.selected.length) return result;
    const validation = sample.verify(proposeChanges(session.base, result.revision.changes));
    return validation.ok ? result : validation;
  }, [session, pending, sample]);
  const candidate = reviewed?.ok ? reviewed.projection : projection;
  const node = candidate && (nodeOf(candidate, selected) ?? nodeOf(candidate, candidate.root));
  const candidateSelection =
    (candidate && nodeOf(candidate, selected)?.id) ?? candidate?.root ?? "";

  function report(message: string, found: ExchangeIssue[] = [], failed = false) {
    setNotice(message);
    setIssues(found);
    setError(failed);
  }
  function open(input: unknown, host?: SampleHost) {
    const checked = readProjection(input);
    if (!checked.ok) {
      report(t.openFailure, checked.issues, true);
      return;
    }
    if (
      (sessionRef.current?.current.changes.length ||
        sessionRef.current?.future.length ||
        pendingRef.current) &&
      !window.confirm(t.replace)
    )
      return;
    cancelRead();
    setFromFile(false);
    setSession(startSession(checked.projection));
    setSample(host);
    setShowPreview(false);
    setMotion(undefined);
    setSampleVerification(undefined);
    setSelected(checked.projection.root);
    setPending(undefined);
    setDraft("");
    report(t.opened, checked.issues);
  }
  async function openFile(file: File | undefined) {
    if (!file) return;
    const token = ++opening.current;
    if (file.size > FILE_LIMIT) {
      report(t.tooLarge, [], true);
      return;
    }
    try {
      const result = parse(await file.text());
      if (token !== opening.current) return;
      if (result.ok) open(result.input);
      else report(result.large ? t.tooLarge : t.inputError, [], true);
    } catch {
      if (token === opening.current) report(t.inputError, [], true);
    }
  }

  // The normal Composer file picker/dropping route can forward exchange files here.
  const openFileRef = useRef(openFile);
  openFileRef.current = openFile;
  useEffect(() => {
    if (initialFile) void openFileRef.current(initialFile);
  }, [initialFile]);

  function stage(input: unknown, source: string) {
    if (!session) return;
    if (pending) {
      report(t.pendingFirst, [], true);
      return;
    }
    const checked = readProposal(session.current.projection, input);
    if (!checked.ok) {
      report(t.proposalFailure, checked.issues, true);
      return;
    }
    const { proposal } = checked;
    const indexes = proposal.changes.map((_, index) => index);
    if (!indexes.length) {
      report(t.noChanges);
      return;
    }
    // An invalid anchor in one operation must not prevent reviewing an independent edit.
    cancelRead();
    setPending({ proposal, selected: indexes, source });
    setDraft("");
    report("");
  }
  function propose(change: ExchangeChange) {
    if (!projection) return;
    stage(proposeChanges(projection, [change]), t.manualSource);
  }
  function reviewDraft() {
    const result = parse(draft);
    if (!result.ok) {
      report(result.large ? t.tooLarge : t.inputError, [], true);
      return;
    }
    const candidate = unpackProposal(result.input);
    stage(
      candidate.input,
      candidate.mcp ? t.mcpSource : fromFile ? t.proposalFileSource : t.pasteSource,
    );
  }
  async function readProposalFile(file: File | undefined) {
    if (!file || pending) return;
    cancelRead();
    const token = readingProposal.current;
    if (file.size > FILE_LIMIT) {
      report(t.tooLarge, [], true);
      return;
    }
    setReading(true);
    try {
      const text = await file.text();
      if (token === readingProposal.current && !pendingRef.current) {
        if (text.length > FILE_LIMIT) report(t.tooLarge, [], true);
        else {
          setDraft(text);
          setFromFile(true);
        }
      }
    } catch {
      if (token === readingProposal.current) report(t.inputError, [], true);
    } finally {
      if (token === readingProposal.current) setReading(false);
    }
  }
  function acceptSelected() {
    if (!session || !pending?.selected.length || !reviewed?.ok) return;
    setSession(accept(session, reviewed.revision));
    setSampleVerification(undefined);
    setPending(undefined);
    report(t.accepted, reviewed.issues);
  }
  function verifySample() {
    if (!sample || !session?.current.changes.length) return;
    const result = sample.verify(proposeChanges(session.base, session.current.changes));
    if (!result.ok)
      setSampleVerification({ message: t.sampleSaveFailed, issues: result.issues, ok: false });
    else
      setSampleVerification({
        message: format(t.sampleSaved, { revision: result.revision, nodes: result.changed.length }),
        issues: result.issues,
        ok: true,
      });
  }
  function history(direction: "undo" | "redo") {
    if (!session || pending) return;
    const next = direction === "undo" ? undo(session) : redo(session);
    if (next === session) return;
    cancelRead();
    setSession(next);
    setSampleVerification(undefined);
    const checked = readProjection(next.current.projection);
    report(direction === "undo" ? words.undone : words.redone, checked.issues);
  }
  const reviewing = !!pending;
  useEffect(() => {
    if (reviewing) reviewTitle.current?.focus();
  }, [reviewing]);

  return (
    <div className={styles.exchange} hidden={!visible}>
      <section className={styles.heading}>
        <h2>{t.title}</h2>
        <p>{t.intro}</p>
        <p className="wc-help">{t.privacy}</p>
        <div className="wc-row">
          <Button onClick={() => openInput.current?.click()}>{t.open}</Button>
          <Button
            variant="outline"
            onClick={() => {
              opening.current++;
              const host = musicHost(locale);
              if (host.opening.ok) open(host.opening.projection, host);
              else report(t.openFailure, host.opening.issues, true);
            }}
          >
            {t.sample}
          </Button>
          <input
            type="file"
            hidden
            ref={openInput}
            accept=".json,application/json"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              void openFile(file);
            }}
          />
        </div>
        <p className="wc-status" role={error ? "alert" : "status"}>
          {notice}
        </p>
        {!projection && <p>{t.noProjection}</p>}
      </section>
      {issues.some((issue) => issue.code !== "unverified-target") && (
        <Diagnostics issues={issues.filter((issue) => issue.code !== "unverified-target")} t={t} />
      )}
      {session && projection && candidate && node && (
        <>
          <div className={styles.metadata}>
            <div>
              <span>{t.source}</span>
              <code>{projection.scope}</code>
            </div>
            {projection.source && (
              <div>
                <span>{t.fileSource}</span>
                <code>
                  {[
                    `GenUI ${projection.source.formatVersion}`,
                    projection.source.designVersion &&
                      `Composer ${projection.source.designVersion}`,
                    projection.source.packageVersion && `WeiUI ${projection.source.packageVersion}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </code>
              </div>
            )}
            <div>
              <span>{t.revision}</span>
              <code>{projection.revision}</code>
            </div>
            <div>
              <span>{t.catalog}</span>
              <code>
                {projection.catalog} · {projection.catalogRevision}
              </code>
            </div>
          </div>
          <div className="wc-row">
            <Button
              variant="outline"
              disabled={!!pending || !session.past.length}
              onClick={() => history("undo")}
            >
              {words.undo}
            </Button>
            <Button
              variant="outline"
              disabled={!!pending || !session.future.length}
              onClick={() => history("redo")}
            >
              {words.redo}
            </Button>
            <Badge variant="outline">
              {format(t.acceptedCount, { count: session.current.changes.length })}
            </Badge>
          </div>
          <div className={styles.workspace}>
            <LayoutPreview
              projection={candidate}
              selected={candidateSelection}
              select={setSelected}
              t={t}
              captions={
                sample
                  ? {
                      workspaceA: t.sampleA,
                      stage: t.sampleB,
                      cover: t.sampleCover,
                      lyrics: t.sampleLyrics,
                      spectrum: t.sampleSpectrum,
                      controls: t.sampleControls,
                      workspaceC: t.sampleC,
                    }
                  : undefined
              }
            />
            <Inspector
              key={JSON.stringify([
                node.id,
                node.props,
                node.layout,
                node.choices,
                projection.scope,
                projection.revision,
                session.current.changes.length,
              ])}
              projection={projection}
              node={node}
              t={t}
              disabled={!!pending}
              propose={propose}
              invalid={() => report(t.invalidValue, [], true)}
            />
          </div>
          {pending && (
            <section className={styles.review} aria-labelledby="wc-exchange-review">
              <h3 id="wc-exchange-review" tabIndex={-1} ref={reviewTitle}>
                {t.pending}
              </h3>
              <p className="wc-help">
                {pending.source} · {t.pendingHint}
              </p>
              <div className="wc-row">
                <Button
                  variant="outline"
                  onClick={() =>
                    setPending({ ...pending, selected: pending.proposal.changes.map((_, i) => i) })
                  }
                >
                  {t.selectAll}
                </Button>
                <Button variant="ghost" onClick={() => setPending({ ...pending, selected: [] })}>
                  {t.selectNone}
                </Button>
                <span role="status">{format(t.selected, { count: pending.selected.length })}</span>
              </div>
              <ul className={styles.list}>
                {pending.proposal.changes.map((change, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: each operation has its ordered index
                  <li key={index} className={styles.operation}>
                    <label>
                      <input
                        type="checkbox"
                        checked={pending.selected.includes(index)}
                        onChange={(event) => {
                          const checked = event.currentTarget.checked;
                          setPending({
                            ...pending,
                            selected: checked
                              ? [...pending.selected, index]
                              : pending.selected.filter((i) => i !== index),
                          });
                        }}
                      />
                      <strong>{describeChange(change, t)}</strong>
                    </label>
                    <dl className={styles.values}>
                      <div>
                        <dt>{t.from}</dt>
                        <dd>{valueText(changedValue(projection, change), t)}</dd>
                      </div>
                      {change.op === "set" || change.op === "unset" ? (
                        <div>
                          <dt>{t.to}</dt>
                          <dd>{valueText(change.op === "set" ? change.value : undefined, t)}</dd>
                        </div>
                      ) : (
                        pending.selected.includes(index) &&
                        reviewed?.ok && (
                          <div>
                            <dt>{t.to}</dt>
                            <dd>{valueText(changedValue(reviewed.projection, change), t)}</dd>
                          </div>
                        )
                      )}
                    </dl>
                  </li>
                ))}
              </ul>
              {reviewed?.ok && pending.selected.length > 0 && (
                <div aria-live="polite">
                  <strong>{t.netChanges}</strong>
                  {reviewed.diff.length ? (
                    <ul className={styles.list}>
                      {reviewed.diff.map(({ node, path, before, after }) => (
                        <li key={JSON.stringify([node, path])}>
                          <code>
                            {node} · {path}
                          </code>
                          <span>
                            {valueText(before, t)} → {valueText(after, t)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>{t.noChanges}</p>
                  )}
                </div>
              )}
              {reviewed && !reviewed.ok && (
                <div role="alert" className="wc-refused">
                  <p>{t.invalidSelection}</p>
                  <Diagnostics issues={reviewed.issues} t={t} />
                </div>
              )}
              <div className="wc-row">
                <Button
                  disabled={!pending.selected.length || !reviewed?.ok}
                  onClick={acceptSelected}
                >
                  {t.accept}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setPending(undefined);
                    report(t.discarded);
                  }}
                >
                  {t.discard}
                </Button>
              </div>
            </section>
          )}
          {sample && (
            <section className={styles.handoff} aria-label={t.simulate}>
              <div className="wc-row">
                <Button
                  aria-expanded={showPreview}
                  variant="outline"
                  onClick={() => setShowPreview(!showPreview)}
                >
                  {t.simulate}
                </Button>
                {motion && (
                  <Button
                    variant="ghost"
                    onClick={() =>
                      downloadJson(
                        {
                          format: "weiui-sample-motion",
                          version: 1,
                          scope: projection.scope,
                          preferences: motion,
                        },
                        "weiui-music-motion.json",
                      )
                    }
                  >
                    {t.downloadMotion}
                  </Button>
                )}
              </div>
              <p className="wc-help">{t.simulateHint}</p>
              {showPreview && (
                <SamplePreview section="exchange" stage={candidate} onMotionSave={setMotion} />
              )}
            </section>
          )}
          <section className={styles.handoff} aria-label={t.proposal}>
            <h3>{t.proposal}</h3>
            <p className="wc-help">{t.proposalHint}</p>
            <p className="wc-help">{t.scopeHint}</p>
            <div className="wc-row">
              <Button
                variant="outline"
                onClick={() => downloadJson(projection, "weiui-projection.json")}
              >
                {t.exportContext}
              </Button>
              <Button
                variant="outline"
                disabled={!!pending}
                onClick={() => proposalInput.current?.click()}
              >
                {t.importProposal}
              </Button>
              <input
                ref={proposalInput}
                type="file"
                hidden
                accept=".json,application/json"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  void readProposalFile(file);
                }}
              />
            </div>
            {reading && (
              <Button variant="ghost" onClick={cancelRead}>
                {t.cancelRead}
              </Button>
            )}
            <label className={styles.field} htmlFor={draftInputId}>
              {t.proposalJson}
              <Textarea
                id={draftInputId}
                rows={6}
                spellCheck={false}
                disabled={!!pending}
                value={draft}
                onValueChange={(text) => {
                  cancelRead();
                  setFromFile(false);
                  setDraft(text);
                }}
              />
            </label>
            <Button onClick={reviewDraft} disabled={!!pending || !draft.trim()}>
              {t.review}
            </Button>
          </section>
          <section className={styles.handoff} aria-label={t.patch}>
            <h3>{t.patch}</h3>
            <p className="wc-help">{t.patchHint}</p>
            {session.current.changes.length ? (
              <ol className={styles.accepted}>
                {session.current.changes.map((change, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: the ordered operations have no separate ID
                  <li key={index}>{describeChange(change, t)}</li>
                ))}
              </ol>
            ) : (
              <p className="wc-help">{t.noChanges}</p>
            )}
            <Button
              disabled={!session.current.changes.length}
              onClick={() =>
                downloadJson(
                  proposeChanges(session.base, session.current.changes),
                  "weiui-proposal.json",
                )
              }
            >
              {t.downloadPatch}
            </Button>
            {sample && (
              <Button
                variant="outline"
                disabled={!!pending || !session.current.changes.length}
                onClick={verifySample}
              >
                {t.sampleSave}
              </Button>
            )}
            {sampleVerification && (
              <div role={sampleVerification.ok ? "status" : "alert"}>
                <p>{sampleVerification.message}</p>
                {!sampleVerification.ok && <Diagnostics issues={sampleVerification.issues} t={t} />}
              </div>
            )}
          </section>
          <TargetResults projection={candidate} t={t} />
        </>
      )}
    </div>
  );
}
