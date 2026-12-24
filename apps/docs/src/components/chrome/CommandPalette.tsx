"use client";

import { type CommandPaletteItem, CommandPalette as WeiUICommandPalette } from "@weiui/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale, useMessages } from "../../i18n/client";
import { localizePath } from "../../i18n/config";
import type { ShellMessages } from "../../i18n/index";
import type { SearchEntry } from "../../lib/search-index";
import { queryTerms, rankEntries } from "../../lib/search-rank";

const GROUP_LABEL = (messages: ShellMessages): Record<SearchEntry["group"], string> => ({
  Component: messages.search.groupComponent,
  Guide: messages.search.groupGuide,
  Page: messages.search.groupPage,
});

const indexes = new Map<string, Promise<SearchEntry[]>>();

/** Fetches a language's index once. A failure is not kept: opening the search again retries. */
function loadIndex(url: string): Promise<SearchEntry[]> {
  const held = indexes.get(url);
  if (held) return held;
  const request = fetch(url).then((response) => {
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    return response.json() as Promise<SearchEntry[]>;
  });
  indexes.set(url, request);
  request.catch(() => indexes.delete(url));
  return request;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const [answer, setAnswer] = useState<{
    index: string;
    /** Absent when the index could not be fetched. */
    entries?: SearchEntry[];
  }>();
  const locale = useLocale();
  const messages = useMessages();
  // Each language has its own index: `/search-index.json`, `/zh/search-index.json`.
  const index = locale === "en" ? "/search-index.json" : `/${locale}/search-index.json`;
  const current = answer?.index === index ? answer : undefined;
  const entries = current?.entries;

  useEffect(() => {
    if (!open) return;
    let stale = false;
    // A retry says that it loads, not that the last one failed.
    setAnswer((last) => (last?.entries ? last : undefined));
    loadIndex(index).then(
      (loaded) => {
        if (!stale) setAnswer({ index, entries: loaded });
      },
      () => {
        if (!stale) setAnswer({ index });
      },
    );
    return () => {
      stale = true;
    };
  }, [open, index]);

  const items: CommandPaletteItem[] = useMemo(
    () =>
      (entries ?? []).map((entry) => ({
        id: entry.href,
        label: entry.localName ? `${entry.localName}（${entry.title}）` : entry.title,
        group: GROUP_LABEL(messages)[entry.group],
        onSelect: () => {
          router.push(localizePath(entry.href, locale));
          onClose();
        },
      })),
    [entries, onClose, router, locale, messages],
  );

  // The pages whose name holds the query, then those whose text does: best first, and the ones
  // with only some of its words when none has them all.
  const filter = useCallback(
    (listed: readonly CommandPaletteItem[], query: string) => {
      const text = query.trim().toLowerCase();
      const terms = queryTerms(text);
      const hits = rankEntries(entries ?? [], terms, text);
      const complete = hits.filter((hit) => hit.matched === terms.length);
      const byId = new Map(listed.map((item) => [item.id, item]));
      const found = new Set(listed.filter((item) => item.label.toLowerCase().includes(text)));
      for (const { entry } of complete.length > 0 ? complete : hits) {
        const item = byId.get(entry.href);
        if (item) found.add(item);
      }
      return [...found];
    },
    [entries],
  );

  return (
    <WeiUICommandPalette
      id="docs-search"
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      items={items}
      filter={filter}
      loading={!current}
      label={messages.search.label}
      placeholder={messages.search.placeholder}
      emptyText={current && !entries ? messages.search.failed : messages.search.empty}
    />
  );
}
