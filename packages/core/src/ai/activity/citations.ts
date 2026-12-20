/*
 * Citations (docs/design/ai-components.md §8.3): numbered markers in a response, each a link to
 * its source in the message's source list with a preview on hover and focus, and the list itself.
 * Each preview is a `createTooltipController`: Escape hides it and focus stays. Titles, hosts and
 * snippets are untrusted text; a URL becomes a link only through `checkLink`.
 */

import {
  baseController,
  type Controller,
  type Live,
  live,
  pageTimers,
  prevent,
  updateStore,
} from "../../controllers/shared";
import { createTooltipController, type TooltipController } from "../../controllers/tooltip";
import { describeDiagnostic, warnOnce } from "../../diagnostics";
import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../../dom";
import { createIds } from "../../ids";
import { createStore } from "../../store";
import { type CheckedLink, checkLink, linkAttributes } from "../links";
import type { SourcePart } from "../model";
import { type AiControllerOptions, aiTextFor } from "../options";
import { cutText } from "./format-value";

/** How much of a snippet a preview shows. */
export const SNIPPET_LENGTH = 200;

export interface CitationsState {
  /** The source whose preview shows, if any. */
  preview: string | undefined;
}

export interface CitationsOptions extends AiControllerOptions {
  id: string;
  /** The message's sources. */
  sources: Live<readonly SourcePart[]>;
  /** Each source's number. @default the sources numbered in order from 1 (`numberSources`) */
  numbers?: Live<ReadonlyMap<string, number> | undefined>;
  /** @remarks Target for source links.  @default "_blank" */
  linkTarget?: "_blank" | "_self";
  /** @remarks URL schemes permitted for source links.  @default ["https:", "http:", "mailto:"] */
  allowedProtocols?: readonly string[];
}

/** One source as the parts show it. */
export interface CitationSourceView {
  readonly sourceId: string;
  /** Its number, or `undefined` when nothing numbers it. */
  readonly number: number | undefined;
  /** Whether the message gives this source (a marker may cite one it does not). */
  readonly known: boolean;
  /** Its title, else its URL, else its id: what names it. */
  readonly title: string;
  /** Its host, for a valid web link; else empty. */
  readonly host: string;
  /** `sourceCard.kind.<kind>`. */
  readonly kind: string;
  /** Its snippet, cut at `SNIPPET_LENGTH` characters. */
  readonly snippet: string;
  /** The checked link, or `undefined`: a source without a valid URL is not a link. */
  readonly link: CheckedLink | undefined;
  /** Whether its link opens in a new tab. */
  readonly newTab: boolean;
}

/** Where a marker leads: the source item's id, and how to scroll to it. */
export interface CitationJump {
  readonly id: string;
  readonly behavior: "smooth" | "auto";
}

export interface CitationsController extends Controller<CitationsState> {
  /** A source, as shown. */
  getSource(sourceId: string): CitationSourceView;
  /** The sources the list shows, in number order. */
  getSources(): readonly CitationSourceView[];
  /** The marker's text: its number, or `[n]` / `[?]` for a source the message does not give. */
  getMarkerText(sourceId: string): string;
  /** "(opens in a new tab)". */
  getNewTabText(): string;
  /** "Sources". */
  getSourcesLabel(): string;
  /**
   * Where following the marker of `sourceId` leads: the source item to focus and scroll to
   * (smoothly, unless reduced motion), or `undefined` for a source not in the list.
   */
  activate(sourceId: string): CitationJump | undefined;
  /** The preview of `sourceId`, a tooltip. */
  preview(sourceId: string): TooltipController;
  /** A key pressed anywhere on the page while a preview shows: Escape hides it. */
  documentKeyDown(event: WeiUIEvent): void;
  /** What holds a marker and its preview, so the preview can sit beside the marker. */
  getAnchorProps(): WeiDOMProps;
  getMarkerProps(sourceId: string): WeiDOMProps;
  getPreviewProps(sourceId: string): WeiDOMProps;
  getPreviewTitleProps(): WeiDOMProps;
  getPreviewHostProps(): WeiDOMProps;
  getPreviewSnippetProps(): WeiDOMProps;
  getSourcesProps(): WeiDOMProps;
  getSourcesHeadingProps(): WeiDOMProps;
  getSourcesListProps(): WeiDOMProps;
  getSourceProps(sourceId: string): WeiDOMProps;
  getSourceLinkProps(sourceId: string): WeiDOMProps;
  getSourceHostProps(): WeiDOMProps;
  getSourceKindProps(): WeiDOMProps;
  getNewTabProps(): WeiDOMProps;
}

const COMPONENT = "citations";

function numberInOrder(sources: readonly SourcePart[]): ReadonlyMap<string, number> {
  const numbers = new Map<string, number>();
  for (const source of sources)
    if (!numbers.has(source.sourceId)) numbers.set(source.sourceId, numbers.size + 1);
  return numbers;
}

/** Focuses an element of the page by id and scrolls it into view: the binding's call, on click. */
function jumpTo(event: WeiUIEvent, jump: CitationJump): boolean {
  const owner = (event.currentTarget as { ownerDocument?: unknown } | null | undefined)
    ?.ownerDocument as { getElementById?: (id: string) => unknown } | undefined;
  const target = owner?.getElementById?.(jump.id) as
    | {
        focus?: (options?: { preventScroll?: boolean }) => void;
        scrollIntoView?: (options?: { behavior?: string; block?: string }) => void;
      }
    | null
    | undefined;
  if (typeof target?.focus !== "function") return false;
  target.scrollIntoView?.({ behavior: jump.behavior, block: "nearest" });
  target.focus({ preventScroll: true });
  return true;
}

export function createCitationsController(options: CitationsOptions): CitationsController {
  const ids = createIds(COMPONENT, options.id);
  const text = aiTextFor(options);
  const schedule = options.scheduler ?? pageTimers;
  const store = createStore<CitationsState>({ preview: undefined });
  const previews = new Map<string, TooltipController>();

  const sources = () => live(options.sources);
  const numbers = () => live(options.numbers) ?? numberInOrder(sources());
  const target = options.linkTarget ?? "_blank";
  const policy = { allowedProtocols: options.allowedProtocols };
  const sourceSlug = (sourceId: string) => numbers().get(sourceId) ?? sourceId;
  const sourceItemId = (sourceId: string) => ids.part("source", sourceSlug(sourceId));
  const previewId = (sourceId: string) => ids.part("preview", sourceSlug(sourceId));

  const view = (sourceId: string): CitationSourceView => {
    const source = sources().find((each) => each.sourceId === sourceId);
    const link = source?.url === undefined ? undefined : checkLink(source.url, policy);
    return {
      sourceId,
      number: numbers().get(sourceId),
      known: source !== undefined,
      title: source?.title ?? source?.url ?? sourceId,
      host: link?.external ? link.host : "",
      kind: text(`sourceCard.kind.${source?.kind ?? "web"}`),
      snippet: (() => {
        const cut = cutText(source?.snippet ?? "", SNIPPET_LENGTH);
        return cut.truncated ? `${cut.text}…` : cut.text;
      })(),
      link,
      newTab: link !== undefined && target === "_blank" && link.external,
    };
  };

  const preview = (sourceId: string): TooltipController => {
    let tooltip = previews.get(sourceId);
    if (tooltip === undefined) {
      tooltip = createTooltipController({
        id: previewId(sourceId),
        scheduler: schedule,
        onOpenChange: (open) => {
          if (open) {
            // One preview at a time: the one asked for replaces any other.
            for (const [other, each] of previews) if (other !== sourceId) each.dismiss();
            updateStore(store, { preview: sourceId });
          } else if (store.getState().preview === sourceId)
            updateStore(store, { preview: undefined });
        },
      });
      previews.set(sourceId, tooltip);
    }
    return tooltip;
  };

  const activate = (sourceId: string): CitationJump | undefined => {
    if (!sources().some((source) => source.sourceId === sourceId)) return undefined;
    const reduced = options.reducedMotion?.() ?? false;
    return { id: sourceItemId(sourceId), behavior: reduced ? "auto" : "smooth" };
  };

  const missing = (sourceId: string) =>
    warnOnce(
      "WUI207",
      describeDiagnostic(
        `A citation marker names the source ${JSON.stringify(sourceId)}, which is not among the message's sources, so it renders as text and leads nowhere`,
        "give the message a SourcePart with that sourceId, or drop the CitationRef",
      ),
    );

  return {
    ...baseController(store),
    getSource: view,
    getSources: () =>
      [...sources()]
        .map((source) => view(source.sourceId))
        .sort(
          (a, b) => (a.number ?? Number.POSITIVE_INFINITY) - (b.number ?? Number.POSITIVE_INFINITY),
        ),
    getMarkerText(sourceId) {
      const source = view(sourceId);
      if (source.known && source.number !== undefined) return String(source.number);
      missing(sourceId);
      return `[${source.number ?? "?"}]`;
    },
    getNewTabText: () => text("streamingText.newTab"),
    getSourcesLabel: () => text("citation.sources"),
    activate,
    preview,
    documentKeyDown(event) {
      for (const tooltip of previews.values()) tooltip.documentKeyDown(event);
    },
    getAnchorProps: () => ({ attributes: semanticPart(COMPONENT, "anchor") }),
    getMarkerProps(sourceId) {
      const source = view(sourceId);
      if (!source.known || source.number === undefined)
        return { attributes: { ...semanticPart(COMPONENT, "marker"), "data-missing": "" } };
      const tooltip = preview(sourceId);
      const trigger = tooltip.getTriggerProps();
      return {
        attributes: {
          ...semanticPart(COMPONENT, "marker", { state: tooltip.isOpen() ? "open" : "closed" }),
          href: `#${sourceItemId(sourceId)}`,
          "aria-label": text("citation.marker", { index: source.number }),
          "aria-describedby": trigger.attributes?.["aria-describedby"],
        },
        listeners: {
          ...trigger.listeners,
          click: (event) => {
            const jump = activate(sourceId);
            tooltip.dismiss();
            if (jump !== undefined && jumpTo(event, jump)) prevent(event);
          },
        },
      };
    },
    getPreviewProps(sourceId) {
      const content = preview(sourceId).getContentProps();
      return {
        attributes: {
          ...content.attributes,
          ...semanticPart(COMPONENT, "preview", {
            state: preview(sourceId).isOpen() ? "open" : "closed",
          }),
        },
        // The tooltip's: the preview stays while the pointer is on it (WCAG 1.4.13).
        listeners: content.listeners,
      };
    },
    getPreviewTitleProps: () => ({ attributes: semanticPart(COMPONENT, "previewTitle") }),
    getPreviewHostProps: () => ({ attributes: semanticPart(COMPONENT, "previewHost") }),
    getPreviewSnippetProps: () => ({ attributes: semanticPart(COMPONENT, "previewSnippet") }),
    getSourcesProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "sources"),
        "aria-labelledby": ids.part("sourcesHeading"),
      },
    }),
    getSourcesHeadingProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "sourcesHeading"), id: ids.part("sourcesHeading") },
    }),
    getSourcesListProps: () => ({ attributes: semanticPart(COMPONENT, "sourcesList") }),
    getSourceProps: (sourceId) => ({
      attributes: {
        ...semanticPart(COMPONENT, "source"),
        id: sourceItemId(sourceId),
        tabindex: -1,
      },
    }),
    getSourceLinkProps(sourceId) {
      const source = view(sourceId);
      return {
        attributes: {
          ...semanticPart(COMPONENT, "sourceLink"),
          ...(source.link === undefined ? {} : linkAttributes(source.link, target)),
        },
      };
    },
    getSourceHostProps: () => ({ attributes: semanticPart(COMPONENT, "sourceHost") }),
    getSourceKindProps: () => ({ attributes: semanticPart(COMPONENT, "sourceKind") }),
    getNewTabProps: () => ({ attributes: semanticPart(COMPONENT, "newTab") }),
  };
}
