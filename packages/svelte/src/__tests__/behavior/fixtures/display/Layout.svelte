<script lang="ts">
import {
  AspectRatio,
  Container,
  Divider,
  Grid,
  Heading,
  Spacer,
  Stack,
  Text,
} from "../../../../index.ts";
</script>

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
