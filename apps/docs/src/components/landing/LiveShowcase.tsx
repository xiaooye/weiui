"use client";

import {
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  Chip,
  Container,
  Field,
  Heading,
  Input,
  Label,
  Stack,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Text,
} from "@weiui/react";
import { useState } from "react";
import { useMessages } from "../../i18n/client";
import type { Messages } from "../../i18n/index";

type ShowcaseText = Messages["home"]["showcase"];
type DemoId = "buttons" | "form" | "card" | "chips";

export function LiveShowcase() {
  const [active, setActive] = useState<DemoId>("buttons");
  const t = useMessages().home.showcase;
  const DEMOS: Array<{ id: DemoId; label: string }> = [
    { id: "buttons", label: t.tabButtons },
    { id: "form", label: t.tabForm },
    { id: "card", label: t.tabCard },
    { id: "chips", label: t.tabChips },
  ];

  return (
    <Container maxWidth="72rem" className="wui-home-section wui-home-showcase">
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
        <Tabs
          value={active}
          onValueChange={(v) => setActive(v as DemoId)}
          className="wui-home-showcase"
        >
          <TabsList aria-label={t.tabsLabel}>
            {DEMOS.map((d) => (
              <TabsTrigger key={d.id} value={d.id}>
                {d.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="buttons" className="wui-home-showcase__stage">
            <ButtonDemo t={t} />
          </TabsContent>
          <TabsContent value="form" className="wui-home-showcase__stage">
            <FormDemo t={t} />
          </TabsContent>
          <TabsContent value="card" className="wui-home-showcase__stage">
            <CardDemo t={t} />
          </TabsContent>
          <TabsContent value="chips" className="wui-home-showcase__stage">
            <ChipDemo t={t} />
          </TabsContent>
        </Tabs>
      </Stack>
    </Container>
  );
}

function ButtonDemo({ t }: { t: ShowcaseText }) {
  return (
    <Stack direction="row" gap={3} wrap="wrap" className="wui-home-showcase__row">
      <Button variant="solid">Solid</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="soft">Soft</Button>
      <Button variant="solid" color="destructive">
        {t.delete}
      </Button>
      <Button variant="solid" loading>
        {t.loading}
      </Button>
    </Stack>
  );
}

function FormDemo({ t }: { t: ShowcaseText }) {
  return (
    <Stack direction="column" gap={3} className="wui-home-showcase__form">
      <Field>
        <Label htmlFor="wui-demo-email">{t.email}</Label>
        <Input id="wui-demo-email" type="email" placeholder="ada@example.com" />
      </Field>
      <Field>
        <Label htmlFor="wui-demo-pass">{t.password}</Label>
        <Input
          id="wui-demo-pass"
          type="password"
          placeholder={"\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022"}
        />
      </Field>
      <Button variant="solid" type="button">
        {t.signIn}
      </Button>
    </Stack>
  );
}

function CardDemo({ t }: { t: ShowcaseText }) {
  return (
    <Card className="wui-home-showcase__card">
      <CardHeader>
        <Stack direction="row" gap={3}>
          <Avatar>
            <AvatarFallback>WU</AvatarFallback>
          </Avatar>
          <Stack direction="column" gap={0}>
            <Text as="span" weight="semibold">
              {t.cardTitle}
            </Text>
            <Text as="span" size="xs" color="muted">
              {t.cardMeta}
            </Text>
          </Stack>
        </Stack>
      </CardHeader>
      <CardContent>
        <Text size="sm">{t.cardBody}</Text>
      </CardContent>
      <CardFooter>
        <Button variant="soft" size="sm">
          {t.view}
        </Button>
        <Button variant="ghost" size="sm">
          {t.dismiss}
        </Button>
      </CardFooter>
    </Card>
  );
}

function ChipDemo({ t }: { t: ShowcaseText }) {
  return (
    <Stack direction="row" gap={3} wrap="wrap" className="wui-home-showcase__row">
      <Chip>{t.chipDefault}</Chip>
      <Chip color="primary">{t.chipPrimary}</Chip>
      <Chip color="success">{t.chipShipped}</Chip>
      <Chip color="destructive">{t.chipBreaking}</Chip>
      <Badge variant="solid">{t.badgeNew}</Badge>
      <Badge variant="soft">{t.badgeBeta}</Badge>
      <Badge variant="outline">v0</Badge>
      <Badge variant="solid" color="success">
        AA
      </Badge>
    </Stack>
  );
}
