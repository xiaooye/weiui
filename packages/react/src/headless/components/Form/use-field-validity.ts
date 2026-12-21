import { fieldValidityProps, type WeiDOMProps } from "@weiui/core";
import { useContext } from "react";
import { FieldContext, FieldControllerContext } from "../Field/field-context";
import { useFormValidationContext, useFormValidationState } from "./form-context";

/**
 * What the element a person uses of a composite control — its trigger, its field, its group —
 * carries of the control's validity: its field's error when it sits in one (invalid, described by
 * the error), or else whether its form found the value `name` invalid. Returns what adds that to
 * the element's own props; its own ID, disabled state and description stay.
 */
export function useFieldValidity(name: string | undefined): (props: WeiDOMProps) => WeiDOMProps {
  // The field's state changes as it renders again: reading it renders the control again with it.
  useContext(FieldContext);
  const field = useContext(FieldControllerContext);
  const form = useFormValidationContext();
  const state = useFormValidationState(form);
  const invalid = name !== undefined && state?.errors[name] !== undefined;
  return (props) => fieldValidityProps(props, field, invalid);
}
