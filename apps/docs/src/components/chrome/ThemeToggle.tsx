"use client";
import { Moon, Sun } from "@weiui/icons/react";

import { Button, Tooltip, TooltipContent, TooltipTrigger } from "@weiui/react";
import { useEffect, useState } from "react";
import { useMessages } from "../../i18n/client";
import { format } from "../../i18n/format";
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
    document.documentElement.dataset.preference = theme;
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
  const icon = (
    <>
      <Sun size={19} data-mode="light" />
      <Moon size={19} data-mode="dark" />
      <svg
        data-mode="system"
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        aria-hidden="true"
      >
        <rect x="2" y="3.5" width="20" height="14" rx="2" />
        <path d="M12 18v3m-5 0h10" />
      </svg>
    </>
  );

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
          <span className="wui-theme-symbol" aria-hidden="true">
            {icon}
          </span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{format(messages.theme.tooltip, { theme: label })}</TooltipContent>
    </Tooltip>
  );
}
