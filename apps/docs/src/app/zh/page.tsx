import type { Metadata } from "next";
import { HomePage } from "../../components/landing/HomePage";
import { pageAlternates } from "../../i18n/metadata";

export const metadata: Metadata = { alternates: pageAlternates("/", "zh") };

export default function Home() {
  return <HomePage locale="zh" />;
}
