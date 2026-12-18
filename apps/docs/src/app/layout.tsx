import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import { AppToaster } from "../components/chrome/AppToaster";
import { RouteToastReset } from "../components/chrome/RouteToastReset";
import { searchAdvert, WEBMCP_LOADER } from "../lib/agent-readiness";
import { siteConfig } from "../lib/site-config";
import "@weiui/tokens/tokens.css";
import "@weiui/css";
import "../styles/fonts.css";
import "../styles/shiki.css";
import "../styles/chrome.css";
import "../styles/preview.css";
import "../styles/landing.css";
import "../styles/playground.css";
import "../styles/composer.css";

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
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "WeiUI — Design System",
  description: "An accessibility-first, layered design system with WCAG AAA enforcement",
  // The site search for agents, as `<meta name="agent:…">` (see `searchAdvert`).
  other: Object.fromEntries(
    Object.entries(searchAdvert(siteConfig.url)).map(([key, value]) => [`agent:${key}`, value]),
  ),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <Script src="/theme-init.js" strategy="beforeInteractive" />
      </head>
      <body>
        {children}
        <AppToaster />
        <RouteToastReset />
        <Analytics />
        <Script id="webmcp" strategy="lazyOnload">
          {WEBMCP_LOADER}
        </Script>
      </body>
    </html>
  );
}
