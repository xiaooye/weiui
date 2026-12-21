import type { Metadata } from "next";
import { messagesOf } from "../../../i18n";
import { pageMetadata } from "../../../i18n/metadata";
import { ComposerApp } from "../../(en)/composer/ComposerApp";
import { ComposerShellPlaceholder } from "../../(en)/composer/ComposerIntro";

const t = messagesOf("zh").composer.playground;
export const metadata: Metadata = pageMetadata("/playground", "zh", {
  title: `${t.title} — WeiUI`,
  description: t.description,
});

/** The playground in Chinese: the Composer's single-component entry. */
export default function PlaygroundPage() {
  return (
    <ComposerApp
      entry="playground"
      initialLocale="zh"
      fallback={<ComposerShellPlaceholder zh playground />}
    />
  );
}
