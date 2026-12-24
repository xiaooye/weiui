"use client";
import { packageName } from "@weiui/core/distribution";
import { ArrowRight, Check, ChevronRight, Copy } from "@weiui/icons/react";
import { Button, Heading } from "@weiui/react";
import NextLink from "next/link";
import { useState } from "react";
import { useLocale, useLocalizedHref } from "../../i18n/client";
import { homeMessages } from "../../i18n/home";
import { siteConfig } from "../../lib/site-config";
import { LayerStack } from "./LayerStack";

const command = `pnpm add ${packageName}`;

export function Hero() {
  const localized = useLocalizedHref();
  const t = homeMessages(useLocale()).hero;
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const range = document.createRange();
      const target = document.getElementById("wei-command");
      if (target) {
        range.selectNodeContents(target);
        window.getSelection()?.removeAllRanges();
        window.getSelection()?.addRange(range);
      }
    }
  };
  return (
    <section className="wei-hero">
      <div className="wei-wrap wei-hero__inner">
        <div className="wei-hero__intro">
          <NextLink href={localized("/docs/changelog")} className="wei-release">
            <span />
            WeiUI v{siteConfig.publishedVersion} · {t.badge}
            <ChevronRight size={14} aria-hidden="true" />
          </NextLink>
          <Heading level={1} className="wei-hero__title">
            {t.title}
            <br />
            <span>{t.accent}</span>
          </Heading>
          <p>{t.sub}</p>
          <div className="wei-hero__actions">
            <Button size="lg" asChild>
              <NextLink href={localized("/docs/getting-started")}>
                {t.getStarted}
                <ArrowRight size={18} aria-hidden="true" />
              </NextLink>
            </Button>
            <Button size="lg" asChild variant="outline">
              <NextLink href={localized("/docs/components")}>{t.components}</NextLink>
            </Button>
          </div>
          <button
            className="wei-command"
            type="button"
            onClick={copy}
            aria-label={`${copied ? t.copied : t.copy} · ${command}`}
          >
            <span aria-hidden="true">$</span> <code id="wei-command">{command}</code>
            {copied ? (
              <Check size={16} aria-hidden="true" />
            ) : (
              <Copy size={16} aria-hidden="true" />
            )}
          </button>
        </div>
        <LayerStack />
      </div>
    </section>
  );
}
