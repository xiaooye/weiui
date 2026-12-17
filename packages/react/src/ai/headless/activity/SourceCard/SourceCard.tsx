"use client";
import {
  createSourceCardController,
  type SourceCardController,
  type SourcePart,
} from "@weiui/core/ai";
import { type HTMLAttributes, type ReactNode, useRef } from "react";
import { useLatest } from "../../../../headless/hooks/use-core-controller";
import { useId } from "../../../../headless/hooks/use-id";
import { domProps } from "../../../../headless/utils/dom-props";
import { useAiControllerOptions } from "../shared";

export interface UseSourceCardOptions {
  /** The root's ID; the parts' IDs are derived from it. Generated when absent. */
  id?: string;
  source: SourcePart;
  /** Called when the card is activated; alone (no valid URL), it makes the card a button. */
  onOpen?: () => void;
  /** @default "_blank" */
  linkTarget?: "_blank" | "_self";
  /** @default ["https:", "http:", "mailto:"] */
  allowedProtocols?: readonly string[];
}

/** Core's source card for the calling component. It holds no state: it follows `source`. */
export function useSourceCard(options: UseSourceCardOptions): SourceCardController {
  const generatedId = useId("source-card");
  const latest = useLatest(options);
  const ai = useAiControllerOptions();
  const controller = useRef<SourceCardController | null>(null);
  controller.current ??= createSourceCardController({
    ...ai,
    id: options.id ?? generatedId,
    source: () => latest.current.source,
    onOpen: options.onOpen === undefined ? undefined : () => latest.current.onOpen?.(),
    linkTarget: options.linkTarget,
    allowedProtocols: options.allowedProtocols,
  });
  return controller.current;
}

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
