import type { Metadata } from "next";
import { messagesOf } from "../../../i18n";
import { pageMetadata } from "../../../i18n/metadata";
import { ComposerApp } from "./ComposerApp";
import { ComposerShellPlaceholder } from "./ComposerIntro";

const t = messagesOf("en").composer;
export const metadata: Metadata = pageMetadata("/composer", "en", {
  title: `${t.title} — WeiUI`,
  description: t.description,
});

export default function ComposerPage() {
  return <ComposerApp initialLocale="en" fallback={<ComposerShellPlaceholder />} />;
}
