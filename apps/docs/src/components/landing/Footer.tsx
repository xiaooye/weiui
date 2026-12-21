"use client";
import { Container, Divider, Heading, Link, Stack, Text } from "@weiui/react";
import NextLink from "next/link";
import { useLocalizedHref, useMessages } from "../../i18n/client";
import { siteConfig } from "../../lib/site-config";
import { Mark } from "./Mark";

interface FooterLink {
  href: string;
  label: string;
  external?: boolean;
}

function LinkColumn({ title, links, id }: { title: string; links: FooterLink[]; id: string }) {
  const localized = useLocalizedHref();
  return (
    <Stack direction="column" gap={3} aria-labelledby={id}>
      <Heading level={3} id={id} className="wui-home-footer__col-title">
        {title}
      </Heading>
      <Stack direction="column" gap={2}>
        {links.map((link) =>
          link.external ? (
            <Link key={link.href} href={link.href} underline="hover" showExternalIcon={false}>
              {link.label}
            </Link>
          ) : (
            <Link key={link.href} asChild underline="hover">
              <NextLink href={localized(link.href)}>{link.label}</NextLink>
            </Link>
          ),
        )}
      </Stack>
    </Stack>
  );
}

export function Footer() {
  const messages = useMessages();
  const t = messages.home.footer;
  const DOCS_LINKS: FooterLink[] = [
    { href: "/docs/getting-started", label: t.installation },
    { href: "/docs/components", label: t.components },
    { href: "/docs/typography", label: t.typography },
    { href: "/docs/colors", label: t.colors },
  ];
  const TOOL_LINKS: FooterLink[] = [
    { href: "/playground", label: t.playground },
    { href: "/composer", label: t.composer },
    { href: "/themes", label: t.themeBuilder },
  ];
  const PROJECT_LINKS: FooterLink[] = [
    { href: siteConfig.githubUrl, label: t.github, external: true },
    { href: "/docs/verification#who-publishes-weiui-under-wx-dev", label: t.publisher },
    { href: "/docs/changelog", label: t.changelog },
    { href: "/docs/migration", label: t.migration },
  ];
  return (
    <footer className="wui-home-footer">
      <Container maxWidth="72rem" className="wui-home-footer__inner">
        <Stack direction="column" gap={8}>
          <Stack direction="row" gap={8} wrap="wrap" className="wui-home-footer__cols">
            <Stack direction="column" gap={3} className="wui-home-footer__brand">
              <Stack direction="row" gap={2}>
                <Text as="span" size="xl" color="primary" aria-hidden="true">
                  <Mark />
                </Text>
                <Text as="span" size="lg" weight="semibold">
                  {siteConfig.name}
                </Text>
                <Text as="span" size="sm" color="muted">
                  v{siteConfig.publishedVersion}
                </Text>
              </Stack>
              <Text size="sm" color="muted">
                {messages.site.description}
              </Text>
            </Stack>
            <LinkColumn title={t.docs} links={DOCS_LINKS} id="wui-footer-docs-heading" />
            <LinkColumn title={t.tools} links={TOOL_LINKS} id="wui-footer-tools-heading" />
            <LinkColumn title={t.project} links={PROJECT_LINKS} id="wui-footer-project-heading" />
          </Stack>
          <Divider />
          <Stack direction="row" gap={4} wrap="wrap" className="wui-home-footer__bottom">
            <Text size="sm" color="muted">
              {t.copyright}
            </Text>
            <Text size="sm" color="muted">
              {t.madeWith}
            </Text>
          </Stack>
        </Stack>
      </Container>
    </footer>
  );
}
