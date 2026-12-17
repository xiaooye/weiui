"use client";

import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarItem,
  Sidebar as WeiUISidebar,
} from "@weiui/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "../../lib/site-config";

export function Sidebar() {
  const pathname = usePathname();
  return (
    <WeiUISidebar
      aria-label="Docs navigation"
      className="wui-docs-sidebar"
      defaultCollapsed={false}
    >
      <SidebarContent>
        {siteConfig.sidebarGroups.map((group) => (
          <SidebarGroup key={group.title}>
            <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
            {group.items.map((item) => {
              const active = pathname === item.href;
              return (
                <SidebarItem key={item.href} asChild active={active}>
                  <Link href={item.href}>{item.label}</Link>
                </SidebarItem>
              );
            })}
          </SidebarGroup>
        ))}
      </SidebarContent>
    </WeiUISidebar>
  );
}
