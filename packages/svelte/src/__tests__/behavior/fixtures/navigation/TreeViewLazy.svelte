<script lang="ts">
import { TreeView } from "../../../../index.ts";
import { ARCHIVE } from "./files.ts";

const load = async () => [
  { id: "2019", label: "2019" },
  { id: "2020", label: "2020" },
];
</script>

<TreeView label="Files" nodes={ARCHIVE} loadChildren={load} />
