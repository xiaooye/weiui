"use client";

import { components as composable } from "@weiui/composer-engine/catalog";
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
  WeiUIProvider,
} from "@weiui/react";
import Link from "next/link";
import { type ReactNode, useRef, useState } from "react";
import { useLocale, useMessages } from "../../i18n/client";
import { localizePath } from "../../i18n/config";
import { format } from "../../i18n/index";
import { lightTokens } from "../../lib/light-tokens";
import { playgroundHref } from "../../lib/playground";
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
  const stage = useRef<HTMLDivElement>(null);
  const [codeHeight, setCodeHeight] = useState<number>();
  const showTab = (next: string) => {
    // Capture the live example before Tabs hides it. Long snippets scroll inside the same space.
    if (next === "code" && tab === "preview")
      setCodeHeight(stage.current?.getBoundingClientRect().height);
    setTab(next as TabId);
  };
  const [copied, setCopied] = useState(false);
  const [theme, setTheme] = useState<"inherit" | "light" | "dark">("inherit");
  const [dir, setDir] = useState<"ltr" | "rtl">("ltr");
  const [viewport, setViewport] = useState<ViewportPreset>("100%");
  const messages = useMessages();
  const t = messages.preview;

  const locale = useLocale();
  // The Composer's catalog holds it: the playground opens on it.
  const playground =
    component && composable.includes(component)
      ? localizePath(playgroundHref(component), locale)
      : undefined;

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

  // Changing colors must keep the demo mounted and preserve its available space.
  const demo = <WeiUIProvider dir={dir}>{children}</WeiUIProvider>;

  return (
    <div className="wui-preview">
      <Tabs value={tab} onValueChange={showTab}>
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
            <div
              className="wui-preview__controls"
              inert={tab !== "preview"}
              style={{ display: "contents", visibility: tab === "preview" ? "visible" : "hidden" }}
            >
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
            </div>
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
            {playground ? (
              <Link href={playground} className="wui-preview__edit-link">
                {t.openInPlayground} <span aria-hidden="true">→</span>
              </Link>
            ) : null}
          </Stack>
        </Stack>
        <TabsContent value="preview" ref={stage} className="wui-preview__stage-wrap">
          {viewport !== "100%" ? (
            <div className="wui-preview__stage wui-preview__stage--frame">
              <PreviewFrame
                theme={theme}
                dir={dir}
                title={label ? `${t.frameTitle}: ${label}` : t.frameTitle}
                width={Number(viewport)}
              >
                {demo}
              </PreviewFrame>
            </div>
          ) : (
            <div
              dir={dir}
              className={theme === "dark" ? "wui-preview__stage dark" : "wui-preview__stage"}
              style={theme === "light" ? { ...lightTokens(), colorScheme: "light" } : undefined}
            >
              {demo}
            </div>
          )}
        </TabsContent>
        {code && (
          <TabsContent
            value="code"
            className="wui-preview__code-wrap"
            style={{ blockSize: codeHeight }}
          >
            <pre className="wui-preview__code">
              <Code>{code}</Code>
            </pre>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
