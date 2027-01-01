// Generated from packages/core/src/blueprint/components/ai/source-card.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated b5c41957e8e95871
"use client";
import type { SourceCardController, SourcePart } from "@weiui/core/ai";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  useMemo,
  useRef,
} from "react";
import { useSourceCard } from "../../../ai/headless/activity/SourceCard/use-source-card";
import { domProps } from "../../../headless/utils/dom-props";
import { mergeRefs } from "../../../headless/utils/merge-refs";

/** What SourceCard gives its parts: a new object each render, so that each reads the controller afresh. */
const SourceCardContext = /* @__PURE__ */ createContext<{
  readonly controller: SourceCardController;
} | null>(null);

export interface SourceCardProps
  extends Omit<
    HTMLAttributes<HTMLElement>,
    "allowedProtocols" | "children" | "icon" | "linkTarget" | "onOpen" | "source"
  > {
  source: SourcePart;
  linkTarget?: "_blank" | "_self";
  allowedProtocols?: readonly string[];
  /** Called when the card is activated; alone (no valid URL), it makes the card a button. */
  onOpen?: () => void;
  /** The content of its `icon` slot. */
  icon?: ReactNode;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const SourceCard = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, SourceCardProps>(function SourceCard(
    { source, linkTarget = "_blank", allowedProtocols, onOpen, icon, children, className, ...rest },
    ref,
  ) {
    const rootRef = useRef<HTMLElement>(null);
    const controller = useSourceCard({
      id: rest.id,
      source,
      onOpen: onOpen !== undefined ? () => onOpen?.() : undefined,
      linkTarget,
      allowedProtocols,
    });
    const setRef = useMemo(() => mergeRefs<HTMLElement>(ref, rootRef), [ref]);
    return (
      <SourceCardContext.Provider value={{ controller }}>
        {controller.getElement() === "a" ? (
          <a
            ref={setRef as Ref<HTMLAnchorElement>}
            {...domProps<ComponentPropsWithoutRef<"a">>(controller.getRootProps(), rest)}
            className={className}
          >
            <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getIconProps())}>
              {icon}
            </span>
            <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getTitleProps())}>
              {controller.getTitle()}
            </span>
            <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getKindProps())}>
              {controller.getKindText()}
            </span>
            {!controller.getHostProps()?.attributes?.hidden ? (
              <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getHostProps())}>
                {controller.getHost()}
              </span>
            ) : null}
            {!controller.getNewTabProps()?.attributes?.hidden ? (
              <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getNewTabProps())}>
                {controller.getNewTabText()}
              </span>
            ) : null}
          </a>
        ) : controller.getElement() === "button" ? (
          <button
            ref={setRef as Ref<HTMLButtonElement>}
            {...domProps<ComponentPropsWithoutRef<"button">>(controller.getRootProps(), rest)}
            className={className}
          >
            <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getIconProps())}>
              {icon}
            </span>
            <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getTitleProps())}>
              {controller.getTitle()}
            </span>
            <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getKindProps())}>
              {controller.getKindText()}
            </span>
            {!controller.getHostProps()?.attributes?.hidden ? (
              <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getHostProps())}>
                {controller.getHost()}
              </span>
            ) : null}
            {!controller.getNewTabProps()?.attributes?.hidden ? (
              <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getNewTabProps())}>
                {controller.getNewTabText()}
              </span>
            ) : null}
          </button>
        ) : (
          <div
            ref={setRef as Ref<HTMLDivElement>}
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
            className={className}
          >
            <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getIconProps())}>
              {icon}
            </span>
            <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getTitleProps())}>
              {controller.getTitle()}
            </span>
            <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getKindProps())}>
              {controller.getKindText()}
            </span>
            {!controller.getHostProps()?.attributes?.hidden ? (
              <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getHostProps())}>
                {controller.getHost()}
              </span>
            ) : null}
            {!controller.getNewTabProps()?.attributes?.hidden ? (
              <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getNewTabProps())}>
                {controller.getNewTabText()}
              </span>
            ) : null}
          </div>
        )}
      </SourceCardContext.Provider>
    );
  }),
  { displayName: "SourceCard" },
);
