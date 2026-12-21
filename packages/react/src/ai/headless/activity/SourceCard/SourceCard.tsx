"use client";
import type { HTMLAttributes, ReactNode } from "react";
import { domProps } from "../../../../headless/utils/dom-props";
import { type UseSourceCardOptions, useSourceCard } from "./use-source-card";

export interface SourceCardProps
  extends UseSourceCardOptions,
    Omit<HTMLAttributes<HTMLElement>, "onClick"> {
  /** An icon or thumbnail, for the eye only: decorative. */
  icon?: ReactNode;
}

/**
 * A source, file or artifact as one card that is one control: a link (its URL checked), a button
 * when only `onOpen` is given, or plain text. Named by its title, described by its kind and host;
 * nothing inside it is interactive.
 */
export function SourceCard({
  id,
  source,
  onOpen,
  linkTarget,
  allowedProtocols,
  icon,
  ...props
}: SourceCardProps) {
  const controller = useSourceCard({ id, source, onOpen, linkTarget, allowedProtocols });
  const Element = controller.getElement();
  const host = controller.getHostProps();
  const newTab = controller.getNewTabProps();
  return (
    <Element {...domProps(controller.getRootProps(), props)}>
      <span {...domProps(controller.getIconProps())}>{icon}</span>
      <span {...domProps(controller.getTitleProps())}>{controller.getTitle()}</span>
      <span {...domProps(controller.getKindProps())}>{controller.getKindText()}</span>
      {host.attributes?.hidden ? null : <span {...domProps(host)}>{controller.getHost()}</span>}
      {newTab.attributes?.hidden ? null : (
        <span {...domProps(newTab)}>{controller.getNewTabText()}</span>
      )}
    </Element>
  );
}
