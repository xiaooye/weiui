"use client";
import { Button, Heading, Stack, Text } from "@weiui/react";
import NextLink from "next/link";
import { useLocalizedHref, useMessages } from "../../i18n/client";
import { Footer } from "../landing/Footer";
import { Header } from "./Header";

/** The 404 page, in the language of the address that was asked for. */
export function NotFoundPage() {
  const messages = useMessages();
  const localized = useLocalizedHref();
  const t = messages.notFound;
  return (
    <>
      <Header />
      <main
        id="main-content"
        tabIndex={-1}
        aria-label={messages.landmarks.main}
        className="wui-not-found"
      >
        <Stack direction="column" gap={6} className="wui-not-found__stack">
          <Text
            as="span"
            aria-hidden="true"
            size="xl"
            color="muted"
            className="wui-not-found__code"
          >
            404
          </Text>
          <Stack direction="column" gap={3} className="wui-not-found__body">
            <Heading level={1} className="wui-not-found__title">
              {t.title}
            </Heading>
            <Text size="lg" color="muted">
              {t.body}
            </Text>
          </Stack>
          <Stack direction="row" gap={3} wrap="wrap" className="wui-not-found__actions">
            <Button asChild variant="solid" size="lg">
              <NextLink href={localized("/")}>{t.home}</NextLink>
            </Button>
            <Button asChild variant="outline" size="lg">
              <NextLink href={localized("/docs/getting-started")}>{t.gettingStarted}</NextLink>
            </Button>
            <Button asChild variant="ghost" size="lg">
              <NextLink href={localized("/docs/components")}>{t.components}</NextLink>
            </Button>
          </Stack>
        </Stack>
      </main>
      <Footer />
    </>
  );
}
