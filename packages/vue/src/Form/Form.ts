// Generated from packages/core/src/blueprint/components/form.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated b42b9b459322fd1e
import {
  createFormValidationController,
  type FormFirstCheck,
  type FormOutput,
  type FormValidationController,
  formStrings,
  type StandardSchemaV1,
} from "@weiui/core";
import {
  defineComponent,
  Fragment,
  h,
  type PropType,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const FormContext =
  /* @__PURE__ */ createContext<BindingOf<FormValidationController<unknown>>>("Form");

export const Form = /* @__PURE__ */ defineComponent({
  name: "WuiForm",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /** What the whole form's values must be. Its output is what `onValidSubmit` receives. */
    schema: { type: Object as PropType<StandardSchemaV1> },
    /** Also check the platform's constraints (`required`, `pattern`, `type` …). */
    nativeConstraints: { type: Boolean, default: true },
    /** When a field is first checked. */
    firstCheck: { type: String as PropType<FormFirstCheck>, default: "submit" },
    /**
     * The values, when the owner holds them; read from the form's controls (`FormData`)
     * otherwise. A name given more than once (checkboxes) reads as a list.
     */
    values: { type: null as unknown as PropType<unknown> },
    /**
     * Called with the values once a submit passes every check: the schema's output, when there is
     * one. Without it, a form that passes is submitted as the platform would.
     */
    onValidSubmit: {
      type: Function as PropType<
        (values: FormOutput<StandardSchemaV1 | undefined>, details: { submitter: unknown }) => void
      >,
    },
    /** Called with the errors, by name, after a submit fails. */
    onInvalidSubmit: {
      type: Function as PropType<(errors: Readonly<Record<string, string>>) => void>,
    },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const env = useConfig();
    const generatedId = useId();
    const binding = bindController(() =>
      createFormValidationController({
        id: () => props.id ?? generatedId,
        schema: props.schema,
        nativeConstraints: () => props.nativeConstraints,
        firstCheck: () => props.firstCheck,
        values: () => props.values,
        get onValidSubmit() {
          return props.onValidSubmit;
        },
        get onInvalidSubmit() {
          return props.onInvalidSubmit;
        },
        strings: () => stringsOf(env, "form", formStrings),
        locale: () => env().locale,
      }),
    );
    FormContext.provide(binding);
    return () => {
      const controller = binding.read();
      return h(
        "form",
        { ...partProps(controller.getFormProps(), attrs), class: ["wui-form", attrs.class] },
        [
          slots.default?.(),
          h(
            "div",
            { ...partProps(controller.getStatusProps()), class: "wui-sr-only" },
            binding.state.value.announcement,
          ),
        ],
      );
    };
  },
});

/**
 * The errors of the enclosing `Form`, after a submit has failed: a heading and a link to each
 * invalid control. Hidden while there are none.
 */
export const FormErrorSummary = /* @__PURE__ */ defineComponent({
  name: "WuiFormErrorSummary",
  inheritAttrs: false,
  props: {
    /**
     * The heading; how many problems there are, by default. The `title` slot can stand in for it.
     */
    title: String,
  },
  slots: Object as SlotsType<{ title?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = FormContext.use("FormErrorSummary");
    return () => {
      const controller = root.read();
      return h(
        "div",
        {
          ...partProps(controller.getSummaryProps(), attrs),
          class: ["wui-form-summary", attrs.class],
        },
        [
          h(
            "p",
            { ...partProps(controller.getSummaryTitleProps()), class: "wui-form-summary__title" },
            slots.title?.() ?? props.title ?? controller.getSummaryText(),
          ),
          h("ul", { class: "wui-form-summary__list" }, [
            root.state.value.formErrors.map((message) =>
              h(Fragment, { key: message }, [h("li", null, message)]),
            ),
            controller
              .getErrors()
              .map((error) =>
                h(Fragment, { key: error?.name }, [
                  h(
                    "li",
                    null,
                    h(
                      "a",
                      { ...partProps(controller.getSummaryLinkProps(error?.name)) },
                      error?.message,
                    ),
                  ),
                ]),
              ),
          ]),
        ],
      );
    };
  },
});
