"use client";

import type { Projection } from "@weiui/genui/exchange";
import {
  Badge,
  Button,
  type ButtonProps,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Divider,
  EmptyState,
  Heading,
  Slider,
  Spinner,
  Stack,
  Switch,
  Text,
} from "@weiui/react";
import { captureMotionLayout, Presence, playMotionLayout } from "@weiui/react/motion";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { musicStage } from "./exchange-stage";
import {
  canRead,
  createMusicPreview,
  formatTime,
  keepConfirmation,
  type Language,
  type MusicSnapshot,
  type Outcome,
  type Track,
  trackTitle,
} from "./music-preview";
import { AsyncStatus, Choices, type MotionMode, phrase, ScenarioChoices } from "./shared";

type Layout = "A" | "B" | "C";

function Art({ track, className = "" }: { track: Track; className?: string }) {
  return (
    <div className={`workflow-art ${className}`} data-artwork={track.artwork} aria-hidden="true">
      <span />
      <i />
    </div>
  );
}

function MediaControls({
  snapshot,
  language,
  onToggle,
  onSeek,
  variant,
  announce = true,
}: {
  snapshot: MusicSnapshot;
  language: Language;
  onToggle: () => void;
  onSeek: (value: number) => void;
  variant?: ButtonProps["variant"];
  announce?: boolean;
}) {
  const t = (english: string, chinese: string) => phrase(language, english, chinese);
  const { player } = snapshot;
  const label = player.status === "paused" ? t("Play", "播放") : t("Pause", "暂停");
  return (
    <div className="workflow-media-controls">
      <Button
        className="workflow-play-button"
        variant={variant}
        iconOnly
        aria-label={label}
        onClick={onToggle}
        disabled={player.currentId === null}
      >
        <span aria-hidden="true" className="workflow-play-symbol">
          {player.status === "loading" ? (
            <Spinner label="" />
          ) : player.status === "playing" ? (
            "Ⅱ"
          ) : (
            "▶"
          )}
        </span>
      </Button>
      <div className="workflow-media-timeline">
        <div className="workflow-media-time">
          <span>{formatTime(player.positionMs)}</span>
          <span>
            {player.durationMs === null
              ? t("Unknown duration", "时长未知")
              : formatTime(player.durationMs)}
          </span>
        </div>
        <Slider
          label={t("Position", "播放位置")}
          disabled={player.durationMs === null || player.currentId === null}
          min={0}
          max={player.durationMs ?? 1000}
          value={player.durationMs === null ? 0 : player.positionMs}
          step={1000}
          onValueChange={onSeek}
        />
      </div>
      <span className="workflow-media-status" role={announce ? "status" : undefined}>
        {player.status === "paused"
          ? t("Paused", "已暂停")
          : player.status === "playing"
            ? t("Playing", "模拟播放中")
            : t("Loading", "加载中")}
      </span>
    </div>
  );
}

function Spectrum({ language }: { language: Language }) {
  // The registered fictional View owns its ResizeObserver and removes it when unmapped.
  const node = useRef<HTMLDivElement>(null);
  const [bars, setBars] = useState(8);
  useEffect(() => {
    const element = node.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setBars(Math.max(5, Math.min(16, Math.floor(entry.contentRect.width / 13))));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      className="workflow-spectrum"
      ref={node}
      aria-label={phrase(language, "Fictional frequency spectrum", "虚构频谱")}
      role="img"
    >
      {[40, 55, 75, 110, 160, 230, 330, 470, 680, 1000, 1500, 2200, 3300, 4700, 6800, 10000]
        .slice(0, bars)
        .map((frequency) => (
          <span key={frequency} style={{ blockSize: `${22 + ((frequency * 37) % 72)}%` }} />
        ))}
    </div>
  );
}

export function MusicWorkflow({
  language,
  motion,
  exchange = false,
  stage,
}: {
  language: Language;
  motion: MotionMode;
  exchange?: boolean;
  stage?: Projection;
}) {
  const t = (english: string, chinese: string) => phrase(language, english, chinese);
  const [preview] = useState(() => createMusicPreview(language));
  const snapshot = useSyncExternalStore(preview.subscribe, preview.get, preview.get);
  const confirmation = useSyncExternalStore(
    preview.dispatcher.subscribe,
    preview.dispatcher.getState,
    preview.dispatcher.getState,
  ).request;
  const confirmationCopy = keepConfirmation(language);
  const [layout, setLayout] = useState<Layout>(exchange ? "B" : "A");
  const [spectrum, setSpectrum] = useState(false);
  const [miniKeep, setMiniKeep] = useState(true);
  const [expanded, setExpanded] = useState(true);
  const [outcome, setOutcome] = useState<Outcome>("success");
  const [feedTab, setFeedTab] = useState<"queue" | "activity">("queue");
  const list = useRef<HTMLUListElement>(null);
  const listScroll = useRef(0);
  const priorLayout = useRef<ReturnType<typeof captureMotionLayout> | undefined>(undefined);
  const cancelLayout = useRef<(() => void) | undefined>(undefined);
  const pendingFocus = useRef<string | null>(null);
  const trackButtons = useRef(new Map<string, HTMLButtonElement>());
  const expandButton = useRef<HTMLButtonElement>(null);
  const queueButton = useRef<HTMLButtonElement>(null);
  const current = snapshot.tracks.find((track) => track.id === snapshot.player.currentId);
  const projectedStage = exchange && layout === "B" ? musicStage(stage) : null;
  const busy = snapshot.command === "pending" || snapshot.command === "unknown";
  const available = canRead(snapshot.scenario);
  useEffect(() => () => preview.dispose(), [preview]);

  function layoutItems() {
    return Array.from(list.current?.querySelectorAll<HTMLElement>("[data-track-key]") ?? []).map(
      (element) => ({ key: element.dataset.trackKey ?? "", element }),
    );
  }

  function move(track: Track, offset: -1 | 1) {
    const container = list.current;
    if (container) {
      cancelLayout.current?.();
      priorLayout.current = captureMotionLayout(container, layoutItems());
    }
    const destination = snapshot.tracks.findIndex((item) => item.id === track.id) + offset;
    if (destination === 0 || destination === snapshot.tracks.length - 1)
      pendingFocus.current = track.id;
    preview.move(track.id, offset);
  }

  function remove(track: Track, index: number) {
    const next = snapshot.tracks[index + 1] ?? snapshot.tracks[index - 1];
    pendingFocus.current = next?.id ?? "";
    preview.remove(track.id);
  }

  useLayoutEffect(() => {
    const captured = priorLayout.current;
    priorLayout.current = undefined;
    if (captured && list.current)
      cancelLayout.current = playMotionLayout(captured, list.current, layoutItems(), {
        mode: motion,
      });
    const focus = pendingFocus.current;
    pendingFocus.current = null;
    if (focus !== null)
      (trackButtons.current.get(focus) ?? queueButton.current)?.focus({ preventScroll: true });
  });
  useEffect(() => () => cancelLayout.current?.(), []);

  useEffect(() => {
    if (!confirmation || confirmation.status === "pending") return;
    // An approved or withdrawn source may have left the tab order while the dialog closed.
    const frame = requestAnimationFrame(() => {
      if (document.activeElement === document.body)
        (queueButton.current ?? expandButton.current)?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [confirmation]);

  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = listScroll.current;
  });

  function keepButton(source: string, track: Track) {
    return (
      <Button
        className="workflow-control"
        size="sm"
        variant="outline"
        disabled={busy || !track.saved}
        aria-label={`${track.saved ? t("Remove saved", "移出收藏") : t("Not saved", "未收藏")} · ${trackTitle(track, language)}`}
        onClick={() => preview.requestKeep(source, track.id)}
      >
        {track.saved ? t("Remove saved", "移出收藏") : t("Not saved", "未收藏")}
      </Button>
    );
  }

  const commandText = {
    idle: t("No command submitted", "尚未提交操作"),
    pending: t("Removal pending…", "正在移出…"),
    success: t("Removed from saved tracks", "已移出收藏"),
    failed: t("Removal failed. The saved state is unchanged.", "移出失败，收藏状态未变。"),
    unknown: t(
      "Result unknown. Check the original operation before retrying.",
      "结果未知。重试前请查询原操作。",
    ),
    cancelled: t("Confirmation cancelled. No command submitted.", "已取消确认，未提交操作。"),
  }[snapshot.command];

  const coverContent = current ? (
    <>
      <Art track={current} className="workflow-hero-art" />
      <div>
        <span className="workflow-caption">{t("Selected track", "选中曲目")}</span>
        <Heading level={4}>{trackTitle(current, language)}</Heading>
        <p>{current.artist}</p>
        {keepButton("keep-feature", current)}
      </div>
    </>
  ) : (
    <EmptyState size="sm" title={t("Select a track", "选择曲目")} />
  );
  const lyricText = t(
    "A little light over the water.\nThe evening moves with the shore.",
    "水面上留有一点微光。\n岸边随暮色缓缓移动。",
  );
  const spectrumContent = (
    <div className="workflow-view">
      <div className="workflow-row">
        <strong>{t("Spectrum", "频谱")}</strong>
        <Badge variant="outline">{spectrum ? t("Mapped", "已映射") : t("Optional", "可选")}</Badge>
      </div>
      {spectrum ? (
        <Spectrum language={language} />
      ) : (
        <span className="workflow-caption">
          {t("View unavailable. The player is ready.", "视图未提供，播放器仍可使用。")}
        </span>
      )}
    </div>
  );

  return (
    <div className="workflow-stack">
      <div className="workflow-toolbar">
        <Choices<Layout>
          label={t("Layout", "布局")}
          value={layout}
          onChange={setLayout}
          options={[
            { value: "A", label: t("A · Split", "A · 并排") },
            { value: "B", label: t("B · Lyrics", "B · 歌词") },
            { value: "C", label: t("C · Magazine", "C · 杂志") },
          ]}
        />
        <Switch
          checked={spectrum}
          onCheckedChange={setSpectrum}
          label={t("Spectrum mapping", "频谱映射")}
        />
        <Switch
          checked={miniKeep}
          onCheckedChange={(checked) => {
            if (!checked && confirmation?.context.nodeId === "keep-mini") preview.deny();
            setMiniKeep(checked);
          }}
          label={t("Saved action in mini player", "迷你播放器收藏入口")}
        />
      </div>
      <ScenarioChoices state={snapshot.scenario} onChange={preview.scenario} language={language} />

      <div className="workflow-app" data-music-layout={layout}>
        <div className="workflow-app-header">
          <div>
            <span className="workflow-brand">NORTHLINE FM</span>
            <Heading level={3}>{t("Listening room", "听歌室")}</Heading>
          </div>
          <Badge variant="outline">{t("Sample library", "虚构曲库")}</Badge>
        </div>
        <AsyncStatus
          state={snapshot.scenario}
          language={language}
          subject={t("tracks", "曲库")}
          onRetry={() => preview.scenario("ready")}
        >
          <div className="workflow-music-body">
            <section
              className="workflow-music-queue"
              aria-label={t("Feed and queue", "动态与播放队列")}
            >
              <div className="workflow-row workflow-subnav">
                <Button
                  ref={queueButton}
                  variant={feedTab === "queue" ? "soft" : "ghost"}
                  aria-pressed={feedTab === "queue"}
                  onClick={() => setFeedTab("queue")}
                >
                  {t("Queue", "队列")}
                </Button>
                <Button
                  variant={feedTab === "activity" ? "soft" : "ghost"}
                  aria-pressed={feedTab === "activity"}
                  onClick={() => setFeedTab("activity")}
                >
                  {t("Feed", "动态")}
                </Button>
              </div>
              {feedTab === "queue" ? (
                <ul
                  className="workflow-track-list"
                  ref={list}
                  onScroll={(event) => {
                    listScroll.current = event.currentTarget.scrollTop;
                  }}
                  aria-label={t("Tracks", "曲目")}
                >
                  {snapshot.tracks.map((track, index) => (
                    <li
                      key={track.id}
                      data-track-key={track.id}
                      data-selected={track.id === current?.id ? "" : undefined}
                    >
                      <div className="workflow-track-summary">
                        <Art track={track} />
                        <Button
                          ref={(node) => {
                            if (node) trackButtons.current.set(track.id, node);
                            else trackButtons.current.delete(track.id);
                          }}
                          variant="ghost"
                          className="workflow-track-select"
                          aria-pressed={track.id === current?.id}
                          onClick={() => preview.chooseTrack(track.id)}
                        >
                          <span>{trackTitle(track, language)}</span>
                          <small>
                            {track.artist} · {formatTime(track.durationMs)}
                          </small>
                        </Button>
                      </div>
                      <div className="workflow-track-actions">
                        <Button
                          variant="ghost"
                          iconOnly
                          className="workflow-control"
                          aria-label={`${t("Move up", "上移")} ${trackTitle(track, language)}`}
                          disabled={index === 0}
                          onClick={() => move(track, -1)}
                        >
                          ↑
                        </Button>
                        <Button
                          variant="ghost"
                          iconOnly
                          className="workflow-control"
                          aria-label={`${t("Move down", "下移")} ${trackTitle(track, language)}`}
                          disabled={index === snapshot.tracks.length - 1}
                          onClick={() => move(track, 1)}
                        >
                          ↓
                        </Button>
                        <Button
                          variant="ghost"
                          iconOnly
                          className="workflow-control"
                          aria-label={`${t("Remove from queue", "移出队列")} ${trackTitle(track, language)}`}
                          disabled={busy}
                          onClick={() => remove(track, index)}
                        >
                          ×
                        </Button>
                        {keepButton("keep-row", track)}
                      </div>
                    </li>
                  ))}
                  {snapshot.tracks.length === 0 && (
                    <li>
                      <EmptyState
                        size="sm"
                        title={t("Queue is empty", "队列为空")}
                        action={
                          <Button onClick={preview.reset}>{t("Restore sample", "恢复示例")}</Button>
                        }
                      />
                    </li>
                  )}
                </ul>
              ) : (
                <div className="workflow-feed">
                  <strong>{t("New listening notes", "新的听歌笔记")}</strong>
                  <p>
                    {t(
                      "Three tracks from the Northline collection are ready to explore. Return to the queue to choose another track.",
                      "可浏览 Northline 合集的三首曲目。返回队列即可切换。",
                    )}
                  </p>
                </div>
              )}
            </section>

            <section className="workflow-music-feature" aria-label={t("Now playing", "正在播放")}>
              <Button
                ref={expandButton}
                variant="ghost"
                className="workflow-expand"
                aria-expanded={expanded}
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? t("Collapse cover", "收起封面") : t("Expand cover", "展开封面")}{" "}
                <span aria-hidden="true">{expanded ? "\u00a0−" : "\u00a0+"}</span>
              </Button>
              <Presence present={expanded} preset="fade" mode={motion} returnFocus={expandButton}>
                {projectedStage ? (
                  <div className="workflow-projected-stage">
                    <Stack gap={projectedStage.gap}>
                      {projectedStage.parts.map((part) => {
                        switch (part.kind) {
                          case "cover":
                            return (
                              <div key={part.key} className="workflow-projected-cover">
                                {coverContent}
                              </div>
                            );
                          case "lyrics":
                            return (
                              <div key={part.key} className="workflow-lyrics">
                                <strong>{t("Lyrics", "歌词")}</strong>
                                <Text
                                  as="div"
                                  color="muted"
                                  className="workflow-projected-lyrics"
                                  size={projectedStage.lyricsSize}
                                >
                                  {lyricText}
                                </Text>
                              </div>
                            );
                          case "spectrum":
                            return <div key={part.key}>{spectrumContent}</div>;
                          case "controls":
                            return (
                              <MediaControls
                                key={part.key}
                                snapshot={snapshot}
                                language={language}
                                onToggle={preview.togglePlayback}
                                onSeek={preview.seek}
                                variant={projectedStage.controlVariant}
                                announce={false}
                              />
                            );
                          case "divider":
                            return <Divider key={part.key} />;
                          default:
                            return null;
                        }
                      })}
                    </Stack>
                  </div>
                ) : (
                  <div className="workflow-feature-content">
                    {coverContent}
                    <div className="workflow-lyrics">
                      <strong>{t("Lyrics", "歌词")}</strong>
                      <p>{lyricText}</p>
                    </div>
                    {spectrumContent}
                  </div>
                )}
              </Presence>
            </section>
          </div>
        </AsyncStatus>
        <div className="workflow-login">
          <span>{t("Account & connected device", "账户与连接设备")}</span>
          <Badge variant="outline">{t("Host-only view", "宿主专有视图")}</Badge>
        </div>
        <div className="workflow-mini">
          <div className="workflow-mini-track">
            {current && <Art track={current} />}
            <div>
              <strong>
                {current ? trackTitle(current, language) : t("No active track", "暂无播放曲目")}
              </strong>
              <small>
                {current ? current.artist : t("Waiting for an available snapshot", "等待可用快照")}
              </small>
            </div>
          </div>
          <MediaControls
            snapshot={snapshot}
            language={language}
            onToggle={preview.togglePlayback}
            onSeek={preview.seek}
          />
          {current && miniKeep && (
            <div className="workflow-mini-keep">{keepButton("keep-mini", current)}</div>
          )}
        </div>
      </div>

      <div className="workflow-command-panel">
        <Choices<Outcome>
          label={t("Simulated keep result", "模拟收藏操作结果")}
          value={outcome}
          onChange={(value) => {
            setOutcome(value);
            preview.setOutcome(value);
          }}
          options={[
            { value: "success", label: t("Success", "成功") },
            { value: "failed", label: t("Failure", "失败") },
            { value: "unknown", label: t("Unknown", "未知") },
          ]}
        />
        <div className="workflow-command-status" role="status">
          <strong>{commandText}</strong>
          <span>
            {t("Simulated submissions", "模拟提交次数")} {snapshot.dispatchCount}{" "}
            {snapshot.operationId && `· ${snapshot.operationId}`}
          </span>
        </div>
        {snapshot.command === "unknown" && (
          <Button variant="outline" onClick={preview.resolveUnknown}>
            {t("Check original operation", "查询原操作")}
          </Button>
        )}
        <div className="workflow-row">
          <Button variant="outline" disabled={!available} onClick={preview.refresh}>
            {t("Start timed refresh", "启动延时刷新")}
          </Button>
          <Button variant="outline" disabled={!available} onClick={preview.proposeMissingKey}>
            {t("Propose a missing track key", "提交缺少稳定键的曲目")}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              preview.reset();
              setOutcome("success");
              preview.setOutcome("success");
            }}
          >
            {t("Reset sample", "重置示例")}
          </Button>
        </div>
        {snapshot.rejectedCollection && (
          <p className="workflow-notice" role="status">
            {t(
              "Collection rejected. Every interactive track needs a unique stable key. The last valid collection is still shown.",
              "集合被拒绝。交互曲目必须有唯一稳定键，当前仍显示上一份有效集合。",
            )}
          </p>
        )}
        {snapshot.lateResultIgnored && (
          <p className="workflow-notice" role="status">
            {t(
              "The previous request belongs to an invalidated snapshot. Its result was discarded.",
              "旧请求属于已失效的快照，结果已丢弃。",
            )}
          </p>
        )}
      </div>

      <Dialog
        open={confirmation?.status === "pending"}
        onOpenChange={(open) => {
          if (!open) preview.deny();
        }}
      >
        <DialogContent inline>
          <DialogTitle>{confirmationCopy.title}</DialogTitle>
          <DialogDescription>{confirmationCopy.description}</DialogDescription>
          {confirmation && (
            <p>
              {t("Track key", "曲目键")} {String(confirmation.params.trackId)} ·{" "}
              {confirmation.action}
            </p>
          )}
          <div className="workflow-row">
            <Button variant="outline" onClick={preview.deny}>
              {confirmationCopy.denyLabel}
            </Button>
            <Button
              color="destructive"
              onClick={() => {
                if (confirmation) preview.dispatcher.approve(confirmation.id);
              }}
            >
              {confirmationCopy.approveLabel}
            </Button>
            {confirmation?.context.nodeId === "keep-mini" && (
              <Button
                variant="ghost"
                onClick={() => {
                  preview.deny();
                  setMiniKeep(false);
                }}
              >
                {t("Withdraw mini entry", "撤下迷你播放器入口")}
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
