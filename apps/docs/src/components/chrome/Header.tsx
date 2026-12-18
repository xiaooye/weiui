"use client";

import {
  AppBar,
  AppBarActions,
  AppBarBrand,
  AppBarNav,
  Badge,
  Button,
  Divider,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@weiui/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useLocalizedHref, useMessages } from "../../i18n/client";
import { isLocalizedRoute, LOCALE_INFO, type Locale, stripLocale } from "../../i18n/config";
import { siteConfig } from "../../lib/site-config";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileNav } from "./MobileNav";
import { SearchTrigger } from "./SearchTrigger";
import { ThemeToggle } from "./ThemeToggle";

function useScrolled(threshold: number) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);
  return scrolled;
}

export function Header({
  onLocaleChange,
  searchShortcut = true,
}: {
  onLocaleChange?: (locale: Locale) => void;
  searchShortcut?: boolean;
} = {}) {
  const pathname = stripLocale(usePathname() ?? "/");
  const scrolled = useScrolled(24);
  const messages = useMessages();
  const localized = useLocalizedHref();

  return (
    <AppBar
      color="surface"
      className="wui-docs-app-bar"
      data-scrolled={scrolled || undefined}
      aria-label={messages.landmarks.header}
    >
      <AppBarBrand>
        <Link href={localized("/")} className="wui-docs-app-bar__brand">
          <span aria-hidden="true" className="wui-docs-app-bar__logo">
            {"\u25D0"}
          </span>
          <span>{siteConfig.name}</span>
          <Badge variant="soft" size="sm">
            v{siteConfig.version}
          </Badge>
        </Link>
      </AppBarBrand>
      <AppBarNav aria-label={messages.landmarks.primaryNav}>
        {siteConfig.primaryNav.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Button key={item.href} asChild variant={active ? "soft" : "ghost"} size="sm">
              <Link
                href={localized(item.href)}
                aria-current={active ? "page" : undefined}
                // A tool has no translation: say so to a reader of another language.
                hrefLang={isLocalizedRoute(item.href) ? undefined : LOCALE_INFO.en.hreflang}
              >
                {messages.primaryNav[item.href]}
              </Link>
            </Button>
          );
        })}
      </AppBarNav>
      <AppBarActions>
        <SearchTrigger shortcut={searchShortcut} />
        <Divider orientation="vertical" className="wui-docs-app-bar__divider" />
        <LanguageSwitcher onLocaleChange={onLocaleChange} />
        <ThemeToggle />
        <Tooltip side="bottom">
          <TooltipTrigger>
            <Button
              asChild
              variant="ghost"
              size="sm"
              iconOnly
              aria-label={messages.header.github}
              className="wui-docs-app-bar__github"
            >
              <a href={siteConfig.githubUrl} target="_blank" rel="noreferrer">
                <span aria-hidden="true" className="wui-docs-app-bar__github-glyph">
                  {"\u25EF"}
                </span>
                <span className="wui-docs-app-bar__github-label">{messages.header.github}</span>
              </a>
            </Button>
          </TooltipTrigger>
          <TooltipContent>{messages.header.githubTooltip}</TooltipContent>
        </Tooltip>
        <MobileNav />
      </AppBarActions>
    </AppBar>
  );
}
