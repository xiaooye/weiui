import { Alert, AlertDescription, AlertTitle } from "@weiui/react";
import type { MDXComponents } from "mdx/types";
import type { Metadata } from "next";
import type { ComponentProps, ComponentType } from "react";
import { LocaleScope } from "../../i18n/client";
import { DEFAULT_LOCALE, LOCALE_INFO, type Locale, localizePath } from "../../i18n/config";
import { messagesOf } from "../../i18n/index";
import { pageAlternates } from "../../i18n/metadata";
import { renderLocale, setRenderLocale } from "../../i18n/server";
import { DocsPager } from "../chrome/DocsPager";
import { EditOnGitHub } from "../chrome/EditOnGitHub";

/** An MDX page as a module: its content, and the title and description `remark-page-metadata` took from its text. */
export interface PageModule {
  default: ComponentType<{ components?: MDXComponents }>;
  metadata: { title: string; description: string };
}

/** A link of the page's text, kept inside the language of the address: `/docs/tokens` becomes `/zh/docs/tokens`. */
function LocalizedLink({ href, ...rest }: ComponentProps<"a">) {
  return (
    <a href={href === undefined ? undefined : localizePath(href, renderLocale().site)} {...rest} />
  );
}

/**
 * The metadata of a documentation page under a language's address, for the route file
 * `scripts/build-locale-routes.ts` writes for it: `page` is the language's translation
 * (`src/content/<locale>/…/page.mdx`) where there is one, else the English page, and
 * `translated` says which. Each page has a route file of its own, importing only its own MDX, so
 * a page loads its own demos and no other page's.
 */
export function localizedMetadata(
  route: string,
  locale: Locale,
  page: PageModule,
  translated: boolean,
): Metadata {
  return {
    title: page.metadata.title,
    description: page.metadata.description,
    alternates: pageAlternates(route, locale, translated),
  };
}

/**
 * The body of a documentation page under a language's address. A page with no translation shows
 * the English page, says so first, and marks that text `lang="en"`: a screen reader then reads it
 * as English, and the site's own controls inside it (copy buttons, the preview's switches) are
 * English too. Its links still stay inside the language.
 */
export function LocalizedDocsPage({
  route,
  locale,
  page,
  translated,
}: {
  route: string;
  locale: Locale;
  page: PageModule;
  translated: boolean;
}) {
  const messages = messagesOf(locale);
  const Content = page.default;
  // What the page's server components speak, and where its links stay (see `renderLocale`).
  setRenderLocale(locale, translated ? locale : DEFAULT_LOCALE);
  return (
    <>
      {translated ? (
        <Content components={{ a: LocalizedLink }} />
      ) : (
        <>
          <Alert color="info" role="note" className="wui-docs-fallback" data-fallback-notice>
            <AlertTitle asChild>
              <p>{messages.fallback.title}</p>
            </AlertTitle>
            <AlertDescription>
              {messages.fallback.body}{" "}
              <a href={route} hrefLang={LOCALE_INFO[DEFAULT_LOCALE].hreflang}>
                {messages.fallback.link}
              </a>
            </AlertDescription>
          </Alert>
          <div lang={LOCALE_INFO[DEFAULT_LOCALE].lang} data-fallback-content>
            <LocaleScope locale={DEFAULT_LOCALE}>
              <Content components={{ a: LocalizedLink }} />
            </LocaleScope>
          </div>
        </>
      )}
      <EditOnGitHub translated={translated} />
      <DocsPager />
    </>
  );
}
