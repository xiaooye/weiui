"use client";

import { Card, Grid, Stack, Text } from "@weiui/react";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { useLocalizedHref, useMessages } from "../../i18n/client";
import { stripLocale } from "../../i18n/config";
import { type SidebarItem, siteConfig } from "../../lib/site-config";

export function DocsPager() {
  const pathname = stripLocale(usePathname() ?? "/");
  const messages = useMessages();
  const localized = useLocalizedHref();
  const allItems: readonly SidebarItem[] = siteConfig.sidebarGroups.flatMap(
    (g) => g.items as readonly SidebarItem[],
  );
  const idx = allItems.findIndex((item) => item.href === pathname);
  if (idx === -1) return null;
  const prev = allItems[idx - 1];
  const next = allItems[idx + 1];

  return (
    <Grid
      columns={2}
      gap={4}
      role="navigation"
      aria-label={messages.landmarks.pager}
      className="wui-docs-pager"
    >
      {prev ? (
        <Card variant="outlined" asChild className="wui-docs-pager__card">
          <NextLink href={localized(prev.href)}>
            <Stack direction="column" gap={1}>
              <Text size="xs" color="muted">
                {"\u2190"} {messages.pager.previous}
              </Text>
              <Text size="base" weight="medium">
                {messages.nav[prev.href]}
              </Text>
            </Stack>
          </NextLink>
        </Card>
      ) : (
        <span />
      )}
      {next ? (
        <Card
          variant="outlined"
          asChild
          className="wui-docs-pager__card wui-docs-pager__card--next"
        >
          <NextLink href={localized(next.href)}>
            <Stack direction="column" gap={1}>
              <Text size="xs" color="muted">
                {messages.pager.next} {"\u2192"}
              </Text>
              <Text size="base" weight="medium">
                {messages.nav[next.href]}
              </Text>
            </Stack>
          </NextLink>
        </Card>
      ) : (
        <span />
      )}
    </Grid>
  );
}
