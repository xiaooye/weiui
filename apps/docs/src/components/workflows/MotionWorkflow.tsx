"use client";

import { Button, Card, CardContent, Checkbox, Heading, Slider } from "@weiui/react";
import { readMotionMode, resolveMotionPlan } from "@weiui/react/motion";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Language } from "./music-preview";
import { Choices, type MotionMode, phrase } from "./shared";

type Variant = "default" | "candidate" | "static";
type Selection = { preset: boolean; duration: boolean; distance: boolean };
export type MotionSave = { preset?: "cover-shift"; durationMs?: number; distancePx?: number };
const variants: Variant[] = ["default", "candidate", "static"];
const defaults = { duration: 320, distance: 20 };

function durationOf(element: HTMLElement, token: string, fallback: number) {
  const value = getComputedStyle(element).getPropertyValue(`--wui-motion-duration-${token}`).trim();
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) ? parsed * (value.endsWith("ms") ? 1 : 1000) : fallback;
}

export function MotionWorkflow({
  language,
  motion,
  onMotionSave,
}: {
  language: Language;
  motion: MotionMode;
  onMotionSave?: (value: MotionSave) => void;
}) {
  const t = (english: string, chinese: string) => phrase(language, english, chinese);
  const [expanded, setExpanded] = useState(true);
  const [active, setActive] = useState<Variant>("candidate");
  const [duration, setDuration] = useState(defaults.duration);
  const [distance, setDistance] = useState(defaults.distance);
  const [speed, setSpeed] = useState<"normal" | "slow">("normal");
  const playbackSpeed = useRef<"normal" | "slow">("normal");
  const [status, setStatus] = useState<"idle" | "running" | "paused">("idle");
  const [selection, setSelection] = useState<Selection>({
    preset: true,
    duration: false,
    distance: false,
  });
  const [saved, setSaved] = useState<MotionSave | null>(null);
  const covers = useRef(new Map<Variant, HTMLDivElement>());
  const timeline = useRef<Animation[]>([]);
  const transition = useRef(0);
  const initial = useRef(true);
  const prior = useRef(expanded);
  const replayCount = useRef(0);
  const [replay, setReplay] = useState(0);

  const cancel = useCallback(() => {
    transition.current += 1;
    for (const animation of timeline.current) animation.cancel();
    timeline.current = [];
  }, []);

  useEffect(() => cancel, [cancel]);

  // Commit the target card state independently of the playback clock. Animations only decorate it.
  // Reversal samples the current rendered transform and opacity, then cancels the old timeline.
  useLayoutEffect(() => {
    if (initial.current) {
      initial.current = false;
      return;
    }
    const replaying = replayCount.current !== replay;
    replayCount.current = replay;
    const changed = prior.current !== expanded;
    prior.current = expanded;
    const variantNodes = variants.map((variant) => {
      const element = covers.current.get(variant);
      if (!element) return undefined;
      const style = getComputedStyle(element);
      const animating = timeline.current.some(
        (animation) =>
          animation.effect instanceof KeyframeEffect &&
          animation.effect.target === element &&
          animation.playState !== "finished",
      );
      return { element, variant, opacity: style.opacity, transform: style.transform, animating };
    });
    cancel();
    if (!changed && !replaying) {
      setStatus("idle");
      return;
    }
    const id = transition.current;
    for (const node of variantNodes) {
      if (!node || node.variant === "static" || typeof node.element.animate !== "function")
        continue;
      const { element, variant } = node;
      const mode = readMotionMode(element, motion);
      const plan = resolveMotionPlan({ mode, preset: "fade" }, expanded ? "enter" : "exit");
      if (plan.mode === "none") continue;
      const final = expanded
        ? { opacity: "1", transform: "translateY(0px) scale(1)" }
        : { opacity: "0.72", transform: "translateY(0px) scale(0.66)" };
      const previous = expanded
        ? { opacity: "0.72", transform: "translateY(0px) scale(0.66)" }
        : { opacity: "1", transform: "translateY(0px) scale(1)" };
      const start =
        !replaying && node.animating
          ? { opacity: node.opacity, transform: node.transform }
          : previous;
      const candidate = variant === "candidate" && plan.mode === "full";
      const frames = candidate
        ? [
            start,
            {
              opacity: final.opacity,
              transform: `translateY(${expanded ? -distance : distance}px) scale(${expanded ? 1 : 0.66})`,
              offset: 0.72,
            },
            final,
          ]
        : [{ opacity: start.opacity, transform: final.transform }, final];
      const milliseconds = candidate
        ? duration
        : durationOf(element, plan.speed, plan.mode === "reduced" ? 120 : 180);
      if (milliseconds <= 0) continue;
      const easing =
        getComputedStyle(element).getPropertyValue(`--wui-motion-easing-${plan.easing}`).trim() ||
        "ease-out";
      const animation = element.animate(frames, { duration: milliseconds, easing, fill: "none" });
      animation.playbackRate = playbackSpeed.current === "slow" ? 0.25 : 1;
      timeline.current.push(animation);
    }
    if (timeline.current.length === 0) {
      setStatus("idle");
      return;
    }
    setStatus("running");
    const running = timeline.current;
    Promise.allSettled(running.map((animation) => animation.finished)).then(() => {
      if (id === transition.current) {
        timeline.current = [];
        setStatus("idle");
      }
    });
  }, [expanded, replay, motion, duration, distance, cancel]);

  function togglePause() {
    if (status === "idle") return;
    if (status === "paused") {
      for (const animation of timeline.current) animation.play();
      setStatus("running");
    } else {
      for (const animation of timeline.current) animation.pause();
      setStatus("paused");
    }
  }

  function changeSpeed(next: "normal" | "slow") {
    playbackSpeed.current = next;
    setSpeed(next);
    timeline.current.forEach((animation) => {
      animation.playbackRate = next === "slow" ? 0.25 : 1;
    });
  }

  function restore() {
    cancel();
    setStatus("idle");
    changeSpeed("normal");
    setDuration(defaults.duration);
    setDistance(defaults.distance);
    setSelection({ preset: true, duration: false, distance: false });
    setSaved(null);
    prior.current = true;
    setExpanded(true);
  }

  const label = (variant: Variant) =>
    variant === "default"
      ? t("Default", "默认")
      : variant === "candidate"
        ? t("Candidate", "候选")
        : t("Static", "关闭动效");
  return (
    <div className="workflow-stack">
      <div className="workflow-toolbar">
        <Choices<Variant>
          label={t("Inspect", "查看")}
          value={active}
          onChange={setActive}
          options={variants.map((variant) => ({ value: variant, label: label(variant) }))}
        />
        <Choices<"normal" | "slow">
          label={t("Speed", "速度")}
          value={speed}
          onChange={changeSpeed}
          options={[
            { value: "normal", label: "1×" },
            { value: "slow", label: "¼×" },
          ]}
        />
      </div>
      <div className="workflow-motion-comparison">
        {variants.map((variant) => (
          <Card
            key={variant}
            variant="outlined"
            className="workflow-motion-card"
            data-active={active === variant ? "" : undefined}
          >
            <CardContent>
              <span className="workflow-caption">{label(variant)}</span>
              <div className="workflow-motion-stage">
                <div
                  ref={(node) => {
                    if (node) covers.current.set(variant, node);
                    else covers.current.delete(variant);
                  }}
                  className="workflow-art workflow-motion-cover"
                  data-artwork="reed"
                  data-expanded={expanded ? "" : undefined}
                  aria-hidden="true"
                >
                  <span />
                  <i />
                </div>
              </div>
              <Heading level={4}>{t("Reed Bank", "苇岸")}</Heading>
              <span className="workflow-caption">
                Northline · {expanded ? t("Expanded", "已展开") : t("Collapsed", "已收起")}
              </span>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="workflow-row">
        <Button onClick={() => setExpanded((value) => !value)}>
          {expanded ? t("Collapse / reverse", "收起 / 反向") : t("Expand / reverse", "展开 / 反向")}
        </Button>
        <Button variant="outline" onClick={togglePause} disabled={status === "idle"}>
          {status === "paused" ? t("Resume", "继续") : t("Pause", "暂停")}
        </Button>
        <Button variant="outline" onClick={() => setReplay((count) => count + 1)}>
          {t("Replay", "重播")}
        </Button>
        <Button variant="ghost" onClick={restore}>
          {t("Restore defaults", "还原默认")}
        </Button>
        <span className="workflow-caption" role="status">
          {status === "running"
            ? t("Preview running", "预览播放中")
            : status === "paused"
              ? t("Preview paused", "预览已暂停")
              : t("Target state applied", "目标状态已生效")}
        </span>
      </div>
      <div className="workflow-motion-parameters">
        <div>
          <Heading level={4}>{t("Candidate parameters", "候选参数")}</Heading>
          <p className="workflow-caption">
            {t(
              "Preview-only Web Animations parameters. Reduced motion uses opacity, and static mode applies the same target state immediately.",
              "Web Animations 参数仅用于预览。减弱模式使用透明度，静态模式立即应用相同的目标状态。",
            )}
          </p>
        </div>
        <div className="workflow-motion-field">
          <span>
            {t("Duration", "时长")} · {duration} ms
          </span>
          <Slider
            label={t("Candidate duration", "候选时长")}
            value={duration}
            min={180}
            max={700}
            step={20}
            onValueChange={setDuration}
          />
          <Checkbox
            checked={selection.duration}
            onCheckedChange={(value) => setSelection({ ...selection, duration: value === true })}
            label={t("Include duration", "保留时长差异")}
          />
        </div>
        <div className="workflow-motion-field">
          <span>
            {t("Distance", "位移")} · {distance} px
          </span>
          <Slider
            label={t("Candidate distance", "候选位移")}
            value={distance}
            min={0}
            max={32}
            step={2}
            onValueChange={setDistance}
          />
          <Checkbox
            checked={selection.distance}
            onCheckedChange={(value) => setSelection({ ...selection, distance: value === true })}
            label={t("Include distance", "保留位移差异")}
          />
        </div>
        <Checkbox
          checked={selection.preset}
          onCheckedChange={(value) => setSelection({ ...selection, preset: value === true })}
          label={t("Include candidate preset", "保留候选预设")}
        />
        <Button
          variant="outline"
          disabled={!Object.values(selection).some(Boolean)}
          onClick={() => {
            const value: MotionSave = {
              ...(selection.preset ? { preset: "cover-shift" } : {}),
              ...(selection.duration ? { durationMs: duration } : {}),
              ...(selection.distance ? { distancePx: distance } : {}),
            };
            setSaved(value);
            onMotionSave?.({ ...value });
          }}
        >
          {t("Save selected differences", "保存选中的差异")}
        </Button>
        {saved && (
          <div className="workflow-saved-parameters" role="status">
            <strong>{t("Local preview parameters", "本地预览参数")}</strong>
            <code>{JSON.stringify(saved)}</code>
          </div>
        )}
      </div>
    </div>
  );
}
