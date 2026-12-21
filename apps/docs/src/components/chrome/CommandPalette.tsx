"use client";

import { type CommandPaletteItem, CommandPalette as WeiUICommandPalette } from "@weiui/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useLocale, useMessages } from "../../i18n/client";
import { localizePath } from "../../i18n/config";
import type { Messages } from "../../i18n/index";
import type { SearchEntry } from "../../lib/search-index";

const GROUP_LABEL = (messages: Messages): Record<SearchEntry["group"], string> => ({
  Component: messages.search.groupComponent,
  Guide: messages.search.groupGuide,
  Page: messages.search.groupPage,
});

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const [entries, setEntries] = useState<SearchEntry[]>([]);
  const locale = useLocale();
  const messages = useMessages();
  // Each language has its own index: `/search-index.json`, `/zh/search-index.json`.
  const index = locale === "en" ? "/search-index.json" : `/${locale}/search-index.json`;

  useEffect(() => {
    if (!open) return;
    fetch(index)
      .then((r) => r.json())
      .then(setEntries)
      .catch(() => {
        /* ignored */
      });
  }, [open, index]);

  const items: CommandPaletteItem[] = useMemo(
    () =>
      entries.map((entry) => ({
        id: entry.href,
        label: entry.title,
        group: GROUP_LABEL(messages)[entry.group],
        onSelect: () => {
          router.push(localizePath(entry.href, locale));
          onClose();
        },
      })),
    [entries, onClose, router, locale, messages],
  );

  return (
    <WeiUICommandPalette
      id="docs-search"
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      items={items}
      label={messages.search.label}
      placeholder={messages.search.placeholder}
      emptyText={messages.search.empty}
    />
  );
}
