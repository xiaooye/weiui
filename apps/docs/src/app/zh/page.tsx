import type { Metadata } from "next";
import { HomePage } from "../../components/landing/HomePage";
import { messagesOf } from "../../i18n";
import { pageMetadata } from "../../i18n/metadata";
import { HomeStructuredData } from "../_document/HomeStructuredData";

export const metadata: Metadata = pageMetadata("/", "zh", messagesOf("zh").site);

export default function Home() {
  return (
    <>
      <HomeStructuredData locale="zh" />
      <HomePage locale="zh" />
    </>
  );
}
