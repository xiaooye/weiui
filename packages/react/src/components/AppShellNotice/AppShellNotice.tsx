// Generated from packages/core/src/blueprint/components/app-shell-notice.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated b5ea43f13ec6d2dd
"use client";
import type { AppShellNoticeController } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useAppShellNotice } from "../../headless/components/AppShellNotice/use-app-shell-notice";
import { useFollowing } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { ToastPortal } from "../../headless/utils/popup-portal";
import { cn } from "../../utils/cn";
import { AppShellContext } from "../AppShell/AppShell";

/** What AppShellNotice gives its parts: a new object each render, so that each reads the controller afresh. */
const AppShellNoticeContext = /* @__PURE__ */ createContext<{
  readonly controller: AppShellNoticeController;
} | null>(null);

/**
 * One line at the edge of the dock, in the middle of the content, or of the pane open over it.
 * Keep it on the page, closed, and open it with its words: it keeps no time of its own.
 */
export interface AppShellNoticeProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "above" | "action" | "children" | "label" | "onAction" | "onHold" | "open" | "urgent"
  > {
  /** Whether it says something. */
  open?: boolean;
  /** What it says. */
  label?: string;
  /** What can be done about it, as a button after the words: "Undo". */
  action?: string;
  /** Has a screen reader say it at once, over what it is reading: something was not saved. */
  urgent?: boolean;
  /**
   * What floats over the page at that edge, such as a small window that goes on playing: the line
   * stands above one it would cover.
   */
  above?: readonly Element[];
  /** Called when its button is pressed. */
  onAction?: () => void;
  /**
   * Called with `true` as a pointer or focus comes onto it, and with `false` once neither is on it,
   * or it has closed: the time it is given stands still in between.
   */
  onHold?: (held: boolean) => void;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/**
 * One line at the edge of the dock, in the middle of the content, or of the pane open over it.
 * Keep it on the page, closed, and open it with its words: it keeps no time of its own.
 */
export const AppShellNotice = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, AppShellNoticeProps>(function AppShellNotice(
    {
      open = false,
      label,
      action,
      urgent = false,
      above,
      onAction,
      onHold,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const appShell = useContext(AppShellContext);
    const elementRef = useRef<HTMLDivElement>(null);
    const wordsRef = useRef<HTMLSpanElement>(null);
    const controller = useAppShellNotice({
      open,
      label,
      action,
      urgent,
      above,
      onAction: () => onAction?.(),
      onHold: (held: boolean) => onHold?.(held),
    });
    const effect0 = [open, label, action, urgent, above];
    const effect0Arg0 = appShell?.controller;
    useFollowing(effect0, () =>
      controller.update(elementRef.current, wordsRef.current, effect0Arg0),
    );
    const effect1Arg0 = appShell?.controller;
    useEffect(() => {
      controller.update(elementRef.current, wordsRef.current, effect1Arg0);
    });
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, elementRef), [ref]);
    return (
      <AppShellNoticeContext.Provider value={{ controller }}>
        <ToastPortal>
          <div
            ref={setRef}
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
            className={cn("wui-app-shell-notice", className)}
          >
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getBodyProps())}
              className="wui-app-shell-notice__body"
            >
              <span
                ref={wordsRef}
                {...domProps<ComponentPropsWithoutRef<"span">>(controller.getWordsProps())}
              />
              {controller.getAction() != null ? (
                <button
                  {...domProps<ComponentPropsWithoutRef<"button">>(controller.getActionProps())}
                  className="wui-app-shell-notice__action"
                >
                  {controller.getAction()}
                </button>
              ) : null}
            </div>
          </div>
        </ToastPortal>
      </AppShellNoticeContext.Provider>
    );
  }),
  { displayName: "AppShellNotice" },
);
