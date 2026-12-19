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
        aria-label={shortcut ? messages.search.triggerLabel : messages.search.label}
        className="wui-docs-search-trigger"
        startIcon={<Search size={18} />}
        endIcon={shortcut ? <Kbd shortcut="mod+k" /> : undefined}
      >
        <Text as="span" size="sm" color="muted">
          {messages.search.trigger}
        </Text>
      </Button>
      <CommandPalette open={open} onClose={() => setOpen(false)} />
    </>
  );
}
