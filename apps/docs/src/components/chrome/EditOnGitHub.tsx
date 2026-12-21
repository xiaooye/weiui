"use client";

import { Button } from "@weiui/react";
import { usePathname } from "next/navigation";
import { useMessages } from "../../i18n/client";
import { DEFAULT_LOCALE, type Locale, localeOfPath, stripLocale } from "../../i18n/config";
import { siteConfig } from "../../lib/site-config";

/** The source file of a documentation page in the repository: the translation, where `translated` says there is one. */
export function sourceFileOf(route: string, locale: Locale, translated: boolean): string {
  if (route === "/") return "apps/docs/src/app/(en)/page.tsx";
  return locale !== DEFAULT_LOCALE && translated
    ? `apps/docs/src/content/${locale}${route}/page.mdx`
    : `apps/docs/src/app/(en)${route}/page.mdx`;
}

export function EditOnGitHub({ translated = true }: { translated?: boolean }) {
  const pathname = usePathname() ?? "/";
  const messages = useMessages();
  const relative = sourceFileOf(stripLocale(pathname), localeOfPath(pathname), translated);
  const url = `${siteConfig.githubUrl}/edit/main/${relative}`;
  return (
    <Button
      asChild
      variant="ghost"
      size="sm"
      className="wui-docs-edit-link"
      endIcon={<span aria-hidden="true">{"\u2197"}</span>}
    >
      <a href={url} target="_blank" rel="noreferrer">
        {messages.edit.link}
      </a>
    </Button>
  );
}
