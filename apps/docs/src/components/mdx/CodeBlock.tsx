"use client";

import { type HTMLAttributes, useRef, useState } from "react";
import { useMessages } from "../../i18n/client";
import { useScrollFocus } from "../../lib/use-scroll-focus";

export function CodeBlock({ children, ...props }: HTMLAttributes<HTMLPreElement>) {
  const ref = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);
  const messages = useMessages();
  const tabIndex = useScrollFocus(ref);

  const onCopy = async () => {
    const text = ref.current?.textContent ?? "";
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  return (
    <div className="wui-code-block">
      <button
        type="button"
        className="wui-code-block__copy"
        onClick={onCopy}
        aria-label={copied ? messages.code.copied : messages.code.copy}
      >
        {copied ? "✓" : "⧉"}
      </button>
      <pre ref={ref} tabIndex={tabIndex} {...props}>
        {children}
      </pre>
    </div>
  );
}
