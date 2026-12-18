"use client";

import type { PlanNode, Runtime } from "@weiui/composer-engine";
import { useCallback, useEffect, useRef } from "react";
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
}: {
  lang: "en" | "zh";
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
  }, [theme, dir, density]);
  useEffect(syncTheme, [syncTheme]);
  useEffect(sendPlan, [sendPlan]);

  return (
    <iframe
      key={runtime}
      ref={frame}
      title={title}
      src={previews[runtime]}
      onLoad={() => {
        syncTheme();
        sendPlan();
      }}
      referrerPolicy="no-referrer"
      className="wc-preview"
    />
  );
}
