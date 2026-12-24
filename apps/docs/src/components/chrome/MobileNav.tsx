"use client";
import {
  Button,
  Drawer,
  DrawerContent,
  DrawerHeader,
  Heading,
  Stack,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@weiui/react";
import { useState } from "react";
import { useLocalizedHref, useMessages } from "../../i18n/client";
import { siteConfig } from "../../lib/site-config";
import { IntentLink } from "./IntentLink";
import { Sidebar } from "./Sidebar";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const messages = useMessages();
  const localized = useLocalizedHref();
  return (
    <>
      <Tooltip side="bottom">
        <TooltipTrigger>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            aria-label={messages.header.openNav}
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className="wui-docs-app-bar__menu"
          >
            <span aria-hidden="true">{"\u2630"}</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent>{messages.header.menu}</TooltipContent>
      </Tooltip>
      <Drawer open={open} onOpenChange={setOpen} side="end">
        <DrawerContent aria-label={messages.header.navigation} className="wui-docs-mobile-nav">
          <DrawerHeader>
            <Heading level={2} className="wui-docs-mobile-nav__title">
              {messages.header.navigation}
            </Heading>
            <Button
              variant="ghost"
              size="sm"
              iconOnly
              aria-label={messages.header.closeNav}
              onClick={close}
            >
              <span aria-hidden="true">{"\u00D7"}</span>
            </Button>
          </DrawerHeader>
          {/** biome-ignore lint/a11y/noStaticElementInteractions: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked */}
          {/** biome-ignore lint/a11y/useKeyWithClickEvents: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked */}
          <div
            className="wui-docs-mobile-nav__body"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("a")) close();
            }}
          >
            <Stack direction="column" gap={1} className="wui-docs-mobile-nav__primary">
              {siteConfig.primaryNav.map((item) => (
                <Button key={item.href} asChild variant="ghost" size="sm">
                  <IntentLink href={localized(item.href)}>
                    {messages.primaryNav[item.href]}
                  </IntentLink>
                </Button>
              ))}
            </Stack>
            <Sidebar />
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
