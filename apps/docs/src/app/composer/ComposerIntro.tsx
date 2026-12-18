import { Heading, Stack, Text } from "@weiui/react";

export const COMPOSER_TITLE = "Component Composer";
export const COMPOSER_DESCRIPTION =
  "Drag components onto the canvas, edit their props, and export ready-to-ship JSX, TSX or HTML.";

/**
 * The Composer's title and what it is for. Rendered twice from this one place: in the page the
 * server sends (so a reader that runs no script still learns what the page is) and at the top of
 * the tool once it has loaded.
 */
export function ComposerIntro() {
  return (
    <Stack direction="column" gap={2} className="wui-tool-shell__header">
      <Heading level={1} className="wui-tool-shell__title">
        {COMPOSER_TITLE}
      </Heading>
      <Text size="base" color="muted" className="wui-tool-shell__sub">
        {COMPOSER_DESCRIPTION}
      </Text>
    </Stack>
  );
}
