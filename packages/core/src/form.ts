import { semanticPart, type WeiDOMProps } from "./dom";

/**
 * On the inputs that carry a composite control's value in a form (a select, a rating, a slider …):
 * the ID of the element a person uses — its trigger, its field, its group — which is where
 * assistive technology lands. A failed submit focuses it, and an error summary links to it, not to
 * the hidden input.
 */
export const FORM_CONTROL_ATTRIBUTE = "data-wui-control";

/**
 * On a composite control's unnamed input — the one that tells the form a required value is
 * missing, and that a value changed — the name of the value it speaks for.
 */
export const FORM_NAME_ATTRIBUTE = "data-wui-name";

export interface HiddenFormControlOptions {
  component: string;
  name?: string;
  value: string;
  disabled?: boolean;
  required?: boolean;
  /** The ID of the element a person uses (see `FORM_CONTROL_ATTRIBUTE`). */
  controlId?: string;
}

/** Framework-neutral form serialization contract for composite controls. */
export function createHiddenFormControl(options: HiddenFormControlOptions): WeiDOMProps {
  return {
    attributes: {
      ...semanticPart(options.component, "hiddenInput"),
      type: "hidden",
      name: options.name,
      value: options.value,
      disabled: options.disabled || undefined,
      "data-required": options.required ? "" : undefined,
      [FORM_CONTROL_ATTRIBUTE]: options.controlId,
      "aria-hidden": true,
    },
  };
}

/**
 * A value as one field of a form carries it: a list's entries joined with commas (a slider's
 * `20,80`), anything else as text; nothing as the empty text.
 */
export function formValueText(value: unknown): string {
  if (value === undefined || value === null) return "";
  return Array.isArray(value) ? value.join(",") : String(value);
}

export function isFormValuePresent(value: unknown): boolean {
  return value !== undefined && value !== null && String(value).length > 0;
}

/** An element, as far as the form reads one: structural, so Core needs no DOM library. */
interface ElementLike {
  getAttribute?: (name: string) => string | null;
  contains?: (other: unknown) => boolean;
  querySelector?: (selector: string) => unknown;
  querySelectorAll?: (selector: string) => ArrayLike<unknown>;
  ownerDocument?: { getElementById?: (id: string) => unknown } | null;
  focus?: (options?: { preventScroll?: boolean }) => void;
  tabIndex?: number;
  name?: unknown;
  value?: unknown;
}

const asElement = (value: unknown): ElementLike | undefined =>
  typeof value === "object" && value !== null ? (value as ElementLike) : undefined;

const attribute = (element: ElementLike | undefined, name: string): string | undefined => {
  const value = element?.getAttribute?.(name);
  return typeof value === "string" && value !== "" ? value : undefined;
};

/**
 * The name a form control speaks for: its own `name`, or, for a composite control's unnamed input,
 * the name it carries in `FORM_NAME_ATTRIBUTE`.
 */
export function formControlName(control: unknown): string | undefined {
  const element = asElement(control);
  if (typeof element?.name === "string" && element.name !== "") return element.name;
  return attribute(element, FORM_NAME_ATTRIBUTE);
}

/** The element a person uses of the composite control whose form input is `control`, if any. */
export function formControlTarget(control: unknown): unknown {
  const element = asElement(control);
  const id = attribute(element, FORM_CONTROL_ATTRIBUTE);
  if (id === undefined) return undefined;
  return element?.ownerDocument?.getElementById?.(id) ?? undefined;
}

const within = (outer: unknown, inner: unknown): boolean => {
  const element = asElement(outer);
  return inner !== null && inner !== undefined && (outer === inner || !!element?.contains?.(inner));
};

/**
 * The form input that speaks for the control `event` came from. A native control speaks for
 * itself, and so does a composite control's own form input. Focus leaving a part of a composite
 * control (`focusout`, from its trigger or one of its stars) speaks through the composite's form
 * input, found in `scope` — and for nothing (`null`) when focus only moved on to another of its
 * parts. Anything else: `undefined`.
 */
export function formControlOf(
  event: { target?: unknown; relatedTarget?: unknown; type?: string },
  scope?: unknown,
): unknown {
  const target = asElement(event.target);
  if (target === undefined) return undefined;
  if (formControlName(target) !== undefined || attribute(target, FORM_CONTROL_ATTRIBUTE))
    return target;
  const inputs = asElement(scope)?.querySelectorAll?.(`[${FORM_CONTROL_ATTRIBUTE}]`);
  if (inputs === undefined) return undefined;
  for (const input of Array.from(inputs)) {
    const control = formControlTarget(input);
    if (control === undefined || !within(control, target)) continue;
    // Focus that moves on within the composite control has not left it.
    return within(control, event.relatedTarget) ? null : input;
  }
  return undefined;
}

/**
 * Tells the form that a composite control's value changed, as a native control's own `input`
 * event would: an `input` event that bubbles from its form input. The form checks it again then,
 * once it has shown an error. Call it after the input holds the new value.
 */
export function announceFormValue(input: unknown): void {
  const element = input as Partial<EventTarget> & {
    ownerDocument?: { defaultView?: { Event?: typeof Event } | null } | null;
  };
  const EventType = element?.ownerDocument?.defaultView?.Event;
  if (typeof element?.dispatchEvent !== "function" || EventType === undefined) return;
  element.dispatchEvent(new EventType("input", { bubbles: true }));
}

/** Where focus goes inside a control that is not focusable itself, in order of preference. */
const FOCUS_INSIDE = [
  '[tabindex="0"]:not([disabled])',
  'input[type="radio"]:checked:not([disabled])',
  'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])',
];

/**
 * Focuses `element` — a control a failed submit or an error summary sends a person to — or, when
 * it is a group that takes no focus itself (a radio group, a rating), the part of it that does:
 * the one the keyboard would land on. Returns whether anything was focused.
 */
export function focusFormControl(element: unknown): boolean {
  const control = asElement(element);
  if (control === undefined || typeof control.focus !== "function") return false;
  if (typeof control.tabIndex !== "number" || control.tabIndex >= 0) {
    control.focus();
    return true;
  }
  for (const selector of FOCUS_INSIDE) {
    const inside = asElement(control.querySelector?.(selector));
    if (typeof inside?.focus === "function") {
      inside.focus();
      return true;
    }
  }
  control.focus();
  return true;
}
