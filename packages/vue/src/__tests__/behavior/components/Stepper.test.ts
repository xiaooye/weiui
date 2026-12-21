import { expect, it } from "vitest";
import { createApp, defineComponent, nextTick } from "vue";
import { Step, Stepper, StepSeparator } from "../../../index";
import { runBehavior } from "../run";

runBehavior("Stepper");

it("numbers each separator without an index by its place among the separators", async () => {
  const container = document.createElement("div");
  document.body.append(container);
  createApp(
    defineComponent({
      components: { Step, StepSeparator, Stepper },
      template: `<Stepper :default-active-step="1"><Step label="A" /><StepSeparator /><Step label="B" /><StepSeparator /><Step label="C" /></Stepper>`,
    }),
  ).mount(container);
  await nextTick();
  const separators = [...container.querySelectorAll(".wui-step__separator")];
  expect(separators.map((each) => each.hasAttribute("data-completed"))).toEqual([true, false]);
  const indicators = [...container.querySelectorAll(".wui-step__indicator")];
  expect(indicators.map((each) => each.textContent)).toEqual(["✓", "2", "3"]);
  container.remove();
});
