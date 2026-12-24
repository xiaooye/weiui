"use client";

import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbSeparator,
  Link,
} from "@weiui/react";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import { useLocale, useLocalizedHref, useMessages } from "../../i18n/client";
import { DEFAULT_LOCALE, stripLocale } from "../../i18n/config";
import { navLabel } from "../../i18n/format";
import type { ShellMessages } from "../../i18n/index";

/** The folders of the docs that are a crumb but not a page of the sidebar, by URL segment. */
const sectionLabel = (messages: ShellMessages, href: string): string | undefined =>
  ({
    "/docs": messages.breadcrumbs.docs,
    "/docs/components": messages.breadcrumbs.components,
    "/docs/getting-started": messages.breadcrumbs.gettingStarted,
    "/docs/patterns": messages.breadcrumbs.patterns,
    "/docs/migration": messages.breadcrumbs.migration,
  })[href];

const MAX_VISIBLE = 4;

export function Breadcrumbs() {
  const pathname = stripLocale(usePathname() ?? "/");
  const messages = useMessages();
  const locale = useLocale();
  const localized = useLocalizedHref();
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length <= 1) return null;

  interface Crumb {
    href: string;
    label: string;
    active: boolean;
  }

  const home: Crumb = { href: "/", label: messages.breadcrumbs.home, active: false };
  const crumbs: Crumb[] = [
    home,
    ...segments.map((seg, idx) => {
      const href = `/${segments.slice(0, idx + 1).join("/")}`;
      const isLast = idx === segments.length - 1;
      // A section's name; in a translation the page's name in the navigation; else, as English
      // always had it, its URL segment in words.
      const label =
        sectionLabel(messages, href) ??
        (locale === DEFAULT_LOCALE ? undefined : navLabel(messages, href)) ??
        seg.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
      return { href, label, active: isLast };
    }),
  ];

  const truncate = crumbs.length > MAX_VISIBLE;
  const visibleCrumbs: Array<Crumb | "ellipsis"> = truncate
    ? [home, "ellipsis", ...crumbs.slice(crumbs.length - (MAX_VISIBLE - 2))]
    : crumbs;

  return (
    <Breadcrumb className="wui-docs-breadcrumbs">
      {visibleCrumbs.map((item, idx) => {
        const isLast = idx === visibleCrumbs.length - 1;
        if (item === "ellipsis") {
          return (
            <Fragment key="ellipsis">
              <BreadcrumbEllipsis />
              {!isLast && <BreadcrumbSeparator>{"\u203A"}</BreadcrumbSeparator>}
            </Fragment>
          );
        }
        return (
          <Fragment key={item.href}>
            <BreadcrumbItem active={item.active}>
              {/* Patterns groups the guides without an index page. */}
              {item.active || item.href === "/docs/patterns" ? (
                item.label
              ) : (
                <Link asChild underline="hover">
                  <NextLink href={localized(item.href)}>{item.label}</NextLink>
                </Link>
              )}
            </BreadcrumbItem>
            {!isLast && <BreadcrumbSeparator>{"\u203A"}</BreadcrumbSeparator>}
          </Fragment>
        );
      })}
    </Breadcrumb>
  );
}
