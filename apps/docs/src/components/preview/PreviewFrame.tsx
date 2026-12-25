"use client";

import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface PreviewFrameProps {
  children: ReactNode;
  theme: "light" | "dark" | "inherit";
  dir: "ltr" | "rtl";
  width: number;
  title: string;
}

/** Only a width preset needs a separate viewport for media queries. */
export function PreviewFrame({ children, theme, dir, width, title }: PreviewFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [container, setContainer] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const frame = iframeRef.current;
    const doc = frame?.contentDocument;
    if (!frame || !doc) return;
    doc.documentElement.lang = document.documentElement.lang;
    // Next's font variables are scoped to classes on the document element.
    doc.documentElement.className = document.documentElement.className;
    for (const sheet of document.querySelectorAll('link[rel="stylesheet"], style')) {
      doc.head.append(sheet.cloneNode(true));
    }
    doc.body.style.margin = "0";
    doc.body.className = "wui-docs-prose";
    const root = doc.createElement("div");
    root.className = "wui-preview__stage";
    doc.body.replaceChildren(root);
    setContainer(root);
    // Measure the content box with padding, never the viewport's scrollHeight.
    // This allows the frame to shrink again after a wrap or disclosure closes.
    const observer = new ResizeObserver(() => {
      frame.style.blockSize = `${Math.ceil(root.getBoundingClientRect().height)}px`;
    });
    observer.observe(root, { box: "border-box" });
    return () => {
      observer.disconnect();
      doc.head.replaceChildren();
      root.remove();
    };
  }, []);

  useLayoutEffect(() => {
    if (!container) return;
    const html = container.ownerDocument.documentElement;
    html.dir = dir;
    const sync = () => {
      const dark =
        theme === "inherit"
          ? document.documentElement.classList.contains("dark")
          : theme === "dark";
      html.classList.toggle("dark", dark);
      html.dataset.theme = dark ? "dark" : "light";
    };
    sync();
    if (theme !== "inherit") return;
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, [container, theme, dir]);

  return (
    <>
      <iframe
        ref={iframeRef}
        className="wui-preview__frame"
        style={{ inlineSize: width }}
        title={title}
      />
      {container && createPortal(children, container)}
    </>
  );
}
