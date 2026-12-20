// Generated from packages/core/src/blueprint/components/form.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated c874f6ce7101a5ad
"use client";
import type {
  FormFirstCheck,
  FormOutput,
  FormValidationController,
  StandardSchemaV1,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useContext,
} from "react";
import { FormValidationContext } from "../../headless/components/Form/form-context";
import { useFormValidation } from "../../headless/components/Form/use-form-validation";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

/** What Form gives its parts: a new object each render, so that each reads the controller afresh. */
export const FormContext = /* @__PURE__ */ createContext<{
  readonly controller: FormValidationController<unknown>;
} | null>(null);

export interface FormProps<Schema extends StandardSchemaV1 | undefined = undefined>
  extends Omit<
    ComponentPropsWithoutRef<"form">,
    | "children"
    | "firstCheck"
    | "nativeConstraints"
    | "onInvalidSubmit"
    | "onValidSubmit"
    | "schema"
    | "values"
  > {
  /** What the whole form's values must be. Its output is what `onValidSubmit` receives. */
  schema?: Schema;
  /** Also check the platform's constraints (`required`, `pattern`, `type` …). */
  nativeConstraints?: boolean;
  /** When a field is first checked. */
  firstCheck?: FormFirstCheck;
  /**
   * The values, when the owner holds them; read from the form's controls (`FormData`) otherwise. A
   * name given more than once (checkboxes) reads as a list.
   */
  values?: unknown;
  /**
   * Called with the values once a submit passes every check: the schema's output, when there is
   * one. Without it, a form that passes is submitted as the platform would.
   */
  onValidSubmit?: (values: FormOutput<Schema>, details: { submitter: unknown }) => void;
  /** Called with the errors, by name, after a submit fails. */
  onInvalidSubmit?: (errors: Readonly<Record<string, string>>) => void;
  /** Fields, validation messages and submit controls in the form. */
  children?: ReactNode;
}

export const Form = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLFormElement, FormProps<StandardSchemaV1 | undefined>>(
    function Form(
      {
        schema,
        nativeConstraints = true,
        firstCheck = "submit",
        values,
        onValidSubmit,
        onInvalidSubmit,
        children,
        className,
        ...rest
      },
      ref,
    ) {
      const controller = useFormValidation({
        id: rest.id,
        schema,
        nativeConstraints,
        firstCheck,
        values,
        onValidSubmit,
        onInvalidSubmit,
      });
      return (
        <FormValidationContext.Provider value={controller}>
          <FormContext.Provider value={{ controller }}>
            <form
              ref={ref}
              {...domProps<ComponentPropsWithoutRef<"form">>(controller.getFormProps(), rest)}
              className={cn("wui-form", className)}
            >
              {children}
              <div
                {...domProps<ComponentPropsWithoutRef<"div">>(controller.getStatusProps())}
                className="wui-sr-only"
              >
                {controller.getState().announcement}
              </div>
            </form>
          </FormContext.Provider>
        </FormValidationContext.Provider>
      );
    },
  ),
  { displayName: "Form" },
) as unknown as (<Schema extends StandardSchemaV1 | undefined = undefined>(
  props: FormProps<Schema> & RefAttributes<HTMLFormElement>,
) => ReactElement | null) & { displayName: string };

/**
 * The errors of the enclosing `Form`, after a submit has failed: a heading and a link to each
 * invalid control. Hidden while there are none.
 */
export interface FormErrorSummaryProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children" | "title"> {
  /** The heading; how many problems there are, by default. The `title` slot can stand in for it. */
  title?: string | ReactNode;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/**
 * The errors of the enclosing `Form`, after a submit has failed: a heading and a link to each
 * invalid control. Hidden while there are none.
 */
export const FormErrorSummary = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, FormErrorSummaryProps>(function FormErrorSummary(
    { title, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(FormContext), "Form", "FormErrorSummary");
    const controller = root.controller;
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getSummaryProps(), rest)}
        className={cn("wui-form-summary", className)}
      >
        <p
          {...domProps<ComponentPropsWithoutRef<"p">>(controller.getSummaryTitleProps())}
          className="wui-form-summary__title"
        >
          {title ?? title ?? controller.getSummaryText()}
        </p>
        <ul className="wui-form-summary__list">
          {controller.getState().formErrors.map((message) => (
            <Fragment key={message}>
              <li>{message}</li>
            </Fragment>
          ))}
          {controller.getErrors().map((error) => (
            <Fragment key={error.name}>
              <li>
                <a
                  {...domProps<ComponentPropsWithoutRef<"a">>(
                    controller.getSummaryLinkProps(error.name),
                  )}
                >
                  {error.message}
                </a>
              </li>
            </Fragment>
          ))}
        </ul>
      </div>
    );
  }),
  { displayName: "FormErrorSummary" },
);
