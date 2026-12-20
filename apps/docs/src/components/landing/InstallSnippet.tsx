"use client";
import { ArrowRight } from "@weiui/icons/react";
import NextLink from "next/link";
import { useLocalizedHref, useMessages } from "../../i18n/client";
import { PackageManagerTabs } from "../docs/PackageManagerTabs";

export function InstallSnippet() {
  const t = useMessages().home.install;
  const localized = useLocalizedHref();
  return (
    <section className="wei-wrap wei-install">
      <div>
        <h2>{t.title}</h2>
        <p>{t.sub}</p>
        <NextLink href={localized("/docs/getting-started")}>
          {t.link}
          <ArrowRight size={16} aria-hidden="true" />
        </NextLink>
      </div>
      <PackageManagerTabs command="@weiui/react" />
    </section>
  );
}
