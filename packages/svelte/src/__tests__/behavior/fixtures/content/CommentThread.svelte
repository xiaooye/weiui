<script lang="ts">
import { CommentThread, ScrollArea } from "../../../../index.ts";

const COMMENTS = [
  {
    id: "1",
    author: "Mara",
    text: "It froze in one night.",
    replies: [{ id: "2", author: "Jon", text: "As it did in 1963." }],
  },
  { id: "3", author: "Ines", text: "Is the ferry running?" },
];
</script>

<ScrollArea label="Comments" maxHeight="20rem"><CommentThread comments={COMMENTS} /></ScrollArea>
