/*
 * Comments and their answers, one row under the other and only those near the view on the page. The
 * thread draws who wrote each, the lines beside it, its fold and what brings more; the words are
 * the consumer's, for the `comment` of the row, or its `text`.
 */
import {
  and,
  asModel,
  asProp,
  blueprint,
  call,
  context,
  defined,
  each,
  el,
  element,
  emit,
  eq,
  from,
  get,
  item,
  list,
  not,
  prop,
  service,
  slot,
  slotted,
  string,
  text,
  when,
} from "../format";

const row = item("row");
const comment = get(row, "comment");
const words = (key: string, name: string) =>
  when(defined(get(comment, key)), [
    el("span", { class: [`wui-comment__${name}`], children: [text(get(comment, key))] }),
  ]);
const scope = { comment };

export const commentThread = blueprint({
  name: "CommentThread",
  controller: "CommentThread",
  exposes: ["scrollToComment", "jump"],
  options: {
    comments: asProp({ required: true }),
    label: asProp(),
    openLevels: asProp(),
    firstReply: asProp(),
    onAuthor: asProp({ event: "author-press", offeredIfHeard: true }),
    folds: asModel(),
    sorts: asProp(),
    sort: asModel({ current: call("getSort") }),
    branch: asModel(),
    onLoadMore: asProp({ event: "load-more" }),
    onReachEnd: from(emit("reachEnd")),
    estimateSize: asProp(),
    overscan: asProp(),
    area: from(context("ScrollArea")),
    direction: from(service("readDirection")),
  },
  parts: {
    CommentThread: {
      childrenDescription:
        "The words of one comment, for its `comment`. Without it, the comment's `text`.",
      description:
        "Comments and the answers to them, however deep and however many: only those near the view are on the page. It stands in a ScrollArea.",
      tag: "section",
      part: "root",
      class: ["wui-comment-thread"],
      events: ["reachEnd"],
      props: {
        branches: {
          type: "boolean",
          description:
            "Offers to show the branch of a comment alone, with a way back to all of them.",
        },
        hideNext: {
          type: "boolean",
          description: "Leaves out the button to the next top comment.",
        },
        hideHeader: {
          type: "boolean",
          description: "Leaves out the line with the number of comments and their order.",
        },
      },
      effects: [
        { while: true, beforePaint: true, run: call("observe", element("list")) },
        { follows: call("getRevision"), beforePaint: true, run: call("rendered") },
      ],
      children: [
        when(defined(call("getBranch")), [
          el("div", {
            class: ["wui-comment-thread__header", "wui-comment-thread__header--branch"],
            children: [
              el("button", {
                part: "all",
                class: ["wui-comment__button"],
                children: [text(string("commentThread", "all"))],
              }),
            ],
          }),
        ]),
        when(and(not(prop("hideHeader")), not(defined(call("getBranch")))), [
          el("div", {
            class: ["wui-comment-thread__header"],
            children: [
              el("span", {
                class: ["wui-comment-thread__count"],
                children: [text(call("getCountText"))],
              }),
              when(defined(get(call("getSorts"), "0")), [
                el("div", {
                  part: "sorts",
                  class: ["wui-comment-thread__sorts"],
                  children: [
                    each(
                      call("getSorts"),
                      "choice",
                      [
                        el("button", {
                          part: "sort",
                          args: [item("choice")],
                          class: ["wui-comment-thread__sort"],
                          children: [text(get(item("choice"), "label"))],
                        }),
                      ],
                      get(item("choice"), "value"),
                    ),
                  ],
                }),
              ]),
            ],
          }),
        ]),
        el("div", {
          part: "list",
          ref: "list",
          class: ["wui-virtual-list"],
          children: [
            each(
              call("getRows"),
              "row",
              [
                el("div", {
                  part: "item",
                  args: [row],
                  class: ["wui-virtual-list__item"],
                  children: [
                    el("div", {
                      part: "row",
                      args: [row],
                      kept: list(get(row, "key"), comment, call("getDrawn", row), prop("branches")),
                      class: ["wui-virtual-list__row", "wui-comment"],
                      children: [
                        each(
                          call("getLines", row),
                          "line",
                          [
                            el("button", {
                              part: "line",
                              args: [item("line")],
                              class: ["wui-comment__line"],
                              children: [],
                            }),
                          ],
                          get(item("line"), "id"),
                        ),
                        when(
                          eq(get(row, "kind"), "more"),
                          [
                            el("button", {
                              part: "more",
                              args: [row],
                              class: ["wui-comment__button"],
                              children: [text(call("getMoreLabel", row))],
                            }),
                          ],
                          [
                            el("div", {
                              class: ["wui-comment__main"],
                              children: [
                                when(slotted("avatar"), [
                                  el("div", {
                                    class: ["wui-comment__avatar"],
                                    children: [slot({ name: "avatar", scope })],
                                  }),
                                ]),
                                el("div", {
                                  class: ["wui-comment__byline"],
                                  children: [
                                    when(defined(get(comment, "author")), [
                                      when(
                                        defined(get(comment, "authorHref")),
                                        [
                                          el("a", {
                                            part: "author",
                                            args: [row],
                                            class: ["wui-comment__author"],
                                            children: [text(get(comment, "author"))],
                                          }),
                                        ],
                                        [
                                          when(
                                            call("hasAuthorPress"),
                                            [
                                              el("button", {
                                                part: "author",
                                                args: [row],
                                                class: ["wui-comment__author"],
                                                children: [text(get(comment, "author"))],
                                              }),
                                            ],
                                            [words("author", "author")],
                                          ),
                                        ],
                                      ),
                                    ]),
                                    when(get(comment, "writer"), [
                                      el("span", {
                                        class: ["wui-comment__writer"],
                                        children: [text(string("commentThread", "writer"))],
                                      }),
                                    ]),
                                    when(defined(call("getReplyText", row)), [
                                      el("span", {
                                        class: [
                                          "wui-comment__to",
                                          {
                                            class: "wui-comment__to--narrow",
                                            when: eq(call("getDepth", row), "narrow"),
                                          },
                                          {
                                            class: "wui-comment__to--wide",
                                            when: eq(call("getDepth", row), "wide"),
                                          },
                                        ],
                                        children: [text(call("getReplyText", row))],
                                      }),
                                    ]),
                                    words("time", "time"),
                                    when(slotted("byline"), [slot({ name: "byline", scope })]),
                                  ],
                                }),
                                el("div", {
                                  class: ["wui-comment__body"],
                                  children: [
                                    when(
                                      slotted(),
                                      [slot({ scope })],
                                      [text(get(comment, "text"))],
                                    ),
                                  ],
                                }),
                                el("div", {
                                  class: ["wui-comment__foot"],
                                  children: [
                                    words("facts", "facts"),
                                    when(call("hasReplies", row), [
                                      el("button", {
                                        part: "fold",
                                        args: [row],
                                        class: ["wui-comment__button"],
                                        children: [text(call("getFoldLabel", row))],
                                      }),
                                    ]),
                                    when(and(prop("branches"), call("hasReplies", row)), [
                                      el("button", {
                                        part: "branch",
                                        args: [row],
                                        class: ["wui-comment__button"],
                                        children: [text(string("commentThread", "branch"))],
                                      }),
                                    ]),
                                    when(slotted("actions"), [slot({ name: "actions", scope })]),
                                  ],
                                }),
                              ],
                            }),
                          ],
                        ),
                      ],
                    }),
                  ],
                }),
              ],
              get(row, "key"),
            ),
          ],
        }),
        when(and(call("canJump"), not(prop("hideNext"))), [
          el("button", {
            part: "next",
            class: ["wui-comment-thread__next"],
            children: [text(string("commentThread", "next"))],
          }),
        ]),
      ],
    },
  },
});
