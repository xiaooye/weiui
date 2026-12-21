"use client";

import { zhCN } from "@weiui/core/locales/zh-CN";
import { WeiUIProvider, type WeiUIProviderProps } from "@weiui/react";
import type { ReactNode } from "react";
import { LOCALE_INFO, type Locale } from "../../i18n/config";

/**
 * WeiUI's own text (a dialog's close button, a breadcrumb's label, the toaster's region) in the
 * page's language: the library's locale pack, where it has one, handed to `WeiUIProvider`. English
 * is the library's default table. A pack holds functions, so it is chosen here, on the client
 * side of the boundary, not passed down from a server component.
 */
const PACKS: Readonly<Record<Locale, Pick<WeiUIProviderProps, "locale" | "dir" | "strings">>> = {
  en: { locale: LOCALE_INFO.en.lang },
  zh: zhCN,
};

export function SiteProviders({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <WeiUIProvider {...PACKS[locale]}>{children}</WeiUIProvider>;
}
