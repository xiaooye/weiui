/*
 * CodeBlock (docs/design/ai-components.md §6.4): code with its language, Copy, a wrap toggle, and
 * a slot for an outside highlighter that returns tokens, never HTML (D14). The page is measured by
 * the binding: `measured()` says whether the code overflows, and an overflowing block that does
 * not wrap becomes a focusable, named region so a keyboard can scroll it.
 */

import {
  baseController,
  type Controller,
  type Live,
  live,
  pageTimers,
  updateStore,
} from "../../controllers/shared";
import { semanticPart, type WeiDOMProps, type WeiStyleValue } from "../../dom";
import { createIds } from "../../ids";
import { createStore } from "../../store";
import { announceThrough } from "../announcer";
import { type AiControllerOptions, aiTextFor } from "../options";
import { safeLanguage } from "./markdown";

/** One piece of a highlighted line. Only these style keys are kept. */
export interface HighlightToken {
  text: string;
  className?: string;
  style?: { color?: string; fontStyle?: string; fontWeight?: string; textDecoration?: string };
}

/** What Copy last did. */
export type CodeBlockCopyState = "idle" | "copied" | "failed";

export interface CodeBlockState {
  wrap: boolean;
  copied: CodeBlockCopyState;
  overflowing: boolean;
}

/** A highlighter's token, keyed by the controller: its line's key and its place (`l0.t2`). */
export interface CodeToken extends HighlightToken {
  readonly key: string;
}

/**
 * One line of the code: its key (`l0`…, its line), its text, and its tokens when it was
 * highlighted. A runtime keys its rendering by `key`.
 */
export interface CodeLine {
  readonly key: string;
  readonly text: string;
  readonly tokens: readonly CodeToken[] | undefined;
}

/** What the page says of the code element, in pixels. */
export interface CodeBlockMetrics {
  scrollWidth: number;
  clientWidth: number;
}

export interface CodeBlockOptions extends AiControllerOptions {
  id: string;
  /** @remarks Source code displayed and copied by the block. */
  code: Live<string>;
  /** Kept only when it matches `[A-Za-z0-9+#._-]{1,32}`. */
  language?: Live<string | undefined>;
  /** Whether more code is coming. @default false */
  streaming?: Live<boolean>;
  /** The owner's wrap, when the owner holds it. */
  wrap?: () => boolean | undefined;
  /** @default false */
  defaultWrap?: boolean;
  onWrapChange?: (wrap: boolean) => void;
  /**
   * An outside highlighter: one token array per line. Called once streaming has ended, and again
   * when the code changes after that; synchronous, so the server renders highlighted code.
   */
  highlight?: (
    code: string,
    language: string | undefined,
  ) => readonly (readonly HighlightToken[])[] | undefined;
  /**
   * Writes the code to the clipboard; one that returns nothing has finished.
   * @default navigator.clipboard.writeText, looked up when Copy is pressed
   */
  copyText?: (text: string) => Promise<void> | void;
  /** How long Copy says "Copied", in milliseconds. @default 2000 */
  copiedDuration?: number;
  onCopy?: (text: string) => void;
}

export interface CodeBlockController extends Controller<CodeBlockState> {
  /** Copies the code, then says "Copied" or "Couldn't copy". */
  copy(): Promise<void>;
  toggleWrap(): void;
  /** What the page measured of the code element. */
  measured(metrics: CodeBlockMetrics): void;
  /** The language shown, filtered. */
  getLanguage(): string | undefined;
  /** The code's lines, highlighted when the highlighter has run. */
  getLines(): readonly CodeLine[];
  /** What Copy shows now, and is named: "Copy code", "Copied", "Couldn't copy". */
  getCopyLabel(): string;
  /** Cancels the pending return of Copy's label. */
  dispose(): void;
  getRootProps(): WeiDOMProps;
  getHeaderProps(): WeiDOMProps;
  getLanguageProps(): WeiDOMProps;
  getCopyProps(): WeiDOMProps;
  getWrapProps(): WeiDOMProps;
  /**
   * The code's element. `named`: its owner names it (an `aria-label` written on the block): it is
   * a region then, overflowing or not, as a name needs a role to belong to.
   */
  getCodeProps(named?: boolean): WeiDOMProps;
  getLineProps(index: number): WeiDOMProps;
  getTokenProps(token: HighlightToken): WeiDOMProps;
}

const STYLE_KEYS = {
  color: "color",
  fontStyle: "font-style",
  fontWeight: "font-weight",
  textDecoration: "text-decoration",
} as const;

/** A token's style with only the keys §6.4 allows, and values that cannot reach out of it. */
function tokenStyle(token: HighlightToken): Record<string, WeiStyleValue> | undefined {
  const style: Record<string, WeiStyleValue> = {};
  for (const [key, css] of Object.entries(STYLE_KEYS)) {
    const value = token.style?.[key as keyof typeof STYLE_KEYS];
    if (typeof value === "string" && /^[#(),.%\w\s-]{1,64}$/.test(value) && !/url\(/i.test(value))
      style[css] = value;
  }
  return Object.keys(style).length > 0 ? style : undefined;
}

export function createCodeBlockController(options: CodeBlockOptions): CodeBlockController {
  const ids = createIds("code-block", options.id);
  const text = aiTextFor(options);
  const schedule = options.scheduler ?? pageTimers;
  const store = createStore<CodeBlockState>({
    wrap: options.defaultWrap ?? false,
    copied: "idle",
    overflowing: false,
  });
  const wrap = () => options.wrap?.() ?? store.getState().wrap;
  const language = () => safeLanguage(live(options.language));
  const streaming = () => live(options.streaming ?? false);

  let highlighted: { code: string; language: string | undefined; lines: CodeLine[] } | undefined;
  let plain: { code: string; lines: CodeLine[] } | undefined;
  const getLines = (): readonly CodeLine[] => {
    const code = live(options.code);
    if (!streaming() && options.highlight !== undefined) {
      const lang = language();
      if (highlighted?.code === code && highlighted.language === lang) return highlighted.lines;
      const tokens = options.highlight(code, lang);
      if (tokens !== undefined) {
        const lines = code.split("\n").map((line, index) => {
          const key = `l${index}`;
          const own = tokens[index] ?? [{ text: line }];
          return {
            key,
            text: line,
            tokens: own.map((token, place) => ({ ...token, key: `${key}.t${place}` })),
          };
        });
        highlighted = { code, language: lang, lines };
        return lines;
      }
    }
    if (plain?.code === code) return plain.lines;
    // A line already there keeps its object, so a runtime re-renders only the line that grew.
    const before = plain?.lines ?? [];
    const lines = code.split("\n").map((line, index) => {
      const old = before[index];
      return old !== undefined && old.text === line
        ? old
        : { key: `l${index}`, text: line, tokens: undefined };
    });
    plain = { code, lines };
    return lines;
  };

  let cancelReset: (() => void) | undefined;
  const settle = (copied: CodeBlockCopyState) => {
    updateStore(store, { copied });
    announceThrough(
      options.announcer,
      "CodeBlock",
      text(copied === "copied" ? "codeBlock.copied" : "codeBlock.copyFailed"),
    );
    cancelReset?.();
    cancelReset = schedule(() => {
      cancelReset = undefined;
      updateStore(store, { copied: "idle" });
    }, options.copiedDuration ?? 2000);
  };

  const copy = async () => {
    const code = live(options.code);
    const write =
      options.copyText ??
      ((value: string) => {
        const clipboard = (
          globalThis as {
            navigator?: { clipboard?: { writeText?: (text: string) => Promise<void> } };
          }
        ).navigator?.clipboard;
        if (typeof clipboard?.writeText !== "function") throw new Error("No clipboard");
        return clipboard.writeText(value);
      });
    try {
      // A copier that returns nothing has copied already: Copy says so at once.
      const done = write(code);
      if (done !== undefined) await done;
    } catch {
      settle("failed");
      return;
    }
    settle("copied");
    options.onCopy?.(code);
  };

  const toggleWrap = () => {
    const next = !wrap();
    if (options.wrap?.() === undefined) updateStore(store, { wrap: next });
    options.onWrapChange?.(next);
  };

  const overflowRegion = () => store.getState().overflowing && !wrap();
  const copyLabel = () => {
    const copied = store.getState().copied;
    return text(
      copied === "copied"
        ? "codeBlock.copied"
        : copied === "failed"
          ? "codeBlock.copyFailed"
          : "codeBlock.copy",
    );
  };

  return {
    ...baseController(store),
    copy,
    toggleWrap,
    measured: ({ scrollWidth, clientWidth }) =>
      updateStore(store, { overflowing: scrollWidth > clientWidth + 1 }),
    getLanguage: language,
    getLines,
    getCopyLabel: copyLabel,
    dispose() {
      cancelReset?.();
      cancelReset = undefined;
    },
    getRootProps: () => ({
      attributes: {
        ...semanticPart("code-block", "root", { state: streaming() ? "streaming" : "complete" }),
        id: ids.root,
        "data-wrap": wrap() ? "" : undefined,
      },
    }),
    getHeaderProps: () => ({ attributes: semanticPart("code-block", "header") }),
    getLanguageProps: () => ({
      attributes: { ...semanticPart("code-block", "language"), id: ids.part("language") },
    }),
    getCopyProps: () => ({
      attributes: {
        ...semanticPart("code-block", "copy", { state: store.getState().copied }),
        type: "button",
        // The name follows what the button shows (WCAG 2.5.3); own content inside it keeps a name.
        "aria-label": copyLabel(),
      },
      listeners: {
        click: () => {
          void copy();
        },
      },
    }),
    getWrapProps: () => ({
      attributes: {
        ...semanticPart("code-block", "wrap"),
        type: "button",
        "aria-label": text("codeBlock.wrap"),
        "aria-pressed": wrap(),
      },
      listeners: { click: toggleWrap },
    }),
    getCodeProps: (named) => {
      const lang = language();
      const scrollable = overflowRegion();
      return {
        attributes: {
          ...semanticPart("code-block", "code"),
          id: ids.part("code"),
          "data-language": lang,
          ...(named || scrollable ? { role: "region" } : {}),
          ...(scrollable ? { tabindex: 0 } : {}),
          ...(scrollable && !named
            ? {
                "aria-label":
                  lang === undefined
                    ? text("codeBlock.regionPlain")
                    : text("codeBlock.region", { language: lang }),
              }
            : {}),
        },
      };
    },
    getLineProps: (index) => ({
      attributes: { ...semanticPart("code-block", "line"), "data-line": index + 1 },
    }),
    getTokenProps: (token) => {
      const className = token.className?.replace(/[^\w\s-]/g, "").trim();
      return {
        attributes: { class: className === "" ? undefined : className },
        style: tokenStyle(token),
      };
    },
  };
}
