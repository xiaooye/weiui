import { Container, Stack } from "@weiui/react";
import type { Metadata } from "next";
import { Header } from "../../../components/chrome/Header";
import { ComposerApp } from "./ComposerApp";
import { COMPOSER_DESCRIPTION, COMPOSER_TITLE, ComposerIntro } from "./ComposerIntro";

export const metadata: Metadata = {
  title: `${COMPOSER_TITLE} — WeiUI`,
  description: COMPOSER_DESCRIPTION,
};

/** The page as the server sends it: the site's header and the tool's title, in the tool's own frame. */
function ComposerShellPlaceholder() {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1}>
        <Container maxWidth="80rem" className="wui-tool-shell">
          <Stack direction="column" gap={6}>
            <ComposerIntro />
          </Stack>
        </Container>
      </main>
    </>
  );
}

export default function ComposerPage() {
  return <ComposerApp fallback={<ComposerShellPlaceholder />} />;
}
