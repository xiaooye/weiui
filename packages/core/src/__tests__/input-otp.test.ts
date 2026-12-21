import { describe, expect, it, vi } from "vitest";
import { createFieldController, createInputOTPController } from "../index";

/** A slot's native input, as far as the controller reads it, and the code's focusable slots. */
function code(length: number) {
  const slots = Array.from({ length }, () => ({
    value: "",
    focus: vi.fn(),
    select: vi.fn(),
    closest: (selector: string) => (selector.includes('"root"') ? root : null),
    querySelectorAll: () => [] as unknown[],
  }));
  const root = {
    closest: () => root,
    focus: vi.fn(),
    querySelectorAll: (selector: string) => (selector.includes('"slot"') ? slots : []),
  };
  return { root, slots };
}

type Slots = ReturnType<typeof code>["slots"];
const typeInto = (
  controller: ReturnType<typeof createInputOTPController>,
  slots: Slots,
  index: number,
  char: string,
) => {
  const slot = slots[index];
  if (slot) slot.value = char;
  controller.getSlotProps(index).listeners?.input?.({ currentTarget: slot });
};
const press = (
  controller: ReturnType<typeof createInputOTPController>,
  slots: Slots,
  index: number,
  key: string,
) => {
  const event = { key, currentTarget: slots[index], preventDefault: vi.fn() };
  controller.getSlotProps(index).listeners?.keydown?.(event);
  return event;
};

describe("input-otp: the slots", () => {
  it("is a group of slots, each labelled, the first one open to a one-time code", () => {
    const controller = createInputOTPController({ length: 3, defaultValue: "12" });
    expect(controller.getRootProps().attributes).toMatchObject({
      "data-wui-component": "input-otp",
      "data-part": "root",
      role: "group",
      "aria-label": "One-time password",
    });
    expect(controller.getSlotProps(0).attributes).toMatchObject({
      type: "text",
      maxlength: 1,
      value: "1",
      "aria-label": "Digit 1",
      autocomplete: "one-time-code",
      inputmode: "numeric",
      disabled: undefined,
    });
    expect(controller.getSlotProps(2).attributes).toMatchObject({
      value: "",
      "aria-label": "Digit 3",
      autocomplete: undefined,
    });
  });

  it("asks for a text keyboard when letters are allowed, and disables every slot together", () => {
    for (const pattern of ["alphanumeric", /^[A-F]$/] as const) {
      expect(createInputOTPController({ pattern }).getSlotProps(0).attributes?.inputmode).toBe(
        "text",
      );
    }
    const controller = createInputOTPController({ disabled: true });
    expect(controller.getSlotProps(0).attributes).toMatchObject({
      disabled: true,
      "data-disabled": "",
    });
    expect(controller.getRootProps().attributes?.["data-disabled"]).toBe("");
  });

  it("cuts the value to the length, and names where the groups part", () => {
    const controller = createInputOTPController({
      length: 4,
      defaultValue: "123456",
      groups: [2, 2],
    });
    expect(controller.getValue()).toBe("1234");
    expect([0, 1, 2, 3].map((index) => controller.hasSeparatorAfter(index))).toEqual([
      false,
      true,
      false,
      false,
    ]);
    expect(controller.getSeparatorProps().attributes?.["aria-hidden"]).toBe(true);
    expect(createInputOTPController({ groups: [6] }).hasSeparatorAfter(2)).toBe(false);
  });
});

describe("input-otp: typing", () => {
  it("takes a character, reports it, and moves on to the next slot", () => {
    const { slots } = code(4);
    const onValueChange = vi.fn();
    const controller = createInputOTPController({ length: 4, onValueChange });
    typeInto(controller, slots, 0, "5");
    expect(onValueChange).toHaveBeenCalledWith("5");
    expect(controller.getValue()).toBe("5");
    expect(slots[1]?.focus).toHaveBeenCalled();
  });

  it("keeps the last character typed into a slot that held one", () => {
    const { slots } = code(4);
    const controller = createInputOTPController({ length: 4, defaultValue: "1" });
    typeInto(controller, slots, 0, "17");
    expect(controller.getValue()).toBe("7");
  });

  it("turns away a character the pattern does not take", () => {
    const { slots } = code(4);
    const onValueChange = vi.fn();
    const numeric = createInputOTPController({ length: 4, onValueChange });
    typeInto(numeric, slots, 0, "a");
    expect(onValueChange).not.toHaveBeenCalled();
    // The field is left showing what the slot holds, not the character turned away.
    expect(slots[0]?.value).toBe("");
    const custom = createInputOTPController({ length: 4, pattern: /^[A-F]$/, onValueChange });
    typeInto(custom, slots, 0, "z");
    expect(onValueChange).not.toHaveBeenCalled();
    typeInto(custom, slots, 0, "B");
    expect(onValueChange).toHaveBeenCalledWith("B");
    const letters = createInputOTPController({ length: 4, pattern: "alphanumeric", onValueChange });
    typeInto(letters, slots, 0, "a");
    expect(onValueChange).toHaveBeenLastCalledWith("a");
  });

  it("completes when the last slot is filled, and not before", () => {
    const { slots } = code(3);
    const onComplete = vi.fn();
    const controller = createInputOTPController({ length: 3, onComplete });
    typeInto(controller, slots, 0, "1");
    typeInto(controller, slots, 1, "2");
    expect(onComplete).not.toHaveBeenCalled();
    typeInto(controller, slots, 2, "3");
    expect(onComplete).toHaveBeenCalledWith("123");
    // Focus went to slot 3 when slot 2 was filled; nothing follows the last slot.
    expect(slots[2]?.focus).toHaveBeenCalledTimes(1);
  });

  it("leaves the value to an owner that holds it, and reports what it asks for", () => {
    const { slots } = code(3);
    const onValueChange = vi.fn();
    const controller = createInputOTPController({ length: 3, value: () => "9", onValueChange });
    typeInto(controller, slots, 1, "4");
    expect(onValueChange).toHaveBeenCalledWith("94");
    expect(controller.getValue()).toBe("9");
    expect(controller.getState().value).toBe("");
  });
});

describe("input-otp: keys", () => {
  it("Backspace clears a filled slot where it is", () => {
    const { slots } = code(4);
    const onValueChange = vi.fn();
    const controller = createInputOTPController({ length: 4, defaultValue: "12", onValueChange });
    press(controller, slots, 1, "Backspace");
    expect(onValueChange).toHaveBeenLastCalledWith("1");
    expect(slots[0]?.focus).not.toHaveBeenCalled();
  });

  it("Backspace in an empty slot clears the one before it, and goes back to it", () => {
    const { slots } = code(4);
    const onValueChange = vi.fn();
    const controller = createInputOTPController({ length: 4, defaultValue: "12", onValueChange });
    press(controller, slots, 2, "Backspace");
    expect(onValueChange).toHaveBeenLastCalledWith("1");
    expect(slots[1]?.focus).toHaveBeenCalled();
    onValueChange.mockClear();
    press(createInputOTPController({ length: 4, onValueChange }), slots, 0, "Backspace");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("the arrows move between slots, and stop at the ends", () => {
    const { slots } = code(3);
    const controller = createInputOTPController({ length: 3 });
    const left = press(controller, slots, 1, "ArrowLeft");
    expect(left.preventDefault).toHaveBeenCalled();
    expect(slots[0]?.focus).toHaveBeenCalled();
    press(controller, slots, 1, "ArrowRight");
    expect(slots[2]?.focus).toHaveBeenCalled();
    const first = press(controller, slots, 0, "ArrowLeft");
    const last = press(controller, slots, 2, "ArrowRight");
    expect(first.preventDefault).not.toHaveBeenCalled();
    expect(last.preventDefault).not.toHaveBeenCalled();
  });
});

describe("input-otp: paste", () => {
  const paste = (
    controller: ReturnType<typeof createInputOTPController>,
    slots: Slots,
    text: string,
  ) => {
    const event = {
      currentTarget: slots[0],
      clipboardData: { getData: () => text },
      preventDefault: vi.fn(),
    };
    controller.getSlotProps(0).listeners?.paste?.(event);
    return event;
  };

  it("distributes the pasted characters, up to the length, and focuses the slot after them", () => {
    const { slots } = code(4);
    const onValueChange = vi.fn();
    const controller = createInputOTPController({ length: 4, onValueChange });
    const event = paste(controller, slots, " 12 3 ");
    expect(event.preventDefault).toHaveBeenCalled();
    expect(onValueChange).toHaveBeenCalledWith("123");
    expect(slots[3]?.focus).toHaveBeenCalled();
    paste(controller, slots, "123456");
    expect(onValueChange).toHaveBeenLastCalledWith("1234");
    expect(slots[3]?.focus).toHaveBeenCalledTimes(2);
  });

  it("keeps only the characters the pattern takes, and completes on a full paste", () => {
    const { slots } = code(3);
    const onComplete = vi.fn();
    const controller = createInputOTPController({ length: 3, onComplete });
    // The paste is cut to the length first, then filtered: "1a2" gives "12".
    paste(controller, slots, "1a2b3");
    expect(controller.getValue()).toBe("12");
    expect(onComplete).not.toHaveBeenCalled();
    paste(controller, slots, "123");
    expect(onComplete).toHaveBeenCalledWith("123");
  });
});

describe("input-otp: focus", () => {
  it("knows which slot has focus, selects its character, and forgets it on blur", () => {
    const { slots } = code(3);
    const controller = createInputOTPController({ length: 3 });
    controller.getSlotProps(1).listeners?.focus?.({ currentTarget: slots[1] });
    expect(slots[1]?.select).toHaveBeenCalled();
    expect(controller.getState().active).toBe(1);
    expect(controller.getSlotProps(1).attributes?.["data-highlighted"]).toBe("");
    expect(controller.getSlotProps(0).attributes?.["data-highlighted"]).toBeUndefined();
    controller.getSlotProps(0).listeners?.blur?.({});
    expect(controller.getState().active).toBe(1);
    controller.getSlotProps(1).listeners?.blur?.({});
    expect(controller.getState().active).toBeUndefined();
  });
});

describe("input-otp: a slot is cleared and filled where it is", () => {
  it("Backspace in a filled slot clears that slot and leaves the others where they are", () => {
    const { slots } = code(4);
    const onValueChange = vi.fn();
    const controller = createInputOTPController({ length: 4, defaultValue: "1234", onValueChange });
    press(controller, slots, 1, "Backspace");
    expect(onValueChange).toHaveBeenLastCalledWith("134");
    expect(controller.getSlotProps(0).attributes?.value).toBe("1");
    expect(controller.getSlotProps(1).attributes?.value).toBe("");
    expect(controller.getSlotProps(2).attributes?.value).toBe("3");
    expect(controller.getSlotProps(3).attributes?.value).toBe("4");
    // Focus stays: it is a deletion in place.
    expect(slots[0]?.focus).not.toHaveBeenCalled();
    expect(slots[2]?.focus).not.toHaveBeenCalled();
  });

  it("Backspace in the first slot clears it alone", () => {
    const { slots } = code(3);
    const controller = createInputOTPController({ length: 3, defaultValue: "123" });
    press(controller, slots, 0, "Backspace");
    expect(controller.getSlotProps(0).attributes?.value).toBe("");
    expect(controller.getSlotProps(1).attributes?.value).toBe("2");
    expect(controller.getSlotProps(2).attributes?.value).toBe("3");
  });

  it("typing into a slot puts the character in that slot, past a slot left empty too", () => {
    const { slots } = code(4);
    const onValueChange = vi.fn();
    const controller = createInputOTPController({ length: 4, defaultValue: "1", onValueChange });
    typeInto(controller, slots, 3, "9");
    expect(controller.getSlotProps(0).attributes?.value).toBe("1");
    expect(controller.getSlotProps(1).attributes?.value).toBe("");
    expect(controller.getSlotProps(2).attributes?.value).toBe("");
    expect(controller.getSlotProps(3).attributes?.value).toBe("9");
    expect(onValueChange).toHaveBeenLastCalledWith("19");
  });

  it("completes only when every slot holds a character", () => {
    const { slots } = code(3);
    const onComplete = vi.fn();
    const controller = createInputOTPController({ length: 3, defaultValue: "123", onComplete });
    press(controller, slots, 0, "Backspace");
    expect(onComplete).not.toHaveBeenCalled();
    typeInto(controller, slots, 0, "7");
    expect(onComplete).toHaveBeenCalledWith("723");
  });

  it("types a character over the one a slot holds, and moves on", () => {
    const { slots } = code(3);
    const controller = createInputOTPController({ length: 3, defaultValue: "123" });
    typeInto(controller, slots, 1, "9");
    expect(controller.getValue()).toBe("193");
    expect(slots[2]?.focus).toHaveBeenCalled();
  });
});

describe("input-otp: its name and its form", () => {
  it("is named by its owner, or by the strings table", () => {
    expect(
      createInputOTPController({ label: "Verification code" }).getRootProps().attributes,
    ).toMatchObject({
      role: "group",
      "aria-label": "Verification code",
    });
    expect(createInputOTPController().getRootProps().attributes?.["aria-label"]).toBe(
      "One-time password",
    );
  });

  it("is named by its field's label, unless its owner names it or the field renders no label", () => {
    const field = createFieldController({ id: "code", labelled: true });
    const inField = createInputOTPController({ field }).getRootProps().attributes;
    expect(inField?.["aria-labelledby"]).toBe(field.getIds().label);
    expect(inField?.["aria-label"]).toBeUndefined();
    // The owner's own name stands.
    const named = createInputOTPController({ field, label: "PIN" }).getRootProps().attributes;
    expect(named?.["aria-label"]).toBe("PIN");
    expect(named?.["aria-labelledby"]).toBeUndefined();
    // A field without a label names nothing.
    const bare = createInputOTPController({
      field: createFieldController({ id: "bare" }),
    }).getRootProps().attributes;
    expect(bare?.["aria-label"]).toBe("One-time password");
    expect(bare?.["aria-labelledby"]).toBeUndefined();
  });

  it("goes back to its first code on reset", () => {
    const { slots } = code(4);
    const onValueChange = vi.fn();
    const controller = createInputOTPController({ length: 4, defaultValue: "12", onValueChange });
    typeInto(controller, slots, 2, "3");
    controller.reset();
    expect(controller.getValue()).toBe("12");
    expect(onValueChange).toHaveBeenLastCalledWith("12");
  });
});
