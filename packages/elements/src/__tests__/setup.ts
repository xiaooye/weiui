import { defineAllAi } from "../ai/index";
import { defineAll } from "../index";

// jsdom has `ElementInternals`, but not its form half. A page has both; the stand-ins record what
// an element hands the form, so the tests can read it back.
const internals = (globalThis as { ElementInternals?: { prototype: object } }).ElementInternals;
if (internals !== undefined) {
  const prototype = internals.prototype as Record<string, unknown>;
  if (typeof prototype.setFormValue !== "function")
    prototype.setFormValue = function (this: { formValue?: unknown }, value: unknown) {
      this.formValue = value;
    };
  if (typeof prototype.setValidity !== "function")
    prototype.setValidity = function (
      this: { validityFlags?: unknown; validityMessage?: unknown },
      flags: unknown,
      message: unknown,
    ) {
      this.validityFlags = flags;
      this.validityMessage = message;
    };
}

defineAll();
defineAllAi();
