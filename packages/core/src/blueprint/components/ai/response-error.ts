/*
 * A failed response: what went wrong, its details behind a disclosure, and Retry. It announces
 * itself once on the page, when asked; Retry is `aria-disabled` and "Retrying" while under way, and
 * when it goes while focused (the retry worked), focus moves to the closest message `article`.
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  core,
  defined,
  el,
  element,
  emit,
  fixed,
  from,
  ifElse,
  listens,
  none,
  omit,
  prop,
  slot,
  text,
  use,
  when,
} from "../../format";

export const responseError = blueprint({
  name: "ResponseError",
  controller: "ResponseError",
  entry: "ai",
  options: {
    title: asProp({ optional: true, hostName: "response-error-title" }),
    message: asProp(),
    details: asProp(),
    retryable: asProp(),
    retrying: asProp(),
    onRetry: from(ifElse(listens("retry"), emit("retry"), none)),
    announce: asProp(),
    open: asModel(),
    closedContent: fixed("unmounted", "The details are rendered only while open."),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    ResponseError: {
      childrenDescription:
        "Custom error display replacing the default message and retry composition.",
      tag: "div",
      part: "root",
      props: {
        headingLevel: {
          type: { oneOf: [2, 3, 4, 5, 6] },
          default: 3,
          description: "The heading's level.",
        },
      },
      events: ["retry"],
      syncs: { syncRetrying: prop("retrying") },
      effects: [{ run: call("appear") }],
      children: [
        el("h{headingLevel}", { part: "title", children: [text(call("getTitle"))] }),
        when(defined(prop("message")), [
          el("p", { part: "message", children: [text(prop("message"))] }),
        ]),
        slot({
          fallback: [
            when(defined(prop("details")), [
              use("ResponseErrorDetails", { children: [text(prop("details"))] }),
            ]),
            use("ResponseErrorRetry"),
          ],
        }),
      ],
    },
    ResponseErrorRetry: {
      description:
        'Retry: `aria-disabled` and "Retrying" while under way. When it goes while focused (the retry worked), focus moves to the closest message `article`.',
      tag: "button",
      part: "retry",
      when: call("canRetry"),
      effects: [
        {
          while: call("canRetry"),
          run: core("focusClosestOnRemoval", element("self"), "article"),
        },
      ],
      children: [text(call("getRetryLabel"))],
    },
    ResponseErrorDetails: {
      childrenDescription: "Additional details of the response error.",
      description:
        'A "Details" disclosure over the technical details (its content), shown as text.',
      forward: "details",
      render: [
        el("button", { part: "detailsTrigger", children: [text(call("getDetailsLabel"))] }),
        when(call("isOpen"), [el("pre", { part: "details", ref: "details", children: [slot()] })]),
      ],
    },
  },
});
