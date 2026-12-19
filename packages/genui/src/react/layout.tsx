"use client";

/*
 * Group A's adapters, the small structural opt-in components: Spacer, AspectRatio, AvatarGroup,
 * VisuallyHidden, Label, SearchInput, TooltipProvider, Portal; and Form. Plain mapping, as
 * `adapters.tsx`: `@weiui/genui/react/extended` brings them into a bundle, the default entry never
 * does.
 */

import type { JsonObject } from "../format";
import {
  type Adapter,
  type AdapterProps,
  Contents,
  omit,
  open,
  plain,
  withAccessibleName,
} from "./adapters";

/**
 * GenUI's form check as the Standard Schema WeiUI's Form validates with: its errors are the Form's
 * by the controls' names (a Field of the same `name` shows its own), its output the values GenUI
 * collected. Whatever the Form reads from its controls is not what is submitted.
 */
const genuiSchema = (checkForm: AdapterProps["checkForm"]) => ({
  "~standard": {
    version: 1 as const,
    vendor: "weiui-genui",
    validate: () => {
      const found = checkForm();
      return "values" in found
        ? { value: found.values }
        : { issues: found.errors.map(({ name, message }) => ({ message, path: [name] })) };
    },
  },
});

export const layoutAdapters: Readonly<Record<string, Adapter>> = {
  // WeiUI's Form is the form element: GenUI collects and checks, the Form shows the errors.
  Form: {
    uses: ["Form"],
    submits: true,
    render: ({ C, props, attrs, children, fire, checkForm }) => {
      const Form = open(C.Form);
      return (
        <Form
          {...props}
          {...attrs}
          schema={genuiSchema(checkForm)}
          onValidSubmit={(values: JsonObject) => fire("submit", values)}
        >
          {children}
        </Form>
      );
    },
  },
  Spacer: plain("Spacer", false),
  AspectRatio: plain("AspectRatio"),
  AvatarGroup: plain("AvatarGroup"),
  VisuallyHidden: plain("VisuallyHidden"),
  Label: plain("Label"),
  SearchInput: {
    uses: ["SearchInput"],
    render: ({ C, props, attrs, state }) => {
      const SearchInput = open(C.SearchInput);
      return (
        <SearchInput
          {...withAccessibleName(omit(props, "value"))}
          {...attrs}
          value={typeof state?.value === "string" ? state.value : ""}
          onChange={(event: { target: { value: string } }) => state?.set(event.target.value)}
        />
      );
    },
  },
  // TooltipProvider and Portal draw no element of their own: the node's attributes go on a
  // box-less one around them. What a Portal holds renders at the end of the page (of the region,
  // in a contained interface: nothing until that end is there), where each child carries its
  // own node's attributes.
  TooltipProvider: {
    uses: ["TooltipProvider"],
    render: ({ C, props, attrs, children }) => {
      const Provider = open(C.TooltipProvider);
      return (
        <Contents attrs={attrs}>
          <Provider {...props}>{children}</Provider>
        </Contents>
      );
    },
  },
  Portal: {
    uses: ["Portal"],
    render: ({ C, attrs, children, container }) => {
      const Portal = open(C.Portal);
      return (
        <Contents attrs={attrs}>
          {container === null ? null : (
            <Portal {...(container === undefined ? {} : { container })}>{children}</Portal>
          )}
        </Contents>
      );
    },
  },
};
