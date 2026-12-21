<script lang="ts">
import { InputOTP } from "../../../../index.ts";
import FormHarness from "../FormHarness.svelte";
</script>

<FormHarness>
  <InputOTP aria-label="Verification code" name="code" length={6} pattern="numeric" />
</FormHarness>
