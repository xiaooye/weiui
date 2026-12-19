/*
 * Vue's fixtures for the scenarios of the components with no behavior of their own.
 */
import type { FixtureName } from "@weiui/scenarios";
import { type Component, shallowRef } from "vue";
import { fixture } from "./shared";

export const displayFixtures: Partial<Record<FixtureName, Component>> = {
  card: fixture(`
    <Card variant="outlined">
      <CardHeader><h3>Plan</h3></CardHeader>
      <CardContent>Everything in Free, plus priority support.</CardContent>
      <CardFooter><Button>Upgrade</Button></CardFooter>
    </Card>
    <button type="button">After</button>
  `),
  "card-link": fixture(`
    <Card variant="outlined" as-child>
      <a href="#account">
        <CardHeader>Account</CardHeader>
        <CardContent>Profile, password, and sessions</CardContent>
      </a>
    </Card>
    <button type="button">After</button>
  `),
  layout: fixture(`
    <Container max-width="40rem">
      <Stack direction="column" :gap="4">
        <Heading :level="2">Dashboard</Heading>
        <Divider />
        <Grid :columns="2" :gap="2">
          <Text>Revenue</Text>
          <Text>Costs</Text>
        </Grid>
        <AspectRatio :ratio="16 / 9">Chart area</AspectRatio>
      </Stack>
      <Stack direction="row">
        <Text>Left</Text>
        <Spacer />
        <button type="button">Right</button>
      </Stack>
    </Container>
    <button type="button">After</button>
  `),
  "grid-layout": fixture(`
    <Grid :columns="3"><span>E1</span><span>E2</span><span>E3</span></Grid>
    <Grid :rows="2"><span>F1</span><span>F2</span></Grid>
    <Grid :columns="2" template-columns="1fr 3fr"><span>T1</span><span>T2</span></Grid>
    <Grid :rows="2" auto-flow="column"><span>O1</span><span>O2</span><span>O3</span></Grid>
    <Grid :columns="2" :gap="4" :row-gap="1"><span>P1</span><span>P2</span><span>P3</span></Grid>
    <Grid :columns="2" :gap="0.5"><span>Q1</span><span>Q2</span></Grid>
    <Grid :columns="2" :column-gap="1.5"><span>U1</span><span>U2</span></Grid>
    <Grid :columns="2" auto-rows="60px" justify-items="center" align-items="end">
      <span>C1</span><GridItem justify-self="start" align-self="start">C2</GridItem>
    </Grid>
    <Grid
      template-columns="50px 50px"
      template-rows="20px"
      justify-content="end"
      align-content="center"
    ><span>D1</span><span>D2</span></Grid>
    <Grid :columns="3" auto-rows="30px">
      <GridItem :column-span="2">S1</GridItem><span>S2</span><GridItem :row-span="2">S3</GridItem>
      <GridItem column="1 / -1">L1</GridItem><GridItem column="2" :column-span="2">M1</GridItem>
    </Grid>
    <Grid :columns="2" template-areas='"head head" "side main"'>
      <GridItem area="main">N1</GridItem><GridItem area="head">N2</GridItem>
    </Grid>
    <div>Before <Grid inline><span>I1</span></Grid> after</div>
  `),
  "stack-layout": fixture(`
    <Stack direction="row" justify-content="space-between">
      <span>J1</span><span>J2</span><span>J3</span>
    </Stack>
    <Stack direction="row-reverse"><span>R1</span><span>R2</span></Stack>
    <Stack direction="row" wrap="wrap" :gap="4" :row-gap="1">
      <span>W1</span><span>W2</span><span>W3</span>
    </Stack>
    <Stack direction="row" :gap="0.5"><span>H1</span><span>H2</span></Stack>
    <Stack direction="row" :column-gap="1.5"><span>V1</span><span>V2</span></Stack>
    <Stack direction="row" align-items="center">
      <span>C1</span><span>C2</span><StackItem align-self="end">C3</StackItem>
    </Stack>
    <Stack direction="row" wrap="wrap" align-content="end"><span>A1</span><span>A2</span></Stack>
    <Stack direction="row">
      <StackItem :grow="1">G1</StackItem><StackItem :basis="24">B1</StackItem>
    </Stack>
    <Stack direction="row">
      <StackItem :basis="24" :shrink="0">K1</StackItem><StackItem :basis="24">K2</StackItem>
    </Stack>
    <div>Before <Stack direction="row" inline><span>I1</span></Stack> after</div>
  `),
  "code-forms": fixture(
    `
    <p>Run <Code>npm install</Code> first.</p>
    <Code :inline="false">{{ lines }}</Code>
    <button type="button">After</button>
  `,
    () => ({ lines: "pnpm add @weiui/core\npnpm build" }),
  ),
  "kbd-shortcut": fixture(`<Kbd shortcut="mod+s">Save</Kbd>`),
  typography: fixture(`
    <Heading :level="1">Release notes</Heading>
    <Text size="sm" color="muted">Version 2.0 is out.</Text>
    <Badge variant="soft">New</Badge>
    <Code>npm install</Code>
    <Kbd>Esc</Kbd>
    <Label required for="email">Email</Label>
    <input id="email" type="email" />
    <Link href="#docs">Docs <VisuallyHidden>(opens the documentation)</VisuallyHidden></Link>
  `),
  status: fixture(`
    <Spinner />
    <Spinner label="Saving" />
    <ProgressBar :value="40" label="Upload" />
    <ProgressBar indeterminate label="Sync" />
    <Skeleton variant="text" :count="3" />
    <Skeleton :visible="false">Loaded</Skeleton>
    <EmptyState title="No results" description="Try another search.">
      <template #action><button type="button">Clear filters</button></template>
    </EmptyState>
  `),
  timeline: fixture(`
    <Timeline>
      <TimelineItem title="Ordered" time="9:00" />
      <TimelineItem title="Shipped" description="Left the warehouse." />
      <TimelineItem title="Delivered" />
    </Timeline>
  `),
  "search-input": fixture(`
    <SearchInput aria-label="Search products" />
    <button type="button">After</button>
  `),
  portal: fixture(
    `
    <section aria-label="Origin">
      <Portal><p>In body</p></Portal>
      <Portal v-if="target" :container="target"><p>In target</p></Portal>
      <Portal disabled><p>In place</p></Portal>
    </section>
    <section aria-label="Target" id="portal-target" ref="target"></section>
  `,
    () => ({ target: shallowRef<HTMLElement | null>(null) }),
  ),
};
