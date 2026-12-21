// Generated from packages/core/src/blueprint/components/command-palette.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 66812db440ba2c2f
"use client";
import {
  type CommandPaletteController,
  type CommandPaletteFilter,
  type CommandPaletteItem,
  type CommandPaletteRecent,
  commandPaletteStrings as commandPaletteDefaults,
  formatShortcut,
  isShortcutDefinition,
  kbdStrings as kbdDefaults,
  sayInRegion,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type InputEvent as ReactInputEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useCommandPalette } from "../../headless/components/CommandPalette/use-command-palette";
import { useAccessibleNameRef, useOverlayNameRef } from "../../headless/hooks/use-diagnostics";
import { useEnvironment } from "../../headless/hooks/use-environment";
import { useFocusTrap } from "../../headless/hooks/use-focus-trap";
import { useOutsidePress } from "../../headless/hooks/use-outside-press";
import { useUnanchoredLayer } from "../../headless/hooks/use-overlay-layer";
import { useFocusMoves } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { PopupPortal, usePortalTarget } from "../../headless/utils/popup-portal";
import { useFormat, useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";
import { Spinner } from "../Spinner/Spinner";

/** What CommandPalette gives its parts: a new object each render, so that each reads the controller afresh. */
const CommandPaletteContext = /* @__PURE__ */ createContext<{
  readonly controller: CommandPaletteController<CommandPaletteItem>;
} | null>(null);

/**
 * The palette: a modal dialog, shown while open, that Ctrl/⌘+K anywhere on the page opens and
 * closes.
 */
export interface CommandPaletteProps
  extends Omit<
    ComponentPropsWithoutRef<"dialog">,
    | "children"
    | "emptyState"
    | "emptyText"
    | "filter"
    | "inline"
    | "items"
    | "label"
    | "loading"
    | "loadingLabel"
    | "modal"
    | "onInteractOutside"
    | "onOpenChange"
    | "onSelect"
    | "open"
    | "placeholder"
    | "recent"
    | "to"
  > {
  items: readonly CommandPaletteItem<ReactNode>[];
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported. With
   * `onOpenChange`, the owner holds it.
   */
  open?: boolean;
  /** A command was chosen: by a press, Enter, or its shortcut. */
  onSelect?: (item: CommandPaletteItem<ReactNode>) => void;
  /**
   * The search, read each time it is needed (Core imports no library: a fuzzy ranking comes in
   * here). While there is none, `commandContains` narrows the list without reordering it.
   */
  filter?: CommandPaletteFilter<CommandPaletteItem<ReactNode>>;
  /** Where recent commands are kept. While there is none, no command is remembered. */
  recent?: CommandPaletteRecent;
  /** While true, the list shows its loading status (`getLoadingProps`) and no command. */
  loading?: boolean;
  /** The dialog's accessible name. */
  label?: string;
  /**
   * Whether the palette is modal, as a dialog is: the content says so in `aria-modal`, and the
   * runtime keeps the page behind from scrolling and focus inside. Not modal, the page behind stays
   * usable; Escape and a press outside still close it.
   */
  modal?: boolean;
  /** What the empty search field reads. Default: the strings table's. */
  placeholder?: string;
  /** What the list reads when no command matches. Default: the strings table's. */
  emptyText?: string;
  /** What it says while `loading`. Default: the strings table's. */
  loadingLabel?: string;
  /** Called when a press lands outside the palette. Call `event.preventDefault()` to keep it open. */
  onInteractOutside?: (event: MouseEvent) => void;
  /**
   * Where the open content is rendered (a CSS selector) where the browser has no top layer for it.
   * In the top layer it is rendered where it is written.
   */
  to?: string;
  /** Render the open content where it is written instead of moving it to `to`. */
  inline?: boolean;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** The content of its `emptyState` slot. */
  emptyState?: ReactNode;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/**
 * The palette: a modal dialog, shown while open, that Ctrl/⌘+K anywhere on the page opens and
 * closes.
 */
export const CommandPalette = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDialogElement, CommandPaletteProps>(function CommandPalette(
    {
      items,
      open,
      onSelect,
      filter,
      recent,
      loading = false,
      label,
      modal = true,
      placeholder,
      emptyText,
      loadingLabel,
      onInteractOutside,
      to = "body",
      inline = false,
      onOpenChange,
      emptyState,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const commandPaletteStrings = useGroupStrings("commandPalette", commandPaletteDefaults);
    const platform = useEnvironment("platform");
    const kbdStrings = useGroupStrings("kbd", kbdDefaults);
    const format = useFormat();
    const elementRef = useRef<HTMLDialogElement>(null);
    const statusRef = useRef<HTMLSpanElement>(null);
    const controller = useCommandPalette({
      id: rest.id,
      items,
      open,
      onOpenChange,
      onSelect,
      filter,
      recent,
      loading,
      label,
      modal,
    });
    const portalTarget = usePortalTarget(to, inline);
    const shown = controller.isOpen() && portalTarget !== undefined;
    useOutsidePress([elementRef], controller, shown, onInteractOutside, "release");
    useFocusMoves(shown, elementRef);
    const overlayRef = useRef<HTMLDivElement>(null);
    const { native } = useUnanchoredLayer(elementRef, shown, {
      modal: controller.isModal(),
      lockScroll: controller.isModal(),
      onDismiss: () => controller.close(),
      backdrop: overlayRef,
    });
    useFocusTrap(elementRef, shown && controller.isModal());
    const effect0 = controller.isOpen();
    useEffect(() => {
      if (!effect0) return undefined;
      const release: unknown = controller.opened();
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller, effect0]);
    const effect1 = controller.isOpen() && loading;
    const effect1Arg0 = loadingLabel ?? commandPaletteStrings.loading;
    useEffect(() => {
      if (!effect1) return undefined;
      const release: unknown = sayInRegion(statusRef.current, effect1Arg0);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [effect1, effect1Arg0]);
    const setRef = useMemo(() => mergeRefs<HTMLDialogElement>(ref, elementRef), [ref]);
    const overlayNameRef = useOverlayNameRef<HTMLDialogElement>(
      "CommandPalette",
      undefined,
      setRef,
    );
    const nameRef = useAccessibleNameRef<HTMLDialogElement>(
      "CommandPalette",
      false,
      overlayNameRef,
    );
    if (!controller.isOpen()) return null;
    return (
      <CommandPaletteContext.Provider value={{ controller }}>
        <PopupPortal layer={{ native: native || portalTarget === null, container: portalTarget }}>
          {native || !controller.isModal() ? null : (
            <div
              ref={overlayRef}
              {...domProps(controller.getOverlayProps())}
              className="wui-command-overlay"
            />
          )}
          <dialog
            ref={nameRef}
            {...domProps<ComponentPropsWithoutRef<"dialog">>(controller.getContentProps(), rest)}
            className={cn("wui-command", className)}
          >
            <div className="wui-command__input-wrapper">
              <span aria-hidden="true" className="wui-command__icon">
                {"⌕"}
              </span>
              <input
                {...domProps<ComponentPropsWithoutRef<"input">>(controller.getInputProps(), {
                  placeholder: placeholder ?? commandPaletteStrings.placeholder,
                  onInput: (event: ReactInputEvent<HTMLInputElement>) => {
                    controller.setQuery(
                      (
                        event.currentTarget as
                          | HTMLInputElement
                          | HTMLTextAreaElement
                          | HTMLSelectElement
                      ).value,
                    );
                  },
                })}
                className="wui-command__input"
              />
            </div>
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getListProps())}
              className="wui-command__list"
            >
              {!loading && !(controller.getGroups().length === 0)
                ? controller.getGroups().map((group) => (
                    <Fragment key={group.key}>
                      <div
                        {...domProps<ComponentPropsWithoutRef<"div">>(
                          controller.getGroupProps(group),
                        )}
                      >
                        {group.label ? (
                          <div
                            {...domProps<ComponentPropsWithoutRef<"div">>(
                              controller.getGroupLabelProps(group),
                            )}
                            className="wui-command__group-label"
                          >
                            {group.label}
                          </div>
                        ) : null}
                        {group.entries.map((entry) => (
                          <Fragment key={entry.item?.id}>
                            <div
                              {...domProps<ComponentPropsWithoutRef<"div">>(
                                controller.getItemProps(entry.index),
                              )}
                              className="wui-command__item"
                            >
                              {entry.item?.icon ? (
                                <span aria-hidden="true" className="wui-command__item-icon">
                                  {entry.item?.icon}
                                </span>
                              ) : null}
                              <span className="wui-command__item-label">{entry.item?.label}</span>
                              {entry.item?.shortcut != null ? (
                                <span className="wui-command__item-shortcut">
                                  {isShortcutDefinition(entry.item?.shortcut) ? (
                                    <>
                                      <span aria-hidden="true">
                                        {
                                          formatShortcut(
                                            entry.item?.shortcut,
                                            platform,
                                            kbdStrings,
                                            format,
                                          )?.text
                                        }
                                      </span>
                                      <span className="wui-sr-only">
                                        {
                                          formatShortcut(
                                            entry.item?.shortcut,
                                            platform,
                                            kbdStrings,
                                            format,
                                          )?.label
                                        }
                                      </span>
                                    </>
                                  ) : (
                                    entry.item?.shortcut
                                  )}
                                </span>
                              ) : null}
                            </div>
                          </Fragment>
                        ))}
                      </div>
                    </Fragment>
                  ))
                : null}
            </div>
            {loading ? (
              <div className="wui-command-palette__loading">
                <span aria-hidden="true">
                  <Spinner size="sm" label="" />
                </span>
                <span aria-hidden="true" className="wui-command-palette__loading-label">
                  {loadingLabel ?? commandPaletteStrings.loading}
                </span>
                <span
                  ref={statusRef}
                  {...domProps<ComponentPropsWithoutRef<"span">>(controller.getLoadingProps())}
                  className="wui-sr-only"
                />
              </div>
            ) : null}
            {!loading && controller.getGroups().length === 0
              ? (emptyState ?? (
                  <div
                    {...domProps<ComponentPropsWithoutRef<"div">>(controller.getEmptyProps())}
                    className="wui-command__empty"
                  >
                    {emptyText ?? commandPaletteStrings.empty}
                  </div>
                ))
              : null}
          </dialog>
        </PopupPortal>
      </CommandPaletteContext.Provider>
    );
  }),
  { displayName: "CommandPalette" },
);
