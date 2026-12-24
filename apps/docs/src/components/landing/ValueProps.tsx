"use client";

import { ArrowRight } from "@weiui/icons/react";
import NextLink from "next/link";
import { useLocale, useLocalizedHref } from "../../i18n/client";
import { homeMessages } from "../../i18n/home";

export function ValueProps() {
  const t = homeMessages(useLocale()).values;
  const localized = useLocalizedHref();
  const entries = [
    [t.aaTitle, t.aaBody, t.aaLink, "/docs/accessibility-statement"],
    [t.layersTitle, t.layersBody, t.layersLink, "/docs/css"],
    [t.aiTitle, t.aiBody, t.aiLink, "/docs/ai-components"],
  ] as const;
  return (
    <section className="wei-wrap wei-features">
      <NextLink href={localized("/docs/why-weiui")}>
        {t.eyebrow}
        <ArrowRight size={16} aria-hidden="true" />
      </NextLink>
      <h2>{t.title}</h2>
      <div className="wei-features__body">
        {entries.map(([title, body, link, path], index) => (
          <div className="wei-feature" key={path}>
            <h3>
              <span aria-hidden="true">0{index + 1}</span>
              {title}
            </h3>
            <p>{body}</p>
            <NextLink href={localized(path)}>
              {link}
              <ArrowRight size={15} aria-hidden="true" />
            </NextLink>
          </div>
        ))}
      </div>
    </section>
  );
}
