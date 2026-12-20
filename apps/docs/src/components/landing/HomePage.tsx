import { componentRegistry } from "@weiui/core/registry";
import type { Locale } from "../../i18n/config";
import { messagesOf } from "../../i18n/index";
import { Header } from "../chrome/Header";
import { MAIN_ID } from "../chrome/main-id";
import { Comparison } from "./Comparison";
import { Footer } from "./Footer";
import { Hero } from "./Hero";
import { InstallSnippet } from "./InstallSnippet";
import { LiveShowcase } from "./LiveShowcase";
import { ValueProps } from "./ValueProps";

/** The home page, in the language of the address it is served at: its text is the dictionary's. */
export function HomePage({ locale }: { locale: Locale }) {
  return (
    <>
      <Header />
      <main id={MAIN_ID} tabIndex={-1} aria-label={messagesOf(locale).landmarks.main}>
        <Hero componentCount={componentRegistry.length} />
        <ValueProps />
        <LiveShowcase />
        <Comparison />
        <InstallSnippet />
      </main>
      <Footer />
    </>
  );
}
