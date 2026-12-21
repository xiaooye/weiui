/*
 * A `<wui-message>` taken off the page and put back is the same element: `disconnectedCallback`
 * then `connectedCallback`, its mount effects (Core's `placed()`) run again on the controller it
 * kept. Its arrival was counted when it came; being put back is not another one.
 */
import { createDomDriver } from "@weiui/scenarios";
import { afterEach, beforeEach, describe, it } from "vitest";
import { elementsAdapter, installScenarioClock, removeScenarioClock } from "./driver";

const driver = createDomDriver(elementsAdapter);
beforeEach(() => installScenarioClock());
afterEach(async () => {
  await driver.cleanup();
  removeScenarioClock();
  document.body.replaceChildren();
});

/** The ai-message-list fixture scrolled away from the end, one reply added: one unseen. */
async function oneUnseen(): Promise<Element> {
  await driver.mount("ai-message-list");
  await driver.scrollTo(driver.getByRole("log", { name: "Conversation" }), 600);
  // A scroll that far is at the start, where history is asked for. Let it load (1000 ms).
  await driver.advance(1100);
  await driver.click(driver.getByRole("button", { name: "Add reply" }));
  driver.getByRole("button", { name: "Jump to latest, 1 new message" });
  const messages = document.querySelectorAll("wui-message");
  const reply = messages[messages.length - 1];
  if (reply === undefined) throw new Error("the fixture shows no message");
  return reply;
}

const settle = () => elementsAdapter.settle(() => undefined);

describe("Message: disconnected and connected again", () => {
  it("put back where it was: still one unseen", async () => {
    const reply = await oneUnseen();
    const parent = reply.parentNode as Node;
    const next = reply.nextSibling;
    reply.remove();
    await settle();
    parent.insertBefore(reply, next);
    await settle();
    driver.getByRole("button", { name: "Jump to latest, 1 new message" });
  });

  it("moved in one step (disconnected and connected at once), twice: still one unseen", async () => {
    const reply = await oneUnseen();
    const parent = reply.parentNode as Node;
    parent.appendChild(reply);
    await settle();
    parent.appendChild(reply);
    await settle();
    driver.getByRole("button", { name: "Jump to latest, 1 new message" });
  });
});
