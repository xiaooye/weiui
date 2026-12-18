"use client";

import {
  apply,
  type Change,
  type Command,
  type Component,
  catalog,
  childrenOf,
  createDocument,
  type Destination,
  DocumentError,
  diff,
  type Editor,
  edit,
  exportCode,
  exportJson,
  type Issue,
  importJson,
  isComponent,
  type Language,
  openEditor,
  parentOf,
  type Runtime,
  renderPlan,
  revisionOf,
  starter,
} from "@weiui/composer-engine";
import { Button, CommandPalette, Container, Kbd, Textarea } from "@weiui/react";
import { useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Header } from "../../../components/chrome/Header";
import { format, messagesOf } from "../../../i18n";
import { LOCALE_INFO } from "../../../i18n/config";
import { ComposerIntro } from "./ComposerIntro";
import {
  addedRoots,
  afterRemoval,
  changedNodes,
  clampZoom,
  clipOf,
  contextual,
  duplicateAll,
  intoEnd,
  isTyping,
  neighbour,
  nodeOf,
  paletteGroups,
  pasteAt,
  placeFor,
  readClip,
  removeAll,
  siblingsOf,
  type View,
  zoomStep,
} from "./model";
import { RuntimePreview } from "./RuntimePreview";
import { type CommitOptions, Workbench } from "./Workbench";

const targets = { react: "React", vue: "Vue", svelte: "Svelte", elements: "Elements" };
const extensions = { react: "tsx", vue: "vue", svelte: "svelte", elements: "html" };
type Mode = "design" | "preview" | "code" | "json";
const addable = paletteGroups().flatMap(([, names]) => names);
/** A pop-up whose own keys apply: a list being chosen from, a menu, a dialog. */
const POPUP = '[role="listbox"],[role="option"],[role="menu"],[role="menuitem"],dialog';

const firstInsert = (commands: readonly Command[]) => {
  const first = commands[0];
  return first?.type === "insert" ? first.id : undefined;
};

export function ComposerApp({
  fallback,
  initialLocale,
}: {
  fallback: ReactNode;
  initialLocale: Language;
}) {
  return (
    <Suspense fallback={fallback}>
      <Workspace initialLocale={initialLocale} />
    </Suspense>
  );
}

function Workspace({ initialLocale }: { initialLocale: Language }) {
  const search = useSearchParams();
  const [locale, setLocale] = useState<Language>(
    search?.get("lang") === "zh" ? "zh" : initialLocale,
  );
  const zh = locale === "zh";
  const t = messagesOf(locale).composer;
  const modes = t.modes;
  const [state, setState] = useState<Editor>(() => {
    const blank = openEditor(createDocument(locale, "blank"));
    const add = search?.get("add");
    if (!add || !isComponent(add)) return blank;
    const commands = starter(blank.doc, add, { parent: blank.doc.root, index: 0 }, locale);
    const result = apply(blank, commands);
    const id = firstInsert(commands);
    if (!result.ok) return blank;
    return id ? edit(result.editor, { type: "select", id }) : result.editor;
  });
  /** Nodes selected besides the editor's own `selected`; the engine keeps one. */
  const [extra, setExtra] = useState<readonly string[]>([]);
  const [view, setView] = useState<View>(() => ({
    zoom: 1,
    width: "fit",
    theme:
      typeof document !== "undefined" && document.documentElement.dataset.theme === "dark"
        ? "dark"
        : "light",
    dir: "ltr",
    density: "comfortable",
  }));
  const [loaded, setLoaded] = useState<{ changes: Change[]; revision: string }>();
  const [mode, setMode] = useState<Mode>("design");
  const [runtime, setRuntime] = useState<Runtime>("react");
  const [draft, setDraft] = useState("");
  const [refused, setRefused] = useState<readonly Issue[]>([]);
  const [message, notify] = useState("");
  const [commands, setCommands] = useState(false);
  const buffer = useRef("");
  const changesTitle = useRef<HTMLHeadingElement>(null);
  function switchLanguage() {
    // Navigating between the two root layouts would remount the editor and discard undo history.
    const next = zh ? "en" : "zh";
    const url = new URL(window.location.href);
    url.pathname = zh ? "/composer" : "/zh/composer";
    url.searchParams.delete("lang");
    window.history.replaceState(null, "", url);
    document.documentElement.lang = LOCALE_INFO[next].lang;
    document.title = `${messagesOf(next).composer.title} — WeiUI`;
    setLocale(next);
    notify("");
  }
  const { doc, selected } = state;
  const selection = useMemo(
    () => [selected, ...extra.filter((id) => id !== selected && nodeOf(doc, id))],
    [doc, selected, extra],
  );
  const plan = useMemo(() => renderPlan(doc), [doc]);
  const revision = useMemo(() => revisionOf(doc), [doc]);
  const code = useMemo(
    () => (mode === "code" ? exportCode(plan, runtime) : ""),
    [mode, plan, runtime],
  );

  /** Says what happened and where the selection is now. */
  function say(next: Editor, verb: string, count = 1) {
    if (!verb) {
      notify("");
      return;
    }
    const node = nodeOf(next.doc, next.selected);
    const parent = parentOf(next.doc, next.selected);
    const siblings = parent ? childrenOf(parent) : [];
    const where = parent
      ? format(t.location, {
          parent: `${parent.component} ${parent.id}`,
          position: siblings.indexOf(next.selected) + 1,
          count: siblings.length,
        })
      : "";
    notify(
      [
        verb,
        node && `${node.component} ${node.id}`,
        where,
        count > 1 && format(t.selectedCount, { count }),
      ]
        .filter(Boolean)
        .join(" · "),
    );
  }
  const verbs: Partial<Record<Command["type"], string>> = {
    insert: t.added,
    graft: t.added,
    move: t.moved,
    remove: t.removed,
    load: t.loaded,
  };
  /** One batch through `apply`: all or nothing, one step of the history. */
  function commit(list: readonly Command[], options: CommitOptions = {}): Issue | undefined {
    const result = apply(state, list);
    if (!result.ok) {
      const issue: Issue = result.issues[0] ?? {
        code: "invalid-command",
        path: "",
        message: t.notApplied,
        hint: "",
        severity: "error",
      };
      notify(`${options.refusal ?? t.notApplied}: ${issue.message} ${issue.hint}`);
      return issue;
    }
    const only = list.length === 1 ? list[0] : undefined;
    const picked = options.pick?.(result.changes).filter((id) => nodeOf(result.editor.doc, id));
    const target = picked?.length
      ? picked[0]
      : options.select && nodeOf(result.editor.doc, options.select)
        ? options.select
        : only?.type === "remove"
          ? neighbour(doc, only.id)
          : undefined;
    const next = target ? edit(result.editor, { type: "select", id: target }) : result.editor;
    const others = picked?.length
      ? picked.slice(1)
      : extra.filter((id) => id !== next.selected && nodeOf(next.doc, id));
    setState(next);
    setExtra(others);
    say(next, options.verb ?? verbs[list[0]?.type ?? "select"] ?? "", others.length + 1);
    return undefined;
  }
  function go(command: Command) {
    const next = edit(state, command);
    if (next === state) {
      if (command.type !== "select")
        notify(command.type === "undo" ? t.nothingToUndo : t.nothingToRedo);
      return;
    }
    setState(next);
    say(
      next,
      command.type === "undo" ? t.undone : command.type === "redo" ? t.redone : t.selected,
      extra.filter((id) => id !== next.selected && nodeOf(next.doc, id)).length + 1,
    );
  }
  /** Selects `ids`, the first one the one the inspector shows. */
  function choose(ids: readonly string[], verb: string = t.selected) {
    const list = [...new Set(ids)].filter((id) => nodeOf(doc, id));
    const first = list[0];
    if (!first) return;
    const next = first === selected ? state : edit(state, { type: "select", id: first });
    setState(next);
    setExtra(list.slice(1));
    say(next, verb, list.length);
  }
  const select = (id: string) => choose([id]);
  function add(component: Component, at?: Destination) {
    const target = at ?? placeFor(doc, selected, component);
    if (!target) {
      notify(format(t.cannotAdd, { component }));
      return;
    }
    const list = starter(doc, component, target, locale);
    commit(list, { verb: t.added, select: firstInsert(list), pick: () => [] });
  }
  function remove() {
    const list = removeAll(doc, selection);
    if (!list.length) {
      notify(t.rootNote);
      return;
    }
    commit(list, { verb: t.removed, select: afterRemoval(doc, selection), pick: () => [] });
  }
  function duplicate() {
    const list = duplicateAll(doc, selection);
    if (!list.length) {
      notify(t.rootNote);
      return;
    }
    commit(list, { verb: t.duplicated, pick: addedRoots });
  }
  /** The selection as clipboard text; nothing when only the root is selected. */
  function clip(): string | undefined {
    if (!removeAll(doc, selection).length) {
      notify(t.rootNote);
      return undefined;
    }
    const text = clipOf(doc, selection);
    buffer.current = text;
    return text;
  }
  function paste(text: string, fromBuffer: boolean) {
    const items = readClip(text);
    if (!items) {
      notify(fromBuffer || !text ? t.noClip : t.foreignClip);
      return;
    }
    commit(pasteAt(doc, selected, items), {
      verb: t.pasted,
      pick: addedRoots,
      refusal: t.cannotPaste,
    });
  }
  const count = () => removeAll(doc, selection).length;
  async function copyButton(cut: boolean) {
    const text = clip();
    if (!text) return;
    const done = format(cut ? t.cutNodes : t.copiedNodes, { count: count() });
    let note = done;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      note = `${done} · ${t.pageBuffer}`;
    }
    if (cut)
      commit(removeAll(doc, selection), { verb: note, select: afterRemoval(doc, selection) });
    else notify(note);
  }
  async function pasteButton() {
    try {
      paste(await navigator.clipboard.readText(), false);
    } catch {
      paste(buffer.current, true);
    }
  }
  function zoom(next: number) {
    const value = clampZoom(next);
    setView((last) => ({ ...last, zoom: value }));
    notify(format(t.zoomIs, { value: Math.round(value * 100) }));
  }
  function changeMode(next: Mode) {
    if (next === mode) return;
    if (next === "json") {
      setDraft(exportJson(doc));
      setRefused([]);
    }
    setMode(next);
    notify("");
  }
  function importDraft() {
    try {
      const imported = importJson(draft);
      setRefused([]);
      const before = doc;
      if (commit([{ type: "load", doc: imported }], { verb: t.loaded }) === undefined) {
        setLoaded({ changes: diff(before, imported), revision: revisionOf(imported) });
        setMode("design");
      }
    } catch (error) {
      setRefused(
        error instanceof DocumentError
          ? error.issues
          : [
              {
                code: "invalid-command",
                path: "",
                message: error instanceof Error ? error.message : String(error),
                hint: t.jsonSyntax,
                severity: "error",
              },
            ],
      );
      notify(t.importFailed);
    }
  }
  // The changes panel takes focus when it opens, so a keyboard reaches it at once.
  useEffect(() => {
    if (loaded && mode === "design") changesTitle.current?.focus();
  }, [loaded, mode]);
  const inWorkbench = (target: EventTarget | null) =>
    target instanceof Element && !!target.closest(".wc-workbench");
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.defaultPrevented || e.isComposing || commands) return;
      const typing = isTyping(e.target);
      const popup = e.target instanceof Element && !!e.target.closest(POPUP);
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (key === "escape") {
        if (mode !== "design") changeMode("design");
        else if (!typing && !popup && selection.length > 1) {
          e.preventDefault();
          choose([selected], t.narrowed);
        }
        return;
      }
      if (mode !== "design" || !mod || e.altKey || typing || popup) return;
      if (key === "k") {
        e.preventDefault();
        setCommands(true);
      } else if (key === "z" || key === "y") {
        e.preventDefault();
        go({ type: key === "y" || e.shiftKey ? "redo" : "undo" });
      } else if (inWorkbench(e.target)) {
        // Only inside the workbench: elsewhere these keys keep the browser's meaning.
        if (key === "a") {
          e.preventDefault();
          const ids = siblingsOf(doc, selected);
          if (ids.length) {
            const first = ids.includes(selected) ? selected : (ids[0] as string);
            choose(
              [first, ...ids.filter((id) => id !== first)],
              format(t.selectedSiblings, { count: ids.length }),
            );
          }
        } else if (key === "d") {
          e.preventDefault();
          duplicate();
        } else if (key === "=" || key === "+") {
          e.preventDefault();
          zoom(zoomStep(view.zoom, true));
        } else if (key === "-") {
          e.preventDefault();
          zoom(zoomStep(view.zoom, false));
        } else if (key === "0") {
          e.preventDefault();
          zoom(1);
        }
      }
    }
    /** Copy, cut and paste of nodes through the system clipboard, outside text fields. */
    function clipboard(e: ClipboardEvent) {
      if (mode !== "design" || isTyping(e.target) || !inWorkbench(e.target)) return;
      const chosen = window.getSelection();
      if (e.type !== "paste" && chosen && !chosen.isCollapsed) return;
      e.preventDefault();
      if (e.type === "paste") {
        const text = e.clipboardData?.getData("text/plain") ?? "";
        paste(text || buffer.current, !text);
        return;
      }
      const text = clip();
      if (!text) return;
      e.clipboardData?.setData("text/plain", text);
      const cut = e.type === "cut";
      const verb = format(cut ? t.cutNodes : t.copiedNodes, { count: count() });
      if (cut) commit(removeAll(doc, selection), { verb, select: afterRemoval(doc, selection) });
      else notify(verb);
    }
    document.addEventListener("keydown", keys);
    document.addEventListener("copy", clipboard);
    document.addEventListener("cut", clipboard);
    document.addEventListener("paste", clipboard);
    return () => {
      document.removeEventListener("keydown", keys);
      document.removeEventListener("copy", clipboard);
      document.removeEventListener("cut", clipboard);
      document.removeEventListener("paste", clipboard);
    };
  });
  const context = contextual(doc, selected);
  const output = mode === "json" ? draft : code;
  const download = () => {
    const url = URL.createObjectURL(
      new Blob([output], { type: mode === "json" ? "application/json" : "text/plain" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `Composition.${mode === "json" ? "json" : extensions[runtime]}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const marked = useMemo(() => (loaded ? changedNodes(doc, loaded.changes) : []), [doc, loaded]);
  const closeChanges = () => {
    setLoaded(undefined);
    document.getElementById("wc-canvas")?.focus();
  };
  const describe = (change: Change): string => {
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
      default:
        return format(kinds.document, {
          key: change.key,
          before: show(change.before),
          after: show(change.after),
        });
    }
  };
  const canUndoLoad = loaded?.revision === revision && state.past.length > 0;
  return (
    <>
      <Header onLocaleChange={switchLanguage} searchShortcut={mode !== "design"} />
      <main lang={locale} id="main-content" tabIndex={-1} className="wc-editor">
        <Container maxWidth="100rem" className="wui-tool-shell">
          <div className="wc-row wc-top">
            {zh ? <ComposerIntro zh /> : <ComposerIntro />}
            <Button variant="ghost" lang={zh ? "en" : "zh"} onClick={switchLanguage}>
              {t.switchLanguage}
            </Button>
          </div>
          {mode === "design" && (
            <CommandPalette
              id="composer-commands"
              open={commands}
              onOpenChange={setCommands}
              label={t.commands}
              placeholder={t.search}
              emptyText={t.empty}
              items={[
                ...(context?.items ?? []).map(({ component, slot }) => ({
                  id: `inside:${component}:${slot ?? ""}`,
                  label: `${format(t.add, { component })} · ${format(t.inside, {
                    component: context?.host.component ?? "",
                  })}`,
                  onSelect: () => context && add(component, intoEnd(doc, context.host, component)),
                })),
                ...addable.map((component) => ({
                  id: component,
                  label: format(t.add, { component }),
                  description: catalog[component].description,
                  onSelect: () => add(component),
                })),
              ]}
            />
          )}
          <div className="wc-row wc-bar">
            <div className="wc-row">
              {(Object.keys(modes) as Mode[]).map((key) => (
                <Button
                  key={key}
                  variant={key === mode ? "solid" : "ghost"}
                  aria-pressed={key === mode}
                  onClick={() => changeMode(key)}
                >
                  {modes[key]}
                </Button>
              ))}
            </div>
            {mode === "design" && (
              <div className="wc-row">
                <Button variant="ghost" onClick={() => setCommands(true)}>
                  {t.commands} <Kbd shortcut="mod+k" />
                </Button>
                <Button
                  variant="outline"
                  disabled={!state.past.length}
                  onClick={() => go({ type: "undo" })}
                >
                  {t.undo}
                </Button>
                <Button
                  variant="outline"
                  disabled={!state.future.length}
                  onClick={() => go({ type: "redo" })}
                >
                  {t.redo}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => commit([{ type: "load", doc: createDocument(locale) }])}
                >
                  {t.sample}
                </Button>
              </div>
            )}
            {(mode === "preview" || mode === "code") && (
              <div className="wc-row">
                {(Object.keys(targets) as Runtime[]).map((key) => (
                  <Button
                    key={key}
                    variant={key === runtime ? "soft" : "ghost"}
                    aria-pressed={key === runtime}
                    onClick={() => setRuntime(key)}
                  >
                    {targets[key]}
                  </Button>
                ))}
              </div>
            )}
          </div>
          {mode === "design" && (
            <div className="wc-row wc-actions" role="toolbar" aria-label={t.edit}>
              <Button variant="outline" onClick={() => copyButton(false)}>
                {t.copy} <Kbd shortcut="mod+c" />
              </Button>
              <Button variant="outline" onClick={() => copyButton(true)}>
                {t.cut} <Kbd shortcut="mod+x" />
              </Button>
              <Button variant="outline" onClick={pasteButton}>
                {t.paste} <Kbd shortcut="mod+v" />
              </Button>
              <Button variant="outline" onClick={duplicate}>
                {t.duplicate} <Kbd shortcut="mod+d" />
              </Button>
              <Button color="destructive" variant="outline" onClick={remove}>
                {t.remove}
              </Button>
              {selection.length > 1 && (
                <span className="wc-help">
                  {format(t.selectedCount, { count: selection.length })}
                </span>
              )}
            </div>
          )}
          {mode === "design" && loaded && (
            <section
              className="wc-changes"
              aria-labelledby="wc-changes-title"
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  closeChanges();
                }
              }}
            >
              <div className="wc-row wc-changes-head">
                <h2 id="wc-changes-title" ref={changesTitle} tabIndex={-1}>
                  {t.changes}
                </h2>
                <div className="wc-row">
                  <Button
                    variant="outline"
                    disabled={!canUndoLoad}
                    aria-describedby={canUndoLoad ? undefined : "wc-undo-load-note"}
                    onClick={() => {
                      go({ type: "undo" });
                      setLoaded(undefined);
                    }}
                  >
                    {t.undoLoad}
                  </Button>
                  <Button variant="ghost" onClick={closeChanges}>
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
                {loaded.changes.length
                  ? format(t.changesCount, { count: loaded.changes.length })
                  : t.noChanges}
              </p>
              <ul>
                {loaded.changes.map((change) => {
                  const text = describe(change);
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
                          onClick={() => select(id)}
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
          )}
          {mode === "design" && (
            <>
              <p className="wc-hint">{t.designHint}</p>
              <Workbench
                editor={state}
                selection={selection}
                locale={locale}
                view={view}
                marked={marked}
                onView={(next, note) => {
                  setView((last) => ({ ...last, ...next }));
                  if (note) notify(note);
                }}
                onZoom={zoom}
                commit={commit}
                choose={choose}
                select={select}
                add={add}
                remove={remove}
                notify={notify}
              />
            </>
          )}
          {mode === "preview" && (
            <RuntimePreview
              lang={locale}
              plan={plan}
              runtime={runtime}
              view={view}
              title={`${targets[runtime]} · ${modes.preview}`}
            />
          )}
          {mode === "code" && (
            <pre className="wc-code">
              <code>{code}</code>
            </pre>
          )}
          {mode === "json" && (
            <label className="wc-json" htmlFor="wc-json">
              {t.jsonHint}
              <Textarea
                id="wc-json"
                spellCheck={false}
                rows={18}
                value={draft}
                onValueChange={setDraft}
                aria-describedby={refused.length ? "wc-refused" : undefined}
              />
            </label>
          )}
          {mode === "json" && refused.length > 0 && (
            <div id="wc-refused" className="wc-refused" role="alert">
              <p>
                <strong>{t.importFailed}</strong>
              </p>
              <ul>
                {refused.map((issue, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: issues have no identity of their own
                  <li key={index} lang="en">
                    {issue.path && <code>{issue.path}</code>} <strong>{issue.message}</strong>{" "}
                    {issue.hint}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {(mode === "json" || mode === "code") && (
            <div className="wc-row">
              {mode === "json" && <Button onClick={importDraft}>{t.apply}</Button>}
              <Button
                variant="outline"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(output);
                    notify(t.copied);
                  } catch {
                    notify(t.copyFailed);
                  }
                }}
              >
                {t.copy}
              </Button>
              <Button variant="outline" onClick={download}>
                {t.download}
              </Button>
            </div>
          )}
          <p className="wc-status" role="status">
            {message}
          </p>
        </Container>
      </main>
    </>
  );
}
