"use client";

import { publicText } from "@weiui/core/distribution";
import {
  Button,
  Code,
  Stack,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@weiui/react";
import { useEffect, useRef, useState } from "react";
import { useMessages } from "../../i18n/client";
import { readStorage, writeStorage } from "../../lib/safe-storage";
import { useScrollFocus } from "../../lib/use-scroll-focus";

interface Props {
  command: string;
}

const MANAGERS = [
  { id: "npm", label: "npm", prefix: "npm install" },
  { id: "pnpm", label: "pnpm", prefix: "pnpm add" },
  { id: "yarn", label: "yarn", prefix: "yarn add" },
  { id: "bun", label: "bun", prefix: "bun add" },
] as const;

type ManagerId = (typeof MANAGERS)[number]["id"];

export function PackageManagerTabs({ command }: Props) {
  const [active, setActive] = useState<ManagerId>("pnpm");
  const [copied, setCopied] = useState(false);
  const messages = useMessages();

  useEffect(() => {
    const stored = readStorage("wui-pm");
    const known = MANAGERS.find((m) => m.id === stored);
    if (known) setActive(known.id);
  }, []);

  useEffect(() => {
    writeStorage("wui-pm", active);
  }, [active]);

  // biome-ignore lint/style/noNonNullAssertion: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
  const current = MANAGERS.find((m) => m.id === active)!;
  // `command` names the internal unit (`@weiui/react`); the reader installs the published package.
  const full = publicText(`${current.prefix} ${command}`);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignored */
    }
  };

  return (
    <Tabs value={active} onValueChange={(v) => setActive(v as ManagerId)} className="wui-pm-tabs">
      <Stack direction="row" gap={2} className="wui-pm-tabs__row">
        <TabsList className="wui-pm-tabs__list" aria-label={messages.code.packageManager}>
          {MANAGERS.map((m) => (
            <TabsTrigger key={m.id} value={m.id}>
              {m.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <Tooltip>
          <TooltipTrigger>
            <Button
              variant="ghost"
              size="sm"
              iconOnly
              onClick={onCopy}
              aria-label={copied ? messages.code.copied : messages.code.copyCommand}
              className="wui-pm-tabs__copy"
            >
              <span aria-hidden="true">{copied ? "\u2713" : "\u29C9"}</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {copied ? messages.code.copied : messages.code.copyCommand}
          </TooltipContent>
        </Tooltip>
      </Stack>
      {MANAGERS.map((m) => (
        <TabsContent key={m.id} value={m.id} className="wui-pm-tabs__panel">
          <Command text={publicText(`${m.prefix} ${command}`)} />
        </TabsContent>
      ))}
    </Tabs>
  );
}

/** One manager's command; focusable while it is wider than its panel, so a keyboard can scroll it. */
function Command({ text }: { text: string }) {
  const ref = useRef<HTMLPreElement>(null);
  return (
    <pre ref={ref} className="wui-pm-tabs__cmd" tabIndex={useScrollFocus(ref)}>
      <Code>{text}</Code>
    </pre>
  );
}
