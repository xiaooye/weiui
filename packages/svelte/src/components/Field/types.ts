// Generated from packages/core/src/blueprint/components/field.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 50f56675a6e8d963
import type { StandardSchemaV1 } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface FieldProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "error"
    | "success"
    | "validating"
    | "required"
    | "disabled"
    | "name"
    | "validate"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** The error message. A field with one is invalid, and shows it. */
  error?: string;
  /** `true`, or a message: the field reports success. An error takes its place. */
  success?: boolean | string;
  /** A check is pending. */
  validating?: boolean;
  required?: boolean;
  /** Disables the field's control. */
  disabled?: boolean;
  /** The `name` of the field's control: what its form's values and errors are keyed by. */
  name?: string;
  /**
   * What the field's value must be: a Standard Schema (Zod, Valibot, ArkType …). In a form, it is
   * checked with the form; a lone field checks it itself, first as focus leaves the control, then
   * as it changes once it shows an error. An `error` given directly still wins.
   */
  validate?: StandardSchemaV1;
  /** The content. */
  children?: Snippet;
}

export interface FieldLabelProps extends Omit<SvelteHTMLElements["label"], "children"> {
  /** The content. */
  children?: Snippet;
}

export interface FieldDescriptionProps extends Omit<SvelteHTMLElements["p"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/**
 * Wires its single child, a control of any kind, to the field: its ID, what describes it, its
 * validity, disabled and required state. What the child says of itself stands.
 */
export interface FieldControlProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The consumer's own element, given the part's props to spread on it. */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
