import { Analytics } from "@vercel/analytics/next";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import { AppToaster } from "../../components/chrome/AppToaster";
import { MAIN_ID } from "../../components/chrome/main-id";
import { RouteToastReset } from "../../components/chrome/RouteToastReset";
import { SiteProviders } from "../../components/chrome/SiteProviders";
import { LOCALE_INFO, type Locale } from "../../i18n/config";
import { messagesOf } from "../../i18n/index";
import { WEBMCP_LOADER } from "../../lib/agent-readiness";
import "@weiui/tokens/tokens.css";
import "@weiui/css";
import "../../styles/fonts.css";
import "../../styles/shiki.css";
import "../../styles/chrome.css";
import "../../styles/preview.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});
const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-display",
  // A few titles use it (the tools, the 404 page). A page without one does not fetch it.
  preload: false,
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-mono",
});

/**
 * The document every page of one language is rendered in: `<html lang>`, the skip link (the first
 * thing the Tab key reaches), WeiUI's provider with the language's pack, the toaster. Each
 * language's root layout (`src/app/(en)/layout.tsx`, `src/app/zh/layout.tsx`) renders it, so the
 * language is in the HTML the server sends, and moving between languages loads a new document.
 */
export function Document({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const messages = messagesOf(locale);
  return (
    <html
      lang={LOCALE_INFO[locale].lang}
      suppressHydrationWarning
      className={`${inter.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <link rel="icon" href="/weiui.svg" type="image/svg+xml" />
        {/* Resolve the theme and keyboard before the first paint, including static pages. */}
        <script src="/theme-init.js" />
      </head>
      <body>
        <a className="wui-skip-link" href={`#${MAIN_ID}`}>
          {messages.landmarks.skipToContent}
        </a>
        <SiteProviders locale={locale}>
          {children}
          <AppToaster />
          <RouteToastReset />
        </SiteProviders>
        {process.env.VERCEL === "1" && <Analytics />}
        <Script id="webmcp" strategy="lazyOnload">
          {WEBMCP_LOADER}
        </Script>
      </body>
    </html>
  );
}
