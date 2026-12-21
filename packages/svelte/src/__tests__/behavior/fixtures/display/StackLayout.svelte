<script lang="ts">
import { Stack, StackItem } from "../../../../index.ts";
</script>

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
  <StackItem basis={24} shrink={0}>K1</StackItem>
  <StackItem basis={24}>K2</StackItem>
</Stack>
<div>Before <Stack direction="row" inline><span>I1</span></Stack> after</div>
