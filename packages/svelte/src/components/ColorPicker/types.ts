// Generated from packages/core/src/blueprint/components/color-picker.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 7ee24c391b3aca3b
import type { ColorPickerFormat } from "@weiui/core";
import type { SvelteHTMLElements } from "svelte/elements";

export interface ColorPickerProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "value"
    | "defaultValue"
    | "disabled"
    | "label"
    | "showAlpha"
    | "defaultAlpha"
    | "format"
    | "onFormatChange"
    | "swatches"
    | "showFormatToggle"
    | "name"
    | "form"
    | "variant"
    | "onValueChange"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported.
   * `bind:value`.
   */
  value?: string;
  /** The color at first, when the picker holds it itself. */
  defaultValue?: string;
  disabled?: boolean;
  /** The picker's accessible name. */
  label?: string;
  /** Whether there is an alpha slider: it fades the preview, and its changes report `rgba()`. */
  showAlpha?: boolean;
  /** The opacity at first, 0–1. */
  defaultAlpha?: number;
  /** The owner's output format; as `value`, the picker then only reports what it asks for. */
  format?: ColorPickerFormat;
  onFormatChange?: (format: ColorPickerFormat) => void;
  /**
   * The swatches' colors, in the order they are shown: the swatch list is then one tab stop (the
   * chosen swatch, else the first) whose arrow keys, Home and End choose another.
   */
  swatches?: readonly string[];
  /** Offers the output formats (hex, rgb, hsl, oklch) as a group of radios. */
  showFormatToggle?: boolean;
  /** The name the color is submitted under with a form, as it is output. */
  name?: string;
  /** The ID of the form the color is submitted with, when not the one it is in. */
  form?: string;
  /** @remarks Whether the picker appears inline or in a popover opened by its trigger. */
  variant?: "popover" | "inline";
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
}
