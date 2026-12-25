// Generated from packages/core/src/blueprint/components/ai/confirmation.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 808688f072daa282
import { focusPart } from "@weiui/core";
import {
  type ConfirmationController,
  type ConfirmationStatus,
  createConfirmationController,
} from "@weiui/core/ai";
import {
  defineComponent,
  h,
  onMounted,
  type PropType,
  ref,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { asChild } from "../binding/as-child";
import { useConfig, useReducedMotion } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed } from "../binding/diagnostics";
import { trapFocus, useSync } from "../binding/page";
import { partProps, useListens, withListener } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const ConfirmationContext = /* @__PURE__ */ createContext<
  BindingOf<ConfirmationController> & {
    readonly title: () => string;
    readonly description: () => string | undefined;
  }
>("Confirmation");

export const Confirmation = /* @__PURE__ */ defineComponent({
  name: "WuiConfirmation",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    title: { type: String, required: true },
    description: String,
    /** Whether the action cannot be undone: a warning, a danger Approve, Deny always first. */
    destructive: { type: Boolean, default: false },
    /** The owner's: the choice once it has acted on it. */
    status: { type: String as PropType<ConfirmationStatus>, required: true },
    /**
     * Whether the action's arguments are still arriving. Approve does nothing until they are
     * complete: no one approves what they have not seen whole.
     */
    streaming: { type: Boolean, default: false },
    approveLabel: String,
    denyLabel: String,
    editLabel: String,
    presentation: { type: String as PropType<"inline" | "dialog">, default: "inline" },
    /** Whether focus moves to it when it appears; a dialog always takes it. */
    focusOnAppear: { type: Boolean, default: false },
    /** The button focus goes to. "approve" is ignored on a destructive confirmation. */
    initialFocus: { type: String as PropType<"deny" | "approve">, default: "deny" },
    /** Whether it says "Approval needed: …" and the decision. */
    announce: { type: Boolean, default: true },
    /**
     * `framed`: a card of its own, its edge in the color of a warning. `bare`: no edge, ground or
     * padding, where what holds it has them; a dialog is framed always.
     */
    variant: { type: String as PropType<"framed" | "bare">, default: "framed" },
  },
  emits: { approve: () => true, deny: () => true, edit: () => true },
  slots: Object as SlotsType<{ default?: () => VNode[]; details?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const readReducedMotion = useReducedMotion();
    const generatedId = useId();
    const root = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createConfirmationController({
        id: props.id ?? generatedId,
        title: () => props.title,
        description: () => props.description,
        destructive: () => props.destructive,
        status: () => props.status,
        streaming: () => props.streaming,
        onApprove: () => emit("approve"),
        onDeny: () => emit("deny"),
        onEdit: listens("edit") ? () => emit("edit") : undefined,
        approveLabel: () => props.approveLabel,
        denyLabel: () => props.denyLabel,
        editLabel: () => props.editLabel,
        presentation: () => props.presentation,
        focusOnAppear: () => props.focusOnAppear,
        initialFocus: () => props.initialFocus,
        announce: () => props.announce,
        strings: () => env().strings?.ai,
        locale: () => env().locale,
        announcer: env().announcer,
        reducedMotion: () => readReducedMotion(),
      }),
    );
    ConfirmationContext.provide({
      ...binding,
      title: () => props.title,
      description: () => props.description,
    });
    onMounted(() => {
      binding.read().appear();
      binding.read().shouldFocusOnAppear()
        ? focusPart(root.value, "confirmation", binding.read().getInitialFocus())
        : undefined;
    });
    useSync(
      () => props.status,
      () =>
        binding.read().syncStatus(props.status) === "result"
          ? focusPart(root.value, "confirmation", "result")
          : undefined,
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(
            controller.getRootProps(),
            withListener(
              { ...attrs, "data-variant": props.variant === "bare" ? "bare" : undefined },
              "onKeydown",
              (event: Event) => {
                if (binding.read().isDialog()) trapFocus(event as KeyboardEvent, root.value);
              },
            ),
          ),
          ref: root,
          ...diagnosed({ overlay: ["Confirmation", "ConfirmationTitle"] }),
          class: [attrs.class],
        },
        slots.default?.() ?? [
          h(ConfirmationTitle, null),
          h(ConfirmationDescription, null),
          slots.details !== undefined
            ? h(ConfirmationDetails, null, () => slots.details?.())
            : null,
          h(ConfirmationActions, null),
          h(ConfirmationResult, null),
        ],
      );
    };
  },
});

/** The title: the confirmation's `title`, unless its content replaces it. */
export const ConfirmationTitle = /* @__PURE__ */ defineComponent({
  name: "WuiConfirmationTitle",
  inheritAttrs: false,
  props: {
    /** The heading's level. */
    headingLevel: { type: Number as PropType<2 | 3 | 4 | 5 | 6>, default: 3 },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = ConfirmationContext.use("ConfirmationTitle");
    return () => {
      const controller = root.read();
      return h(
        `h${props.headingLevel}`,
        { ...partProps(controller.getTitleProps(), attrs), class: [attrs.class] },
        slots.default?.() ?? root.title(),
      );
    };
  },
});

/**
 * The description (the confirmation's `description`, unless its content replaces it), then — for
 * a destructive action — "This can't be undone." Both describe the root.
 */
export const ConfirmationDescription = /* @__PURE__ */ defineComponent({
  name: "WuiConfirmationDescription",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = ConfirmationContext.use("ConfirmationDescription");
    const description = ref<HTMLElement | null>(null);
    return () => {
      const controller = root.read();
      return [
        slots.default !== undefined || root.description() !== undefined
          ? h(
              "p",
              {
                ...partProps(controller.getDescriptionProps(), attrs),
                ref: description,
                class: [attrs.class],
              },
              slots.default?.() ?? root.description(),
            )
          : null,
        !controller.getWarningProps()?.attributes?.hidden
          ? h(
              "p",
              {
                ...partProps(controller.getWarningProps(), { style: attrs.style }),
                class: [attrs.class],
              },
              controller.getWarningText(),
            )
          : null,
      ];
    };
  },
});

/** What the action would do: its arguments, a diff, an "always allow" checkbox. */
export const ConfirmationDetails = /* @__PURE__ */ defineComponent({
  name: "WuiConfirmationDetails",
  inheritAttrs: false,
  props: {
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = ConfirmationContext.use("ConfirmationDetails");
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getDetailsProps(), attrs),
        class: [attrs.class],
      });
    };
  },
});

/**
 * The buttons (Deny, Edit when the owner edits, Approve, unless its content replaces them), while
 * the choice is pending; gone once it is made.
 */
export const ConfirmationActions = /* @__PURE__ */ defineComponent({
  name: "WuiConfirmationActions",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = ConfirmationContext.use("ConfirmationActions");
    return () => {
      const controller = root.read();
      if (controller.getActionsProps()?.attributes?.hidden) return null;
      return h(
        "div",
        { ...partProps(controller.getActionsProps(), attrs), class: [attrs.class] },
        slots.default?.() ?? [
          h(ConfirmationDeny, null),
          controller.canEdit() ? h(ConfirmationEdit, null) : null,
          h(ConfirmationApprove, null),
        ],
      );
    };
  },
});

/** The safe choice: first in order, first to take focus. */
export const ConfirmationDeny = /* @__PURE__ */ defineComponent({
  name: "WuiConfirmationDeny",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = ConfirmationContext.use("ConfirmationDeny");
    return () => {
      const controller = root.read();
      if (!controller.isPending()) return null;
      return h(
        "button",
        {
          ...partProps(controller.getDenyProps(), attrs),
          ...diagnosed({ name: "ConfirmationDeny", visible: "ConfirmationDeny" }),
          class: [attrs.class],
        },
        slots.default?.() ?? controller.getLabels()?.deny,
      );
    };
  },
});

/** Asks to edit, when the owner listens for `edit`. */
export const ConfirmationEdit = /* @__PURE__ */ defineComponent({
  name: "WuiConfirmationEdit",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = ConfirmationContext.use("ConfirmationEdit");
    return () => {
      const controller = root.read();
      if (!(controller.isPending() && controller.canEdit())) return null;
      return h(
        "button",
        {
          ...partProps(controller.getEditProps(), attrs),
          ...diagnosed({ name: "ConfirmationEdit", visible: "ConfirmationEdit" }),
          class: [attrs.class],
        },
        slots.default?.() ?? controller.getLabels()?.edit,
      );
    };
  },
});

/** Approves: last in order; a danger button when destructive; inert while the arguments stream. */
export const ConfirmationApprove = /* @__PURE__ */ defineComponent({
  name: "WuiConfirmationApprove",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = ConfirmationContext.use("ConfirmationApprove");
    return () => {
      const controller = root.read();
      if (!controller.isPending()) return null;
      return h(
        "button",
        {
          ...partProps(controller.getApproveProps(), attrs),
          ...diagnosed({ name: "ConfirmationApprove", visible: "ConfirmationApprove" }),
          class: [attrs.class],
        },
        slots.default?.() ?? controller.getLabels()?.approve,
      );
    };
  },
});

/** The consumer's editor, shown once Edit was chosen. */
export const ConfirmationEditor = /* @__PURE__ */ defineComponent({
  name: "WuiConfirmationEditor",
  inheritAttrs: false,
  props: {
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = ConfirmationContext.use("ConfirmationEditor");
    return () => {
      const controller = root.read();
      if (controller.getEditorProps()?.attributes?.hidden) return null;
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getEditorProps(), attrs),
        class: [attrs.class],
      });
    };
  },
});

/**
 * The decision, once made ("Approved", "Denied" or "Edited", unless its content replaces it);
 * focus moves here when it was on a button that went.
 */
export const ConfirmationResult = /* @__PURE__ */ defineComponent({
  name: "WuiConfirmationResult",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = ConfirmationContext.use("ConfirmationResult");
    return () => {
      const controller = root.read();
      if (controller.getResultProps()?.attributes?.hidden) return null;
      return h(
        "p",
        { ...partProps(controller.getResultProps(), attrs), class: [attrs.class] },
        slots.default?.() ?? controller.getResultText(),
      );
    };
  },
});
