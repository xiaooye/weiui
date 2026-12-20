// Generated from packages/core/src/blueprint/components/splitter.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated dbb0cfef58d2af4a
"use client";
import type { SplitterController, SplitterOrientation } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
} from "react";
import { useSplitter } from "../../headless/components/Splitter/use-splitter";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { createItemIndex } from "../../headless/utils/items";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** What Splitter gives its parts: a new object each render, so that each reads the controller afresh. */
const SplitterContext = /* @__PURE__ */ createContext<{
  readonly controller: SplitterController;
} | null>(null);

/** An item's place among Splitter's items, which Core's keys walk. */
const SplitterItems = /* @__PURE__ */ createItemIndex("Splitter");

/** The props SplitterPanel declares, gathered for the controller. */
interface SplitterPanelFields {
  readonly minSize: number;
  readonly maxSize: number;
  readonly defaultSize: number | undefined;
  readonly collapsible: boolean;
  readonly collapsedSize: number;
  readonly label: string | undefined;
}

export interface SplitterProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "asChild" | "children" | "defaultSizes" | "onSizesChange" | "orientation" | "sizes"
  > {
  /** `"horizontal"` sets the panels side by side; `"vertical"`, one above the other. */
  orientation?: SplitterOrientation;
  /**
   * The owner's sizes, while it holds one: shown as given, and changes are only reported. With
   * `onSizesChange`, the owner holds it.
   */
  sizes?: readonly number[];
  /**
   * The sizes at first, in percent, one per panel. Without them, or when the number of panels
   * changes, each panel takes its `defaultSize` and the rest share what is left evenly.
   */
  defaultSizes?: readonly number[];
  /** Called with the sizes an interaction asks for. */
  onSizesChange?: (sizes: number[]) => void;
  /** SplitterPanel parts arranged with draggable boundaries between them. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const Splitter = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SplitterProps>(function Splitter(
    {
      orientation = "horizontal",
      sizes,
      defaultSizes,
      onSizesChange,
      asChild = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    let splitterPanelFields: SplitterPanelFields[] = [];
    const controller = useSplitter({
      id: rest.id,
      get panels() {
        return splitterPanelFields;
      },
      orientation,
      sizes,
      defaultSizes,
      onSizesChange,
    });
    const content = children;
    const { nodes: numbered, fields: splitterPanelDeclared } =
      SplitterItems.number<SplitterPanelFields>(content, [SplitterPanel], [], {
        minSize: 10,
        maxSize: 90,
        defaultSize: undefined,
        collapsible: false,
        collapsedSize: 0,
        label: undefined,
      });
    splitterPanelFields = splitterPanelDeclared;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest),
      className: cn(
        "wui-splitter",
        orientation === "vertical" && "wui-splitter--vertical",
        className,
      ),
    } as const;
    return (
      <SplitterContext.Provider value={{ controller }}>
        {asChild ? (
          <Slot ref={ref} {...elementProps}>
            {numbered}
          </Slot>
        ) : (
          <div ref={ref} {...elementProps}>
            {numbered}
          </div>
        )}
      </SplitterContext.Provider>
    );
  }),
  { displayName: "Splitter" },
);

/**
 * A panel of the splitter, and the separator after it (unless it is the last), which resizes it.
 */
export interface SplitterPanelProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "children" | "collapsedSize" | "collapsible" | "defaultSize" | "label" | "maxSize" | "minSize"
  > {
  /** Its smallest size, in percent. */
  minSize?: number;
  /** Its largest size, in percent. */
  maxSize?: number;
  /** Its size at first, in percent; without one, it shares what the others leave. */
  defaultSize?: number;
  /** Enter or a double click on a separator beside it collapses it, and again restores it. */
  collapsible?: boolean;
  /** Its size collapsed, in percent. */
  collapsedSize?: number;
  /**
   * Its name, which the separator after it takes; without one, the separator is named by the
   * panel's content.
   */
  label?: string;
  /** Content of the resizable panel. */
  children?: ReactNode;
}

/**
 * A panel of the splitter, and the separator after it (unless it is the last), which resizes it.
 */
export const SplitterPanel = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SplitterPanelProps>(function SplitterPanel(
    {
      minSize = 10,
      maxSize = 90,
      defaultSize,
      collapsible = false,
      collapsedSize = 0,
      label,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const root = requireRoot(useContext(SplitterContext), "Splitter", "SplitterPanel");
    const controller = root.controller;
    const index = SplitterItems.useIndex("SplitterPanel");
    const panelRef = useRef<HTMLDivElement>(null);
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, panelRef), [ref]);
    return (
      <>
        <div
          ref={setRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getPanelProps(index), rest)}
          className={cn("wui-splitter__panel", className)}
        >
          {children}
        </div>
        {index < controller.getSizes()?.length - 1 ? (
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getHandleProps(index))}
            className={cn("wui-splitter__handle", className)}
          >
            <div className="wui-splitter__handle-dot" />
          </div>
        ) : null}
      </>
    );
  }),
  { displayName: "SplitterPanel" },
);
