/*
 * SourceCard (docs/design/ai-components.md §8.8): a source, file or artifact as one card that is
 * one control — a link when its URL passes `checkLink`, a button when only `onOpen` is given, plain
 * text otherwise. Named by its title; its kind and host describe it.
 */

import { type Live, live } from "../../controllers/shared";
import { semanticPart, type WeiDOMProps } from "../../dom";
import { createIds } from "../../ids";
import { type CheckedLink, checkLink, linkAttributes } from "../links";
import type { SourcePart } from "../model";
import { type AiControllerOptions, aiTextFor } from "../options";

/** The element the card is: a link, a button, or nothing to activate. */
export type SourceCardElement = "a" | "button" | "div";

export interface SourceCardOptions extends AiControllerOptions {
  id: string;
  /** @remarks Source data presented by the card, including the title and link when supplied. */
  source: Live<SourcePart>;
  /** Called when the card is activated; alone (no valid URL), it makes the card a button. */
  onOpen?: () => void;
  /** @remarks Target for the source link.  @default "_blank" */
  linkTarget?: "_blank" | "_self";
  /** @remarks URL schemes permitted for the source link.  @default ["https:", "http:", "mailto:"] */
  allowedProtocols?: readonly string[];
}

/**
 * SourceCard holds no state of its own: everything follows from `source`. It is a controller for
 * the parts it describes, not a store.
 */
export interface SourceCardController {
  getElement(): SourceCardElement;
  getLink(): CheckedLink | undefined;
  /** The title, else the URL, else the id. */
  getTitle(): string;
  /** The link's host; empty for no link. */
  getHost(): string;
  /** `sourceCard.kind.<kind>`. */
  getKindText(): string;
  /** "(opens in a new tab)" when the link opens one; else empty. */
  getNewTabText(): string;
  getRootProps(): WeiDOMProps;
  getIconProps(): WeiDOMProps;
  getTitleProps(): WeiDOMProps;
  getHostProps(): WeiDOMProps;
  getKindProps(): WeiDOMProps;
  getNewTabProps(): WeiDOMProps;
}

const COMPONENT = "source-card";

export function createSourceCardController(options: SourceCardOptions): SourceCardController {
  const ids = createIds(COMPONENT, options.id);
  const text = aiTextFor(options);
  const target = options.linkTarget ?? "_blank";
  const source = () => live(options.source);
  const link = () => {
    const url = source().url;
    return url === undefined
      ? undefined
      : checkLink(url, { allowedProtocols: options.allowedProtocols });
  };
  const element = (): SourceCardElement =>
    link() !== undefined ? "a" : options.onOpen !== undefined ? "button" : "div";
  const newTab = () => {
    const checked = link();
    return checked?.external === true && target === "_blank";
  };
  const host = () => {
    const checked = link();
    return checked?.external ? checked.host : "";
  };

  return {
    getElement: element,
    getLink: link,
    getTitle: () => source().title ?? source().url ?? source().sourceId,
    getHost: host,
    getKindText: () => text(`sourceCard.kind.${source().kind ?? "web"}`),
    getNewTabText: () => (newTab() ? text("streamingText.newTab") : ""),
    getRootProps() {
      const checked = link();
      const kind = element();
      const described = [ids.part("kind"), host() === "" ? undefined : ids.part("host")]
        .concat(newTab() ? [ids.part("newTab")] : [])
        .filter((id): id is string => id !== undefined)
        .join(" ");
      return {
        attributes: {
          ...semanticPart(COMPONENT, "root", { variant: kind === "div" ? "static" : kind }),
          ...(checked === undefined ? {} : linkAttributes(checked, target)),
          ...(kind === "button" ? { type: "button" } : {}),
          "aria-labelledby": ids.part("title"),
          "aria-describedby": described,
          "data-kind": source().kind ?? "web",
        },
        listeners:
          options.onOpen === undefined || kind === "div"
            ? undefined
            : { click: () => options.onOpen?.() },
      };
    },
    getIconProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "icon"),
        "aria-hidden": true,
        "data-kind": source().kind ?? "web",
      },
    }),
    getTitleProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "title"), id: ids.part("title") },
    }),
    getHostProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "host"),
        id: ids.part("host"),
        hidden: host() === "",
      },
    }),
    getKindProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "kind"), id: ids.part("kind") },
    }),
    getNewTabProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "newTab"),
        id: ids.part("newTab"),
        hidden: !newTab(),
      },
    }),
  };
}
