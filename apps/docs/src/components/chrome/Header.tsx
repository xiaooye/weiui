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
import { Mark } from "../landing/Mark";
import { IntentLink } from "./IntentLink";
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
      data-home={pathname === "/" || undefined}
      data-scrolled={scrolled || undefined}
      aria-label={messages.landmarks.header}
    >
      <AppBarBrand>
        <Link href={localized("/")} className="wui-docs-app-bar__brand">
          <span aria-hidden="true" className="wui-docs-app-bar__logo">
            <Mark />
          </span>
          <span>{siteConfig.name}</span>
          <Badge variant="soft" size="sm">
            v{siteConfig.publishedVersion}
          </Badge>
        </Link>
      </AppBarBrand>
      <AppBarNav aria-label={messages.landmarks.primaryNav}>
        {siteConfig.primaryNav.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Button key={item.href} asChild variant={active ? "soft" : "ghost"} size="sm">
              <IntentLink
                href={localized(item.href)}
                aria-current={active ? "page" : undefined}
                // A tool has no translation: say so to a reader of another language.
                hrefLang={isLocalizedRoute(item.href) ? undefined : LOCALE_INFO.en.hreflang}
              >
                {messages.primaryNav[item.href]}
              </IntentLink>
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
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M12 1a11 11 0 0 0-3.48 21.44c.55.1.75-.24.75-.53v-2.05c-3.06.67-3.7-1.3-3.7-1.3-.5-1.28-1.22-1.62-1.22-1.62-1-.69.08-.67.08-.67 1.1.08 1.68 1.13 1.68 1.13.99 1.69 2.59 1.2 3.22.92.1-.71.38-1.2.7-1.48-2.44-.28-5-1.22-5-5.44 0-1.2.43-2.18 1.13-2.95-.11-.28-.49-1.4.11-2.91 0 0 .92-.3 3.03 1.12a10.5 10.5 0 0 1 5.5 0c2.1-1.42 3.03-1.12 3.03-1.12.6 1.51.22 2.63.11 2.91.7.77 1.13 1.75 1.13 2.95 0 4.23-2.57 5.16-5.02 5.43.4.34.75 1.01.75 2.04v3.04c0 .29.2.64.76.53A11 11 0 0 0 12 1Z" />
                  </svg>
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
