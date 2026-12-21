<script lang="ts">
import { Grid, GridItem } from "../../../../index.ts";
</script>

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
  <GridItem justifySelf="start" alignSelf="start">C2</GridItem>
</Grid>
<Grid templateColumns="50px 50px" templateRows="20px" justifyContent="end" alignContent="center">
  <span>D1</span>
  <span>D2</span>
</Grid>
<Grid columns={3} autoRows="30px">
  <GridItem columnSpan={2}>S1</GridItem>
  <span>S2</span>
  <GridItem rowSpan={2}>S3</GridItem>
  <GridItem column="1 / -1">L1</GridItem>
  <GridItem column="2" columnSpan={2}>M1</GridItem>
</Grid>
<Grid columns={2} templateAreas={'"head head" "side main"'}>
  <GridItem area="main">N1</GridItem>
  <GridItem area="head">N2</GridItem>
</Grid>
<div>Before <Grid inline><span>I1</span></Grid> after</div>
