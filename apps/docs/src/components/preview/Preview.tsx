"use client";

import {
  Button,
  Code,
  Stack,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Text,
  ToggleGroup,
  ToggleGroupItem,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@weiui/react";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { PALETTE_ITEMS } from "../../app/(en)/composer/lib/component-tree";
import { useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { PreviewFrame } from "./PreviewFrame";

export interface PreviewProps {
  children: ReactNode;
  code?: string;
  label?: string;
  component?: string;
}

type ViewportPreset = "100%" | "768" | "375";
type TabId = "preview" | "code";

export function Preview({ children, code, label, component }: PreviewProps) {
  const [tab, setTab] = useState<TabId>("preview");
  const [copied, setCopied] = useState(false);
  const [theme, setTheme] = useState<"inherit" | "light" | "dark">("inherit");
  const [dir, setDir] = useState<"ltr" | "rtl">("ltr");
  const [viewport, setViewport] = useState<ViewportPreset>("100%");
  const messages = useMessages();
  const t = messages.preview;

  const isComposable = component !== undefined && PALETTE_ITEMS.some((p) => p.type === component);

  const onCopy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignored */
    }
  };

  const isolated = theme !== "inherit" || dir !== "ltr" || viewport !== "100%";

  return (
    <div className="wui-preview">
      <Tabs value={tab} onValueChange={(v) => setTab(v as TabId)}>
        <Stack direction="row" gap={3} wrap="wrap" className="wui-preview__header">
          {label && (
            <Text as="span" size="sm" weight="medium" className="wui-preview__label">
              {label}
            </Text>
          )}
          {code ? (
            <TabsList aria-label={label ? format(t.view, { label }) : t.defaultView}>
              <TabsTrigger value="preview">{t.tabPreview}</TabsTrigger>
              <TabsTrigger value="code">{t.tabCode}</TabsTrigger>
            </TabsList>
          ) : null}
          <Stack direction="row" gap={2} wrap="wrap" className="wui-preview__actions">
            {tab === "preview" && (
              <>
                <ToggleGroup
                  type="single"
                  value={theme}
                  onValueChange={(v) => {
                    const next = Array.isArray(v) ? v[0] : v;
                    if (next) setTheme(next as "inherit" | "light" | "dark");
                  }}
                  label={t.theme}
                >
                  <ToggleGroupItem value="inherit">{t.themeAuto}</ToggleGroupItem>
                  <ToggleGroupItem value="light">{t.themeLight}</ToggleGroupItem>
                  <ToggleGroupItem value="dark">{t.themeDark}</ToggleGroupItem>
                </ToggleGroup>
                <ToggleGroup
                  type="single"
                  value={dir}
                  onValueChange={(v) => {
                    const next = Array.isArray(v) ? v[0] : v;
                    if (next) setDir(next as "ltr" | "rtl");
                  }}
                  label={t.direction}
                >
                  <ToggleGroupItem value="ltr">LTR</ToggleGroupItem>
                  <ToggleGroupItem value="rtl">RTL</ToggleGroupItem>
                </ToggleGroup>
                <ToggleGroup
                  type="single"
                  value={viewport}
                  onValueChange={(v) => {
                    const next = Array.isArray(v) ? v[0] : v;
                    if (next) setViewport(next as ViewportPreset);
                  }}
                  label={t.viewport}
                >
                  <ToggleGroupItem value="100%">{t.viewportFull}</ToggleGroupItem>
                  <ToggleGroupItem value="768">768</ToggleGroupItem>
                  <ToggleGroupItem value="375">375</ToggleGroupItem>
                </ToggleGroup>
              </>
            )}
            {code && (
              <Tooltip>
                <TooltipTrigger>
                  <Button
                    variant="ghost"
                    size="sm"
                    iconOnly
                    onClick={onCopy}
                    aria-label={copied ? messages.code.copied : messages.code.copy}
                  >
                    <span aria-hidden="true">{copied ? "\u2713" : "\u29C9"}</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {copied ? messages.code.copied : messages.code.copy}
                </TooltipContent>
              </Tooltip>
            )}
            {isComposable ? (
              <Link
                href={`/composer?add=${
                  // biome-ignore lint/style/noNonNullAssertion: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
                  encodeURIComponent(component!)
                }`}
                className="wui-preview__edit-link"
              >
                {t.editInComposer} <span aria-hidden="true">→</span>
              </Link>
            ) : null}
          </Stack>
        </Stack>
        <TabsContent value="preview" className="wui-preview__stage-wrap">
          {isolated ? (
            <div className="wui-preview__stage wui-preview__stage--frame">
              <PreviewFrame
                theme={theme === "inherit" ? "system" : theme}
                dir={dir}
                title={label ? `${t.frameTitle}: ${label}` : t.frameTitle}
                width={viewport === "100%" ? "100%" : Number(viewport)}
              >
                {children}
              </PreviewFrame>
            </div>
          ) : (
            <div className="wui-preview__stage">{children}</div>
          )}
        </TabsContent>
        {code && (
          <TabsContent value="code" className="wui-preview__code-wrap">
            <pre className="wui-preview__code">
              <Code>{code}</Code>
            </pre>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
