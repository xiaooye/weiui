import { componentRegistry } from "@weiui/core/registry";
import type { Locale } from "../../i18n/config";
import { messagesOf } from "../../i18n/index";
import { runtimeExamples } from "../../lib/api-reference";
import { Header } from "../chrome/Header";
import { MAIN_ID } from "../chrome/main-id";
import { Comparison } from "./Comparison";
import { Footer } from "./Footer";
import { Hero } from "./Hero";
import { InstallSnippet } from "./InstallSnippet";
import { LibraryComparison } from "./LibraryComparison";
import { LiveShowcase } from "./LiveShowcase";
import { ValueProps } from "./ValueProps";
import "../../styles/landing.css";

/** The home page, in the language of the address it is served at: its text is the dictionary's. */
export function HomePage({ locale }: { locale: Locale }) {
  const counts = Object.fromEntries(
    (["react", "vue", "svelte", "elements"] as const).map((key) => [
      key,
      componentRegistry.filter((c) => c.frameworks[key]).length,
    ]),
  );
  const examples = Object.fromEntries(
    runtimeExamples("Button").map(([key, example]) => [key, example.code]),
  );
  return (
    <>
      <Header />
      <main
        className="wei-home"
        id={MAIN_ID}
        tabIndex={-1}
        aria-label={messagesOf(locale).landmarks.main}
      >
        <Hero />
        <Comparison counts={counts} examples={examples} componentCount={componentRegistry.length} />
        <LibraryComparison locale={locale} home />
        <ValueProps />
        <LiveShowcase />
        <InstallSnippet />
      </main>
      <Footer />
    </>
  );
}
