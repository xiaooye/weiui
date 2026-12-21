/**
 * Group C's fixtures (docs/design/ai-components.md §12.2), spread into `fixtureContracts`:
 * each fixture its scenarios mount, by name, and exactly what it must render. Names start with
 * `ai-`, so no group's can clash with another's. Every one sits inside the runtime's AI provider,
 * whose announcer regions `announcements()` reads.
 */
export const aiActivityFixtureContracts = {
  "ai-tool-call":
    'A tool call of the tool "get_weather" titled "Get weather", status succeeded, collapsed, input `{"city":"Paris"}`, output the string `<b>21°C</b> sunny` (to be shown as text). After it, a button "Fail tool" that turns the call failed with the error "Service unavailable".',
  "ai-tool-call-approval":
    'A collapsed tool call titled "Delete files", status awaiting-approval, input `{"count":3}`, whose approval slot holds an inline confirmation titled "Delete 3 files?" (owner keeps it pending).',
  "ai-tool-call-long":
    'A tool call titled "Read log", status succeeded, open by default, `maxChars` 100, output a string of 500 "x" characters.',
  "ai-reasoning":
    'A reasoning disclosure, streaming, collapsed, whose content is the text "Considering the options." After it, a button "Finish thinking" that ends the stream with a duration of 12 000 ms and adds the text "Settled on one."',
  "ai-citations":
    'A paragraph "Paris is the capital of France" with citation markers for sources "s1", "s2" and "gone", numbered 1, 2 and 3; then the source list. Sources: "s1" titled "Paris — Wikipedia" at https://en.wikipedia.org/wiki/Paris with the snippet "Paris is the capital of France."; "s2" titled "France facts" at https://example.com/france. The message has no source "gone".',
  "ai-confirmation":
    'A button "Ask" that shows an inline confirmation titled "Send the email", described "To the whole team.", with Edit, and details holding a checkbox "Always allow". The owner answers a choice 1000 ms after it is made, with the status it asked for.',
  "ai-confirmation-focus": "As `ai-confirmation`, with `focusOnAppear`.",
  "ai-confirmation-destructive":
    'As `ai-confirmation`, but titled "Delete 3 files", described "From the project folder.", destructive, with `focusOnAppear` and `initialFocus` "approve" (which a destructive confirmation ignores).',
  "ai-confirmation-streaming":
    'As `ai-confirmation`, shown at once (no "Ask"), its arguments still streaming; a button "Finish arguments" ends the stream.',
  "ai-confirmation-dialog": 'As `ai-confirmation`, with `presentation` "dialog".',
  "ai-task-list":
    'A task list (heading "Plan") of: "Read the files" (done); "Write the fix" (in progress) with subtasks "Parser" (done) and "Tests" (not started); "Open a pull request" (not started). After it, a button "Fail tests" that turns "Tests" failed, and a button "Finish plan" that turns every task done.',
  "ai-usage-meter":
    'A usage meter labelled "Context used", 150 000 of 200 000 used. After it, a button "Use more" that sets the use to 170 000.',
  "ai-message-feedback":
    'Feedback buttons on a response with the reasons "Not accurate" and "Too long" and a comment field. After them, a button "After".',
  "ai-source-card":
    'Two source cards: "WeiUI guide", a web page at https://docs.example.com/guide; "Release plan", an artifact with no URL, opened by a handler that sets a status (role "status") to "Opened: Release plan".',
  "ai-response-error":
    'An article named "Assistant message" (focusable with tabindex -1) holding a response error with the message "The model is overloaded." and the details "HTTP 529: overloaded_error". Retry sets it retrying; 1000 ms later the error is gone and the article holds the text "Recovered answer."',
  "ai-working-status":
    'A working status labelled "Reading files", with elapsed seconds shown. After it, a button "Next step" that changes the label to "Running tests".',
} as const satisfies Record<string, string>;

export type AiActivityFixtureName = keyof typeof aiActivityFixtureContracts;
