import { type AnySample, sample, still } from "../../spec/sample";
import { createAnnouncer } from "../announcer";
import { createCodeBlockController } from "./code-block";
import type { ImageNode, LinkNode } from "./markdown";
import { createMessageController } from "./message";
import { createMessageListController } from "./message-list";
import { createStreamingTextController, type StreamingTextController } from "./streaming-text";

/** What the list's owner holds, read through accessors: each state sets it after `create`. */
let list = { count: 5, more: true, loading: false };
let code = { streaming: false };

/** Every link node of a text's blocks, at any depth. */
function linksOf(controller: StreamingTextController): [LinkNode][] {
  const found: [LinkNode][] = [];
  const visit = (value: unknown) => {
    if (typeof value !== "object" || value === null) return;
    if ((value as { type?: unknown }).type === "link") found.push([value as LinkNode]);
    for (const child of Object.values(value)) visit(child);
  };
  visit(controller.getBlocks());
  return found;
}

const image: ImageNode = {
  key: "n0",
  type: "image",
  src: "https://images.example/chart.png",
  alt: "Chart",
};
const noFrames = () => () => {};

/**
 * Group A's entries of the specification's samples (`src/spec/samples.ts` spreads them in):
 * one per `create<Name>Controller` this group exports, under `<Name>`, written with `sample` from
 * `src/spec/sample.ts`.
 */
export const conversationSamples: Readonly<Record<string, AnySample>> = {
  MessageList: sample({
    create: () => {
      list = { count: 5, more: true, loading: false };
      const controller = createMessageListController({
        id: "conversation",
        count: () => list.count,
        moreHistory: () => list.more,
        loadingHistory: () => list.loading,
      });
      controller.sync();
      return controller;
    },
    states: {
      stuck: () => {},
      "released-with-unseen": (c) => {
        c.scrolled({ distanceFromEnd: 600, scrollHeight: 3000, clientHeight: 500 });
        c.messageAppended("assistant");
      },
      "loading-history": () => {
        list.loading = true;
      },
      "no-more-history": () => {
        list.more = false;
      },
    },
    args: { getItemProps: [[0], [4]] },
  }),
  Message: sample({
    create: () => createMessageController({ id: "message", role: "assistant", status: "complete" }),
    states: {
      pending: (c) => c.syncStatus("pending"),
      streaming: (c) => c.syncStatus("streaming"),
      complete: (c) => c.syncStatus("complete"),
      error: (c) => c.syncStatus("error"),
      stopped: (c) => c.syncStatus("stopped"),
    },
    variants: {
      user: () => createMessageController({ id: "message", role: "user", status: "complete" }),
    },
    args: { getAvatarProps: [[true], [false]], getTimeProps: [["2026-12-17T09:30:00Z"]] },
  }),
  StreamingText: sample({
    create: () =>
      createStreamingTextController({
        id: "text",
        streaming: true,
        frame: noFrames,
        scheduler: still,
        announce: "off",
      }),
    states: {
      empty: () => {},
      "streaming-open-fence": (c) => c.append("Run this:\n\n```py\nprint('hi')\n"),
      "streaming-partial-link": (c) =>
        c.append("Read [the guide](https://example.com/docs) and [the API](https://exa"),
      complete: (c) => {
        c.append("## Done\n\n- one\n- two\n\nSee [docs](https://example.com/docs).");
        c.syncStreaming(false);
      },
    },
    variants: {
      plain: () =>
        createStreamingTextController({
          id: "text",
          initialText: "Literal *text*\nkept as typed",
          markdown: false,
          frame: noFrames,
          scheduler: still,
          announce: "off",
        }),
    },
    args: {
      getBlockProps: (c) => c.getBlocks().map((block) => [block]),
      getLinkProps: linksOf,
      getImageProps: [[image]],
    },
  }),
  CodeBlock: sample({
    create: () => {
      code = { streaming: false };
      return createCodeBlockController({
        id: "code",
        code: "const answer = 42;\nconsole.log(answer);",
        language: "ts",
        streaming: () => code.streaming,
        copyText: () => {},
        scheduler: still,
        announcer: createAnnouncer({ scheduler: still }),
      });
    },
    states: {
      streaming: () => {
        code.streaming = true;
      },
      complete: () => {},
      wrapped: (c) => c.toggleWrap(),
      copied: (c) => {
        void c.copy();
      },
      overflowing: (c) => c.measured({ scrollWidth: 960, clientWidth: 480 }),
    },
    args: {
      getLineProps: [[0], [1]],
      getTokenProps: [[{ text: "const", className: "keyword", style: { color: "#0550ae" } }]],
    },
  }),
};
