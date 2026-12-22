"use client";

import {
  Badge,
  Button,
  CommandPalette,
  type CommandPaletteItem,
  Field,
  FieldDescription,
  FieldLabel,
  Heading,
  Input,
  Splitter,
  SplitterPanel,
  Switch,
} from "@weiui/react";
import { useEffect, useId, useRef, useState } from "react";
import type { Language } from "./music-preview";
import { phrase } from "./shared";

const initialSettings = { name: "Lin", notifications: true, sync: false };
type Settings = typeof initialSettings;
type GroupId = "profile" | "services";
const groups = [
  { id: "profile", label: "Profile", zhLabel: "个人资料" },
  { id: "services", label: "Connected services", zhLabel: "连接服务" },
] as const;

const fields = [
  {
    id: "name",
    group: "profile",
    label: "Display name",
    zhLabel: "显示名称",
    description: "The name shown in this workspace.",
    zhDescription: "在此工作区显示的名称。",
    kind: "text",
  },
  {
    id: "notifications",
    group: "profile",
    label: "Activity notifications",
    zhLabel: "动态通知",
    description: "Show local activity updates in the sample.",
    zhDescription: "显示本示例中的本地动态更新。",
    kind: "switch",
  },
  {
    id: "sync",
    group: "services",
    label: "Sync preferences",
    zhLabel: "同步偏好",
    description: "A draft preference for the fictional service.",
    zhDescription: "虚构服务的草稿偏好。",
    kind: "switch",
  },
] as const;

export function SettingsWorkflow({ language }: { language: Language }) {
  const t = (english: string, chinese: string) => phrase(language, english, chinese);
  const id = useId();
  const [group, setGroup] = useState<GroupId>("profile");
  const [draft, setDraft] = useState<Settings>(initialSettings);
  const [applied, setApplied] = useState<Settings>(initialSettings);
  const [sizes, setSizes] = useState<number[]>([34, 66]);
  const [vertical, setVertical] = useState(false);
  const [palette, setPalette] = useState(false);
  const [status, setStatus] = useState("");
  const container = useRef<HTMLDivElement>(null);
  const commandButton = useRef<HTMLButtonElement>(null);
  const paletteWasOpen = useRef(false);

  useEffect(() => {
    if (palette) {
      paletteWasOpen.current = true;
      return;
    }
    if (!paletteWasOpen.current) return;
    paletteWasOpen.current = false;
    const frame = requestAnimationFrame(() => {
      if (document.activeElement === document.body)
        commandButton.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [palette]);

  useEffect(() => {
    if (!container.current || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setVertical(entry.contentRect.width < 540);
    });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  const dirty =
    draft.name !== applied.name ||
    draft.notifications !== applied.notifications ||
    draft.sync !== applied.sync;
  const valid = draft.name.trim() !== "";
  const selectGroup = (next: GroupId) => {
    setGroup(next);
    setStatus("");
  };
  const resetDivider = () => setSizes([34, 66]);
  const commands: CommandPaletteItem[] = [
    ...groups.map((item) => ({
      id: item.id,
      label: t(item.label, item.zhLabel),
      group: t("Navigate", "导航"),
      onSelect: () => selectGroup(item.id),
    })),
    {
      id: "reset-divider",
      label: t("Reset panel sizes", "复位分栏"),
      group: t("Layout", "布局"),
      onSelect: resetDivider,
    },
    {
      id: "discard",
      label: t("Discard draft", "撤销草稿"),
      group: t("Settings", "设置"),
      onSelect: () => {
        setDraft(applied);
        setStatus(t("Draft discarded", "草稿已撤销"));
      },
    },
  ];
  const selectedGroup = groups.find((item) => item.id === group) ?? groups[0];

  return (
    <div className="workflow-stack">
      <div className="workflow-app workflow-settings">
        <div className="workflow-app-header">
          <div>
            <span className="workflow-brand">ATLAS WORKSPACE</span>
            <Heading level={3}>{t("Workspace settings", "工作区设置")}</Heading>
          </div>
          <Button ref={commandButton} variant="outline" onClick={() => setPalette(true)}>
            {t("Commands", "命令")}
          </Button>
        </div>
        <div className="workflow-settings-container" ref={container}>
          <Splitter
            orientation={vertical ? "vertical" : "horizontal"}
            sizes={sizes}
            onSizesChange={setSizes}
            className="workflow-settings-splitter"
          >
            <SplitterPanel
              label={t("Settings navigation", "设置导航")}
              minSize={25}
              maxSize={65}
              className="workflow-setting-menu"
            >
              <div className="workflow-stack">
                <span className="workflow-caption">{t("Settings", "设置")}</span>
                {groups.map((item) => (
                  <Button
                    key={item.id}
                    variant={group === item.id ? "soft" : "ghost"}
                    aria-pressed={group === item.id}
                    onClick={() => selectGroup(item.id)}
                    className="workflow-menu-button"
                  >
                    {t(item.label, item.zhLabel)}
                  </Button>
                ))}
                <span className="workflow-caption">
                  {Math.round(sizes[0] ?? 34)}% · {t("Drag or use arrow keys", "拖动或使用方向键")}
                </span>
                <Button variant="outline" onClick={resetDivider}>
                  {t("Reset divider", "复位分栏")}
                </Button>
              </div>
            </SplitterPanel>
            <SplitterPanel
              label={t("Settings detail", "设置详情")}
              minSize={35}
              maxSize={75}
              className="workflow-setting-details"
            >
              <form
                className="workflow-stack"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!valid || !dirty) return;
                  setApplied(draft);
                  setStatus(t("Sample preferences applied", "示例偏好已应用"));
                }}
              >
                <div className="workflow-row">
                  <Heading level={4}>{t(selectedGroup.label, selectedGroup.zhLabel)}</Heading>
                  <Badge variant="outline">
                    {dirty ? t("Unsaved draft", "未保存草稿") : t("Saved", "已保存")}
                  </Badge>
                </div>
                {fields
                  .filter((field) => field.group === group)
                  .map((field) => (
                    <Field
                      key={field.id}
                      name={field.id}
                      error={
                        field.id === "name" && !valid
                          ? t("Enter a display name", "请输入显示名称")
                          : undefined
                      }
                    >
                      {field.kind === "text" ? (
                        <>
                          <FieldLabel>{t(field.label, field.zhLabel)}</FieldLabel>
                          <Input
                            value={draft[field.id]}
                            onValueChange={(value) => setDraft({ ...draft, [field.id]: value })}
                            maxLength={60}
                            required
                          />
                        </>
                      ) : (
                        <Switch
                          checked={draft[field.id]}
                          onCheckedChange={(checked) => setDraft({ ...draft, [field.id]: checked })}
                          label={t(field.label, field.zhLabel)}
                        />
                      )}
                      <FieldDescription>
                        {t(field.description, field.zhDescription)}
                      </FieldDescription>
                    </Field>
                  ))}
                {group === "services" && (
                  <>
                    <div className="workflow-readonly">
                      <div>
                        <strong>{t("Cloud connection", "云端连接")}</strong>
                        <p>{t("The fictional service is disconnected.", "虚构服务未连接。")}</p>
                      </div>
                      <Badge variant="outline">{t("Offline", "离线")}</Badge>
                    </div>
                    <div className="workflow-readonly">
                      <div>
                        <strong>{t("Account and device login", "账户与设备登录")}</strong>
                        <p>{t("Reserved for host-provided content.", "预留给宿主提供的内容。")}</p>
                      </div>
                      <Badge variant="outline">{t("Read only", "只读")}</Badge>
                    </div>
                  </>
                )}
                <div className="workflow-row">
                  <Button type="submit" disabled={!dirty || !valid}>
                    {t("Apply sample", "应用示例")}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={!dirty}
                    onClick={() => {
                      setDraft(applied);
                      setStatus(t("Draft discarded", "草稿已撤销"));
                    }}
                  >
                    {t("Discard", "撤销")}
                  </Button>
                </div>
                <div className="workflow-setting-status" role="status">
                  {status}
                </div>
              </form>
            </SplitterPanel>
          </Splitter>
        </div>
        <CommandPalette
          id={`${id}-commands`}
          inline
          label={t("Workspace commands", "工作区命令")}
          placeholder={t("Find a command…", "查找命令…")}
          emptyText={t("No matching commands", "没有匹配的命令")}
          items={commands}
          open={palette}
          onOpenChange={setPalette}
        />
      </div>
    </div>
  );
}
