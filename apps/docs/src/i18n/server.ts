import { cache } from "react";
import { DEFAULT_LOCALE, type Locale } from "./config";

/**
 * The language of the page being rendered, for the server components an MDX page uses
 * (`<ApiReference>`, `<Runtimes>`): they are written in the page's text without a language, and a
 * server component has no context to read one from. React's `cache` gives one value per page
 * render; outside one (a test that renders a component by itself) every read is the default.
 *
 * - `site`: the language of the address, which links stay inside.
 * - `content`: the language of the text, which those components speak. They differ on a page
 *   shown untranslated: English text under another language's address.
 */
interface RenderLocale {
  site: Locale;
  content: Locale;
}

const store = cache((): RenderLocale => ({ site: DEFAULT_LOCALE, content: DEFAULT_LOCALE }));

/** Called by a localized page before it renders its content. */
export function setRenderLocale(site: Locale, content: Locale): void {
  const current = store();
  current.site = site;
  current.content = content;
}

export const renderLocale = (): Readonly<RenderLocale> => store();
