import type { Metadata, Viewport } from "next";
import { siteMetadata } from "../../i18n/metadata";
import { Document } from "../_document/Document";

export const metadata: Metadata = siteMetadata("zh");

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

/** The root layout of the Chinese site: everything under `/zh`, in a document that says `lang="zh-CN"`. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <Document locale="zh">{children}</Document>;
}
