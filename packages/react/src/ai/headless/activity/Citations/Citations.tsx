"use client";
import type { CitationsController } from "@weiui/core/ai";
import { createContext, type HTMLAttributes, type ReactNode, useContext } from "react";
import { requireRoot } from "../../../../headless/utils/diagnostics";
import { domProps } from "../../../../headless/utils/dom-props";
import { type UseCitationsOptions, useCitations } from "./use-citations";

interface CitationsContextValue {
  controller: CitationsController;
}

const CitationsContext = createContext<CitationsContextValue | null>(null);

function useCitationsContext(part: string): CitationsController {
  return requireRoot(useContext(CitationsContext), "Citations", part).controller;
}

export interface CitationsProps extends UseCitationsOptions {
  /** The response's text with its `CitationMarker`s, and its `CitationSources`. */
  children?: ReactNode;
}

/** The markers and the source list of one message. Renders no element of its own. */
export function Citations({ children, ...options }: CitationsProps) {
  const controller = useCitations(options);
  return <CitationsContext.Provider value={{ controller }}>{children}</CitationsContext.Provider>;
}

export interface CitationMarkerProps extends HTMLAttributes<HTMLAnchorElement> {
  sourceId: string;
}

/**
 * A numbered link to its source in the list, named "Source n", described by a preview that shows on
 * hover and focus. A source the message does not give renders as `[n]` text (WUI207).
 */
export function CitationMarker({ sourceId, ...props }: CitationMarkerProps) {
  const controller = useCitationsContext("CitationMarker");
  const source = controller.getSource(sourceId);
  const text = controller.getMarkerText(sourceId);
  if (!source.known || source.number === undefined)
    return <span {...domProps(controller.getMarkerProps(sourceId))}>{text}</span>;
  return (
    <span {...domProps(controller.getAnchorProps())}>
      <sup>
        <a {...domProps(controller.getMarkerProps(sourceId), props)}>{text}</a>
      </sup>
      <span {...domProps(controller.getPreviewProps(sourceId))}>
        <span {...domProps(controller.getPreviewTitleProps())}>{source.title}</span>
        {source.host === "" ? null : (
          <>
            {" "}
            <span {...domProps(controller.getPreviewHostProps())}>{source.host}</span>
          </>
        )}
        {source.snippet === "" ? null : (
          <>
            {" "}
            <span {...domProps(controller.getPreviewSnippetProps())}>{source.snippet}</span>
          </>
        )}
      </span>
    </span>
  );
}

export interface CitationSourcesProps extends HTMLAttributes<HTMLElement> {
  /** The heading's level. @default 4 */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** @default a `CitationSource` for every source, in number order */
  children?: ReactNode;
}

/** The numbered list of the message's sources, under a "Sources" heading. */
export function CitationSources({ headingLevel = 4, children, ...props }: CitationSourcesProps) {
  const controller = useCitationsContext("CitationSources");
  const Heading = `h${headingLevel}` as const;
  return (
    <section {...domProps(controller.getSourcesProps(), props)}>
      <Heading {...domProps(controller.getSourcesHeadingProps())}>
        {controller.getSourcesLabel()}
      </Heading>
      <ol {...domProps(controller.getSourcesListProps())}>
        {children ??
          controller
            .getSources()
            .map((source) => <CitationSource key={source.sourceId} sourceId={source.sourceId} />)}
      </ol>
    </section>
  );
}

export interface CitationSourceProps extends HTMLAttributes<HTMLLIElement> {
  sourceId: string;
}

/** One source: a link when its URL passes the policy (text otherwise), then its host and kind. */
export function CitationSource({ sourceId, ...props }: CitationSourceProps) {
  const controller = useCitationsContext("CitationSource");
  const source = controller.getSource(sourceId);
  return (
    <li {...domProps(controller.getSourceProps(sourceId), props)}>
      {source.link === undefined ? (
        <span {...domProps(controller.getSourceLinkProps(sourceId))}>{source.title}</span>
      ) : (
        <a {...domProps(controller.getSourceLinkProps(sourceId))}>
          {source.title}
          {source.newTab ? (
            <span {...domProps(controller.getNewTabProps())}> {controller.getNewTabText()}</span>
          ) : null}
        </a>
      )}
      {source.host === "" ? null : (
        <>
          {" "}
          <span {...domProps(controller.getSourceHostProps())}>{source.host}</span>
        </>
      )}{" "}
      <span {...domProps(controller.getSourceKindProps())}>{source.kind}</span>
    </li>
  );
}
