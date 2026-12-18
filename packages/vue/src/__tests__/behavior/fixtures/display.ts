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
