import { Container, Heading, Stack, Text } from "@weiui/react";
import { Header } from "../../../components/chrome/Header";
import { composerMessages } from "../../../i18n/composer";

export const { title: COMPOSER_TITLE, description: COMPOSER_DESCRIPTION } = composerMessages("en");

interface IntroProps {
  zh?: boolean;
  /** The playground: the Composer's single-component entry, with its own title. */
  playground?: boolean;
}

export function ComposerShellPlaceholder({ zh = false, playground = false }: IntroProps) {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1}>
        <Container maxWidth="88rem" className="wui-tool-shell">
          <ComposerIntro zh={zh} playground={playground} />
        </Container>
      </main>
    </>
  );
}

/**
 * The Composer's title and what it is for (the playground's, on `/playground`). Rendered twice from
 * this one place: in the page the server sends (so a reader that runs no script still learns what
 * the page is) and at the top of the tool once it has loaded.
 */
export function ComposerIntro({ zh = false, playground = false }: IntroProps) {
  const composer = composerMessages(zh ? "zh" : "en");
  const t = playground ? composer.playground : composer;
  return (
    <Stack direction="column" gap={2} className="wui-tool-shell__header">
      <Heading level={1} className="wui-tool-shell__title">
        {t.title}
      </Heading>
      <Text size="base" color="muted" className="wui-tool-shell__sub">
        {t.description}
      </Text>
    </Stack>
  );
}
