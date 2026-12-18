import { describe, expect, it, vi } from "vitest";
import {
  createRatingController,
  type PartElement,
  partSelector,
  type RatingOptions,
} from "../index";

function rating(options: Partial<RatingOptions> = {}) {
  return createRatingController({ id: "r", ...options });
}

/** A page of one rating, as far as the controller reads it: the root and its stars. */
function page(count: number) {
  const asked: string[] = [];
  const root: PartElement = {
    focus: vi.fn(),
    closest: () => root,
    querySelectorAll: (selector) => {
      asked.push(selector);
      return stars;
    },
  };
  const stars: PartElement[] = Array.from({ length: count }, () => ({
    focus: vi.fn(),
    closest: () => root,
    querySelectorAll: () => [],
  }));
  return { root, stars, asked };
}

function press(
  controller: ReturnType<typeof rating>,
  key: string,
  star: number,
  currentTarget: unknown = {},
) {
  const event = { key, currentTarget, preventDefault: vi.fn() };
  controller.getItemProps(star).listeners?.keydown?.(event);
  return event;
}

describe("rating: picking a star", () => {
  it("gives the star's rating, and reports it", () => {
    const onValueChange = vi.fn();
    const controller = rating({ onValueChange });
    controller.pick(3);
    expect(controller.getValue()).toBe(3);
    expect(onValueChange).toHaveBeenLastCalledWith(3);
  });

  it("gives half a star for the first half, where halves are allowed", () => {
    const halves = rating({ allowHalf: true });
    halves.pick(3, true);
    expect(halves.getValue()).toBe(2.5);
    const whole = rating();
    whole.pick(3, true);
    expect(whole.getValue()).toBe(3);
  });

  it("clears the rating when the current one is picked again, where that is allowed", () => {
    const controller = rating({ defaultValue: 3, allowClear: true });
    controller.pick(4);
    expect(controller.getValue()).toBe(4);
    controller.pick(4);
    expect(controller.getValue()).toBe(0);
    expect(rating({ defaultValue: 3 }).getItemProps(3).attributes).toMatchObject({
      "aria-checked": true,
    });
  });

  it("tells the halves of a star apart by measuring it on a click", () => {
    const star = {};
    const measure = vi.fn(() => ({ left: 100, width: 44 }));
    const controller = rating({ allowHalf: true, measure });
    const click = (clientX: number) => ({ currentTarget: star, clientX });

    controller.getItemProps(3).listeners?.click?.(click(110));
    expect(measure).toHaveBeenCalledWith(star);
    expect(controller.getValue()).toBe(2.5);
    controller.getItemProps(3).listeners?.click?.(click(140));
    expect(controller.getValue()).toBe(3);

    // Without halves, a star is not measured at all.
    const whole = rating({ measure });
    measure.mockClear();
    whole.getItemProps(2).listeners?.click?.(click(101));
    expect(measure).not.toHaveBeenCalled();
    expect(whole.getValue()).toBe(2);
  });

  it("changes nothing while disabled or read-only", () => {
    const onValueChange = vi.fn();
    for (const options of [{ disabled: true }, { readOnly: true }]) {
      const controller = rating({ ...options, defaultValue: 2, onValueChange });
      controller.getItemProps(4).listeners?.click?.({});
      controller.pick(4);
      expect(press(controller, "ArrowRight", 2).preventDefault).not.toHaveBeenCalled();
      controller.getItemProps(4).listeners?.pointerenter?.({});
      expect(controller.getValue()).toBe(2);
      expect(controller.getItemState(4).hovered).toBe(false);
    }
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("rating: keyboard", () => {
  it("steps the rating with the arrows, within 0 and max, and moves focus with it", () => {
    const { root, stars, asked } = page(5);
    const controller = rating({ defaultValue: 3 });
    const target = stars[2];

    expect(press(controller, "ArrowRight", 3, target).preventDefault).toHaveBeenCalled();
    expect(controller.getValue()).toBe(4);
    expect(stars[3]?.focus).toHaveBeenCalled();
    expect(asked).toEqual([partSelector("rating", "item")]);

    press(controller, "ArrowUp", 4, target);
    press(controller, "ArrowLeft", 3, target);
    expect(controller.getValue()).toBe(2);
    press(controller, "End", 2, target);
    press(controller, "ArrowDown", 5, target);
    expect(controller.getValue()).toBe(5);
    expect(stars[4]?.focus).toHaveBeenCalled();
    press(controller, "Home", 5, target);
    expect(controller.getValue()).toBe(1);
    expect(stars[0]?.focus).toHaveBeenCalled();
    press(controller, "ArrowLeft", 1, target);
    expect(controller.getValue()).toBe(0);
    expect(press(controller, "Enter", 1, target).preventDefault).not.toHaveBeenCalled();
    expect(root.focus).not.toHaveBeenCalled();
  });

  it("steps by half a star where halves are allowed", () => {
    const controller = rating({ defaultValue: 3, allowHalf: true });
    press(controller, "ArrowRight", 3);
    expect(controller.getValue()).toBe(3.5);
    press(controller, "Home", 4);
    expect(controller.getValue()).toBe(0.5);
  });

  it("mirrors the left and right arrows right to left", () => {
    const controller = rating({ defaultValue: 3, direction: () => "rtl" });
    press(controller, "ArrowLeft", 3);
    expect(controller.getValue()).toBe(4);
    press(controller, "ArrowRight", 4);
    press(controller, "ArrowRight", 3);
    expect(controller.getValue()).toBe(2);
  });
});

describe("rating: who holds the value", () => {
  it("shows the owner's rating and only asks, when the owner holds it", () => {
    let held = 2;
    const onValueChange = vi.fn();
    const controller = rating({ value: () => held, onValueChange });
    const before = controller.getState();
    controller.pick(4);
    expect(onValueChange).toHaveBeenLastCalledWith(4);
    expect(controller.getValue()).toBe(2);
    expect(controller.getState()).toBe(before);
    held = 4;
    expect(controller.getItemProps(4).attributes).toMatchObject({ "aria-checked": true });
  });

  it("reads how many stars when it needs to, so the owner can change it", () => {
    let max = 5;
    const controller = rating({ max: () => max });
    expect(controller.getItems()).toEqual([1, 2, 3, 4, 5]);
    max = 3;
    expect(controller.getItems()).toEqual([1, 2, 3]);
    press(controller, "End", 1);
    expect(controller.getValue()).toBe(3);
  });
});

describe("rating: ARIA and data", () => {
  it("is a radio group of stars, named and marked", () => {
    expect(rating().getRootProps().attributes).toMatchObject({
      role: "radiogroup",
      "aria-label": "Rating",
      "data-wui-component": "rating",
      "data-part": "root",
    });
    expect(
      rating({ label: "Quality", disabled: true, readOnly: true }).getRootProps().attributes,
    ).toMatchObject({
      "aria-label": "Quality",
      "aria-readonly": true,
      "data-disabled": "",
      "data-readonly": "",
    });
    // Read-only is said to assistive technology only while it holds.
    expect(rating({}).getRootProps().attributes?.["aria-readonly"]).toBeUndefined();
  });

  it("names each star by its rating, and lets the rated one take focus", () => {
    const controller = rating({ defaultValue: 3 });
    expect(controller.getItemProps(1).attributes).toMatchObject({
      role: "radio",
      type: "button",
      "aria-label": "1 star",
      "aria-checked": false,
      tabindex: -1,
      "data-filled": "",
    });
    expect(controller.getItemProps(3).attributes).toMatchObject({
      "aria-label": "3 stars",
      "aria-checked": true,
      tabindex: 0,
    });
    expect(rating().getItemProps(1).attributes).toMatchObject({ tabindex: 0 });
  });

  it("shows a half star, and names it by the rating", () => {
    const controller = rating({ allowHalf: true, defaultValue: 2.5 });
    expect(controller.getItemState(3)).toEqual({
      checked: false,
      filled: false,
      half: true,
      hovered: false,
    });
    expect(controller.getItemProps(3).attributes).toMatchObject({
      "aria-label": "2.5 stars",
      "data-half": "",
      tabindex: 0,
    });
    expect(controller.getItemState(2).filled).toBe(true);
  });

  it("previews the rating under the pointer without changing it", () => {
    const controller = rating({ defaultValue: 1 });
    controller.getItemProps(4).listeners?.pointerenter?.({});
    expect(controller.getItems().map((star) => controller.getItemState(star).hovered)).toEqual([
      true,
      true,
      true,
      true,
      false,
    ]);
    expect(controller.getItemProps(2).attributes?.["data-hover"]).toBe("");
    expect(controller.getValue()).toBe(1);
    controller.getItemProps(4).listeners?.pointerleave?.({});
    expect(controller.getItemState(1).hovered).toBe(false);
  });

  it("disables every star with the control", () => {
    expect(rating({ disabled: true }).getItemProps(2).attributes).toMatchObject({
      disabled: true,
      "data-disabled": "",
    });
  });
});

describe("rating syncValue", () => {
  it("puts the held rating back without reporting it, even when read-only", () => {
    const onValueChange = vi.fn();
    const control = rating({ defaultValue: 4, readOnly: true, onValueChange });
    control.syncValue(1);
    expect(control.getValue()).toBe(1);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
