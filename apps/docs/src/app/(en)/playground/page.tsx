import type { Metadata } from "next";
import { messagesOf } from "../../../i18n";
import { ComposerApp } from "../composer/ComposerApp";
import { ComposerShellPlaceholder } from "../composer/ComposerIntro";

const t = messagesOf("en").composer.playground;
export const metadata: Metadata = {
  title: `${t.title} — WeiUI`,
  description: t.description,
};

/** The playground is the Composer's single-component entry: `?component=` names the component. */
export default function PlaygroundPage() {
  return (
    <ComposerApp
      entry="playground"
      initialLocale="en"
      fallback={<ComposerShellPlaceholder playground />}
    />
  );
}
