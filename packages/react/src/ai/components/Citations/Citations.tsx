// Generated from packages/core/src/blueprint/components/ai/citations.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated f4cbf404d8ab1030
"use client";
import type { CitationsController, SourcePart } from "@weiui/core/ai";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
} from "react";
import { useCitations } from "../../../ai/headless/activity/Citations/use-citations";
import { requireRoot } from "../../../headless/utils/diagnostics";
import { domProps } from "../../../headless/utils/dom-props";
import { mergeRefs } from "../../../headless/utils/merge-refs";

/** What Citations gives its parts: a new object each render, so that each reads the controller afresh. */
const CitationsContext = /* @__PURE__ */ createContext<{
  readonly controller: CitationsController;
} | null>(null);

/**
 * The markers and the source list of one message: its content holds the response's text with its
 * `CitationMarker`s, and its `CitationSources`.
 */
export interface CitationsProps {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** The message's sources. */
  sources: readonly SourcePart[];
  /** Each source's number. */
  numbers?: ReadonlyMap<string, number>;
  linkTarget?: "_blank" | "_self";
  allowedProtocols?: readonly string[];
  /** Citation-related children that can read the citations context. */
  children?: ReactNode;
}

/**
 * The markers and the source list of one message: its content holds the response's text with its
 * `CitationMarker`s, and its `CitationSources`.
 */
export const Citations = /* @__PURE__ */ Object.assign(
  function Citations({
    sources,
    numbers,
    linkTarget = "_blank",
    allowedProtocols,
    children,
    ...rest
  }: CitationsProps) {
    const controller = useCitations({
      id: rest.id,
      sources,
      numbers,
      linkTarget,
      allowedProtocols,
    });
    return <CitationsContext.Provider value={{ controller }}>{children}</CitationsContext.Provider>;
  },
  { displayName: "Citations" },
);

/**
 * A numbered link to its source in the list, named "Source n", described by a preview that shows
 * on hover and focus. A source the message does not give renders as `[n]` text.
 */
export interface CitationMarkerProps
  extends Omit<ComponentPropsWithoutRef<"a">, "children" | "sourceId"> {
  /** The source's `sourceId`. */
  sourceId: string;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/**
 * A numbered link to its source in the list, named "Source n", described by a preview that shows
 * on hover and focus. A source the message does not give renders as `[n]` text.
 */
export const CitationMarker = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLAnchorElement, CitationMarkerProps>(function CitationMarker(
    { sourceId, children, className, style, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(CitationsContext), "Citations", "CitationMarker");
    const controller = root.controller;
    const linkRef = useRef<HTMLAnchorElement>(null);
    const setRef = useMemo(() => mergeRefs<HTMLAnchorElement>(ref, linkRef), [ref]);
    return controller.getSource(sourceId)?.known &&
      controller.getSource(sourceId)?.number != null ? (
      <span
        {...domProps<ComponentPropsWithoutRef<"span">>(controller.getAnchorProps(), {
          style: { ...style },
        })}
        className={className}
      >
        <sup>
          <a
            ref={setRef}
            {...domProps<ComponentPropsWithoutRef<"a">>(controller.getMarkerProps(sourceId), rest)}
          >
            {controller.getMarkerText(sourceId)}
          </a>
        </sup>
        <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getPreviewProps(sourceId))}>
          <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getPreviewTitleProps())}>
            {controller.getSource(sourceId)?.title}
          </span>
          {!(controller.getSource(sourceId)?.host === "") ? (
            <>
              {" "}
              <span
                {...domProps<ComponentPropsWithoutRef<"span">>(controller.getPreviewHostProps())}
              >
                {controller.getSource(sourceId)?.host}
              </span>
            </>
          ) : null}
          {!(controller.getSource(sourceId)?.snippet === "") ? (
            <>
              {" "}
              <span
                {...domProps<ComponentPropsWithoutRef<"span">>(controller.getPreviewSnippetProps())}
              >
                {controller.getSource(sourceId)?.snippet}
              </span>
            </>
          ) : null}
        </span>
      </span>
    ) : (
      <span
        {...domProps<ComponentPropsWithoutRef<"span">>(controller.getMarkerProps(sourceId), {
          style: { ...style },
        })}
        className={className}
      >
        {controller.getMarkerText(sourceId)}
      </span>
    );
  }),
  { displayName: "CitationMarker" },
);

/**
 * The numbered list of the message's sources, under a "Sources" heading: a `CitationSource` for
 * every source, in number order, unless its content gives them.
 */
export interface CitationSourcesProps
  extends Omit<ComponentPropsWithoutRef<"section">, "children" | "headingLevel"> {
  /** The heading's level. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /**
   * The numbered list of the message's sources, under a "Sources" heading: a `CitationSource` for
   * every source, in number order, unless its content gives them.
   */
  children?: ReactNode;
}

/**
 * The numbered list of the message's sources, under a "Sources" heading: a `CitationSource` for
 * every source, in number order, unless its content gives them.
 */
export const CitationSources = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, CitationSourcesProps>(function CitationSources(
    { headingLevel = 4, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(CitationsContext), "Citations", "CitationSources");
    const controller = root.controller;
    const Tag = `h${headingLevel}` as const;
    return (
      <section
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"section">>(controller.getSourcesProps(), rest)}
        className={className}
      >
        <Tag {...domProps<ComponentPropsWithoutRef<"div">>(controller.getSourcesHeadingProps())}>
          {controller.getSourcesLabel()}
        </Tag>
        <ol {...domProps<ComponentPropsWithoutRef<"ol">>(controller.getSourcesListProps())}>
          {children ??
            controller.getSources().map((source) => (
              <Fragment key={source.sourceId}>
                <CitationSource sourceId={source.sourceId} />
              </Fragment>
            ))}
        </ol>
      </section>
    );
  }),
  { displayName: "CitationSources" },
);

/** One source: a link when its URL passes the policy (text otherwise), then its host and kind. */
export interface CitationSourceProps
  extends Omit<ComponentPropsWithoutRef<"li">, "children" | "sourceId"> {
  /** The source's `sourceId`. */
  sourceId: string;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** One source: a link when its URL passes the policy (text otherwise), then its host and kind. */
export const CitationSource = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLLIElement, CitationSourceProps>(function CitationSource(
    { sourceId, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(CitationsContext), "Citations", "CitationSource");
    const controller = root.controller;
    return (
      <li
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"li">>(controller.getSourceProps(sourceId), rest)}
        className={className}
      >
        {controller.getSource(sourceId)?.link != null ? (
          <a {...domProps<ComponentPropsWithoutRef<"a">>(controller.getSourceLinkProps(sourceId))}>
            {controller.getSource(sourceId)?.title}
            {controller.getSource(sourceId)?.newTab ? (
              <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getNewTabProps())}>
                {" "}
                {controller.getNewTabText()}
              </span>
            ) : null}
          </a>
        ) : (
          <span
            {...domProps<ComponentPropsWithoutRef<"span">>(controller.getSourceLinkProps(sourceId))}
          >
            {controller.getSource(sourceId)?.title}
          </span>
        )}
        {!(controller.getSource(sourceId)?.host === "") ? (
          <>
            {" "}
            <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getSourceHostProps())}>
              {controller.getSource(sourceId)?.host}
            </span>
          </>
        ) : null}{" "}
        <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getSourceKindProps())}>
          {controller.getSource(sourceId)?.kind}
        </span>
      </li>
    );
  }),
  { displayName: "CitationSource" },
);
