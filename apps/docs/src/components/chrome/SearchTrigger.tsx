"use client";

import { Search } from "@weiui/icons/react";
import { Button, Kbd, Text } from "@weiui/react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useMessages } from "../../i18n/client";

const CommandPalette = dynamic(() => import("./CommandPalette").then((m) => m.CommandPalette), {
  ssr: false,
});

export function SearchTrigger({ shortcut = true }: { shortcut?: boolean } = {}) {
  const [open, setOpen] = useState(false);
  const messages = useMessages();

  useEffect(() => {
    if (!shortcut) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcut]);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        aria-label={messages.search.label}
        aria-keyshortcuts={shortcut ? "Control+k Meta+k" : undefined}
        className="wui-docs-search-trigger"
        startIcon={<Search size={18} />}
        endIcon={
          shortcut ? (
            <Kbd className="wui-search-shortcut">
              <span>Ctrl+K</span>
              <span>⌘K</span>
            </Kbd>
          ) : undefined
        }
      >
        <Text as="span" size="sm" color="muted">
          {messages.search.trigger}
        </Text>
      </Button>
      <CommandPalette open={open} onClose={() => setOpen(false)} />
    </>
  );
}
