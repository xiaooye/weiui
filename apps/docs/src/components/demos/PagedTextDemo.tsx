"use client";

import type { TextChapter, TextMark, TextProgress } from "@weiui/core";
import { Button, PagedText, type PagedTextHandle, ReaderProgress, Stack } from "@weiui/react";
import { useRef, useState } from "react";

const LINES = [
  "雾是半夜起的。灯塔看守醒来时，窗外什么也没有，连灯自己的光也只照出去几步远。",
  "他披上外套，沿着石阶往下走。海水没有声音，像是被人按住了。码头上停着两条船，绳子上结了一层白霜，摸上去是硬的。",
  "“今天开不了。”面包师站在门口说，手里还拿着昨晚的灯笼。“一九六三年也是这样，冰从港口里面长出来，一直长到灯塔底下。”",
  "没有人接话。他们都看着同一个方向：在本该是渡轮的地方，有一盏很小的灯，正在慢慢地靠近。",
];
const CHAPTERS: readonly TextChapter[] = Array.from({ length: 12 }, (_, at) => ({
  id: `${at + 1}`,
  title: `第${"一二三四五六七八九十".split("").concat("十一", "十二")[at]}章`,
  blocks: Array.from({ length: 24 }, (_, line) => ({
    id: `${at + 1}-${line}`,
    text: LINES[(at + line) % LINES.length],
  })),
}));

export function PagedTextDemo() {
  const reader = useRef<PagedTextHandle>(null);
  const [size, setSize] = useState(18);
  const [layout, setLayout] = useState<"spread" | "scroll">("spread");
  const [progress, setProgress] = useState<TextProgress>();
  const [marks, setMarks] = useState<readonly TextMark[]>([]);
  const far = progress ? (progress.index + progress.share) / CHAPTERS.length : 0;
  return (
    <Stack gap={2} style={{ inlineSize: "100%" }}>
      <Stack direction="row" gap={2}>
        <Button size="sm" variant="soft" onClick={() => setSize(size === 18 ? 24 : 18)}>
          {size === 18 ? "Larger letters" : "Smaller letters"}
        </Button>
        <Button
          size="sm"
          variant="soft"
          onClick={() => setLayout(layout === "spread" ? "scroll" : "spread")}
        >
          {layout === "spread" ? "As one scroll" : "As pages"}
        </Button>
      </Stack>
      <div style={{ blockSize: "30rem" }}>
        <PagedText
          ref={reader}
          lang="zh"
          label="Harbour lights"
          chapters={CHAPTERS}
          layout={layout}
          fontSize={size}
          marks={marks}
          onProgress={setProgress}
          selection={({ selection }) => (
            <Button
              size="sm"
              onClick={() => {
                const spans = selection?.spans ?? [];
                setMarks([
                  ...marks,
                  ...spans.map((span, at) => ({ ...span, id: `${marks.length}-${at}` })),
                ]);
                reader.current?.clearSelection();
              }}
            >
              Mark
            </Button>
          )}
        />
      </div>
      <ReaderProgress
        value={far}
        chapter={progress && CHAPTERS[progress.index]?.title}
        remaining={progress?.pages ? `${(progress.page ?? 0) + 1} / ${progress.pages}` : undefined}
        formatValue={(value) => CHAPTERS[Math.min(11, Math.floor(value * 12))]?.title ?? ""}
        onSeek={(value) => {
          const at = Math.min(11, Math.floor(value * 12));
          reader.current?.goToShare(`${at + 1}`, value * 12 - at);
        }}
      />
    </Stack>
  );
}
