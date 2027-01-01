"use client";

import {
  Button,
  Menu,
  MenuContent,
  MenuRadioItem,
  MenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@weiui/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { chooseLocaleHref } from "../../i18n/choose";
import { useMessages } from "../../i18n/client";
import { LOCALE_INFO, LOCALES, type Locale, localeOfPath } from "../../i18n/config";
import { format } from "../../i18n/format";

/** Set while the browser loads the other language's page: the switcher there takes the focus back. */
const SWITCHED_KEY = "wui-locale-switched";

/**
 * The language menu in the header: WeiUI's own Menu, one radio item per language, the current one
 * checked. Choosing a language remembers it (the cookie `/` is negotiated with) and loads the same
 * page in that language, at the same section. Each language has its own root layout, so this is a
 * document load; the keyboard focus, which a new document would drop at its top, is put back on
 * this button.
 */
export function LanguageSwitcher({
  onLocaleChange,
}: {
  onLocaleChange?: (locale: Locale) => void;
} = {}) {
  const pathname = usePathname() ?? "/";
  const current = localeOfPath(pathname);
  const messages = useMessages();
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SWITCHED_KEY) === null) return;
      sessionStorage.removeItem(SWITCHED_KEY);
    } catch {
      return;
    }
    // The page is already at its section (the anchor came along): do not scroll to the header.
    trigger.current?.focus({ preventScroll: true });
  }, []);

  const choose = (locale: Locale) => {
    if (locale === current) return;
    // A live editor can switch in place without losing its document or undo history.
    if (onLocaleChange) return onLocaleChange(locale);
    try {
      sessionStorage.setItem(SWITCHED_KEY, "1");
    } catch {
      // Without storage the page still changes; only the focus is not restored.
    }
    // The server remembers the choice (a cookie, read for `/` only) and answers with the same page
    // in that language. A section has the same anchor in every language
    // (`rehype-translated-ids`), and a browser carries the fragment over the redirect.
    window.location.assign(
      `${chooseLocaleHref(`${pathname}${window.location.search}`, locale)}${window.location.hash}`,
    );
  };

  return (
    <Menu align="end">
      <Tooltip side="bottom">
        <TooltipTrigger>
          <MenuTrigger asChild>
            <Button
              ref={trigger}
              variant="ghost"
              size="sm"
              aria-label={format(messages.language.button, { name: LOCALE_INFO[current].name })}
              className="wui-docs-language"
            >
              <span aria-hidden="true" className="wui-docs-language__glyph">
                {"文"}
                <span className="wui-docs-language__glyph-latin">A</span>
              </span>
            </Button>
          </MenuTrigger>
        </TooltipTrigger>
        <TooltipContent>{messages.language.tooltip}</TooltipContent>
      </Tooltip>
      <MenuContent aria-label={messages.language.label}>
        {LOCALES.map((locale) => (
          <MenuRadioItem
            key={locale}
            value={locale}
            checked={locale === current}
            lang={LOCALE_INFO[locale].lang}
            onSelect={() => choose(locale)}
          >
            {LOCALE_INFO[locale].name}
          </MenuRadioItem>
        ))}
      </MenuContent>
    </Menu>
  );
}
