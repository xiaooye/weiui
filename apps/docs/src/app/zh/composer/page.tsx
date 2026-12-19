import type { Metadata } from "next";
import { messagesOf } from "../../../i18n";
import { ComposerApp } from "../../(en)/composer/ComposerApp";
import { ComposerShellPlaceholder } from "../../(en)/composer/ComposerIntro";

const t = messagesOf("zh").composer;
export const metadata: Metadata = {
  title: `${t.title} — WeiUI`,
  description: t.description,
};

export default function ComposerPage() {
  return <ComposerApp initialLocale="zh" fallback={<ComposerShellPlaceholder zh />} />;
}
