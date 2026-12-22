"use client";

import type { Projection } from "@weiui/genui/exchange";
import { Heading } from "@weiui/react";
import { createTheme, DEFAULT_THEME_INPUT } from "@weiui/tokens";
import { useEffect, useState } from "react";
import { previewCss } from "../../app/(en)/themes/lib/theme-state";
import { useLocale } from "../../i18n/client";
import { DriveWorkflow } from "./DriveWorkflow";
import { type MotionSave, MotionWorkflow } from "./MotionWorkflow";
import { MusicWorkflow } from "./MusicWorkflow";
import type { Language } from "./music-preview";
import { SettingsWorkflow } from "./SettingsWorkflow";
import { Choices, type MotionMode, phrase } from "./shared";
import styles from "./workflows.module.css";

export type WorkflowSection = "all" | "music" | "drive" | "settings" | "motion" | "exchange";

const scopedTheme = previewCss(createTheme(DEFAULT_THEME_INPUT)).replaceAll(
  "data-wui-theme-preview",
  "data-workflow-theme",
);

export function Workflows({
  section = "all",
  stage,
  onMotionSave,
}: {
  section?: WorkflowSection;
  stage?: Projection;
  onMotionSave?: (value: MotionSave) => void;
}) {
  const locale = useLocale();
  const [language, setLanguage] = useState<Language>(locale);
  const [scheme, setScheme] = useState<"light" | "dark">("light");
  const [width, setWidth] = useState<"wide" | "narrow">("wide");
  const [motion, setMotion] = useState<MotionMode>("full");
  const [systemReduced, setSystemReduced] = useState(false);
  const effectiveMotion =
    motion === "none" ? "none" : systemReduced || motion === "reduced" ? "reduced" : "full";
  const t = (english: string, chinese: string) => phrase(language, english, chinese);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setSystemReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return (
    <div className={styles.root} lang={language}>
      <style>{scopedTheme}</style>
      <div className="workflow-toolbar workflow-environment">
        <Choices<Language>
          label={t("Language", "语言")}
          value={language}
          onChange={setLanguage}
          options={[
            { value: "en", label: "English" },
            { value: "zh", label: "中文" },
          ]}
        />
        <Choices<"light" | "dark">
          label={t("Appearance", "外观")}
          value={scheme}
          onChange={setScheme}
          options={[
            { value: "light", label: t("Light", "明亮") },
            { value: "dark", label: t("Dark", "深色") },
          ]}
        />
        <Choices<"wide" | "narrow">
          label={t("Viewport", "视口")}
          value={width}
          onChange={setWidth}
          options={[
            { value: "wide", label: t("Wide", "宽屏") },
            { value: "narrow", label: t("Narrow", "窄屏") },
          ]}
        />
        <Choices<MotionMode>
          label={t("Motion", "动效")}
          value={motion}
          onChange={setMotion}
          options={[
            { value: "full", label: t("Full", "完整") },
            { value: "reduced", label: t("Reduced", "减弱") },
            { value: "none", label: t("Off", "关闭") },
          ]}
        />
        {systemReduced && motion === "full" && (
          <span className="workflow-caption" role="status">
            {t("System preference requests reduced motion.", "系统偏好已请求减弱动效。")}
          </span>
        )}
      </div>
      <div
        className={`workflow-viewport ${scheme === "dark" ? "dark" : ""}`}
        data-workflow-theme=""
        data-workflow-section={section}
        data-width={width}
        data-wui-motion={effectiveMotion === "none" ? "off" : effectiveMotion}
      >
        {(section === "all" || section === "music" || section === "exchange") && (
          <section className="workflow-section">
            <Heading level={3}>{t("Feed and music", "动态与音乐")}</Heading>
            <p className="workflow-intro">
              {t(
                "Switch layouts and queue order. All three saved-track entries share one action and one fictional collection.",
                "切换布局和队列顺序。三处收藏入口共用一个动作及同一虚构曲库。",
              )}
            </p>
            <MusicWorkflow
              key={section === "exchange" ? "exchange" : "public"}
              language={language}
              motion={effectiveMotion}
              exchange={section === "exchange"}
              stage={section === "exchange" ? stage : undefined}
            />
          </section>
        )}
        {(section === "all" || section === "drive") && (
          <section className="workflow-section">
            <Heading level={3}>{t("Drive and search", "网盘与搜索")}</Heading>
            <p className="workflow-intro">
              {t(
                "Search, select and remove fictional files. Switch the viewport to change the arrangement while keeping the selection.",
                "搜索、选中和移除虚构文件。切换视口可改变排列并保留选中项。",
              )}
            </p>
            <DriveWorkflow language={language} />
          </section>
        )}
        {(section === "all" || section === "settings") && (
          <section className="workflow-section">
            <Heading level={3}>{t("Settings and services", "设置与服务")}</Heading>
            <p className="workflow-intro">
              {t(
                "Resize the navigation, change a draft setting and use the command palette to navigate.",
                "调整导航分栏尺寸，修改草稿设置，并通过命令面板导航。",
              )}
            </p>
            <SettingsWorkflow language={language} />
          </section>
        )}
        {(section === "all" || section === "motion" || section === "exchange") && (
          <section className="workflow-section">
            <Heading level={3}>{t("Compare music-card motion", "音乐卡片动效对比")}</Heading>
            <p className="workflow-intro">
              {section === "exchange"
                ? t(
                    "Replay the same fictional input with default, candidate and static motion. Save only the selected differences as local preview preferences.",
                    "对同一虚构输入比较默认、候选和静态动效。保存选中的差异作为本地预览偏好。",
                  )
                : t(
                    "Replay the same fictional input with a default motion, a candidate and a static result. Saved parameters stay in this example.",
                    "对同一虚构输入比较默认动效、候选动效及静态结果。保存参数仅在此示例中生效。",
                  )}
            </p>
            <MotionWorkflow
              language={language}
              motion={effectiveMotion}
              onMotionSave={onMotionSave}
            />
          </section>
        )}
      </div>
    </div>
  );
}
