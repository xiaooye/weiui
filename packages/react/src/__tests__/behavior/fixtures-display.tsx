/*
 * React's fixtures for the display group's scenarios: the components with no behavior of their own.
 */
import type { DisplayFixtureName } from "@weiui/scenarios";
import { type ComponentType, useState } from "react";
import { AspectRatio } from "../../components/AspectRatio";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card, CardContent, CardFooter, CardHeader } from "../../components/Card";
import { Code } from "../../components/Code";
import { Container } from "../../components/Container";
import { Divider } from "../../components/Divider";
import { EmptyState } from "../../components/EmptyState";
import { Grid } from "../../components/Grid";
import { Heading } from "../../components/Heading";
import { Kbd } from "../../components/Kbd";
import { Label } from "../../components/Label";
import { Link } from "../../components/Link";
import { Portal } from "../../components/Portal";
import { ProgressBar } from "../../components/ProgressBar";
import { SearchInput } from "../../components/SearchInput";
import { Skeleton } from "../../components/Skeleton";
import { Spacer } from "../../components/Spacer";
import { Spinner } from "../../components/Spinner";
import { Stack } from "../../components/Stack";
import { Text } from "../../components/Text";
import { Timeline, TimelineItem } from "../../components/Timeline";
import { VisuallyHidden } from "../../components/VisuallyHidden";

function CardFixture() {
  return (
    <>
      <Card variant="outlined">
        <CardHeader>
          <h3>Plan</h3>
        </CardHeader>
        <CardContent>Everything in Free, plus priority support.</CardContent>
        <CardFooter>
          <Button>Upgrade</Button>
        </CardFooter>
      </Card>
      <Button>After</Button>
    </>
  );
}

function LayoutFixture() {
  return (
    <>
      <Container maxWidth="40rem">
        <Stack direction="column" gap={4}>
          <Heading level={2}>Dashboard</Heading>
          <Divider />
          <Grid columns={2} gap={2}>
            <Text>Revenue</Text>
            <Text>Costs</Text>
          </Grid>
          <AspectRatio ratio={16 / 9}>Chart area</AspectRatio>
        </Stack>
        <Stack direction="row">
          <Text>Left</Text>
          <Spacer />
          <button type="button">Right</button>
        </Stack>
      </Container>
      <button type="button">After</button>
    </>
  );
}

function CodeFormsFixture() {
  return (
    <>
      <p>
        Run <Code>npm install</Code> first.
      </p>
      <Code inline={false}>{"pnpm add @weiui/core\npnpm build"}</Code>
      <button type="button">After</button>
    </>
  );
}

function TypographyFixture() {
  return (
    <>
      <Heading level={1}>Release notes</Heading>
      <Text size="sm" color="muted">
        Version 2.0 is out.
      </Text>
      <Badge variant="soft">New</Badge>
      <Code>npm install</Code>
      <Kbd>Esc</Kbd>
      <Label required htmlFor="email">
        Email
      </Label>
      <input id="email" type="email" />
      <Link href="#docs">
        Docs <VisuallyHidden>(opens the documentation)</VisuallyHidden>
      </Link>
    </>
  );
}

function StatusFixture() {
  return (
    <>
      <Spinner />
      <Spinner label="Saving" />
      <ProgressBar value={40} label="Upload" />
      <ProgressBar indeterminate label="Sync" />
      <Skeleton variant="text" count={3} />
      <Skeleton visible={false}>Loaded</Skeleton>
      <EmptyState
        title="No results"
        description="Try another search."
        action={<button type="button">Clear filters</button>}
      />
    </>
  );
}

function TimelineFixture() {
  return (
    <Timeline>
      <TimelineItem title="Ordered" time="9:00" />
      <TimelineItem title="Shipped" description="Left the warehouse." />
      <TimelineItem title="Delivered" />
    </Timeline>
  );
}

function SearchInputFixture() {
  return (
    <>
      <SearchInput aria-label="Search products" />
      <button type="button">After</button>
    </>
  );
}

function PortalFixture() {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  return (
    <>
      <section aria-label="Origin">
        <Portal>
          <p>In body</p>
        </Portal>
        {target !== null && (
          <Portal container={target}>
            <p>In target</p>
          </Portal>
        )}
        <Portal disabled>
          <p>In place</p>
        </Portal>
      </section>
      <section aria-label="Target" id="portal-target" ref={setTarget} />
    </>
  );
}

export const displayFixtures: Record<DisplayFixtureName, ComponentType> = {
  card: CardFixture,
  layout: LayoutFixture,
  "code-forms": CodeFormsFixture,
  typography: TypographyFixture,
  "kbd-shortcut": () => <Kbd shortcut="mod+s">Save</Kbd>,
  status: StatusFixture,
  timeline: TimelineFixture,
  "search-input": SearchInputFixture,
  portal: PortalFixture,
};
