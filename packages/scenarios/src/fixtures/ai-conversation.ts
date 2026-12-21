/**
 * Group A's fixtures (docs/design/ai-components.md §12.2), spread into `fixtureContracts`:
 * each fixture its scenarios mount, by name, and exactly what it must render. Names start with
 * `ai-`, so no group's can clash with another's.
 */
const conversation = (mode: string) =>
  `A MessageList with the default name, whose announce mode is ${mode}, and nothing above it (it renders the announcer). Two messages, rendered from history: a user's "What is WeiUI?" and the assistant's "A design system.", each an article named by its author ("You", "Assistant"), its text through StreamingText; every assistant message has a MessageActions group holding a button "Copy message", and a MessageStatus. After the list, buttons: "Send" (adds a user's message "Hello"), "Start response" (adds an assistant message, status "streaming", empty text), "Stream" (appends "First sentence. Second sen" to the streaming message), "Finish" (appends "tence." and sets it "complete"), "Stop" (sets it "stopped"), "Fail" (sets it "error" with the error "Network lost").`;

export const aiConversationFixtureContracts = {
  "ai-message-list":
    'A button "Before"; then a MessageList, in a parent that has a height of 10rem (a chat layout: the parent is a flex column, the list fills it and scrolls inside it; four messages are taller than that), with the default name (nothing above it: it renders the announcer), more history to load, and four messages, each an article named by its author with its text (no controls inside): "You" "How do I sort a list?", "Assistant" "Use sorted().", "You" "And in place?", "Assistant" "Call list.sort().". Each Message is given its index. Asked to load history, the list is set loading and, 1000 ms later, two earlier messages ("You" "Hello", "Assistant" "Hi! How can I help?") are put before the others, loading ends and there is no more history. After the list, a textarea named "Prompt", then a button "Add reply" (appends an assistant message "Another reply").',
  "ai-conversation": conversation('"status" (the default)'),
  "ai-conversation-sentences": conversation('"sentences"'),
  "ai-conversation-complete": conversation('"complete"'),
  "ai-streaming-text":
    'Inside an AiProvider, eight StreamingTexts, one after another. Streaming: "Run this:\\n\\n```py\\nprint(\'hi\')" and "Read [the guide](https://exa". Complete: "Do not [click me](javascript:alert(1))", "Read [the docs](https://example.com/docs).", "<b>bold</b> and <script>alert(1)</script>", "![A chart](https://example.com/chart.png)", "# Title\\n\\nBody", and, with `markdown` false (a user\'s text), "**not bold**\\n# not a heading".',
  "ai-code-block":
    'Inside an AiProvider, a CodeBlock of language "typescript" whose code is `const greeting = "hello";` and a second line far wider than its box at any window width (`console.log("` and 600 "x" and `");`, about 5000 px of monospace text), copying to a clipboard that accepts. In a test DOM, which lays nothing out, the fixture gives the code element the widths a browser would (900 px of content in a 400 px box).',
} as const satisfies Record<string, string>;

export type AiConversationFixtureName = keyof typeof aiConversationFixtureContracts;
