"use client";

import { Badge, Button, Card, CardContent, EmptyState, Heading, SearchInput } from "@weiui/react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Language, Scenario } from "./music-preview";
import { AsyncStatus, phrase, ScenarioChoices } from "./shared";

const documents = [
  {
    id: "d1",
    name: "Field notes",
    zhName: "现场笔记",
    type: "Markdown",
    size: "12 KB",
    changed: "12 Dec",
    summary: "Draft notes from this week's reading.",
    zhSummary: "本周阅读的笔记草稿。",
  },
  {
    id: "d2",
    name: "Release checklist",
    zhName: "发布清单",
    type: "Markdown",
    size: "8 KB",
    changed: "14 Dec",
    summary: "A checklist of documentation and release tasks.",
    zhSummary: "文档与发布任务的清单。",
  },
  {
    id: "d3",
    name: "Studio assets",
    zhName: "工作室素材",
    type: "Folder",
    size: "4 files",
    changed: "16 Dec",
    summary: "Artwork, typography references and samples.",
    zhSummary: "封面、字体参考和样例。",
  },
  {
    id: "d4",
    name: "Reading schedule",
    zhName: "阅读日程",
    type: "Text",
    size: "3 KB",
    changed: "18 Dec",
    summary: "An outline of upcoming reading sessions.",
    zhSummary: "后续阅读安排的提纲。",
  },
  {
    id: "d5",
    name: "Paper archive",
    zhName: "论文存档",
    type: "Folder",
    size: "7 files",
    changed: "20 Dec",
    summary: "Collected articles for the fictional project.",
    zhSummary: "虚构项目收集的文章。",
  },
  {
    id: "d6",
    name: "Meeting summary",
    zhName: "会议概要",
    type: "Text",
    size: "6 KB",
    changed: "21 Dec",
    summary: "Notes and follow-up actions for the next session.",
    zhSummary: "下次会议的记录和后续事项。",
  },
];

type Document = (typeof documents)[number];

export function DriveWorkflow({ language }: { language: Language }) {
  const t = (english: string, chinese: string) => phrase(language, english, chinese);
  const [files, setFiles] = useState(documents);
  const [selectedId, setSelectedId] = useState<string | null>(documents[0]?.id ?? null);
  const [query, setQuery] = useState("");
  const [scenario, setScenario] = useState<Scenario>("ready");
  const search = useRef<HTMLInputElement>(null);
  const listButtons = useRef(new Map<string, HTMLButtonElement>());
  const scroll = useRef<HTMLDivElement>(null);
  const savedScroll = useRef(0);
  const focusNext = useRef<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const name = (file: Document) => (language === "zh" ? file.zhName : file.name);
  const visible = useMemo(
    () =>
      files.filter((file) =>
        `${file.name} ${file.zhName} ${file.type}`
          .toLocaleLowerCase()
          .includes(query.trim().toLocaleLowerCase()),
      ),
    [files, query],
  );
  const active = visible.find((file) => file.id === selectedId);

  function filter(value: string) {
    setQuery(value);
    const next = files.filter((file) =>
      `${file.name} ${file.zhName} ${file.type}`
        .toLocaleLowerCase()
        .includes(value.trim().toLocaleLowerCase()),
    );
    if (!next.some((file) => file.id === selectedId)) setSelectedId(next[0]?.id ?? null);
    savedScroll.current = 0;
    if (scroll.current) scroll.current.scrollTop = 0;
  }

  function removeCurrent(file: Document) {
    const index = visible.findIndex((item) => file.id === item.id);
    const next = visible[index + 1] ?? visible[index - 1];
    focusNext.current = next?.id ?? "";
    setFiles((current) => current.filter((item) => item.id !== file.id));
    setSelectedId(next?.id ?? null);
    setAnnouncement(
      `${name(file)} ${t("removed from the sample collection.", "已从示例集合移除。")}`,
    );
  }

  function reset() {
    setFiles(documents);
    setSelectedId(documents[0]?.id ?? null);
    setQuery("");
    savedScroll.current = 0;
    setScenario("ready");
    setAnnouncement(t("Sample files restored.", "示例文件已恢复。"));
  }

  function setDataScenario(next: Scenario) {
    if (next === "revoked") {
      setFiles([]);
      setSelectedId(null);
      setQuery("");
      savedScroll.current = 0;
    } else if (scenario === "revoked") {
      setFiles(documents);
      setSelectedId(documents[0]?.id ?? null);
    }
    setScenario(next);
  }

  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = savedScroll.current;
    const key = focusNext.current;
    focusNext.current = null;
    if (key !== null)
      (listButtons.current.get(key) ?? search.current)?.focus({ preventScroll: true });
  });

  return (
    <div className="workflow-stack">
      <ScenarioChoices state={scenario} onChange={setDataScenario} language={language} />
      <div className="workflow-app workflow-drive">
        <div className="workflow-app-header">
          <div>
            <span className="workflow-brand">ATLAS DRIVE</span>
            <Heading level={3}>{t("Project files", "项目文件")}</Heading>
          </div>
          <Button variant="outline" onClick={reset}>
            {t("Restore", "恢复")}
          </Button>
        </div>
        <div className="workflow-drive-search">
          <SearchInput
            ref={search}
            aria-label={t("Search project files", "搜索项目文件")}
            placeholder={t("Search files or folders…", "搜索文件或文件夹…")}
            value={query}
            onValueChange={filter}
          />
        </div>
        <AsyncStatus
          state={scenario}
          language={language}
          subject={t("project files", "项目文件")}
          onRetry={reset}
        >
          <div className="workflow-drive-body">
            <section className="workflow-drive-list" aria-label={t("Search results", "搜索结果")}>
              <span className="workflow-caption" role="status">
                {visible.length} {t("results", "项结果")}
              </span>
              <div
                ref={scroll}
                className="workflow-file-scroll"
                onScroll={(event) => {
                  savedScroll.current = event.currentTarget.scrollTop;
                }}
              >
                {visible.length > 0 ? (
                  <ul className="workflow-file-list">
                    {visible.map((file) => (
                      <li key={file.id}>
                        <Button
                          variant="ghost"
                          className="workflow-file-button"
                          aria-pressed={active?.id === file.id}
                          onClick={() => setSelectedId(file.id)}
                          ref={(node) => {
                            if (node) listButtons.current.set(file.id, node);
                            else listButtons.current.delete(file.id);
                          }}
                        >
                          <span className="workflow-file-icon" aria-hidden="true">
                            {file.type === "Folder" ? "▣" : "▤"}
                          </span>
                          <span>
                            <strong>{name(file)}</strong>
                            <small>
                              {file.type} · {file.size}
                            </small>
                          </span>
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState
                    size="sm"
                    title={t("No matching files", "没有匹配文件")}
                    description={t(
                      "Change the search to see more results.",
                      "修改搜索后可查看更多结果。",
                    )}
                  />
                )}
              </div>
            </section>
            <Card variant="outlined" className="workflow-file-detail">
              <CardContent>
                {active ? (
                  <div className="workflow-stack">
                    <div className="workflow-file-preview" aria-hidden="true">
                      <span>{active.type === "Folder" ? "▣" : "▤"}</span>
                    </div>
                    <div>
                      <Badge variant="soft">{active.type}</Badge>
                      <Heading level={4}>{name(active)}</Heading>
                      <p>{language === "zh" ? active.zhSummary : active.summary}</p>
                    </div>
                    <dl className="workflow-metadata">
                      <div>
                        <dt>{t("Modified", "修改日期")}</dt>
                        <dd>{active.changed}</dd>
                      </div>
                      <div>
                        <dt>{t("Size", "大小")}</dt>
                        <dd>{active.size}</dd>
                      </div>
                    </dl>
                    <Button
                      color="destructive"
                      variant="outline"
                      onClick={() => removeCurrent(active)}
                    >
                      {t("Remove sample file", "移除示例文件")}
                    </Button>
                  </div>
                ) : (
                  <EmptyState
                    title={t("Select a file", "请选择文件")}
                    description={t("Its details will appear here.", "此处显示文件详情。")}
                  />
                )}
              </CardContent>
            </Card>
          </div>
        </AsyncStatus>
        <span role="status" className="workflow-file-announcement">
          {announcement}
        </span>
      </div>
    </div>
  );
}
