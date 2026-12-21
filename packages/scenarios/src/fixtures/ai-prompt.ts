/**
 * Group B's fixtures (docs/design/ai-components.md §12.2), spread into `fixtureContracts`:
 * each fixture its scenarios mount, by name, and exactly what it must render. Names start with
 * `ai-`, so no group's can clash with another's.
 *
 * Every one sits in an `AiProvider` (so its announcements are heard) and, but for
 * `ai-prompt-unhandled`, records what is sent in a list named "Sent": one item per send, reading
 * exactly the text sent (in `ai-prompt-replaced-handler`, after the name of the handler that
 * took it).
 */
export const aiPromptFixtureContracts = {
  "ai-prompt":
    'An `AiProvider` holding a prompt input with its defaults (Enter sends): the textarea named "Message" (and its hint), and its Send/Stop button. After the prompt, a list named "Sent", empty at first. Each send adds the text sent to "Sent" and starts a response: the prompt is streaming until its Stop button is pressed (a status then reads "Stopped") or a button "Finish response" (after the list) is pressed.',
  "ai-prompt-unhandled":
    'An `AiProvider` holding a prompt input given no `onSubmit` (and nothing else but its defaults): the textarea named "Message" (and its hint), and its Send button in its toolbar. Nothing records what is sent.',
  "ai-prompt-replaced-handler":
    'An `AiProvider` holding a prompt input with its defaults (Enter sends) whose `onSubmit` is one of two handlers the page holds: "first" at first, "second" once the button "Replace handler" (after the prompt) is pressed — replaced as the page\'s state changes, the prompt staying mounted. After the button, the list "Sent": each send adds an item reading the handler\'s name, a colon and the text sent ("second: Hello").',
  "ai-prompt-attachments":
    'An `AiProvider` holding prompt attachments around a prompt input: the attachment list above the textarea "Message", the rejections after the list, a drop overlay, and a toolbar with the "Attach files" button and the Send/Stop button. Attachments accept `image/*` and `text/plain` up to 1 MB, at most 3. The owner holds the list: each file accepted starts uploading at once at 40% (`status: "uploading"`, `progress: 40`); Retry starts it uploading at 40% again. After the prompt, a button "Fail uploads" that turns every uploading attachment into an error "Network lost", and the list "Sent".',
  "ai-prompt-trigger":
    'An `AiProvider` holding a prompt trigger around a prompt input (textarea "Message", Send/Stop button) with its popup inside the prompt. Two triggers: "/" (kind "command", label "Commands", at the start of the text only) with items "summarize" (description "Summarize the conversation"), "translate", "shorten"; and "@" (kind "mention", label "People") with items "Ada Lovelace", "Alan Turing", "Grace Hopper". Items are written as the default insert (`/summarize `, `@Ada Lovelace `). After the prompt, the list "Sent".',
  "ai-prompt-suggestions":
    'An `AiProvider` holding a prompt input (textarea "Message", Send/Stop button) with, inside it, suggestions in the default "fill" mode: "Plan a trip", "Explain a concept". After the prompt, the list "Sent".',
  "ai-prompt-suggestions-send":
    'As `ai-prompt-suggestions`, but the suggestions are in "send" mode.',
} as const satisfies Record<string, string>;

export type AiPromptFixtureName = keyof typeof aiPromptFixtureContracts;
