"use client";

import type { RenderNode, Runtime } from "@weiui/composer-engine";
import { useCallback, useEffect, useRef } from "react";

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
}: {
  lang: "en" | "zh";
  plan: RenderNode;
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

  const syncTheme = useCallback(() => {
    const root = frame.current?.contentDocument?.documentElement;
    if (!root) return;
    const dark = document.documentElement.dataset.theme === "dark";
    root.dataset.theme = dark ? "dark" : "light";
    root.classList.toggle("dark", dark);
  }, []);
  useEffect(() => {
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, [syncTheme]);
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
