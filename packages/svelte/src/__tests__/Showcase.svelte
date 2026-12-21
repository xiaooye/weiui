<!--
  The components no behavior fixture renders: the visual ones and the parts of a few others, each
  as a consumer writes it, given what changes their markup (a size, a variant, a slot).
-->
<script lang="ts">
import {
  AspectRatio,
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarImage,
  Badge,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  Code,
  CommandPalette,
  Container,
  Divider,
  EmptyState,
  Grid,
  Heading,
  Kbd,
  Label,
  ProgressBar,
  SearchInput,
  Skeleton,
  Spacer,
  Spinner,
  Stack,
  Text,
  Timeline,
  TimelineItem,
  Toast,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  VisuallyHidden,
} from "../index.ts";
</script>

<AspectRatio ratio={16 / 9}><img alt="Sunset" src="/sunset.jpg" /></AspectRatio>
<Avatar name="Ada Lovelace" size="lg">
  <AvatarImage />
  <AvatarFallback>AL</AvatarFallback>
</Avatar>
<AvatarGroup max={2}>
  <Avatar name="Ada Lovelace" />
  <Avatar name="Alan Turing" />
  <Avatar name="Grace Hopper" />
</AvatarGroup>
<Badge variant="soft" size="sm">New</Badge>
<Card variant="outlined">
  <CardHeader>Plan</CardHeader>
  <CardContent>Pro</CardContent>
  <CardFooter>Monthly</CardFooter>
</Card>
<Code inline>npm install</Code>
<CommandPalette label="Commands" open inline items={[{ id: "new", label: "New file" }]} />
<Container maxWidth="lg">Page</Container>
<Divider orientation="vertical" />
<EmptyState title="No results" description="Try another search." size="sm" />
<Grid columns={3} gap={2}><span>A</span><span>B</span></Grid>
<Heading level={2}>Settings</Heading>
<Kbd shortcut="mod+k" />
<Label required>Name</Label>
<ProgressBar value={40} label="Upload" showLabel />
<SearchInput aria-label="Search" />
<Skeleton variant="circle" width={40} height={40} />
<Spacer />
<Spinner color="primary" label="Loading" />
<Stack direction="row" gap={2}><span>A</span><span>B</span></Stack>
<Text size="sm" color="muted" as="span">Muted</Text>
<Timeline mode="alternate">
  <TimelineItem title="Ordered" time="09:00" color="primary">Your order is in.</TimelineItem>
  <TimelineItem title="Shipped" time="12:00" />
</Timeline>
<Toast title="Saved" description="Your changes are stored." variant="success" />
<VisuallyHidden>Only for screen readers</VisuallyHidden>
<TooltipProvider openDelay={300}>
  <Tooltip>
    <TooltipTrigger>
      {#snippet child({ props })}
        <button type="button" {...props}>Help</button>
      {/snippet}
    </TooltipTrigger>
    <TooltipContent>Opens the guide</TooltipContent>
  </Tooltip>
</TooltipProvider>
