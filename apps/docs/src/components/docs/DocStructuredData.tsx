import { LOCALE_INFO, localeOfPath } from "../../i18n/config";
import { markdownPathOf } from "../../lib/agent-readiness";
import { siteConfig } from "../../lib/site-config";

interface Props {
  route: string;
  headline: string;
  description: string;
}

export function DocStructuredData({ route, headline, description }: Props) {
  const site = siteConfig.url;
  const url = site + route;
  const article = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    "@id": `${url}#article`,
    url,
    headline,
    description,
    inLanguage: LOCALE_INFO[localeOfPath(route)].lang,
    mainEntityOfPage: url,
    publisher: {
      "@id": `${site}/#publisher`,
      "@type": "Organization",
      ...siteConfig.publisher,
    },
    isPartOf: { "@id": `${site}/#website` },
    about: {
      "@type": "SoftwareSourceCode",
      "@id": `${site}/#project`,
      name: siteConfig.name,
      codeRepository: siteConfig.githubUrl,
    },
    encoding: {
      "@type": "MediaObject",
      contentUrl: site + markdownPathOf(route),
      encodingFormat: "text/markdown",
    },
  };
  return (
    <script type="application/ld+json">{JSON.stringify(article).replaceAll("<", "\\u003c")}</script>
  );
}
