import type { Driver } from "../driver";
import { type ComponentScenarios, defineScenarios, expect } from "../scenario";

// docs/design/ai-components.md §8 (group C: agent activity) and §13.

/** Whether the announcer said a text that includes `part`, since the fixture was mounted. */
const said = (t: Driver, part: string) => t.announcements().some((text) => text.includes(part));
const attribute = (element: Element, name: string) => element.getAttribute(name);
/** The announcer writes a batch 100 ms after it is asked: let it. */
const settleAnnouncer = (t: Driver) => t.advance(200);

const toolCallScenarios = defineScenarios("ToolCall", [
  {
    id: "trigger-is-collapsed-button-naming-tool-and-status",
    title:
      "Its trigger is a collapsed button whose name says the tool, its arguments and its status",
    fixture: "ai-tool-call",
    async run(t) {
      await t.mount("ai-tool-call");
      const trigger = t.getByRole("button", { name: 'Get weather {"city":"Paris"} Done' });
      expect.expanded(trigger, false);
      expect.that(
        t.getByRole("group", { name: 'Get weather {"city":"Paris"} Done' }) !== null,
        "the call is a group named by its trigger",
      );
    },
  },
  {
    id: "click-expands-input-and-output",
    title: "A click expands it, showing its input and its output, each a named section",
    fixture: "ai-tool-call",
    async run(t) {
      await t.mount("ai-tool-call");
      expect.absent(t, "region", "Input");
      const trigger = t.getByRole("button", { name: /Get weather/ });
      await t.click(trigger);
      expect.expanded(trigger, true);
      t.getByRole("region", { name: "Input" });
      t.getByRole("region", { name: "Output" });
      expect.text('{ "city": "Paris" }', true);
    },
  },
  {
    id: "failure-announced",
    title: "A call that fails is announced once, by name, and its error replaces the output",
    fixture: "ai-tool-call",
    async run(t) {
      await t.mount("ai-tool-call");
      await t.click(t.getByRole("button", { name: "Fail tool" }));
      await settleAnnouncer(t);
      expect.equal(
        t.announcements().filter((text) => text.includes("Get weather failed")).length,
        1,
        "times the failure was announced",
      );
      const trigger = t.getByRole("button", { name: 'Get weather {"city":"Paris"} Failed' });
      await t.click(trigger);
      t.getByRole("region", { name: "Error" });
      expect.text("Service unavailable", true);
    },
  },
  {
    id: "approval-visible-while-collapsed",
    title: "While a call awaits approval, the confirmation shows though the call is collapsed",
    fixture: "ai-tool-call-approval",
    async run(t) {
      await t.mount("ai-tool-call-approval");
      expect.expanded(t.getByRole("button", { name: /Delete files/ }), false);
      t.getByRole("region", { name: "Delete 3 files?" });
      t.getByRole("button", { name: "Deny" });
      t.getByRole("button", { name: "Approve" });
    },
  },
  {
    id: "long-output-shortened-with-show-all",
    title: "Long output is shortened, says so, and Show all shows it whole",
    fixture: "ai-tool-call-long",
    async run(t) {
      await t.mount("ai-tool-call-long");
      const showAll = t.getByRole("button", { name: "Show all" });
      expect.description(showAll, "Shortened to 100 characters");
      expect.text("x".repeat(101), false);
      await t.click(showAll);
      expect.text("x".repeat(500), true);
      expect.absent(t, "button", "Show all");
    },
  },
  {
    id: "output-is-text-not-markup",
    title: "Tool output that looks like HTML is shown as the text it is",
    fixture: "ai-tool-call",
    async run(t) {
      await t.mount("ai-tool-call");
      await t.click(t.getByRole("button", { name: /Get weather/ }));
      expect.text("<b>21°C</b> sunny", true);
    },
  },
]);

const reasoningScenarios = defineScenarios("Reasoning", [
  {
    id: "collapsed-initially",
    title: "Its trigger is a collapsed button, and the reasoning is not in the accessibility tree",
    fixture: "ai-reasoning",
    async run(t) {
      await t.mount("ai-reasoning");
      expect.expanded(t.getByRole("button", { name: "Thinking" }), false);
      expect.text("Considering the options.", false);
    },
  },
  {
    id: "named-thinking-while-streaming",
    title:
      'While it streams the trigger is named "Thinking"; the ticking seconds are not in its name',
    fixture: "ai-reasoning",
    async run(t) {
      await t.mount("ai-reasoning");
      await t.advance(3000);
      t.getByRole("button", { name: "Thinking" });
    },
  },
  {
    id: "named-with-duration-when-done",
    title: "Once done, the trigger is named by how long it took",
    fixture: "ai-reasoning",
    async run(t) {
      await t.mount("ai-reasoning");
      await t.click(t.getByRole("button", { name: "Finish thinking" }));
      expect.expanded(t.getByRole("button", { name: "Thought for 12 seconds" }), false);
    },
  },
  {
    id: "enter-and-space-toggle",
    title: "Enter and Space on the trigger expand and collapse the reasoning",
    fixture: "ai-reasoning",
    async run(t) {
      await t.mount("ai-reasoning");
      await t.tab();
      expect.focusedOn(t, "button", "Thinking", "after Tab");
      await t.press("Enter");
      expect.expanded(t.getByRole("button", { name: "Thinking" }), true);
      expect.text("Considering the options.", true);
      await t.press(" ");
      expect.expanded(t.getByRole("button", { name: "Thinking" }), false);
    },
  },
  {
    id: "reasoning-text-never-announced",
    title: "Nothing of the reasoning is announced, while it streams or when it ends",
    fixture: "ai-reasoning",
    async run(t) {
      await t.mount("ai-reasoning");
      await t.click(t.getByRole("button", { name: "Thinking" }));
      await t.click(t.getByRole("button", { name: "Finish thinking" }));
      await settleAnnouncer(t);
      expect.that(!said(t, "Considering"), "the reasoning text was not announced");
      expect.that(!said(t, "Settled"), "the added reasoning text was not announced");
      expect.that(!said(t, "Thought for"), "the end of the reasoning was not announced");
    },
  },
]);

const citationsScenarios = defineScenarios("Citations", [
  {
    id: "marker-is-link-named-source-n",
    title: 'A marker is a link named "Source n"',
    fixture: "ai-citations",
    async run(t) {
      await t.mount("ai-citations");
      t.getByRole("link", { name: "Source 1" });
      t.getByRole("link", { name: "Source 2" });
    },
  },
  {
    id: "focus-shows-preview-as-description",
    title: "Focus on a marker shows its preview, which describes it",
    fixture: "ai-citations",
    async run(t) {
      await t.mount("ai-citations");
      expect.absent(t, "tooltip");
      await t.tab();
      const marker = t.getByRole("link", { name: "Source 1" });
      expect.focused(t, marker, "after Tab");
      t.getByRole("tooltip");
      expect.description(
        marker,
        "Paris — Wikipedia en.wikipedia.org Paris is the capital of France.",
      );
    },
  },
  {
    id: "escape-hides-preview-and-keeps-focus",
    title: "Escape hides the preview and leaves focus on the marker",
    fixture: "ai-citations",
    async run(t) {
      await t.mount("ai-citations");
      await t.tab();
      await t.press("Escape");
      expect.absent(t, "tooltip");
      expect.focusedOn(t, "link", "Source 1", "after Escape");
    },
  },
  {
    id: "pointer-can-move-onto-preview",
    title: "The pointer can move from a marker onto its preview, which stays while it is hovered",
    fixture: "ai-citations",
    async run(t) {
      await t.mount("ai-citations");
      await t.hover(t.getByRole("link", { name: "Source 1" }));
      await t.frame();
      await t.hover(t.getByRole("tooltip"));
      await t.advance(1500);
      await t.frame();
      t.getByRole("tooltip");
      await t.unhover();
      await t.advance(150);
      await t.frame();
      expect.absent(t, "tooltip");
    },
  },
  {
    id: "enter-moves-focus-to-source",
    title: "Enter on a marker moves focus to its source in the list",
    fixture: "ai-citations",
    async run(t) {
      await t.mount("ai-citations");
      await t.tab({ times: 2 });
      expect.focusedOn(t, "link", "Source 2", "after two Tabs");
      await t.press("Enter");
      const items = t.getAllByRole("listitem");
      expect.focused(t, items[1] as Element, "after Enter");
      expect.text("France facts", true);
    },
  },
  {
    id: "sources-list-named",
    title: 'The sources are a list in a section named "Sources", each a link with its host',
    fixture: "ai-citations",
    async run(t) {
      await t.mount("ai-citations");
      const sources = t.getByRole("region", { name: "Sources" });
      expect.that(sources.contains(t.getByRole("list")), "the list is in the Sources section");
      expect.equal(t.getAllByRole("listitem").length, 2, "sources listed");
      t.getByRole("link", { name: "Paris — Wikipedia (opens in a new tab)" });
      expect.text("en.wikipedia.org", true);
    },
  },
  {
    id: "missing-source-is-text",
    title: "A marker whose source the message lacks is text, not a link",
    fixture: "ai-citations",
    async run(t) {
      await t.mount("ai-citations");
      expect.text("[3]", true);
      expect.absent(t, "link", "Source 3");
    },
  },
]);

const confirmationScenarios = defineScenarios("Confirmation", [
  {
    id: "region-named-and-described",
    title: "It is a region named by its title and described by its description",
    fixture: "ai-confirmation",
    async run(t) {
      await t.mount("ai-confirmation");
      await t.click(t.getByRole("button", { name: "Ask" }));
      const region = t.getByRole("region", { name: "Send the email" });
      expect.description(region, "To the whole team.");
      expect.names(
        t.getAllByRole("button").filter((button) => region.contains(button)),
        ["Deny", "Edit", "Approve"],
        "its buttons, in order",
      );
    },
  },
  {
    id: "announced-without-taking-focus",
    title: "When it appears it is announced, and focus stays where it was",
    fixture: "ai-confirmation",
    async run(t) {
      await t.mount("ai-confirmation");
      await t.click(t.getByRole("button", { name: "Ask" }));
      await settleAnnouncer(t);
      expect.that(said(t, "Approval needed: Send the email"), "the request was announced");
      expect.focusedByPress(t, t.getByRole("button", { name: "Ask" }), "after it appeared");
    },
  },
  {
    id: "focus-on-appear-goes-to-deny",
    title: "Asked to take focus when it appears, it puts it on Deny",
    fixture: "ai-confirmation-focus",
    async run(t) {
      await t.mount("ai-confirmation-focus");
      await t.click(t.getByRole("button", { name: "Ask" }));
      expect.focusedOn(t, "button", "Deny", "after it appeared");
    },
  },
  {
    id: "destructive-never-focuses-approve-first",
    title:
      "A destructive confirmation focuses Deny though asked for Approve, and warns it can't be undone",
    fixture: "ai-confirmation-destructive",
    async run(t) {
      await t.mount("ai-confirmation-destructive");
      await t.click(t.getByRole("button", { name: "Ask" }));
      expect.focusedOn(t, "button", "Deny", "after it appeared");
      expect.description(
        t.getByRole("region", { name: "Delete 3 files" }),
        "From the project folder. This can't be undone.",
      );
      await t.press("Enter");
      await t.advance(1000);
      expect.text("Denied", true);
      expect.text("Approved", false);
    },
  },
  {
    id: "approve-disables-buttons-until-resolved",
    title: "After Approve every button is disabled until the owner answers",
    fixture: "ai-confirmation",
    async run(t) {
      await t.mount("ai-confirmation");
      await t.click(t.getByRole("button", { name: "Ask" }));
      await t.click(t.getByRole("button", { name: "Approve" }));
      for (const name of ["Deny", "Edit", "Approve"])
        expect.disabled(t.getByRole("button", { name }), true);
      await t.click(t.getByRole("button", { name: "Deny" }));
      await t.advance(1000);
      expect.text("Approved", true);
      expect.text("Denied", false);
      expect.absent(t, "button", "Approve");
    },
  },
  {
    id: "decision-moves-focus-to-result",
    title: "When the decision removes the focused button, focus moves to the result",
    fixture: "ai-confirmation",
    async run(t) {
      await t.mount("ai-confirmation");
      await t.click(t.getByRole("button", { name: "Ask" }));
      await t.tab({ times: 2 });
      expect.focusedOn(t, "button", "Deny", "after Tab past the details");
      await t.press("Enter");
      await t.advance(1000);
      expect.equal(t.focused()?.textContent ?? null, "Denied", "the focused element's text");
    },
  },
  {
    id: "still-pending-after-time-passes",
    title: "Nothing times out: minutes later it still waits, its buttons still there",
    fixture: "ai-confirmation",
    async run(t) {
      await t.mount("ai-confirmation");
      await t.click(t.getByRole("button", { name: "Ask" }));
      await t.advance(10 * 60 * 1000);
      t.getByRole("region", { name: "Send the email" });
      expect.disabled(t.getByRole("button", { name: "Approve" }), false);
      expect.disabled(t.getByRole("button", { name: "Deny" }), false);
      expect.text("Approved", false);
      expect.text("Denied", false);
    },
  },
  {
    id: "enter-outside-buttons-does-nothing",
    title: "Enter on anything in it but a button chooses nothing",
    fixture: "ai-confirmation",
    async run(t) {
      await t.mount("ai-confirmation");
      await t.click(t.getByRole("button", { name: "Ask" }));
      const always = t.getByRole("checkbox", { name: "Always allow" });
      await t.click(always);
      await t.press("Enter");
      await t.advance(1000);
      expect.disabled(t.getByRole("button", { name: "Approve" }), false);
      expect.text("Approved", false);
      expect.text("Denied", false);
    },
  },
  {
    id: "approve-unavailable-while-arguments-stream",
    title: "Approve does nothing while the arguments still stream; Deny works",
    fixture: "ai-confirmation-streaming",
    async run(t) {
      await t.mount("ai-confirmation-streaming");
      const approve = t.getByRole("button", { name: "Approve" });
      expect.disabled(approve, true);
      expect.disabled(t.getByRole("button", { name: "Deny" }), false);
      await t.click(approve);
      await t.advance(1000);
      expect.text("Approved", false);
      await t.click(t.getByRole("button", { name: "Finish arguments" }));
      expect.disabled(t.getByRole("button", { name: "Approve" }), false);
      await t.click(t.getByRole("button", { name: "Approve" }));
      await t.advance(1000);
      expect.text("Approved", true);
    },
  },
  {
    id: "dialog-is-alertdialog-with-deny-focused",
    title: "As a dialog it is a modal alertdialog with focus on Deny",
    fixture: "ai-confirmation-dialog",
    async run(t) {
      await t.mount("ai-confirmation-dialog");
      await t.click(t.getByRole("button", { name: "Ask" }));
      const dialog = t.getByRole("alertdialog", { name: "Send the email" });
      expect.equal(attribute(dialog, "aria-modal"), "true", "aria-modal");
      expect.focusedOn(t, "button", "Deny", "after it appeared");
      await t.tab({ times: 3 });
      expect.focusWithin(t, dialog, "after Tab past the last button");
    },
  },
  {
    id: "dialog-escape-denies",
    title: "Escape in the dialog denies: the safe choice",
    fixture: "ai-confirmation-dialog",
    async run(t) {
      await t.mount("ai-confirmation-dialog");
      await t.click(t.getByRole("button", { name: "Ask" }));
      await t.press("Escape");
      await t.advance(1000);
      expect.absent(t, "alertdialog");
      expect.text("Denied", true);
    },
  },
]);

const taskListScenarios = defineScenarios("TaskList", [
  {
    id: "list-named-with-progress",
    title: "The plan is a list named by its heading and progress",
    fixture: "ai-task-list",
    async run(t) {
      await t.mount("ai-task-list");
      t.getByRole("list", { name: "Plan 2 of 5 done" });
      t.getByRole("heading", { name: "Plan" });
    },
  },
  {
    id: "items-read-their-status",
    title: "Each task says its status in words, not by color or icon alone",
    fixture: "ai-task-list",
    async run(t) {
      await t.mount("ai-task-list");
      expect.text("Done: Read the files", true);
      expect.text("In progress: Write the fix", true);
      expect.text("Not started: Open a pull request", true);
    },
  },
  {
    id: "in-progress-is-current-step",
    title: "The task in progress is the current step, and only it",
    fixture: "ai-task-list",
    async run(t) {
      await t.mount("ai-task-list");
      const current = t
        .getAllByRole("listitem")
        .filter((item) => attribute(item, "aria-current") === "step");
      expect.equal(current.length, 1, "current steps");
      expect.that(
        (current[0]?.textContent ?? "").includes("Write the fix"),
        "the current step is Write the fix",
      );
    },
  },
  {
    id: "nested-tasks-in-nested-list",
    title: "Subtasks are a list inside their task's item",
    fixture: "ai-task-list",
    async run(t) {
      await t.mount("ai-task-list");
      const lists = t.getAllByRole("list");
      expect.equal(lists.length, 2, "lists");
      const writing = t
        .getAllByRole("listitem")
        .find((item) => (item.textContent ?? "").includes("Write the fix"));
      expect.that(writing?.contains(lists[1] as Element) === true, "the sublist is in its task");
    },
  },
  {
    id: "failure-announced",
    title: "A task that fails is announced",
    fixture: "ai-task-list",
    async run(t) {
      await t.mount("ai-task-list");
      await t.click(t.getByRole("button", { name: "Fail tests" }));
      await settleAnnouncer(t);
      expect.that(said(t, "Tests failed"), "the failure was announced");
      expect.text("Failed: Tests", true);
    },
  },
  {
    id: "finish-announced",
    title: "The end of the plan is announced with its count",
    fixture: "ai-task-list",
    async run(t) {
      await t.mount("ai-task-list");
      await t.click(t.getByRole("button", { name: "Finish plan" }));
      await settleAnnouncer(t);
      expect.that(said(t, "Plan finished: 5 of 5 done"), "the end was announced");
      t.getByRole("list", { name: "Plan 5 of 5 done" });
    },
  },
]);

const usageMeterScenarios = defineScenarios("UsageMeter", [
  {
    id: "meter-named-with-value-text",
    title: "It is a meter named by its label, its value read as text",
    fixture: "ai-usage-meter",
    async run(t) {
      await t.mount("ai-usage-meter");
      const meter = t.getByRole("meter", { name: "Context used" });
      expect.equal(attribute(meter, "aria-valuenow"), "150000", "aria-valuenow");
      expect.equal(attribute(meter, "aria-valuemax"), "200000", "aria-valuemax");
      expect.equal(
        attribute(meter, "aria-valuetext"),
        "150,000 of 200,000 tokens used, 75%",
        "aria-valuetext",
      );
    },
  },
  {
    id: "level-in-text-not-color-alone",
    title: "A high level is said in words, on screen and in the value text",
    fixture: "ai-usage-meter",
    async run(t) {
      await t.mount("ai-usage-meter");
      await t.click(t.getByRole("button", { name: "Use more" }));
      const meter = t.getByRole("meter", { name: "Context used" });
      expect.that(
        (attribute(meter, "aria-valuetext") ?? "").endsWith("Almost full"),
        "the value text says Almost full",
      );
      expect.that((meter.textContent ?? "").includes("Almost full"), "the meter shows Almost full");
    },
  },
  {
    id: "crossing-warn-announced",
    title: "Crossing into the warning level is announced",
    fixture: "ai-usage-meter",
    async run(t) {
      await t.mount("ai-usage-meter");
      await t.click(t.getByRole("button", { name: "Use more" }));
      await settleAnnouncer(t);
      expect.that(said(t, "Context almost full"), "the crossing was announced");
    },
  },
]);

const feedbackScenarios = defineScenarios("MessageFeedback", [
  {
    id: "group-of-toggle-buttons",
    title: "It is a named group of two toggle buttons, neither pressed",
    fixture: "ai-message-feedback",
    async run(t) {
      await t.mount("ai-message-feedback");
      const group = t.getByRole("group", { name: "Rate this response" });
      for (const name of ["Good response", "Bad response"]) {
        const button = t.getByRole("button", { name });
        expect.that(group.contains(button), `${name} is in the group`);
        expect.equal(attribute(button, "aria-pressed"), "false", `aria-pressed of ${name}`);
      }
    },
  },
  {
    id: "down-reveals-reason-form-without-moving-focus",
    title:
      "Pressing Bad response reveals the reason form, announced, with focus left on the button",
    fixture: "ai-message-feedback",
    async run(t) {
      await t.mount("ai-message-feedback");
      expect.absent(t, "group", "What could be better?");
      await t.tab({ times: 2 });
      await t.press(" ");
      const down = t.getByRole("button", { name: "Bad response" });
      expect.equal(attribute(down, "aria-pressed"), "true", "aria-pressed");
      expect.focused(t, down, "after Space");
      t.getByRole("group", { name: "What could be better?" });
      t.getByRole("textbox", { name: "Comment" });
      await settleAnnouncer(t);
      expect.that(said(t, "What could be better?"), "the form was announced");
    },
  },
  {
    id: "pressing-again-clears",
    title: "Pressing the pressed button again clears the rating",
    fixture: "ai-message-feedback",
    async run(t) {
      await t.mount("ai-message-feedback");
      const up = t.getByRole("button", { name: "Good response" });
      await t.click(up);
      expect.equal(attribute(up, "aria-pressed"), "true", "aria-pressed after one click");
      await t.click(up);
      expect.equal(attribute(up, "aria-pressed"), "false", "aria-pressed after two clicks");
    },
  },
  {
    id: "submit-announces-thanks",
    title: "Sending the reason announces thanks and shows it",
    fixture: "ai-message-feedback",
    async run(t) {
      await t.mount("ai-message-feedback");
      await t.click(t.getByRole("button", { name: "Bad response" }));
      const reason = t.getByRole("button", { name: "Not accurate" });
      await t.click(reason);
      expect.equal(attribute(reason, "aria-pressed"), "true", "the reason is chosen");
      await t.click(t.getByRole("button", { name: "Send feedback" }));
      await settleAnnouncer(t);
      expect.that(said(t, "Thanks for your feedback"), "thanks were announced");
      expect.text("Thanks for your feedback", true);
      expect.absent(t, "group", "What could be better?");
    },
  },
]);

const sourceCardScenarios = defineScenarios("SourceCard", [
  {
    id: "card-is-one-link-named-by-title",
    title: "A card with a URL is one link, named by its title, with nothing interactive inside",
    fixture: "ai-source-card",
    async run(t) {
      await t.mount("ai-source-card");
      const card = t.getByRole("link", { name: "WeiUI guide" });
      expect.that(
        [...t.getAllByRole("link"), ...t.getAllByRole("button")].every(
          (control) => control === card || !card.contains(control),
        ),
        "nothing interactive inside the card",
      );
    },
  },
  {
    id: "kind-and-host-describe",
    title: "Its kind and host describe it, and that it opens a new tab",
    fixture: "ai-source-card",
    async run(t) {
      await t.mount("ai-source-card");
      expect.description(
        t.getByRole("link", { name: "WeiUI guide" }),
        "Web page docs.example.com (opens in a new tab)",
      );
    },
  },
  {
    id: "button-when-no-url",
    title: "A card with no URL and an open handler is a button, described by its kind",
    fixture: "ai-source-card",
    async run(t) {
      await t.mount("ai-source-card");
      const card = t.getByRole("button", { name: "Release plan" });
      expect.description(card, "Artifact");
      await t.click(card);
      expect.text("Opened: Release plan", true);
    },
  },
]);

const responseErrorScenarios = defineScenarios("ResponseError", [
  {
    id: "error-text-and-retry-button",
    title: "It says what went wrong, in words, and offers a Retry button",
    fixture: "ai-response-error",
    async run(t) {
      await t.mount("ai-response-error");
      t.getByRole("heading", { name: "Something went wrong" });
      expect.text("The model is overloaded.", true);
      expect.disabled(t.getByRole("button", { name: "Retry" }), false);
    },
  },
  {
    id: "retry-disabled-while-retrying",
    title:
      "While retrying, Retry keeps focus but is disabled and says so; on success focus goes to the message",
    fixture: "ai-response-error",
    async run(t) {
      await t.mount("ai-response-error");
      await t.click(t.getByRole("button", { name: "Retry" }));
      const retrying = t.getByRole("button", { name: "Retrying" });
      expect.disabled(retrying, true);
      expect.focusedByPress(t, retrying, "while retrying");
      await t.advance(1000);
      expect.absent(t, "button", "Retrying");
      expect.text("Recovered answer.", true);
      expect.equal(
        t.focused() === null ? null : attribute(t.focused() as Element, "aria-label"),
        "Assistant message",
        "the focused element's name",
      );
    },
  },
  {
    id: "details-disclosure",
    title: "Its details are behind a collapsed disclosure button",
    fixture: "ai-response-error",
    async run(t) {
      await t.mount("ai-response-error");
      const details = t.getByRole("button", { name: "Details" });
      expect.expanded(details, false);
      expect.text("HTTP 529: overloaded_error", false);
      await t.click(details);
      expect.expanded(details, true);
      expect.text("HTTP 529: overloaded_error", true);
    },
  },
]);

/** The working status's own status region: the announcer's regions are statuses too. */
const workingStatus = (t: Driver) => {
  const found = t
    .getAllByRole("status")
    .filter((status) => attribute(status, "data-wui-component") === "working-status");
  expect.equal(found.length, 1, "working statuses");
  return found[0] as Element;
};

const workingStatusScenarios = defineScenarios("WorkingStatus", [
  {
    id: "status-role-with-label",
    title: "It is a status holding only its label",
    fixture: "ai-working-status",
    async run(t) {
      await t.mount("ai-working-status");
      expect.equal(workingStatus(t).textContent, "Reading files", "the status's text");
    },
  },
  {
    id: "no-progress-value-exposed",
    title: "It exposes no progress: no progress bar, no meter, no value",
    fixture: "ai-working-status",
    async run(t) {
      await t.mount("ai-working-status");
      await t.advance(3000);
      expect.absent(t, "progressbar");
      expect.absent(t, "meter");
      expect.equal(attribute(workingStatus(t), "aria-valuenow"), null, "aria-valuenow");
      expect.text("%", false);
    },
  },
  {
    id: "label-change-heard-once",
    title: "A new label is heard through the status alone, not announced a second time",
    fixture: "ai-working-status",
    async run(t) {
      await t.mount("ai-working-status");
      await t.click(t.getByRole("button", { name: "Next step" }));
      await t.advance(2000);
      expect.equal(workingStatus(t).textContent, "Running tests", "the status's text");
      expect.that(!said(t, "Running tests"), "the label did not go through the announcer too");
    },
  },
  {
    id: "reminder-after-interval",
    title: '"Still working" is announced after ten quiet seconds',
    fixture: "ai-working-status",
    async run(t) {
      await t.mount("ai-working-status");
      await t.advance(9000);
      expect.that(!said(t, "Still working"), "nothing yet after nine seconds");
      await t.advance(1200);
      expect.that(said(t, "Still working"), "the reminder was announced");
    },
  },
]);

/**
 * Group C's behavior scenarios (docs/design/ai-components.md §13), one `defineScenarios` per
 * component, by the specification's name; spread into `behaviorScenarios`.
 */
export const aiActivityScenarios: readonly ComponentScenarios[] = [
  toolCallScenarios,
  reasoningScenarios,
  citationsScenarios,
  confirmationScenarios,
  taskListScenarios,
  usageMeterScenarios,
  feedbackScenarios,
  sourceCardScenarios,
  responseErrorScenarios,
  workingStatusScenarios,
];
