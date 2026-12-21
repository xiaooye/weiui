import { packageName } from "@weiui/core/distribution";
import { LOCALE_INFO, LOCALES, type Locale, localizePath } from "../../i18n/config";
import { messagesOf } from "../../i18n/index";
import { AGENT_PATHS } from "../../lib/agent-readiness";
import { siteConfig } from "../../lib/site-config";

/** Describe the public documentation and the source project in the home page's initial HTML. */
export function HomeStructuredData({ locale }: { locale: Locale }) {
  const url = `${siteConfig.url}${localizePath("/", locale)}`;
  const websiteId = `${siteConfig.url}/#website`;
  const projectId = `${siteConfig.url}/#project`;
  const publisher = { "@id": `${siteConfig.url}/#publisher` };
  const { title, description } = messagesOf(locale).site;
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        ...publisher,
        ...siteConfig.publisher,
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        publisher,
        about: { "@id": projectId },
        name: siteConfig.name,
        url: `${siteConfig.url}/`,
        inLanguage: LOCALES.map((each) => LOCALE_INFO[each].lang),
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${siteConfig.url}${AGENT_PATHS.docsSearch}?q={search_term_string}`,
            httpMethod: "GET",
            contentType: "text/markdown",
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: title,
        description,
        inLanguage: LOCALE_INFO[locale].lang,
        isPartOf: { "@id": websiteId },
        mainEntity: { "@id": projectId },
      },
      {
        "@type": "SoftwareSourceCode",
        "@id": projectId,
        identifier: packageName,
        publisher,
        name: siteConfig.name,
        url: `${siteConfig.url}/`,
        codeRepository: siteConfig.githubUrl,
        description,
        version: siteConfig.publishedVersion,
        programmingLanguage: "TypeScript",
        sameAs: [siteConfig.githubUrl, `https://www.npmjs.com/package/${packageName}`],
        license: `${siteConfig.githubUrl}/blob/main/LICENSE`,
        subjectOf: {
          "@type": "DigitalDocument",
          url: `${siteConfig.url}/facts.json`,
          encodingFormat: "application/json",
        },
      },
    ],
  };
  return (
    <script type="application/ld+json">{JSON.stringify(data).replace(/</g, "\\u003c")}</script>
  );
}
