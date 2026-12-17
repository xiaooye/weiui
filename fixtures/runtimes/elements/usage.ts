import { defineButton, WuiButtonElement } from "@weiui/elements/button";

defineButton();
export const isButton = (node: unknown): node is WuiButtonElement =>
  node instanceof WuiButtonElement;
