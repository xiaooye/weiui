import {
  createFormValidationController,
  type FormFirstCheck,
  type FormValidationController,
  type FormValues,
  type StandardSchemaV1,
} from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/WeiUIProvider";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useId } from "../../hooks/use-id";

export interface UseFormValidationOptions<Output = FormValues> {
  /** The form's ID; its summary's and status's are derived from it. Generated when absent. */
  id?: string;
  /** What the whole form's values must be. Its output is what `onValidSubmit` receives. */
  schema?: StandardSchemaV1<unknown, Output>;
  /** Also check the platform's constraints (`required`, `pattern`, `type` …). @default true */
  nativeConstraints?: boolean;
  /** When a field is first checked. @default "submit" */
  firstCheck?: FormFirstCheck;
  /** The values, when the owner holds them; read from the form (`FormData`) otherwise. */
  values?: unknown;
  /** Called with the values once a submit passes every check. */
  onValidSubmit?: (values: Output, details: { submitter: unknown }) => void;
  /** Called with the errors, by name, after a submit fails. */
  onInvalidSubmit?: (errors: Readonly<Record<string, string>>) => void;
}

/**
 * Core's form validation, bound to the calling component: it renders again as errors come and go,
 * and the controller reads the options of the latest render.
 */
export function useFormValidation<Output = FormValues>(
  options: UseFormValidationOptions<Output>,
): FormValidationController<Output> {
  const generatedId = useId("form");
  const latest = useLatest(options);
  const text = useLocalizedOptions("form");
  const [controller] = useCoreController(() =>
    createFormValidationController<Output>({
      ...text,
      id: () => latest.current.id ?? generatedId,
      schema: () => latest.current.schema,
      nativeConstraints: () => latest.current.nativeConstraints,
      firstCheck: () => latest.current.firstCheck,
      values: () => latest.current.values,
      // Read as the submit happens: absent then, a passing form goes to the platform.
      get onValidSubmit() {
        const own = latest.current.onValidSubmit;
        return own && ((values: Output, details: { submitter: unknown }) => own(values, details));
      },
      onInvalidSubmit: (errors) => latest.current.onInvalidSubmit?.(errors),
    }),
  );
  return controller;
}
