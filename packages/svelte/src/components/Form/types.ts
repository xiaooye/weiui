// Generated from packages/core/src/blueprint/components/form.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated a9cd396b00fe26dd
import type { FormFirstCheck, FormOutput, StandardSchemaV1 } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface FormProps
  extends Omit<
    SvelteHTMLElements["form"],
    | "children"
    | "id"
    | "schema"
    | "nativeConstraints"
    | "firstCheck"
    | "values"
    | "onValidSubmit"
    | "onInvalidSubmit"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** What the whole form's values must be. Its output is what `onValidSubmit` receives. */
  schema?: StandardSchemaV1;
  /** Also check the platform's constraints (`required`, `pattern`, `type` …). */
  nativeConstraints?: boolean;
  /** When a field is first checked. */
  firstCheck?: FormFirstCheck;
  /**
   * The values, when the owner holds them; read from the form's controls (`FormData`) otherwise.
   * A name given more than once (checkboxes) reads as a list.
   */
  values?: unknown;
  /**
   * Called with the values once a submit passes every check: the schema's output, when there is
   * one. Without it, a form that passes is submitted as the platform would.
   */
  onValidSubmit?: (
    values: FormOutput<StandardSchemaV1 | undefined>,
    details: { submitter: unknown },
  ) => void;
  /** Called with the errors, by name, after a submit fails. */
  onInvalidSubmit?: (errors: Readonly<Record<string, string>>) => void;
  /** The content. */
  children?: Snippet;
}

/**
 * The errors of the enclosing `Form`, after a submit has failed: a heading and a link to each
 * invalid control. Hidden while there are none.
 */
export interface FormErrorSummaryProps
  extends Omit<SvelteHTMLElements["div"], "children" | "title"> {
  /**
   * The heading; how many problems there are, by default. The `title` slot can stand in for it. A
   * snippet can stand in for the text.
   */
  title?: string | Snippet;
}
