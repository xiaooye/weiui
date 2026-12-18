import { Heading } from "@weiui/react";
import type { Metadata } from "next";
import { Header } from "../../../../components/chrome/Header";
import { MAIN_ID } from "../../../../components/chrome/main-id";
import type { Locale } from "../../../../i18n/config";
import { messagesOf } from "../../../../i18n/index";
import { pageAlternates } from "../../../../i18n/metadata";
import { ThemeBuilder } from "./ThemeBuilder";
import "../../../../styles/themes.css";

const ROUTE = "/themes";

/** The theme builder's title, description and language alternates in `locale`. */
export function themesMetadata(locale: Locale): Metadata {
  const t = messagesOf(locale).themes;
  return {
    title: `${t.title} — WeiUI`,
    description: t.description,
    alternates: pageAlternates(ROUTE, locale),
  };
}

/**
 * The theme builder, in the language of its address (`/themes`, `/zh/themes`). The shell is
 * rendered on the server; `ThemeBuilder` is the interactive part, and the server renders it too,
 * with the default theme, so the page reads without scripts.
 */
export function ThemesPage({ locale }: { locale: Locale }) {
  const messages = messagesOf(locale);
  const t = messages.themes;
  return (
    <>
      <Header />
      <main
        id={MAIN_ID}
        tabIndex={-1}
        aria-label={messages.landmarks.main}
        className="wui-tool-shell wui-themes"
      >
        <div className="wui-themes__intro">
          <Heading level={1} className="wui-tool-shell__title">
            {t.title}
          </Heading>
          <p className="wui-themes__lead">{t.intro}</p>
        </div>
        <ThemeBuilder locale={locale} />
      </main>
    </>
  );
}
