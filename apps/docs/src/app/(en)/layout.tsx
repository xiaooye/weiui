import type { Metadata, Viewport } from "next";
import { siteMetadata } from "../../i18n/metadata";
import { Document } from "../_document/Document";

export const metadata: Metadata = siteMetadata("en");

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

/**
 * The root layout of the English site: every page that has no language prefix. Each language has
 * its own root layout (`src/app/zh/layout.tsx`), because `<html lang>` is the root layout's to set.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <Document locale="en">{children}</Document>;
}
