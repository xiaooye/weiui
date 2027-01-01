"use client";

import { exportIssues, type PlanNode, type Runtime } from "@weiui/composer-engine";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { composerMessages } from "../../../i18n/composer";
import { format } from "../../../i18n/format";
import { PREVIEW_ATTRIBUTE } from "../themes/lib/theme-state";
import type { View } from "./model";

const previews: Record<Runtime, string> = {
  react: "/composer-preview/react.html",
  vue: "/composer-preview/vue.html",
  svelte: "/composer-preview/svelte.html",
  elements: "/composer-preview/elements.html",
};

export function RuntimePreview({
  plan,
  runtime,
  title,
  lang,
  view,
  themeCss,
}: {
  lang: "en" | "zh";
  /** The design's theme, `previewCss` of it: scoped to the frame's root. */
  themeCss?: string | undefined;
  /** The design surface's theme, direction and density, which the preview shows too. */
  view: Pick<View, "theme" | "dir" | "density">;
  plan: PlanNode;
  runtime: Runtime;
  title: string;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const sendPlan = useCallback(() => {
    frame.current?.contentWindow?.postMessage(
      { type: "weiui:composer-plan", plan, lang },
      window.location.origin,
    );
  }, [plan, lang]);

  // The preview pages read only `lang` from the message: theme, direction and density go on the
  // frame's root element from here, the same attributes the design surface takes.
  const { theme, dir, density } = view;
  const syncTheme = useCallback(() => {
    const root = frame.current?.contentDocument?.documentElement;
    if (!root) return;
    root.dataset.theme = theme;
    root.classList.toggle("dark", theme === "dark");
    root.dir = dir;
    if (density === "compact") root.dataset.wuiDensity = "compact";
    else delete root.dataset.wuiDensity;
    root.toggleAttribute(PREVIEW_ATTRIBUTE, themeCss !== undefined);
    const head = frame.current?.contentDocument?.head;
    let style = head?.querySelector<HTMLStyleElement>("style[data-wc-theme]");
    if (themeCss === undefined) style?.remove();
    else if (head) {
      if (!style) {
        style = head.ownerDocument.createElement("style");
        style.dataset.wcTheme = "";
        head.append(style);
      }
      style.textContent = themeCss;
    }
  }, [theme, dir, density, themeCss]);
  useEffect(syncTheme, [syncTheme]);
  useEffect(sendPlan, [sendPlan]);

  // The page draws in the site's fonts, as the design surface does (see `siteFonts`).
  const lendFonts = () => {
    const head = frame.current?.contentDocument?.head;
    if (!head || head.querySelector("style[data-wc-fonts]")) return;
    const style = head.ownerDocument.createElement("style");
    style.dataset.wcFonts = "";
    style.textContent = siteFonts();
    // After the page's own stylesheet, which declares the layers' order.
    head.append(style);
  };

  // A runtime that lacks a component of the design (a React-only one) has no page to draw it: a
  // note stands in its place, as the export refuses its code.
  const missing = useMemo(() => {
    const families = exportIssues(plan, runtime).map((issue) => {
      const node = issue.nodeId;
      return node === undefined ? undefined : familyOf(plan, node);
    });
    return [...new Set(families.filter((family) => family !== undefined))];
  }, [plan, runtime]);
  if (missing.length)
    return (
      <div className="wc-preview" role="status">
        <p className="wc-hint">
          {format(composerMessages(lang).reactOnlyPreview, { components: missing.join(", ") })}
        </p>
      </div>
    );

  return (
    <iframe
      key={runtime}
      ref={frame}
      title={title}
      src={previews[runtime]}
      onLoad={() => {
        lendFonts();
        syncTheme();
        sendPlan();
      }}
      referrerPolicy="no-referrer"
      className="wc-preview"
    />
  );
}

/** The font tokens the site sets (`styles/fonts.css`), which the design surface inherits. */
const FONT_TOKENS = [
  "--wui-font-family-sans",
  "--wui-font-family-display",
  "--wui-font-family-mono",
];

/**
 * The fonts the design surface draws with, as a stylesheet for a preview page: the site's
 * `@font-face` rules (Next builds its fonts into the site, under the same origin, and a preview
 * page has no copy of them) and the font tokens as the site resolves them. They go in the tokens'
 * layer, so a design's theme that names fonts still wins, as it does on the surface.
 */
function siteFonts(): string {
  const faces: string[] = [];
  const walk = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSFontFaceRule) faces.push(rule.cssText);
      else if (rule instanceof CSSGroupingRule) walk(rule.cssRules);
    }
  };
  for (const sheet of document.styleSheets) {
    // A sheet of another origin cannot be read: the site's own are all of its origin.
    let rules: CSSRuleList | undefined;
    try {
      rules = sheet.cssRules;
    } catch {
      rules = undefined;
    }
    if (rules) walk(rules);
  }
  const root = getComputedStyle(document.documentElement);
  const tokens = FONT_TOKENS.flatMap((name) => {
    const value = root.getPropertyValue(name).trim();
    return value ? [`${name}: ${value};`] : [];
  });
  return `${faces.join("\n")}\n@layer wui-tokens { :root { ${tokens.join(" ")} } }`;
}

/** The element family of the plan node a design node `id` became. */
function familyOf(plan: PlanNode, id: string): string | undefined {
  if (plan.id === id) return plan.family;
  for (const child of [...plan.children, ...Object.values(plan.slots ?? {}).flat()]) {
    if (typeof child === "string") continue;
    const found = familyOf(child, id);
    if (found !== undefined) return found;
  }
  return undefined;
}
