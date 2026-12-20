// Run node apps/docs/scripts/build-accessibility.mjs after updating the conformance map.
// Both locales use the same criterion IDs, scope and evidence classes.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const map = readFileSync(new URL("../../../docs/design/wcag.md", import.meta.url), "utf8");
const rows = map
  .split(/\r?\n/)
  .filter((line) => /^\| \d\.\d+\.\d+ /.test(line))
  .map((line) =>
    line
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim()),
  )
  .map(([id, name, level, owner, , automation]) => ({
    id,
    name,
    level,
    owner,
    coverage: automation?.split(" ")[0],
  }));
const active = rows.filter((row) => ["A", "AA"].includes(row.level));
const enhanced = rows.filter((row) => row.level === "met by WeiUI's own parts");
const owned = active.filter((row) => row.owner === "WeiUI guarantees");
const full = owned.filter((row) => row.coverage === "full");
const partial = owned.filter((row) => row.coverage === "partial" || row.coverage === "none");
const shared = active.filter((row) => row.owner.startsWith("WeiUI provides"));
const host = active.filter((row) => row.owner === "Content only");
if (
  new Set(rows.map((row) => row.id)).size !== 87 ||
  rows.length !== 87 ||
  active.length !== 55 ||
  full.length + partial.length + shared.length + host.length !== active.length ||
  rows.filter((row) => row.level.startsWith("Retired")).length !== 1 ||
  rows.filter((row) => row.level === "content only" || row.level === "not claimed").length +
    enhanced.length !==
    31
) {
  throw new Error("Review the changed WCAG inventory before regenerating the statements.");
}
const ids = (list) => list.map((row) => row.id).join(", ");
const limits = {
  "1.3.2": [
    "Reading order was compared with visual order in both directions. Check custom grid placement and reordering.",
    "已对照双向布局中的阅读顺序与视觉顺序。自定义网格位置或重排后仍需复核。",
  ],
  "1.4.1": [
    "Selected and invalid states use marks, movement or patterns in the sampled controls. Keep cues beyond color in your graphics.",
    "抽查的选中和无效状态另有标记、位置变化或线型提示。自定义图形也要提供颜色以外的线索。",
  ],
  "1.4.11": [
    "Sampled control boundaries and state marks meet 3∶1. Check custom themes and overlays against the actual background.",
    "抽查的控件边界和状态标记达到 3∶1。自定义主题和浮层需对照实际背景复核。",
  ],
  "2.2.2": [
    "The seven automatic effects reviewed stop within five seconds. Let people pause or stop ongoing updates and streams.",
    "核对的七种自动动效均在五秒内停止。持续更新的数据和流式内容需提供暂停或停止控件。",
  ],
  "2.4.11": [
    "Keyboard focus stayed visible past fixed bars, toasts and a sticky table header in the layouts checked. Retest your own scroll containers.",
    "在核对的布局中，键盘焦点经过固定栏、通知和吸顶表头时保持可见。自建滚动容器需重测。",
  ],
  "2.5.2": [
    "Controls activate on release or allow cancellation of a preview. Check custom handlers and physical touch devices.",
    "已核对释放时触发和可取消的预览。自定义事件与真实触屏操作仍需复核。",
  ],
  "2.5.8": [
    "The default target is 44×44 CSS pixels. Compact density permits 24×24 only without a coarse pointer. Check actual hit areas, including labels.",
    "默认目标为 44×44 CSS 像素。只有在没有粗指针时，紧凑模式才允许缩至 24×24。请连同关联标签核对实际命中区域。",
  ],
};
for (const [lang, path] of [
  ["en", "app/(en)"],
  ["zh", "content/zh"],
]) {
  const zh = lang === "zh";
  const t = (en, cn) => (zh ? cn : en);
  const lines = [
    t("# Accessibility statement", "# 无障碍声明"),
    t(
      `WeiUI targets WCAG 2.2 AA for its own components. Of the ${active.length} active A and AA criteria, ${owned.length} cover behavior or styling WeiUI controls. Conformance depends on the whole page and the complete user journey.`,
      `WeiUI 的组件以 WCAG 2.2 AA 为目标。现行 A 和 AA 共 ${active.length} 项，其中 ${owned.length} 项涉及 WeiUI 控制的行为或样式。是否符合标准需要结合整个页面和完整操作流程判定。`,
    ),
    t("## Verified behavior in the checked states", "## 已验证的组件行为"),
    t(
      `For ${full.length} criteria the checks cover the component states reached by the shared scenarios. They inspect keyboard operation, focus, names, roles, states, text spacing, reflow and the contents of live regions. See the [component checklist](/docs/accessibility) for the actions exercised.`,
      `在共享场景到达的组件状态中，有 ${full.length} 项具备完整的自动检查。检查内容包括键盘操作、焦点、名称、角色、状态、文字间距、重排和实时区域的文本。[组件检查清单](/docs/accessibility)列出了对应操作。`,
    ),
    ...["A", "AA"].map(
      (level) => `**${level}** · ${ids(full.filter((row) => row.level === level))}`,
    ),
    t(
      "The default theme checks 106 color pairs per scheme. Text tokens target 7∶1, fills and their foregrounds 4.5∶1, control borders and focus rings 3∶1. [Theming](/docs/theming) explains how to check overrides.",
      "默认主题在明暗两种配色下各检查 106 对颜色。正文令牌的目标为 7∶1，填充与前景为 4.5∶1，控件边框和焦点环为 3∶1。覆盖令牌时请参照[主题指南](/docs/theming)。",
    ),
    t(
      `## Partial support and manual observations (${partial.length})`,
      `## 部分支持与人工观察（${partial.length} 项）`,
    ),
    ...partial.map(({ id }) => `- **${id}** · ${limits[id][zh ? 1 : 0]}`),
    t("## Page responsibilities", "## 宿主页面责任"),
    t(
      `WeiUI provides attributes, parts or controls for ${shared.length} criteria. Supply meaningful labels, alternatives, instructions, errors and timing controls. [Diagnostics](/docs/diagnostics) help identify missing information.`,
      `有 ${shared.length} 项由组件提供属性、部件或控件，使用方需补齐有意义的标签、替代文本、说明、错误提示和计时控制。[诊断指南](/docs/diagnostics)可帮助定位遗漏。`,
    ),
    ids(shared),
    t(
      `The remaining ${host.length} criteria concern the host page, including media alternatives, language, titles, navigation and consistent help.`,
      `其余 ${host.length} 项属于页面内容责任，包括媒体替代方案、语言、标题、导航和一致的帮助入口。`,
    ),
    ids(host),
    t("## Level AAA", "## AAA 级"),
    t(
      `Of the 31 AAA criteria, ${enhanced.length} have additional component support in the reviewed scope (${ids(enhanced)}). These concern keyboard access, motion preferences, default target size and concurrent input. WeiUI makes no overall AAA claim. Retired criterion 4.1.1 is excluded from the counts.`,
      `AAA 级共 31 项，其中 ${enhanced.length} 项在核对的组件范围内有额外支持（${ids(enhanced)}），涉及键盘操作、动效偏好、默认目标大小和多种输入方式。WeiUI 不声明整体符合 AAA。已移除的 4.1.1 不计入各级总数。`,
    ),
    t("## What is not verified", "## 未经验证的部分"),
    t(
      "Real screen reader output remains unverified. Browser accessibility trees and live-region text cannot establish what NVDA, JAWS, VoiceOver, TalkBack or Narrator announce. Check speech, reading order, zoom, translated labels and custom colors on the devices you support.",
      "真实读屏器播报仍待验证。浏览器无障碍树和实时区域文本无法证明 NVDA、JAWS、VoiceOver、TalkBack 或 Narrator 的实际播报。请在目标设备上复核语音、阅读顺序、放大显示、翻译后的标签和自定义配色。",
    ),
    t(
      "The mode checks use Chromium emulation. Coverage of dark mode, right-to-left layout, forced colors, reduced motion, contrast, touch and reflow varies by fixture. WebKit checks do not verify Safari under load. [Browser support](/docs/browser-support) describes engine coverage.",
      "模式检查采用 Chromium 模拟。暗色、从右向左、强制颜色、减弱动效、增强对比度、触控和重排的覆盖范围因样例而异。WebKit 检查无法验证 Safari 满载表现。引擎范围见[浏览器支持](/docs/browser-support)。",
    ),
    t("## Reporting a problem", "## 报告问题"),
    t(
      "Include the component, runtime, browser, assistive technology and steps to reproduce when [reporting a barrier](https://github.com/xiaooye/weiui/issues).",
      "请在[问题跟踪器](https://github.com/xiaooye/weiui/issues)中提供组件、运行时、浏览器、辅助技术和复现步骤。",
    ),
  ];
  const file = new URL(`../src/${path}/docs/accessibility-statement/page.mdx`, import.meta.url);
  const text = `${lines.join("\n\n")}\n`;
  if (!existsSync(file) || readFileSync(file, "utf8").replaceAll("\r\n", "\n") !== text)
    writeFileSync(file, text);
  console.log(lang, full.length, partial.length, shared.length, host.length, enhanced.length);
}
