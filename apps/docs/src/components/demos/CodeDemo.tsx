"use client";

import { packageName, publicModule } from "@weiui/core/distribution";
import { Code } from "@weiui/react";
import { useMessages } from "../../i18n/client";

const react = publicModule("@weiui/react");

export function CodeDemo() {
  const t = useMessages().codeDemo;
  return (
    <div className="wui-preview__code-demo">
      <div>
        <strong>{t.inline}</strong>
        <p dir="auto">
          {t.before}
          <Code>{`pnpm add ${packageName}`}</Code>
          {t.after}
        </p>
      </div>
      <div>
        <strong>{t.block}</strong>
        <Code inline={false}>
          {`import { Button } from
  "${react}";

export function Example() {
  return <Button>${t.save}</Button>;
}`}
        </Code>
      </div>
    </div>
  );
}
