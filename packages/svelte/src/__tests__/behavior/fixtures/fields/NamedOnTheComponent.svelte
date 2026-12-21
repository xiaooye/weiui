<script lang="ts">
import { Button, Checkbox, Input, SearchInput, Switch, Textarea } from "../../../../index.ts";
</script>

<Input aria-label="Email" />
<span id="named-city">Home city</span>
<span id="named-hint">As on your passport.</span>
<Input aria-labelledby="named-city" aria-describedby="named-hint" />
<Textarea aria-label="Bio" />
<SearchInput aria-label="Find" />
<Checkbox label="Newsletter" aria-label="Subscribe to the newsletter" />
<Switch label="Wi-Fi" aria-label="Wi-Fi on this device" />
<Button aria-label="Close" />
