/*
 * A stepper: steps numbered by their place, the current one marked. With an owner that listens for
 * changes of the step (`v-model:activeStep`), its steps can be picked, by click or by Enter / Space.
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  el,
  eq,
  fallback,
  from,
  get,
  index,
  listensChange,
  math,
  or,
  prop,
  slot,
  slotted,
  text,
  when,
} from "../format";

/** A step's or a separator's place: the one it is given, else its place among its kind. */
const at = fallback(prop("index"), index);

/** Where the step stands: `active`, and `completed` (before the current one, not in error). */
const step = call("getStepState", at, prop("error"));

export const stepper = blueprint({
  // "Step": the prefix its parts share — Stepper, Step, StepSeparator, as React names them.
  name: "Step",
  controller: "Stepper",
  options: {
    activeStep: asModel({ current: call("getActiveStep") }),
    orientation: asProp(),
    // As React's: the steps can be picked while the owner hears of a pick.
    clickable: from(listensChange("activeStep")),
  },
  parts: {
    Stepper: {
      childrenDescription:
        "Step and StepSeparator parts representing progress through the sequence.",
      tag: "div",
      part: "root",
      class: [
        "wui-stepper",
        { class: "wui-stepper--vertical", when: eq(prop("orientation"), "vertical") },
      ],
      // Each step's index is its place among the stepper's steps; each separator's, its place among
      // the separators: the step it follows.
      numbers: ["Step", "StepSeparator"],
    },
    Step: {
      childrenDescription: "Label and supporting content of the step.",
      description: "One step: its indicator (its number, a check once completed), its label.",
      tag: "div",
      part: "step",
      class: ["wui-step"],
      args: [at, prop("error")],
      props: {
        index: {
          type: "number",
          optional: true,
          description: "Its place (0-based); without one, its place among the stepper's steps.",
        },
        label: { type: "string", description: "Its label; the `label` slot can stand in for it." },
        description: {
          type: "string",
          description:
            "Secondary text below the label; the `description` slot can stand in for it.",
        },
        error: { type: "boolean", description: "In error: an error mark instead of its number." },
      },
      children: [
        el("div", {
          class: ["wui-step__indicator"],
          children: [
            when(
              prop("error"),
              [slot({ name: "errorIcon", fallback: ["!"] })],
              [
                when(
                  get(step, "completed"),
                  [slot({ name: "completedIcon", fallback: ["✓"] })],
                  [slot({ name: "icon", fallback: [text(math("+", at, 1))] })],
                ),
              ],
            ),
          ],
        }),
        el("div", {
          children: [
            el("div", {
              class: ["wui-step__label"],
              children: [slot({ name: "label", fallback: [text(prop("label"))] })],
            }),
            when(or(prop("description"), slotted("description")), [
              el("div", {
                class: ["wui-step__description"],
                children: [slot({ name: "description", fallback: [text(prop("description"))] })],
              }),
            ]),
          ],
        }),
        slot(),
      ],
    },
    StepSeparator: {
      description: "The line from one step to the next: completed once the stepper is past it.",
      tag: "div",
      part: "separator",
      class: ["wui-step__separator"],
      args: [at],
      props: {
        index: {
          type: "number",
          optional: true,
          description:
            "The step it follows (0-based); without one, its place among the stepper's separators.",
        },
      },
      children: [],
    },
  },
});
