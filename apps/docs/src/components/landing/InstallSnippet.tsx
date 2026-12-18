"use client";
import { Badge, Card, Container, Heading, Stack, Text } from "@weiui/react";
import { useMessages } from "../../i18n/client";
import { PackageManagerTabs } from "../docs/PackageManagerTabs";

export function InstallSnippet() {
  const t = useMessages().home.install;
  return (
    <Container maxWidth="72rem" className="wui-home-section wui-home-install">
      <Stack direction="column" gap={6}>
        <Stack direction="column" gap={3} className="wui-home-section__header">
          <Badge variant="soft" size="sm" className="wui-home-section__eyebrow">
            {t.eyebrow}
          </Badge>
          <Heading level={2} className="wui-home-section__title">
            {t.title}
          </Heading>
          <Text size="lg" color="muted" className="wui-home-section__sub">
            {t.sub}
          </Text>
        </Stack>
        <Card variant="outlined" className="wui-home-install__wrap">
          <PackageManagerTabs command="@weiui/react" />
        </Card>
      </Stack>
    </Container>
  );
}
