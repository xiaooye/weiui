"use client";
import { Badge, Card, Container, Heading, Stack, Text } from "@weiui/react";
import { useMessages } from "../../i18n/client";
import type { Messages } from "../../i18n/index";

type CompareText = Messages["home"]["compare"];

/** The words of the table in the page's language: the row names and the cells that are not yes or no. */
const rowLabels = (t: CompareText): Record<(typeof ROWS)[number], string> => ({
  "Contrast enforced at build": t.rowAaa,
  "CSS-only tier": t.rowCssOnly,
  "Headless tier": t.rowHeadless,
  "Design tokens": t.rowTokens,
  "Designer contribution path": t.rowDesigner,
  "RTL support": t.rowRtl,
  "Framework-agnostic CSS": t.rowAgnostic,
  "Copy-paste ownership": t.rowOwnership,
});
const cellLabels = (t: CompareText): Record<string, string> => ({
  "via Radix": t.viaRadix,
  limited: t.limited,
  partial: t.partial,
  "via Themes": t.viaThemes,
});

interface Lib {
  name: string;
  cells: Record<string, boolean | string>;
}

const ROWS = [
  "Contrast enforced at build",
  "CSS-only tier",
  "Headless tier",
  "Design tokens",
  "Designer contribution path",
  "RTL support",
  "Framework-agnostic CSS",
  "Copy-paste ownership",
] as const;

const LIBS: Lib[] = [
  {
    name: "WeiUI",
    cells: {
      "Contrast enforced at build": true,
      "CSS-only tier": true,
      "Headless tier": true,
      "Design tokens": true,
      "Designer contribution path": true,
      "RTL support": true,
      "Framework-agnostic CSS": true,
      "Copy-paste ownership": false,
    },
  },
  {
    name: "shadcn/ui",
    cells: {
      "Contrast enforced at build": false,
      "CSS-only tier": false,
      "Headless tier": "via Radix",
      "Design tokens": "limited",
      "Designer contribution path": false,
      "RTL support": "partial",
      "Framework-agnostic CSS": false,
      "Copy-paste ownership": true,
    },
  },
  {
    name: "HeroUI",
    cells: {
      "Contrast enforced at build": false,
      "CSS-only tier": false,
      "Headless tier": false,
      "Design tokens": true,
      "Designer contribution path": false,
      "RTL support": true,
      "Framework-agnostic CSS": false,
      "Copy-paste ownership": false,
    },
  },
  {
    name: "Headless UI",
    cells: {
      "Contrast enforced at build": false,
      "CSS-only tier": false,
      "Headless tier": true,
      "Design tokens": false,
      "Designer contribution path": false,
      "RTL support": "partial",
      "Framework-agnostic CSS": false,
      "Copy-paste ownership": false,
    },
  },
  {
    name: "Radix UI",
    cells: {
      "Contrast enforced at build": false,
      "CSS-only tier": false,
      "Headless tier": true,
      "Design tokens": "via Themes",
      "Designer contribution path": false,
      "RTL support": true,
      "Framework-agnostic CSS": false,
      "Copy-paste ownership": false,
    },
  },
];

function Cell({ value, t }: { value: boolean | string; t: CompareText }) {
  if (value === true)
    return (
      <Badge variant="soft" color="success" size="sm" role="img" aria-label={t.yes}>
        {"\u2713"}
      </Badge>
    );
  if (value === false)
    return (
      <Badge variant="outline" size="sm" role="img" aria-label={t.no}>
        {"\u2013"}
      </Badge>
    );
  return (
    <Badge variant="soft" color="warning" size="sm">
      {cellLabels(t)[value] ?? value}
    </Badge>
  );
}

export function Comparison() {
  const t = useMessages().home.compare;
  const rows = rowLabels(t);
  return (
    <Container maxWidth="72rem" className="wui-home-section wui-home-compare">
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
        <Card variant="outlined" className="wui-home-compare__wrap">
          <table className="wui-home-compare__table">
            <thead>
              <tr>
                <th scope="col">
                  <span className="wui-sr-only">{t.feature}</span>
                </th>
                {LIBS.map((lib) => (
                  <th key={lib.name} scope="col">
                    {lib.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row}>
                  <th scope="row">{rows[row]}</th>
                  {LIBS.map((lib) => (
                    <td key={lib.name}>
                      <Cell value={lib.cells[row] ?? false} t={t} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </Stack>
    </Container>
  );
}
