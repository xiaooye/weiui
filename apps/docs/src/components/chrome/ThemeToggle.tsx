"use client";

import { Button, Tooltip, TooltipContent, TooltipTrigger } from "@weiui/react";
import { useEffect, useState } from "react";
import { useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { readStorage, removeStorage, writeStorage } from "../../lib/safe-storage";
import { resolveTheme, THEME_STORAGE_KEY, type Theme } from "../../lib/theme";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("system");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = readStorage(THEME_STORAGE_KEY);
    setTheme(stored === "light" || stored === "dark" ? stored : "system");
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const resolved = resolveTheme(theme);
    document.documentElement.dataset.theme = resolved;
    document.documentElement.classList.toggle("dark", resolved === "dark");
    if (theme === "system") {
      removeStorage(THEME_STORAGE_KEY);
    } else {
      writeStorage(THEME_STORAGE_KEY, theme);
    }
  }, [theme, mounted]);

  useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const resolved = mq.matches ? "dark" : "light";
      document.documentElement.dataset.theme = resolved;
      document.documentElement.classList.toggle("dark", resolved === "dark");
    };
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  const cycle = () => setTheme((t) => (t === "light" ? "dark" : t === "dark" ? "system" : "light"));

  const messages = useMessages();
  const label = messages.theme[theme];
  const icon = theme === "light" ? "\u2600" : theme === "dark" ? "\u263E" : "\u2318";

  return (
    <Tooltip side="bottom">
      <TooltipTrigger>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          onClick={cycle}
          aria-label={format(messages.theme.button, { theme: label })}
          suppressHydrationWarning
        >
          <span aria-hidden="true">{icon}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{format(messages.theme.tooltip, { theme: label })}</TooltipContent>
    </Tooltip>
  );
}
