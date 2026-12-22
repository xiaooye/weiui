"use client";

import { Button, EmptyState, ProgressBar, Spinner } from "@weiui/react";
import type { ReactNode } from "react";
import type { Language, Scenario } from "./music-preview";

export type MotionMode = "full" | "reduced" | "none";

export function phrase(language: Language, english: string, chinese: string) {
  return language === "zh" ? chinese : english;
}

export function Choices<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="workflow-choices">
      <legend className="wui-sr-only">{label}</legend>
      <span className="workflow-caption" aria-hidden="true">
        {label}
      </span>
      {options.map((option) => (
        <Button
          key={option.value}
          size="sm"
          className="workflow-control"
          variant={value === option.value ? "soft" : "ghost"}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </Button>
      ))}
    </fieldset>
  );
}

export function AsyncStatus({
  state,
  language,
  subject,
  onRetry,
  children,
}: {
  state: Scenario;
  language: Language;
  subject: string;
  onRetry: () => void;
  children: ReactNode;
}) {
  const t = (english: string, chinese: string) => phrase(language, english, chinese);
  const messages = {
    empty: [
      t("Nothing here yet", "暂无内容"),
      t("Try restoring the sample collection.", "可恢复示例集合。"),
    ],
    error: [
      t("Could not load the collection", "加载失败"),
      t("The simulated request failed. You can retry.", "模拟请求失败，可重试。"),
    ],
    revoked: [
      t("Access removed", "访问权限已撤销"),
      t(
        "The previous data was cleared. Restore the sample permission to continue.",
        "已清空旧数据。恢复示例权限后可继续。",
      ),
    ],
    offline: [
      t("Connection lost", "连接中断"),
      t("Reconnect to load a fresh sample snapshot.", "重连后读取新的虚构快照。"),
    ],
  } as const;
  const retry = (
    <Button variant="outline" onClick={onRetry}>
      {state === "revoked" ? t("Restore sample access", "恢复示例权限") : t("Retry", "重试")}
    </Button>
  );

  return (
    <div className="workflow-async">
      {state === "loading" ? (
        <div className="workflow-async-center" role="status">
          <Spinner aria-hidden="true" />
          <span>{t(`Loading ${subject}…`, `正在加载${subject}…`)}</span>
          <ProgressBar indeterminate label={t("Loading progress", "加载进度")} />
        </div>
      ) : state === "empty" || state === "error" || state === "revoked" || state === "offline" ? (
        <EmptyState title={messages[state][0]} description={messages[state][1]} action={retry} />
      ) : (
        <>
          {state === "progress" && (
            <div className="workflow-notice">
              <span role="status">{t("Updating the collection · 60%", "正在更新集合 · 60%")}</span>
              <ProgressBar value={60} label={t("Update progress", "更新进度")} />
            </div>
          )}
          {state === "complete" && (
            <div className="workflow-notice" role="status">
              {t("Collection updated", "集合更新完成")}
            </div>
          )}
          {children}
        </>
      )}
    </div>
  );
}

export function ScenarioChoices({
  state,
  onChange,
  language,
}: {
  state: Scenario;
  onChange: (state: Scenario) => void;
  language: Language;
}) {
  const t = (english: string, chinese: string) => phrase(language, english, chinese);
  return (
    <Choices<Scenario>
      label={t("Data state", "数据状态")}
      value={state}
      onChange={onChange}
      options={[
        { value: "ready", label: t("Ready", "就绪") },
        { value: "loading", label: t("Waiting", "等待") },
        { value: "empty", label: t("Empty", "空") },
        { value: "error", label: t("Failed", "失败") },
        { value: "revoked", label: t("Access lost", "失权") },
        { value: "offline", label: t("Offline", "断线") },
        { value: "progress", label: t("Progress", "进度") },
        { value: "complete", label: t("Complete", "完成") },
      ]}
    />
  );
}
