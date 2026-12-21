/*
 * The citation markers and the source list of one message. The root renders no element of its
 * own; while a preview shows, Escape anywhere on the page hides it. A marker is a numbered link to
 * its source in the list, named "Source n" and described by a preview that shows on hover and
 * focus; a source the message does not give renders as `[n]` text.
 */
import {
  and,
  asProp,
  blueprint,
  call,
  defined,
  each,
  el,
  eq,
  get,
  item,
  not,
  omit,
  type PropSpec,
  prop,
  slot,
  state,
  text,
  use,
  when,
} from "../../format";

const sourceId: Record<string, PropSpec> = {
  sourceId: { type: "string", required: true, description: "The source's `sourceId`." },
};

const source = (key: string) => get(call("getSource", prop("sourceId")), key);

export const citations = blueprint({
  name: "Citations",
  controller: "Citations",
  entry: "ai",
  options: {
    sources: asProp({ required: true }),
    numbers: asProp(),
    linkTarget: asProp(),
    allowedProtocols: asProp(),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    Citations: {
      childrenDescription: "Citation-related children that can read the citations context.",
      description:
        "The markers and the source list of one message: its content holds the response's text with its `CitationMarker`s, and its `CitationSources`.",
      render: [slot()],
      documentKeys: { while: defined(state("preview")), call: "documentKeyDown" },
    },
    CitationMarker: {
      description:
        'A numbered link to its source in the list, named "Source n", described by a preview that shows on hover and focus. A source the message does not give renders as `[n]` text.',
      props: sourceId,
      forward: "link",
      render: [
        when(
          and(source("known"), defined(source("number"))),
          [
            el("span", {
              part: "anchor",
              children: [
                el("sup", {
                  children: [
                    el("a", {
                      part: "marker",
                      ref: "link",
                      args: [prop("sourceId")],
                      children: [text(call("getMarkerText", prop("sourceId")))],
                    }),
                  ],
                }),
                el("span", {
                  part: "preview",
                  args: [prop("sourceId")],
                  children: [
                    el("span", { part: "previewTitle", children: [text(source("title"))] }),
                    when(not(eq(source("host"), "")), [
                      " ",
                      el("span", { part: "previewHost", children: [text(source("host"))] }),
                    ]),
                    when(not(eq(source("snippet"), "")), [
                      " ",
                      el("span", { part: "previewSnippet", children: [text(source("snippet"))] }),
                    ]),
                  ],
                }),
              ],
            }),
          ],
          [
            el("span", {
              part: "marker",
              args: [prop("sourceId")],
              children: [text(call("getMarkerText", prop("sourceId")))],
            }),
          ],
        ),
      ],
    },
    CitationSources: {
      description:
        'The numbered list of the message\'s sources, under a "Sources" heading: a `CitationSource` for every source, in number order, unless its content gives them.',
      tag: "section",
      part: "sources",
      props: {
        headingLevel: {
          type: { oneOf: [2, 3, 4, 5, 6] },
          default: 4,
          description: "The heading's level.",
        },
      },
      children: [
        el("h{headingLevel}", {
          part: "sourcesHeading",
          children: [text(call("getSourcesLabel"))],
        }),
        el("ol", {
          part: "sourcesList",
          children: [
            slot({
              fallback: [
                each(
                  call("getSources"),
                  "source",
                  [
                    use("CitationSource", {
                      props: { sourceId: get(item("source"), "sourceId") },
                    }),
                  ],
                  get(item("source"), "sourceId"),
                ),
              ],
            }),
          ],
        }),
      ],
    },
    CitationSource: {
      description:
        "One source: a link when its URL passes the policy (text otherwise), then its host and kind.",
      tag: "li",
      part: "source",
      args: [prop("sourceId")],
      props: sourceId,
      children: [
        when(
          defined(source("link")),
          [
            el("a", {
              part: "sourceLink",
              args: [prop("sourceId")],
              children: [
                text(source("title")),
                when(source("newTab"), [
                  el("span", { part: "newTab", children: [" ", text(call("getNewTabText"))] }),
                ]),
              ],
            }),
          ],
          [
            el("span", {
              part: "sourceLink",
              args: [prop("sourceId")],
              children: [text(source("title"))],
            }),
          ],
        ),
        when(not(eq(source("host"), "")), [
          " ",
          el("span", { part: "sourceHost", children: [text(source("host"))] }),
        ]),
        " ",
        el("span", { part: "sourceKind", children: [text(source("kind"))] }),
      ],
    },
  },
});
