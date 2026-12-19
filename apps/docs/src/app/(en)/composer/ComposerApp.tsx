"use client";

import {
  apply,
  type Change,
  type Command,
  type Component,
  catalog,
  childrenOf,
  createDocument,
  type Design,
  type DesignTheme,
  type Destination,
  DocumentError,
  designJson,
  diff,
  type Editor,
  edit,
  explain,
  exportJson,
  type Issue,
  importJson,
  isComponent,
  type Language,
  type Layout,
  openEditor,
  parentOf,
  parseDesign,
  type Runtime,
  renderPlan,
  revisionOf,
  startDesign,
  starter,
  templateList,
} from "@weiui/composer-engine";
import {
  Badge,
  Button,
  CommandPalette,
  Container,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Input,
  Kbd,
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
  Textarea,
} from "@weiui/react";
import { useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Header } from "../../../components/chrome/Header";
import { format, messagesOf } from "../../../i18n";
import { LOCALE_INFO, localizePath } from "../../../i18n/config";
import { COMPONENT_PARAM, PLAYGROUND_PATH } from "../../../lib/playground";
import { createThemeCode, evaluate, exportCss, previewCss } from "../themes/lib/theme-state";
import { ComposerIntro } from "./ComposerIntro";
import {
  adoptDesign,
  type Entry,
  freshId,
  idOfKey,
  listDesigns,
  openStorage,
  outsideChange,
  readEntry,
  recordKey,
  removeDesign,
  restore,
  restoreRecord,
  type StorageLike,
  type StoreFailure,
  sameDesign,
  saveDesign,
  setOpen,
} from "./designs";
import {
  addedRoots,
  afterRemoval,
  changedNodes,
  clampZoom,
  clipOf,
  codeFor,
  contextual,
  duplicateAll,
  fileNameOf,
  firstAdded,
  intoEnd,
  isTyping,
  neighbour,
  nodeOf,
  ownPlan,
  paletteGroups,
  pasteAt,
  placeFor,
  readClip,
  removeAll,
  siblingsOf,
  soloChoice,
  soloGroups,
  startWith,
  themeValuesOf,
  type View,
  wrapCommand,
  zoomStep,
} from "./model";
import { marksOf } from "./Palette";
import { RuntimePreview } from "./RuntimePreview";
import { agentHandoff, decodeShare, encodeShare, isLong, isShare } from "./share";
import { ThemePanel } from "./ThemePanel";
import { type CommitOptions, Workbench } from "./Workbench";

const targets = { react: "React", vue: "Vue", svelte: "Svelte", elements: "Elements" };
const extensions = { react: "tsx", vue: "vue", svelte: "svelte", elements: "html" };
type Mode = "design" | "preview" | "code" | "json";
/** Where the open design stands against the browser's storage; `scratch` in the playground. */
type SaveState = "saved" | "saving" | StoreFailure | "link" | "conflict" | "scratch";
/** `playground`: the single-component entry (`/playground?component=…`), on a scratch design. */
export type ComposerEntry = "composer" | "playground";
type Conflict = Exclude<ReturnType<typeof outsideChange>, { kind: "same" }>;
const AUTOSAVE_MS = 500;
const random = () => Math.random().toString(36).slice(2, 8);
const addable = paletteGroups().flatMap(([, names]) => names);
/** A pop-up whose own keys apply: a list being chosen from, a menu, a dialog. */
const POPUP = '[role="listbox"],[role="option"],[role="menu"],[role="menuitem"],dialog';

/** Downloads `text` as a file named `name`. */
function save(text: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** What the engine refused, as it says it in `locale`: where, why, and what to do. */
function IssueList({ issues, locale }: { issues: readonly Issue[]; locale: Language }) {
  return (
    <ul>
      {issues.map((issue, index) => {
        const { path, message, hint } = explain(issue, locale);
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: issues have no identity of their own
          <li key={index}>
            {path && <code>{path}</code>} <strong>{message}</strong> {hint}
          </li>
        );
      })}
    </ul>
  );
}

export function ComposerApp({
  fallback,
  initialLocale,
  entry = "composer",
}: {
  fallback: ReactNode;
  initialLocale: Language;
  entry?: ComposerEntry;
}) {
  return (
    <Suspense fallback={fallback}>
      <Workspace initialLocale={initialLocale} entry={entry} />
    </Suspense>
  );
}

function Workspace({ initialLocale, entry }: { initialLocale: Language; entry: ComposerEntry }) {
  const search = useSearchParams();
  const solo = entry === "playground";
  const [locale, setLocale] = useState<Language>(
    search?.get("lang") === "zh" ? "zh" : initialLocale,
  );
  const zh = locale === "zh";
  const t = messagesOf(locale).composer;
  const p = t.playground;
  const modes = t.modes;
  /** The playground's component, from the address; with the name asked for when it is not offered. */
  const [choice] = useState(() => soloChoice(search?.get(COMPONENT_PARAM)));
  const [picked, setPicked] = useState<Component>(choice.component);
  const onMoved = useRef<() => void>(() => undefined);
  const [state, setState] = useState<Editor>(() => {
    const blank = openEditor(createDocument(locale, "blank"));
    if (solo) return startWith(choice.component, locale, false) ?? blank;
    const add = search?.get("add");
    if (!add || !isComponent(add)) return blank;
    return startWith(add, locale) ?? blank;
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
  const f = t.files;
  const store = useRef<StorageLike | undefined>(undefined);
  const started = useRef(false);
  const [ready, setReady] = useState(false);
  /** The open design's record; none while it is not stored (a link's copy, storage off). */
  const [docId, setDocId] = useState<string>();
  const [name, setName] = useState("");
  const [nameDraft, setNameDraft] = useState("");
  const [theme, setTheme] = useState<DesignTheme>();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [saving, setSaving] = useState<SaveState>("saved");
  /** What this tab last wrote or read for the open record. */
  const saved = useRef<Design | undefined>(undefined);
  /** The pending autosave, run at once before the open design changes or the page goes. */
  const pending = useRef<(() => void) | undefined>(undefined);
  const [trash, setTrash] = useState<{ id: string; name: string; text: string }>();
  const [conflict, setConflict] = useState<Conflict>();
  const [confirmDelete, setConfirmDelete] = useState(false);
  /** A link to copy by hand: too long to copy unasked, or the clipboard refused. `agent`: the note around it. */
  const [shared, setShared] = useState<{ url: string; long: boolean; agent?: string }>();
  const [themeOpen, setThemeOpen] = useState(false);
  const [themeCode, setThemeCode] = useState<"css" | "code">();
  const [dropping, setDropping] = useState(false);
  const [fileIssues, setFileIssues] = useState<readonly Issue[]>([]);
  const picker = useRef<HTMLInputElement>(null);
  const buffer = useRef("");
  const changesTitle = useRef<HTMLHeadingElement>(null);
  function switchLanguage() {
    // Navigating between the two root layouts would remount the editor and discard undo history.
    const next = zh ? "en" : "zh";
    const url = new URL(window.location.href);
    url.pathname = localizePath(solo ? PLAYGROUND_PATH : "/composer", next);
    url.searchParams.delete("lang");
    window.history.replaceState(null, "", url);
    document.documentElement.lang = LOCALE_INFO[next].lang;
    const words = messagesOf(next).composer;
    document.title = `${solo ? words.playground.title : words.title} — WeiUI`;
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
  const design = useMemo<Design>(
    () => ({ name: name || f.untitled, ...(theme ? { theme } : {}), document: doc }),
    [name, theme, doc, f.untitled],
  );
  const themed = useMemo(() => {
    if (!theme) return undefined;
    const values = themeValuesOf(theme);
    const result = evaluate(values);
    return result.ok ? { values, theme: result.theme, css: previewCss(result.theme) } : undefined;
  }, [theme]);
  const made = useMemo<{ code?: string; issues?: readonly Issue[] }>(() => {
    if (mode !== "code") return { code: "" };
    if (themeCode && themed)
      return {
        code:
          themeCode === "css"
            ? exportCss(themed.theme, themed.values)
            : createThemeCode(themed.values),
      };
    // The playground's code is the component's own, without the design's root around it.
    return codeFor(solo ? ownPlan(plan) : plan, runtime);
  }, [mode, plan, runtime, themeCode, themed, solo]);
  const code = made.code ?? "";
  const unexportable = made.issues ?? [];

  const refresh = () => {
    if (store.current) setEntries(listDesigns(store.current));
  };
  const flush = () => pending.current?.();
  /** Opens `next` as the design on screen, with a fresh history. */
  function show(next: Design, id: string | undefined, state: SaveState) {
    flush();
    pending.current = undefined;
    setState(openEditor(next.document));
    setExtra([]);
    setLoaded(undefined);
    setName(next.name);
    setNameDraft(next.name);
    setTheme(next.theme);
    setDocId(id);
    saved.current = id ? next : undefined;
    setSaving(state);
    setConflict(undefined);
    if (id && store.current) setOpen(store.current, id);
  }
  const failure = (reason: StoreFailure) => format(f.notSaved, { reason: f.reasons[reason] });
  /** Stores `next` as a new design and opens it; the open design stays when storing fails. */
  function create(next: Design, verb: string) {
    const storage = store.current;
    if (!storage) {
      // Nothing is stored: the new design replaces this one as a step that can be undone.
      commit([{ type: "load", doc: next.document }], { verb: format(verb, { name: next.name }) });
      setName(next.name);
      setNameDraft(next.name);
      setTheme(next.theme);
      return;
    }
    flush();
    const id = freshId(new Set(listDesigns(storage).map((entry) => entry.id)), random);
    const result = saveDesign(storage, id, next);
    if (!result.ok) {
      setSaving(result.reason);
      notify(failure(result.reason));
      return;
    }
    show(next, id, "saved");
    refresh();
    notify(format(verb, { name: next.name }));
  }
  function startNew(template?: string) {
    const started = startDesign({ ...(template ? { template } : {}), locale });
    if (started.ok)
      create(template ? started.design : { ...started.design, name: f.untitled }, f.created);
  }
  function switchTo(entry: Extract<Entry, { design: Design }>) {
    if (entry.id === docId) return;
    show(entry.design, entry.id, "saved");
    notify(format(f.opened, { name: entry.design.name }));
  }
  function rename() {
    const next = nameDraft.trim().slice(0, 120);
    if (!next || next === name) {
      setNameDraft(name);
      return;
    }
    setName(next);
    setNameDraft(next);
    notify(format(f.renamed, { name: next }));
  }
  function removeCurrent() {
    const storage = store.current;
    setConfirmDelete(false);
    if (!storage || !docId) return;
    flush();
    pending.current = undefined;
    const text = storage.getItem(recordKey(docId)) ?? designJson(design);
    if (!removeDesign(storage, docId)) {
      notify(failure("unavailable"));
      return;
    }
    setTrash({ id: docId, name: design.name, text });
    setDocId(undefined);
    const next = listDesigns(storage).find((entry) => entry.name !== undefined);
    if (next?.name !== undefined) show(next.design, next.id, "saved");
    else startNew();
    refresh();
    notify(format(f.deleted, { name: design.name }));
  }
  function undoDelete() {
    const storage = store.current;
    if (!storage || !trash) return;
    const back = restoreRecord(storage, trash.id, trash.text);
    if (!back.ok) {
      notify(failure(back.reason));
      return;
    }
    setTrash(undefined);
    const entry = readEntry(trash.id, trash.text);
    if (entry.name !== undefined) show(entry.design, entry.id, "saved");
    refresh();
    notify(format(f.restored, { name: trash.name }));
  }
  function saveLinkCopy() {
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    create(design, f.created);
  }
  async function importFile(file: File | undefined) {
    if (!file) return;
    const read = parseDesign(await file.text(), {
      name: file.name.replace(/\.json$/i, "") || f.untitled,
    });
    if (!read.design) {
      setFileIssues(read.issues);
      notify(f.refused);
      return;
    }
    setFileIssues([]);
    create(read.design, f.imported);
  }
  function downloadFile() {
    const file = fileNameOf(design.name);
    save(designJson(design), file, "application/json");
    notify(format(f.downloaded, { file }));
  }
  async function share() {
    const hash = await encodeShare(designJson(design));
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    if (isLong(url)) {
      setShared({ url, long: true });
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      notify(f.linkCopied);
    } catch {
      setShared({ url, long: false });
    }
  }
  /**
   * The design's link with a note for an agent (its name, its revision, the MCP tool that reads it),
   * to paste into the agent's chat. The playground's scratch design goes as the Composer's.
   */
  async function copyForAgent() {
    const handoff = await agentHandoff(
      solo ? { name: picked, document: doc } : design,
      `${window.location.origin}${localizePath("/composer", locale)}`,
      f.agentText,
    );
    try {
      await navigator.clipboard.writeText(handoff.text);
      notify(f.agentCopied);
    } catch {
      setShared({ url: handoff.url, long: false, agent: handoff.text });
    }
  }
  function resolve(choice: "theirs" | "mine" | "copy" | "close") {
    const storage = store.current;
    const open = conflict;
    setConflict(undefined);
    if (!storage || !open || !docId) return;
    if (choice === "theirs" && open.kind === "changed") {
      commit([{ type: "load", doc: open.design.document }], { verb: f.useTheirs });
      setName(open.design.name);
      setNameDraft(open.design.name);
      setTheme(open.design.theme);
      saved.current = open.design;
      setSaving("saved");
    } else if (choice === "mine") {
      const result = saveDesign(storage, docId, design);
      if (result.ok) saved.current = design;
      setSaving(result.ok ? "saved" : result.reason);
    } else if (choice === "copy") {
      create(design, f.created);
    } else {
      const next = listDesigns(storage).find((entry) => entry.name !== undefined);
      if (next?.name !== undefined) show(next.design, next.id, "saved");
      else startNew();
    }
    refresh();
  }

  /** Opens the design a share link carries as an unsaved copy; says why when it cannot. */
  async function openLink(hash: string): Promise<boolean> {
    const decoded = await decodeShare(hash);
    const read = decoded.ok ? parseDesign(decoded.text) : undefined;
    if (read?.design) {
      show(read.design, undefined, "link");
      notify(f.linkOpened);
      return true;
    }
    if (read) setFileIssues(read.issues);
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    notify(
      format(f.linkBroken, { reason: f.linkReasons[decoded.ok ? "invalid" : decoded.reason] }),
    );
    return false;
  }

  /**
   * The playground on `next`: a fresh scratch design of its starter, the component selected. The
   * address follows (`push`: a new history entry, so Back returns to the one before).
   */
  function pickComponent(next: Component, push = true) {
    const started = startWith(next, locale, false);
    if (!started) {
      notify(format(t.cannotAdd, { component: next }));
      return;
    }
    setPicked(next);
    setState(started);
    setExtra([]);
    if (push) {
      const url = new URL(window.location.href);
      url.searchParams.set(COMPONENT_PARAM, next);
      url.hash = "";
      window.history.pushState(null, "", url);
    }
    notify(format(p.showing, { component: next }));
  }
  /**
   * The playground's scratch design becomes a design of the Composer's own, opened there. Where this
   * browser keeps none, it goes as a share link: the Composer opens it as an unsaved copy.
   */
  async function openInComposer() {
    const target = localizePath("/composer", locale);
    const next: Design = { name: picked, document: doc };
    notify(p.opening);
    const storage = store.current;
    if (storage && adoptDesign(storage, next, random).ok) {
      window.location.assign(target);
      return;
    }
    window.location.assign(`${target}${await encodeShare(designJson(next))}`);
  }

  // Storage is read after the first render, never on the server or at import.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const storage = openStorage(() => window.localStorage);
    store.current = storage;
    if (solo) {
      // The playground's design is scratch: nothing is restored, nothing is saved.
      setSaving("scratch");
      if (choice.unknown) {
        const url = new URL(window.location.href);
        url.searchParams.set(COMPONENT_PARAM, choice.component);
        window.history.replaceState(null, "", url);
        notify(format(p.unknown, { name: choice.unknown, component: choice.component }));
      }
      setReady(true);
      return;
    }
    void (async () => {
      const hash = window.location.hash;
      if (isShare(hash)) {
        if (storage) setEntries(listDesigns(storage));
        if (await openLink(hash)) {
          setReady(true);
          return;
        }
      }
      const add = search?.get("add");
      const adding = !!add && isComponent(add);
      if (!storage) {
        setName(adding ? add : f.untitled);
        setNameDraft(adding ? add : f.untitled);
        setSaving("unavailable");
        setReady(true);
        return;
      }
      const { entry, broken } = restore(storage);
      if (entry && !adding) show(entry.design, entry.id, "saved");
      else {
        // A first visit, or a component opened from its page: what is on screen is stored.
        const first: Design = { name: adding ? add : f.untitled, document: state.doc };
        const id = freshId(new Set(listDesigns(storage).map((item) => item.id)), random);
        const result = saveDesign(storage, id, first);
        setName(first.name);
        setNameDraft(first.name);
        if (result.ok) {
          setDocId(id);
          saved.current = first;
          setOpen(storage, id);
        } else setSaving(result.reason);
      }
      setEntries(listDesigns(storage));
      if (broken.length && !isShare(hash))
        notify(format(f.brokenRecords, { count: broken.length }));
      setReady(true);
    })();
  });

  // Autosave: a moment after the last committed change; selection, history and view are not saved.
  useEffect(() => {
    const storage = store.current;
    if (!ready || !storage || !docId || conflict) return;
    if (saved.current && sameDesign(design, saved.current)) return;
    setSaving("saving");
    const write = () => {
      pending.current = undefined;
      const result = saveDesign(storage, docId, design);
      if (result.ok) {
        saved.current = design;
        setEntries(listDesigns(storage));
      }
      setSaving(result.ok ? "saved" : result.reason);
    };
    pending.current = write;
    const timer = window.setTimeout(write, AUTOSAVE_MS);
    return () => window.clearTimeout(timer);
  }, [ready, docId, conflict, design]);

  useEffect(() => {
    const leave = () => pending.current?.();
    /** Another tab wrote a record: the list follows; the open design is never overwritten unasked. */
    function outside(e: StorageEvent) {
      const storage = store.current;
      if (!storage || idOfKey(e.key) === undefined) return;
      setEntries(listDesigns(storage));
      if (!docId || e.key !== recordKey(docId)) return;
      const change = outsideChange(e.newValue, saved.current, design);
      if (change.kind === "same") return;
      setConflict(change);
      setSaving("conflict");
      notify(f.conflictTitle);
    }
    /** A share link pasted into this tab changes only the fragment: it opens the same way. */
    function linked() {
      if (ready && !solo && isShare(window.location.hash)) void openLink(window.location.hash);
    }
    /** Back and Forward in the playground: the component the address names now. */
    function moved() {
      if (!solo) return;
      const next = soloChoice(new URLSearchParams(window.location.search).get(COMPONENT_PARAM));
      if (next.component !== picked) pickComponent(next.component, false);
    }
    window.addEventListener("pagehide", leave);
    window.addEventListener("storage", outside);
    window.addEventListener("hashchange", linked);
    onMoved.current = moved;
    return () => {
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("storage", outside);
      window.removeEventListener("hashchange", linked);
    };
  });
  // Registered once: the router renders this component while `popstate` is being dispatched, and a
  // listener replaced during a dispatch is not called by it.
  useEffect(() => {
    const moved = () => onMoved.current();
    window.addEventListener("popstate", moved);
    return () => window.removeEventListener("popstate", moved);
  }, []);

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
    wrap: t.wrapped,
    unwrap: t.unwrapped,
    load: t.loaded,
  };
  /** One batch through `apply`: all or nothing, one step of the history. */
  function commit(list: readonly Command[], options: CommitOptions = {}): Issue | undefined {
    const result = apply(state, list);
    if (!result.ok) {
      // Said in the workbench's language: every field and bar shows the refusal as it is given.
      const issue = explain(
        result.issues[0] ?? {
          code: "invalid-command",
          path: "",
          message: t.notApplied,
          hint: "",
          severity: "error",
        },
        locale,
      );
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
    commit(list, { verb: t.added, select: firstAdded(list), pick: () => [] });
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
  /** The selection's top nodes, in a new row, column or grid: the engine says why it cannot. */
  function wrap(layout: Layout) {
    const command = wrapCommand(doc, selection, layout);
    if (!command) {
      notify(t.rootNote);
      return;
    }
    commit([command], { verb: t.wrapped, pick: addedRoots });
  }
  /** The selected container's children take its place; the first of them is selected. */
  function unwrap() {
    const node = nodeOf(doc, selected);
    const first = node ? childrenOf(node)[0] : undefined;
    commit([{ type: "unwrap", id: selected }], {
      verb: t.unwrapped,
      select: first ?? parentOf(doc, selected)?.id,
    });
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
                // JSON.parse's error, or the text past the size a document may have.
                code: error instanceof SyntaxError ? "invalid-json" : "document-too-large",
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
  const download = () =>
    save(
      output,
      mode === "json"
        ? "Composition.json"
        : themeCode && themed
          ? themeCode === "css"
            ? "theme.css"
            : "theme.ts"
          : `${solo ? picked : "Composition"}.${extensions[runtime]}`,
      mode === "json" ? "application/json" : "text/plain",
    );
  const saveText =
    saving === "saved"
      ? f.saved
      : saving === "saving"
        ? f.saving
        : saving === "scratch"
          ? p.scratch
          : format(f.notSaved, { reason: f.reasons[saving] });
  /** The playground's component picker: every component a design's root takes alone, by kind. */
  const kinds: Readonly<Record<string, string>> = t.kinds;
  const pickItems = soloGroups().flatMap(([kind, names]) =>
    names.map((name) => ({
      id: `component:${name}`,
      label: [name, ...marksOf(name, t)].join(" · "),
      group: kinds[kind] ?? kind,
      description: catalog[name].description,
      // The one on screen again: it starts over, with no new history entry.
      onSelect: () => pickComponent(name, name !== picked),
    })),
  );
  const pickedMarks = marksOf(picked, t);
  const shownModes = (Object.keys(modes) as Mode[]).filter((key) => !solo || key !== "json");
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
      case "layout":
        return format(kinds.layout, { id: change.id });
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
  };
  const canUndoLoad = loaded?.revision === revision && state.past.length > 0;
  return (
    <>
      <Header onLocaleChange={switchLanguage} searchShortcut={mode !== "design"} />
      <main
        lang={locale}
        id="main-content"
        tabIndex={-1}
        className="wc-editor"
        data-dropping={dropping ? "" : undefined}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
          setDropping(true);
        }}
        onDragLeave={(e) => {
          if (!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)))
            setDropping(false);
        }}
        onDrop={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setDropping(false);
          void importFile(e.dataTransfer.files[0]);
        }}
      >
        {themed && <style>{themed.css}</style>}
        {dropping && (
          <p className="wc-drop-files" aria-hidden="true">
            {f.dropHere}
          </p>
        )}
        <Container maxWidth="100rem" className="wui-tool-shell">
          <div className="wc-row wc-top">
            <ComposerIntro zh={zh} playground={solo} />
            <Button variant="ghost" lang={zh ? "en" : "zh"} onClick={switchLanguage}>
              {t.switchLanguage}
            </Button>
          </div>
          {solo && (
            <CommandPalette
              id="composer-components"
              open={commands}
              onOpenChange={setCommands}
              label={p.choose}
              placeholder={p.search}
              emptyText={p.empty}
              items={pickItems}
            />
          )}
          {mode === "design" && !solo && (
            <CommandPalette
              id="composer-commands"
              open={commands}
              onOpenChange={setCommands}
              label={t.commands}
              placeholder={t.search}
              emptyText={t.empty}
              items={[
                ...(["row", "column", "grid"] as const).map((layout) => ({
                  id: `wrap:${layout}`,
                  label: { row: t.wrapRow, column: t.wrapColumn, grid: t.wrapGrid }[layout],
                  onSelect: () => wrap(layout),
                })),
                { id: "unwrap", label: t.unwrap, onSelect: unwrap },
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
          {solo && (
            <div className="wc-row wc-docbar">
              <span className="wc-label" aria-hidden="true">
                {p.component}
              </span>
              <Button
                variant="outline"
                className="wc-solo-pick"
                aria-haspopup="dialog"
                aria-label={format(p.change, { component: picked })}
                onClick={() => setCommands(true)}
              >
                {picked} {mode === "design" && <Kbd shortcut="mod+k" />}
              </Button>
              {pickedMarks.map((mark) => (
                <Badge key={mark} variant="outline" size="sm">
                  {mark}
                </Badge>
              ))}
              <Button variant="soft" disabled={!ready} onClick={() => void openInComposer()}>
                {p.openInComposer}
              </Button>
              <Button variant="ghost" disabled={!ready} onClick={() => void copyForAgent()}>
                {f.copyForAgent}
              </Button>
              {ready && (
                <span className="wc-save" data-state={saving}>
                  {saveText}
                </span>
              )}
            </div>
          )}
          {!solo && (
            <fieldset className="wc-row wc-docbar">
              <legend className="wc-visually-hidden">{f.menuLabel}</legend>
              <label className="wc-visually-hidden" htmlFor="wc-name">
                {f.name}
              </label>
              <Input
                id="wc-name"
                className="wc-name"
                value={nameDraft}
                maxLength={120}
                disabled={!ready}
                onValueChange={setNameDraft}
                onBlur={rename}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing) return;
                  if (e.key === "Enter") {
                    e.preventDefault();
                    rename();
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    setNameDraft(name);
                  }
                }}
              />
              <Menu>
                <MenuTrigger asChild>
                  <Button variant="outline" disabled={!ready}>
                    {f.menu} <span aria-hidden="true">▾</span>
                  </Button>
                </MenuTrigger>
                <MenuContent aria-label={f.menuLabel} className="wc-docmenu">
                  <MenuItem onSelect={() => startNew()}>{f.newBlank}</MenuItem>
                  {templateList(locale).map((item) => (
                    <MenuItem key={item.name} onSelect={() => startNew(item.name)}>
                      {format(f.newFrom, { title: item.title })}
                    </MenuItem>
                  ))}
                  <MenuItem
                    onSelect={() =>
                      create(
                        { ...design, name: format(f.copyName, { name: design.name }) },
                        f.created,
                      )
                    }
                  >
                    {f.duplicate}
                  </MenuItem>
                  <MenuItem onSelect={() => setThemeOpen(true)}>{f.theme}</MenuItem>
                  <MenuSeparator />
                  <MenuItem onSelect={downloadFile}>{f.download}</MenuItem>
                  <MenuItem onSelect={() => picker.current?.click()}>{f.upload}</MenuItem>
                  <MenuItem onSelect={() => void share()}>{f.share}</MenuItem>
                  <MenuItem onSelect={() => void copyForAgent()}>{f.copyForAgent}</MenuItem>
                  <MenuItem disabled={!docId} onSelect={() => setConfirmDelete(true)}>
                    {f.remove}
                  </MenuItem>
                  {entries.length > 0 && <MenuSeparator />}
                  {entries.length > 0 && <MenuLabel>{f.open}</MenuLabel>}
                  {entries.map((entry) =>
                    entry.name !== undefined ? (
                      <MenuRadioItem
                        key={entry.id}
                        value={entry.id}
                        checked={entry.id === docId}
                        onSelect={() => switchTo(entry)}
                      >
                        {entry.name}
                      </MenuRadioItem>
                    ) : (
                      <MenuItem
                        key={entry.id}
                        onSelect={() => save(entry.text, `${entry.id}.json`, "application/json")}
                      >
                        {format(f.broken, { id: entry.id })}
                      </MenuItem>
                    ),
                  )}
                </MenuContent>
              </Menu>
              {ready && (
                <span className="wc-save" data-state={saving}>
                  {saveText}
                </span>
              )}
              {saving === "link" && store.current && (
                <Button variant="soft" onClick={saveLinkCopy}>
                  {f.saveCopy}
                </Button>
              )}
              {trash && (
                <Button variant="ghost" onClick={undoDelete}>
                  {f.undoDelete}
                </Button>
              )}
              <input
                ref={picker}
                type="file"
                accept=".json,application/json"
                hidden
                onChange={(e) => {
                  const file = e.currentTarget.files?.[0];
                  e.currentTarget.value = "";
                  void importFile(file);
                }}
              />
            </fieldset>
          )}
          {fileIssues.length > 0 && (
            <div className="wc-refused" role="alert">
              <p>
                <strong>{f.refused}</strong>
              </p>
              <IssueList issues={fileIssues} locale={locale} />
              <Button variant="ghost" onClick={() => setFileIssues([])}>
                {f.close}
              </Button>
            </div>
          )}
          {themeOpen && (
            <ThemePanel
              locale={locale}
              theme={theme}
              onTheme={(next) => {
                setTheme(next);
                notify(next ? f.themeApplied : f.themeRemoved);
              }}
              onClose={() => setThemeOpen(false)}
            />
          )}
          <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
            <DialogContent>
              <DialogTitle>{format(f.deleteTitle, { name: design.name })}</DialogTitle>
              <DialogDescription>{f.deleteBody}</DialogDescription>
              <div className="wc-row wc-dialog-actions">
                <Button variant="outline" onClick={() => setConfirmDelete(false)}>
                  {f.cancel}
                </Button>
                <Button color="destructive" onClick={removeCurrent}>
                  {f.deleteConfirm}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog open={!!shared} onOpenChange={(open) => !open && setShared(undefined)}>
            <DialogContent>
              <DialogTitle>
                {shared?.long
                  ? format(f.linkLong, { count: shared.url.length })
                  : shared?.agent
                    ? f.agentTitle
                    : f.link}
              </DialogTitle>
              <DialogDescription>
                {shared?.long ? f.linkLongBody : shared?.agent ? f.agentFailed : f.linkFailed}
              </DialogDescription>
              <label className="wc-visually-hidden" htmlFor="wc-share-url">
                {shared?.agent ? f.agentTitle : f.link}
              </label>
              {shared?.agent ? (
                <Textarea
                  id="wc-share-url"
                  readOnly
                  rows={6}
                  value={shared.agent}
                  onFocus={(e) => e.currentTarget.select()}
                />
              ) : (
                <Input
                  id="wc-share-url"
                  readOnly
                  value={shared?.url ?? ""}
                  onFocus={(e) => e.currentTarget.select()}
                />
              )}
              <div className="wc-row wc-dialog-actions">
                <Button
                  variant="outline"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(shared?.agent ?? shared?.url ?? "");
                      notify(shared?.agent ? f.agentCopied : f.linkCopied);
                      setShared(undefined);
                    } catch {
                      notify(t.copyFailed);
                    }
                  }}
                >
                  {shared?.agent ? f.copyText : f.copyLink}
                </Button>
                <Button
                  onClick={() => {
                    setShared(undefined);
                    downloadFile();
                  }}
                >
                  {f.sendFile}
                </Button>
                <Button variant="ghost" onClick={() => setShared(undefined)}>
                  {f.close}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog open={!!conflict} onOpenChange={() => undefined}>
            <DialogContent>
              <DialogTitle>{f.conflictTitle}</DialogTitle>
              <DialogDescription>
                {format(
                  conflict?.kind === "removed"
                    ? f.conflictRemoved
                    : conflict?.kind === "unreadable"
                      ? f.conflictUnreadable
                      : f.conflictChanged,
                  { name: design.name },
                )}
              </DialogDescription>
              <div className="wc-row wc-dialog-actions">
                {conflict?.kind === "changed" && (
                  <Button variant="outline" onClick={() => resolve("theirs")}>
                    {f.useTheirs}
                  </Button>
                )}
                {conflict?.kind === "unreadable" ? (
                  <Button onClick={() => resolve("copy")}>{f.keepCopy}</Button>
                ) : (
                  <Button onClick={() => resolve("mine")}>{f.keepMine}</Button>
                )}
                {conflict?.kind === "removed" && (
                  <Button variant="ghost" onClick={() => resolve("close")}>
                    {f.close}
                  </Button>
                )}
              </div>
            </DialogContent>
          </Dialog>
          <div className="wc-row wc-bar">
            <div className="wc-row">
              {shownModes.map((key) => (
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
                {!solo && (
                  <Button variant="ghost" onClick={() => setCommands(true)}>
                    {t.commands} <Kbd shortcut="mod+k" />
                  </Button>
                )}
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
                {solo ? (
                  <Button variant="outline" onClick={() => pickComponent(picked, false)}>
                    {p.reset}
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => commit([{ type: "load", doc: createDocument(locale) }])}
                  >
                    {t.sample}
                  </Button>
                )}
              </div>
            )}
            {(mode === "preview" || mode === "code") && (
              <div className="wc-row">
                {(Object.keys(targets) as Runtime[]).map((key) => {
                  const on = key === runtime && !(mode === "code" && themeCode && themed);
                  return (
                    <Button
                      key={key}
                      variant={on ? "soft" : "ghost"}
                      aria-pressed={on}
                      onClick={() => {
                        setRuntime(key);
                        setThemeCode(undefined);
                      }}
                    >
                      {targets[key]}
                    </Button>
                  );
                })}
                {mode === "code" &&
                  themed &&
                  (["css", "code"] as const).map((key) => (
                    <Button
                      key={key}
                      variant={themeCode === key ? "soft" : "ghost"}
                      aria-pressed={themeCode === key}
                      onClick={() => setThemeCode(key)}
                    >
                      {key === "css" ? f.themeCss : f.themeCode}
                    </Button>
                  ))}
              </div>
            )}
          </div>
          {mode === "design" && !solo && (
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
              <p className="wc-hint">{solo ? p.hint : t.designHint}</p>
              <Workbench
                editor={state}
                selection={selection}
                locale={locale}
                view={view}
                themed={!!themed}
                marked={marked}
                solo={solo}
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
                wrap={wrap}
                unwrap={unwrap}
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
              themeCss={themed?.css}
              title={`${targets[runtime]} · ${modes.preview}`}
            />
          )}
          {mode === "code" && unexportable.length === 0 && (
            // Read-only text, not a `pre`: it takes focus, so a keyboard scrolls it, and moves
            // through it line by line; named by its runtime.
            <textarea
              className="wc-code"
              readOnly
              wrap="off"
              spellCheck={false}
              rows={Math.min(code.split("\n").length, 24)}
              value={code}
              aria-label={format(t.codeLabel, { runtime: targets[runtime] })}
            />
          )}
          {mode === "code" && unexportable.length > 0 && (
            <div className="wc-refused" role="alert">
              <p>
                <strong>{format(t.exportRefused, { runtime: targets[runtime] })}</strong>
              </p>
              <IssueList issues={unexportable} locale={locale} />
            </div>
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
              <IssueList issues={refused} locale={locale} />
            </div>
          )}
          {(mode === "json" || mode === "code") && (
            <div className="wc-row">
              {mode === "json" && <Button onClick={importDraft}>{t.apply}</Button>}
              <Button
                variant="outline"
                disabled={mode === "code" && unexportable.length > 0}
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
              <Button
                variant="outline"
                disabled={mode === "code" && unexportable.length > 0}
                onClick={download}
              >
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
