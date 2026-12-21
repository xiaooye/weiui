import type { Driver } from "../driver";
import { defineScenarios, expect, ScenarioError } from "../scenario";

// WAI-ARIA APG, Alert: https://www.w3.org/WAI/ARIA/apg/patterns/alert/ — a toast is a status
// message (WCAG 4.1.3) in a named region: polite, or an alert when it is urgent.

const region = (t: Driver) => t.getByRole("region", { name: "Notifications" });

/** The one element with `role` in the notifications region whose text holds `text`. */
function toastReading(t: Driver, role: "status" | "alert", text: string): Element {
  const found = t
    .getAllByRole(role, { within: region(t) })
    .filter((each) => (each.textContent ?? "").includes(text));
  if (found.length !== 1)
    throw new ScenarioError(
      `expected one ${role} reading "${text}" in the region "Notifications", found ${found.length}`,
    );
  return found[0] as Element;
}

const heard = (t: Driver, text: string, priority?: "polite" | "assertive") =>
  t.spoken(priority === undefined ? {} : { priority }).some((said) => said.includes(text));

export const toastScenarios = defineScenarios("Toast", [
  {
    id: "region-empty-initially",
    title: 'A region named "Notifications" is on the page, holding no toast',
    fixture: "toast",
    async run(t) {
      await t.mount("toast");
      const notifications = region(t);
      expect.equal(t.getAllByRole("status", { within: notifications }).length, 0, "toasts shown");
      expect.equal(t.getAllByRole("alert", { within: notifications }).length, 0, "urgent toasts");
    },
  },
  {
    id: "polite-toast-is-a-status",
    title: "A toast shows in the region as a status, and is read out politely",
    fixture: "toast",
    async run(t) {
      await t.mount("toast");
      await t.click(t.getByRole("button", { name: "Save" }));
      const saved = toastReading(t, "status", "Saved");
      expect.that(
        (saved.textContent ?? "").includes("Your changes are stored."),
        "the toast reads its description",
      );
      t.getByRole("button", { name: "Close notification", within: saved });
      expect.that(heard(t, "Saved", "polite"), 'a polite live region said "Saved"');
    },
  },
  {
    id: "urgent-toast-is-an-alert",
    title: "An urgent toast shows as an alert, and is read out at once",
    fixture: "toast",
    async run(t) {
      await t.mount("toast");
      await t.click(t.getByRole("button", { name: "Delete" }));
      toastReading(t, "alert", "Delete failed");
      expect.that(
        heard(t, "Delete failed", "assertive"),
        'an assertive region said "Delete failed"',
      );
    },
  },
  {
    id: "toasts-stack-in-order",
    title: "Toasts shown one after another are all in the region, in the order they came",
    fixture: "toast",
    async run(t) {
      await t.mount("toast");
      await t.click(t.getByRole("button", { name: "Save" }));
      await t.click(t.getByRole("button", { name: "Archive" }));
      const shown = t
        .getAllByRole("status", { within: region(t) })
        .map((each) => (each.textContent ?? "").includes("Archived"));
      expect.equal(shown.join(", "), "false, true", "the toasts holding Archived, in order");
    },
  },
  {
    id: "close-button-dismisses",
    title: "A toast's close button removes it from the region at once",
    fixture: "toast",
    async run(t) {
      await t.mount("toast");
      await t.click(t.getByRole("button", { name: "Save" }));
      const saved = toastReading(t, "status", "Saved");
      await t.click(t.getByRole("button", { name: "Close notification", within: saved }));
      expect.equal(t.getAllByRole("status", { within: region(t) }).length, 0, "toasts shown");
      expect.text("Your changes are stored.", false);
    },
  },
  {
    id: "dismissed-after-its-duration",
    title: "A toast goes by itself once its duration has run, and not before",
    fixture: "toast",
    async run(t) {
      await t.mount("toast");
      await t.click(t.getByRole("button", { name: "Save" }));
      await t.advance(4900);
      toastReading(t, "status", "Saved");
      await t.advance(100);
      expect.equal(t.getAllByRole("status", { within: region(t) }).length, 0, "toasts shown");
    },
  },
  {
    id: "hover-pauses-the-timer",
    title:
      "While the pointer is on a toast its time stands still; when it leaves, the time left runs on",
    fixture: "toast",
    async run(t) {
      await t.mount("toast");
      await t.click(t.getByRole("button", { name: "Save" }));
      await t.advance(1000);
      await t.hover(toastReading(t, "status", "Saved"));
      await t.advance(10_000);
      toastReading(t, "status", "Saved");
      await t.unhover();
      await t.advance(3900);
      toastReading(t, "status", "Saved");
      await t.advance(100);
      expect.equal(t.getAllByRole("status", { within: region(t) }).length, 0, "toasts shown");
    },
  },
  {
    id: "focus-pauses-the-timer",
    title:
      "While focus is in a toast its time stands still, so a keyboard user can reach its controls; when focus leaves, it runs on",
    fixture: "toast",
    async run(t) {
      await t.mount("toast");
      await t.click(t.getByRole("button", { name: "Save" }));
      await t.tab({ times: 3 });
      const saved = toastReading(t, "status", "Saved");
      expect.focused(
        t,
        t.getByRole("button", { name: "Close notification", within: saved }),
        "Tab from the last button into the toast",
      );
      await t.advance(10_000);
      toastReading(t, "status", "Saved");
      await t.tab({ shift: true });
      expect.focusedOn(t, "button", "Archive", "Shift+Tab out of the toast");
      await t.advance(5000);
      expect.equal(t.getAllByRole("status", { within: region(t) }).length, 0, "toasts shown");
    },
  },
  {
    id: "action-runs-and-dismisses",
    title: "A toast's action button runs its action and removes the toast",
    fixture: "toast",
    async run(t) {
      await t.mount("toast");
      await t.click(t.getByRole("button", { name: "Archive" }));
      const archived = toastReading(t, "status", "Archived");
      await t.click(t.getByRole("button", { name: "Undo", within: archived }));
      expect.text("Undo: pressed", true);
      expect.text("Archived", false);
    },
  },
]);

const alerts = (t: Driver) => t.getAllByRole("alert");

export const alertScenarios = defineScenarios("Alert", [
  {
    id: "is-an-alert-with-dismiss",
    title: 'An alert reads its message, and a dismissible one has a button "Dismiss"',
    fixture: "alert",
    async run(t) {
      await t.mount("alert");
      const [payment] = alerts(t);
      expect.equal(alerts(t).length, 1, "alerts on the page");
      expect.that(
        (payment?.textContent ?? "").includes("Your card was declined."),
        "the alert reads its message",
      );
      t.getByRole("button", { name: "Dismiss", within: payment });
    },
  },
  {
    id: "dismiss-removes",
    title: "Its dismiss button removes the alert and its message from the page",
    fixture: "alert",
    async run(t) {
      await t.mount("alert");
      await t.click(t.getByRole("button", { name: "Dismiss" }));
      expect.absent(t, "alert");
      expect.text("Your card was declined.", false);
    },
  },
  {
    id: "keyboard-dismisses",
    title: "Tab reaches the dismiss button, and Enter or Space on it removes the alert",
    fixture: "alert",
    async run(t) {
      await t.mount("alert");
      await t.tab();
      expect.focusedOn(t, "button", "Dismiss", "after Tab");
      await t.press(" ");
      expect.absent(t, "alert");
    },
  },
  {
    id: "new-alert-is-announced",
    title:
      "An alert that appears in the page is read out at once, and has no dismiss button when not dismissible",
    fixture: "alert",
    async run(t) {
      await t.mount("alert");
      await t.click(t.getByRole("button", { name: "Show warning" }));
      expect.equal(alerts(t).length, 2, "alerts on the page");
      const warning = alerts(t).find((each) =>
        (each.textContent ?? "").includes("Storage almost full"),
      );
      expect.that(warning !== undefined, 'an alert reads "Storage almost full"');
      expect.equal(
        t.getAllByRole("button", { name: "Dismiss", within: warning }).length,
        0,
        "dismiss buttons in the warning",
      );
      expect.that(
        t.spoken({ priority: "assertive" }).some((said) => said.includes("Storage almost full")),
        'an assertive region said "Storage almost full"',
      );
    },
  },
]);
