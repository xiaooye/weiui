"use client";

import { SidebarContent, SidebarGroup, SidebarItem, Sidebar as WeiUISidebar } from "@weiui/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocalizedHref, useMessages } from "../../i18n/client";
import { stripLocale } from "../../i18n/config";
import { siteConfig } from "../../lib/site-config";

export function Sidebar() {
  const pathname = stripLocale(usePathname() ?? "/");
  const messages = useMessages();
  const localized = useLocalizedHref();
  return (
    <WeiUISidebar
      aria-label={messages.landmarks.docsNav}
      className="wui-docs-sidebar"
      defaultCollapsed={false}
    >
      <SidebarContent>
        {siteConfig.sidebarGroups.map((group) => (
          <SidebarGroup key={group.title}>
            <details open={group.items.some((item) => item.href === pathname)}>
              <summary>{messages.sidebarGroups[group.title]}</summary>
              <div className="wui-docs-sidebar__links">
                {group.items.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <SidebarItem key={item.href} asChild active={active}>
                      <Link href={localized(item.href)} aria-current={active ? "page" : undefined}>
                        {messages.nav[item.href]}
                      </Link>
                    </SidebarItem>
                  );
                })}
              </div>
            </details>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </WeiUISidebar>
  );
}
