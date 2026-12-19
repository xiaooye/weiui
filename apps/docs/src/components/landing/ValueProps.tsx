"use client";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  Container,
  Grid,
  Heading,
  Stack,
  Text,
} from "@weiui/react";
import { useMessages } from "../../i18n/client";

interface Prop {
  title: string;
  body: string;
  glyph: string;
}

export function ValueProps() {
  const t = useMessages().home.values;
  const PROPS: Prop[] = [
    { title: t.layersTitle, glyph: "\u25CE", body: t.layersBody },
    { title: t.aaaTitle, glyph: "\u2713", body: t.aaaBody },
    { title: t.tokensTitle, glyph: "\u25D0", body: t.tokensBody },
    { title: t.designerTitle, glyph: "\u270E", body: t.designerBody },
    { title: t.zeroJsTitle, glyph: "\u2205", body: t.zeroJsBody },
    { title: t.ownershipTitle, glyph: "\u2398", body: t.ownershipBody },
  ];
  return (
    <Container maxWidth="72rem" className="wui-home-section wui-home-values">
      <Stack direction="column" gap={8}>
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
        <Grid templateColumns="repeat(auto-fit, minmax(260px, 1fr))" gap={4}>
          {PROPS.map((p) => (
            <Card key={p.title} variant="outlined" className="wui-home-values__card">
              <CardHeader>
                <Text as="span" size="xl" className="wui-home-values__glyph" aria-hidden="true">
                  {p.glyph}
                </Text>
                <Heading level={3} className="wui-home-values__title">
                  {p.title}
                </Heading>
              </CardHeader>
              <CardContent>
                <Text size="sm" color="muted" className="wui-home-values__body">
                  {p.body}
                </Text>
              </CardContent>
            </Card>
          ))}
        </Grid>
      </Stack>
    </Container>
  );
}
