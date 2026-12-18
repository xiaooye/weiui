"use client";

import {
  type Command,
  type Component,
  childrenOf,
  components,
  createDocument,
  type Destination,
  edit,
  exportCode,
  exportJson,
  importJson,
  isComponent,
  isContainer,
  type Language,
  type LayerStep,
  openEditor,
  parentOf,
  type RenderNode,
  type Runtime,
  renderPlan,
  stepLayer,
} from "@weiui/composer-engine";
import { Button, CommandPalette, Container, Kbd, Textarea } from "@weiui/react";
import { useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Header } from "../../../components/chrome/Header";
import { format, messagesOf } from "../../../i18n";
import { LOCALE_INFO } from "../../../i18n/config";
import { Canvas } from "./Canvas";
import { ComposerIntro } from "./ComposerIntro";
import { Inspector } from "./Inspector";
import { RuntimePreview } from "./RuntimePreview";

const targets = { react: "React", vue: "Vue", svelte: "Svelte", elements: "Elements" };
const extensions = { react: "tsx", vue: "vue", svelte: "svelte", elements: "html" };
type Mode = "design" | "preview" | "code" | "json";
const steps: Readonly<Record<string, LayerStep>> = {
  arrowup: "previous",
  arrowdown: "next",
  arrowleft: "parent",
  arrowright: "child",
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
  const [state, setState] = useState(() => {
    const add = search?.get("add");
    const blank = openEditor(createDocument(locale, "blank"));
    return add && isComponent(add)
      ? edit(blank, {
          type: "insert",
          component: add,
          locale,
          at: { parent: blank.doc.root, index: 0 },
        })
      : blank;
  });
  const [mode, setMode] = useState<Mode>("design");
  const [runtime, setRuntime] = useState<Runtime>("react");
  const [draft, setDraft] = useState("");
  const [message, notify] = useState("");
  const [commands, setCommands] = useState(false);
  const layerList = useRef<HTMLUListElement>(null);
  const returnToLayer = useRef<typeof state | null>(null);
  useEffect(() => {
    if (mode !== "design" || commands || returnToLayer.current !== state) return;
    // The modal restores its opener on close. Focus the new layer after that restoration.
    const frame = requestAnimationFrame(() => {
      returnToLayer.current = null;
      layerList.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [state, commands, mode]);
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
  const node = doc.nodes.find((item) => item.id === selected);
  function run(command: Command, focusLayer = false) {
    try {
      const next = edit(state, command);
      if (next === state) return;
      returnToLayer.current = focusLayer || command.type === "remove" ? next : null;
      setState(next);
      const current = next.doc.nodes.find((item) => item.id === next.selected);
      const parent = parentOf(next.doc, next.selected);
      const siblings = parent && childrenOf(parent);
      const position =
        parent && siblings
          ? format(t.location, {
              parent: `${parent.component} ${parent.id}`,
              position: String(siblings.indexOf(next.selected) + 1),
              count: String(siblings.length),
            })
          : "";
      notify(
        command.type === "text" || command.type === "prop"
          ? ""
          : [
              command.type === "select" ? t.selected : t.updated,
              `${current?.component} ${next.selected}`,
              position,
            ]
              .filter(Boolean)
              .join(" · "),
      );
    } catch (error) {
      notify(`${t.notApplied}: ${String(error)}`);
    }
  }
  function insert(component: Component, at?: Destination, focusLayer = false) {
    const parent = node && isContainer(node.component) ? node : parentOf(doc, selected);
    if (parent)
      run(
        {
          type: "insert",
          component,
          locale,
          at: at ?? { parent: parent.id, index: childrenOf(parent).length },
        },
        focusLayer,
      );
  }
  function changeMode(next: Mode) {
    if (next === mode) return;
    if (next === "json") setDraft(exportJson(doc));
    if (next === "design") returnToLayer.current = state;
    setMode(next);
    notify("");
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
              'input:not([type="checkbox"]),textarea,select,dialog,[role="combobox"],[role="listbox"],[role="menu"]',
            )))
      )
        return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (key === "escape") {
        changeMode("design");
        return;
      }
      if (mode !== "design") return;
      if (mod && key === "k") {
        e.preventDefault();
        setCommands(true);
        return;
      }
      if (e.target instanceof HTMLInputElement) return;
      const inLayers = e.target instanceof Node && layerList.current?.contains(e.target);
      if (mod && (key === "z" || key === "y")) {
        e.preventDefault();
        run({ type: key === "y" || e.shiftKey ? "redo" : "undo" }, inLayers);
        return;
      }
      if (key === "delete" || key === "backspace") {
        e.preventDefault();
        run({ type: "remove", id: selected });
        return;
      }
      const step = steps[key];
      if (!step || mod || e.shiftKey) return;
      if (!inLayers && !(e.altKey && (step === "previous" || step === "next"))) return;
      e.preventDefault();
      const action = stepLayer(state, step, e.altKey);
      if (action) run(action, true);
      else if (e.altKey) notify(step === "child" ? t.noContainer : t.noMove);
    }
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  });
  function layers(item: RenderNode, depth = 0): ReactNode {
    return (
      <li key={item.id}>
        <Button
          variant="ghost"
          style={{ paddingInlineStart: `${0.5 + depth * 0.75}rem` }}
          aria-pressed={item.id === selected}
          tabIndex={item.id === selected ? 0 : -1}
          aria-describedby="wc-keys"
          onClick={() => run({ type: "select", id: item.id })}
        >
          {item.component} · {item.text || item.props.label || item.id}
        </Button>
        {item.children.length > 0 && (
          <ul>{item.children.map((child) => layers(child, depth + 1))}</ul>
        )}
      </li>
    );
  }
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
        <Container maxWidth="88rem" className="wui-tool-shell">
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
              items={components.map((component) => ({
                id: component,
                label: format(t.add, { component }),
                onSelect: () => insert(component, undefined, true),
              }))}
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
                  onClick={() => run({ type: "undo" })}
                >
                  {t.undo}
                </Button>
                <Button
                  variant="outline"
                  disabled={!state.future.length}
                  onClick={() => run({ type: "redo" })}
                >
                  {t.redo}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => run({ type: "load", doc: createDocument(locale) })}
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
          {mode === "design" && node && (
            <Canvas
              run={run}
              plan={plan}
              doc={doc}
              selected={selected}
              zh={zh}
              onSelect={(id) => run({ type: "select", id })}
              onInsert={insert}
              onMove={(id, at) => run({ type: "move", id, at })}
              layers={
                <>
                  <h2>{t.layers}</h2>
                  <ul ref={layerList} className="wc-layers">
                    {layers(plan)}
                  </ul>
                </>
              }
              inspector={<Inspector key={node.id} doc={doc} node={node} zh={zh} run={run} />}
            />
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
              />
            </label>
          )}
          {(mode === "json" || mode === "code") && (
            <div className="wc-row">
              {mode === "json" && (
                <Button
                  onClick={() => {
                    try {
                      const imported = importJson(draft);
                      run({ type: "load", doc: imported }, true);
                      setMode("design");
                    } catch (error) {
                      notify(`${t.importFailed}: ${String(error)}`);
                    }
                  }}
                >
                  {t.apply}
                </Button>
              )}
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
          {mode === "design" && (
            <p id="wc-keys" className="wc-hint">
              {t.designHint} {t.editHint}
            </p>
          )}
        </Container>
      </main>
    </>
  );
}
