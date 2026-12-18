"use client";

import {
  apply,
  type Command,
  type Component,
  catalog,
  childrenOf,
  createDocument,
  type Destination,
  DocumentError,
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
  starter,
} from "@weiui/composer-engine";
import { Button, CommandPalette, Container, Kbd, Textarea } from "@weiui/react";
import { useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useEffect, useMemo, useState } from "react";
import { Header } from "../../../components/chrome/Header";
import { format, messagesOf } from "../../../i18n";
import { LOCALE_INFO } from "../../../i18n/config";
import { ComposerIntro } from "./ComposerIntro";
import { contextual, intoEnd, neighbour, nodeOf, paletteGroups, placeFor } from "./model";
import { RuntimePreview } from "./RuntimePreview";
import { type CommitOptions, Workbench } from "./Workbench";

const targets = { react: "React", vue: "Vue", svelte: "Svelte", elements: "Elements" };
const extensions = { react: "tsx", vue: "vue", svelte: "svelte", elements: "html" };
type Mode = "design" | "preview" | "code" | "json";
const addable = paletteGroups().flatMap(([, names]) => names);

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
  const [mode, setMode] = useState<Mode>("design");
  const [runtime, setRuntime] = useState<Runtime>("react");
  const [draft, setDraft] = useState("");
  const [refused, setRefused] = useState<readonly Issue[]>([]);
  const [message, notify] = useState("");
  const [commands, setCommands] = useState(false);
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
  const plan = useMemo(() => renderPlan(doc), [doc]);
  const code = useMemo(
    () => (mode === "code" ? exportCode(plan, runtime) : ""),
    [mode, plan, runtime],
  );

  /** Says what happened and where the selection is now. */
  function say(next: Editor, verb: string) {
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
    notify([verb, node && `${node.component} ${node.id}`, where].filter(Boolean).join(" · "));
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
      notify(`${t.notApplied}: ${issue.message} ${issue.hint}`);
      return issue;
    }
    const only = list.length === 1 ? list[0] : undefined;
    const target =
      options.select && nodeOf(result.editor.doc, options.select)
        ? options.select
        : only?.type === "remove"
          ? neighbour(doc, only.id)
          : undefined;
    const next = target ? edit(result.editor, { type: "select", id: target }) : result.editor;
    setState(next);
    say(next, options.verb ?? verbs[list[0]?.type ?? "select"] ?? "");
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
    say(next, command.type === "undo" ? t.undone : command.type === "redo" ? t.redone : t.selected);
  }
  const select = (id: string) => go({ type: "select", id });
  function add(component: Component, at?: Destination) {
    const target = at ?? placeFor(doc, selected, component);
    if (!target) {
      notify(format(t.cannotAdd, { component }));
      return;
    }
    const list = starter(doc, component, target, locale);
    commit(list, { verb: t.added, select: firstInsert(list) });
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
      if (commit([{ type: "load", doc: imported }], { verb: t.loaded }) === undefined)
        setMode("design");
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
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.isComposing ||
        commands ||
        (e.target instanceof HTMLElement &&
          (e.target.isContentEditable ||
            e.target.closest(
              'input:not([type="checkbox"]),textarea,select,dialog,[role="combobox"],[role="listbox"],[role="menu"],[role="option"]',
            )))
      )
        return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (key === "escape") {
        changeMode("design");
        return;
      }
      if (mode !== "design" || !mod) return;
      if (key === "k") {
        e.preventDefault();
        setCommands(true);
      } else if (key === "z" || key === "y") {
        e.preventDefault();
        go({ type: key === "y" || e.shiftKey ? "redo" : "undo" });
      }
    }
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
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
            <>
              <p className="wc-hint">{t.designHint}</p>
              <Workbench
                editor={state}
                locale={locale}
                commit={commit}
                select={select}
                add={add}
                notify={notify}
              />
            </>
          )}
          {mode === "preview" && (
            <RuntimePreview
              lang={locale}
              plan={plan}
              runtime={runtime}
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
