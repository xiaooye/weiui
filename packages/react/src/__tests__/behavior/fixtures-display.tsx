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
import { GridItem } from "../../components/GridItem";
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
import { StackItem } from "../../components/StackItem";
import { Text } from "../../components/Text";
import { Timeline, TimelineItem } from "../../components/Timeline";
import { VisuallyHidden } from "../../components/VisuallyHidden";

function CardLinkFixture() {
  return (
    <>
      <Card variant="outlined" asChild>
        <a href="#account">
          <CardHeader>Account</CardHeader>
          <CardContent>Profile, password, and sessions</CardContent>
        </a>
      </Card>
      <Button>After</Button>
    </>
  );
}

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

function GridLayoutFixture() {
  return (
    <>
      <Grid columns={3}>
        <span>E1</span>
        <span>E2</span>
        <span>E3</span>
      </Grid>
      <Grid rows={2}>
        <span>F1</span>
        <span>F2</span>
      </Grid>
      <Grid columns={2} templateColumns="1fr 3fr">
        <span>T1</span>
        <span>T2</span>
      </Grid>
      <Grid rows={2} autoFlow="column">
        <span>O1</span>
        <span>O2</span>
        <span>O3</span>
      </Grid>
      <Grid columns={2} gap={4} rowGap={1}>
        <span>P1</span>
        <span>P2</span>
        <span>P3</span>
      </Grid>
      <Grid columns={2} gap={0.5}>
        <span>Q1</span>
        <span>Q2</span>
      </Grid>
      <Grid columns={2} columnGap={1.5}>
        <span>U1</span>
        <span>U2</span>
      </Grid>
      <Grid columns={2} autoRows="60px" justifyItems="center" alignItems="end">
        <span>C1</span>
        <GridItem justifySelf="start" alignSelf="start">
          C2
        </GridItem>
      </Grid>
      <Grid
        templateColumns="50px 50px"
        templateRows="20px"
        justifyContent="end"
        alignContent="center"
      >
        <span>D1</span>
        <span>D2</span>
      </Grid>
      <Grid columns={3} autoRows="30px">
        <GridItem columnSpan={2}>S1</GridItem>
        <span>S2</span>
        <GridItem rowSpan={2}>S3</GridItem>
        <GridItem column="1 / -1">L1</GridItem>
        <GridItem column="2" columnSpan={2}>
          M1
        </GridItem>
      </Grid>
      <Grid columns={2} templateAreas={'"head head" "side main"'}>
        <GridItem area="main">N1</GridItem>
        <GridItem area="head">N2</GridItem>
      </Grid>
      <div>
        Before{" "}
        <Grid inline>
          <span>I1</span>
        </Grid>{" "}
        after
      </div>
    </>
  );
}

function StackLayoutFixture() {
  return (
    <>
      <Stack direction="row" justifyContent="space-between">
        <span>J1</span>
        <span>J2</span>
        <span>J3</span>
      </Stack>
      <Stack direction="row-reverse">
        <span>R1</span>
        <span>R2</span>
      </Stack>
      <Stack direction="row" wrap="wrap" gap={4} rowGap={1}>
        <span>W1</span>
        <span>W2</span>
        <span>W3</span>
      </Stack>
      <Stack direction="row" gap={0.5}>
        <span>H1</span>
        <span>H2</span>
      </Stack>
      <Stack direction="row" columnGap={1.5}>
        <span>V1</span>
        <span>V2</span>
      </Stack>
      <Stack direction="row" alignItems="center">
        <span>C1</span>
        <span>C2</span>
        <StackItem alignSelf="end">C3</StackItem>
      </Stack>
      <Stack direction="row" wrap="wrap" alignContent="end">
        <span>A1</span>
        <span>A2</span>
      </Stack>
      <Stack direction="row">
        <StackItem grow={1}>G1</StackItem>
        <StackItem basis={24}>B1</StackItem>
      </Stack>
      <Stack direction="row">
        <StackItem basis={24} shrink={0}>
          K1
        </StackItem>
        <StackItem basis={24}>K2</StackItem>
      </Stack>
      <div>
        Before{" "}
        <Stack direction="row" inline>
          <span>I1</span>
        </Stack>{" "}
        after
      </div>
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
  "card-link": CardLinkFixture,
  layout: LayoutFixture,
  "stack-layout": StackLayoutFixture,
  "grid-layout": GridLayoutFixture,
  "code-forms": CodeFormsFixture,
  typography: TypographyFixture,
  "kbd-shortcut": () => <Kbd shortcut="mod+s">Save</Kbd>,
  status: StatusFixture,
  timeline: TimelineFixture,
  "search-input": SearchInputFixture,
  portal: PortalFixture,
};
