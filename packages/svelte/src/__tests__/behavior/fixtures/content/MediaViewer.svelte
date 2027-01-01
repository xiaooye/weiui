<script lang="ts">
import { MediaViewer } from "../../../../index.ts";

/** A picture of one pixel, so that a test asks the network for none. */
const PIC = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
const PICTURES = [
  { id: "1", src: PIC, alt: "The harbour at dawn", ratio: 1.5 },
  { id: "2", src: PIC, alt: "Boats in the ice", ratio: 0.8 },
];
</script>

<MediaViewer items={PICTURES} />
