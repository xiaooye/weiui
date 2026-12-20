"use client";
import { Badge, Button, Container, Divider, Grid, Heading, Stack, Text } from "@weiui/react";
import NextLink from "next/link";
import { useLocalizedHref, useMessages } from "../../i18n/client";
import { siteConfig } from "../../lib/site-config";

export function Hero({ componentCount }: { componentCount: number }) {
  const messages = useMessages();
  const localized = useLocalizedHref();
  const t = messages.home.hero;
  const METRICS: Array<{ value: string; label: string }> = [
    { value: String(componentCount), label: t.metricComponents },
    { value: "7:1", label: t.metricContrast },
    { value: "3", label: t.metricLayers },
    { value: "0", label: t.metricJs },
  ];
  return (
    <section className="wui-landing-hero">
      <div className="wui-hero-ambient" aria-hidden="true" />
      <Container maxWidth="72rem" className="wui-landing-hero__inner">
        <Stack direction="column" gap={6} className="wui-landing-hero__content">
          <Badge variant="soft" size="sm" className="wui-landing-hero__badge">
            v{siteConfig.version} {"\u00B7"} {t.badge}
          </Badge>
          <Heading level={1} className="wui-landing-hero__title">
            {t.title}
          </Heading>
          <Text size="lg" color="muted" className="wui-landing-hero__sub">
            {t.sub}
          </Text>
          <Stack direction="row" gap={3} wrap="wrap" className="wui-landing-hero__cta">
            <Button asChild variant="solid" size="lg">
              <NextLink href={localized("/docs/getting-started")}>{t.getStarted}</NextLink>
            </Button>
            <Button asChild variant="outline" size="lg">
              <NextLink href={localized("/docs/components")}>{t.components}</NextLink>
            </Button>
            <Button asChild variant="ghost" size="lg">
              <a href={siteConfig.githubUrl} target="_blank" rel="noreferrer">
                {messages.header.github}
              </a>
            </Button>
          </Stack>
          <Divider className="wui-landing-hero__metrics-divider" />
          <Grid columns={4} gap={6} className="wui-landing-hero__metrics">
            {METRICS.map((m) => (
              <Stack key={m.label} direction="column" gap={1} className="wui-landing-hero__metric">
                <Text
                  as="span"
                  size="xl"
                  weight="semibold"
                  className="wui-landing-hero__metric-value"
                >
                  {m.value}
                </Text>
                <Text as="span" size="xs" color="muted" className="wui-landing-hero__metric-label">
                  {m.label}
                </Text>
              </Stack>
            ))}
          </Grid>
        </Stack>
      </Container>
    </section>
  );
}
