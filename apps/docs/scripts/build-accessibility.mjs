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
    [
      "调整网格顺序",
      "用键盘从头到尾走一遍页面，确认焦点顺序与阅读顺序一致。",
      "已对照从左到右、从右到左两种布局的视觉顺序和阅读顺序。",
    ],
  ],
  "1.4.1": [
    "Selected and invalid states use marks, movement or patterns in the sampled controls. Keep cues beyond color in your graphics.",
    [
      "标记选中项或错误",
      "在颜色之外加上图标、文字或边框，让用户能分辨状态。",
      "抽查的控件还提供标记、位置变化或不同线型。",
    ],
  ],
  "1.4.11": [
    "Sampled control boundaries and state marks meet 3∶1. Check custom themes and overlays against the actual background.",
    [
      "更换主题或叠加浮层",
      "将控件边框、状态标记与实际背景对比，确认对比度至少为 3∶1。",
      "抽查的默认控件达到 3∶1。",
    ],
  ],
  "2.2.2": [
    "The seven automatic effects reviewed stop within five seconds. Let people pause or stop ongoing updates and streams.",
    [
      "展示实时数据或流式内容",
      "为持续更新的区域提供暂停或停止按钮。",
      "检查过的七种自动动效均在五秒内结束。",
    ],
  ],
  "2.4.11": [
    "Keyboard focus stayed visible past fixed bars, toasts and a sticky table header in the layouts checked. Retest your own scroll containers.",
    [
      "添加固定导航或吸顶表头",
      "按 Tab 移动焦点，确认当前控件没有被遮住。",
      "已在包含固定栏、通知或吸顶表头的示例中检查焦点可见性。",
    ],
  ],
  "2.5.2": [
    "Controls activate on release or allow cancellation of a preview. Check custom handlers and physical touch devices.",
    [
      "自定义点击或拖动",
      "在触屏上按住控件，移出后松手，检查能否取消操作。",
      "检查过的控件在松开时触发操作，或允许取消预览。",
    ],
  ],
  "2.5.8": [
    "The default target is 44×44 CSS pixels. Compact density permits 24×24 only without a coarse pointer. Check actual hit areas, including labels.",
    [
      "缩小表单间距",
      "检查实际可点击的区域，包括与控件关联的标签。",
      "默认尺寸为 44 × 44 CSS 像素。只有设备不含粗指针时，紧凑模式才允许缩至 24 × 24。",
    ],
  ],
};
for (const [lang, path] of [
  ["en", "app/(en)"],
  ["zh", "content/zh"],
]) {
  const zh = lang === "zh";
  const t = (en, cn) => (zh ? cn : en);
  const reference = (title, body) =>
    `<details className="wui-native-reference">\n<summary>${title}</summary>\n\n${body}\n\n</details>`;
  const lines = [
    t("# Accessibility statement", "# 无障碍声明"),
    t(
      "WeiUI targets WCAG 2.2 AA. To assess your application, check a complete task such as filling in a form, correcting an error and submitting it using only the keyboard.",
      "WeiUI 以 WCAG 2.2 AA 为目标。判断页面是否符合标准，要看用户能否完成整个操作。例如，只用键盘填写并提交表单，遇到错误时，能否找到出错的字段、读到提示并完成修改？",
    ),
    t("## Verified behavior in the checked states", "## WeiUI 检查了什么"),
    t(
      `Automated checks cover ${full.length} criteria in the component states exercised. They check keyboard access, focus, accessible names, roles, states, live messages, text spacing and reflow. Use the [component checklist](/docs/accessibility) to check your own implementation.`,
      `自动检查覆盖了 ${full.length} 项要求，包括键盘操作、焦点移动、读屏软件能获取的控件名称和状态，以及放大文字后内容能否重新排布。检查只覆盖示例中实际出现的状态。接入后，可以按[无障碍指南](/docs/accessibility)检查自己的页面。`,
    ),
    t(
      "Each default color scheme is checked against 106 color pairs. The targets are 7∶1 for text, 4.5∶1 for fills and their foregrounds, and 3∶1 for control borders and focus rings. [Check custom themes](/docs/theming) after changing colors.",
      "默认的浅色和深色主题各检查 106 组配色。正文的对比度目标为 7∶1，填充色与前景色为 4.5∶1，控件边框和焦点环为 3∶1。更换品牌色后，请按[主题指南](/docs/theming)重新检查对比度。",
    ),
    reference(
      t("WCAG criteria covered by automation", "查看自动检查对应的 WCAG 条款"),
      ["A", "AA"]
        .map((level) => `**${level}** · ${ids(full.filter((row) => row.level === level))}`)
        .join("\n\n"),
    ),
    t(`## Partial support and manual observations (${partial.length})`, "## 自定义组件后怎么检查"),
    t(
      "The following observations apply only to the examples reviewed. Repeat the checks on your own pages and devices.",
      "以下检查只在部分示例中做过。修改布局、样式或事件处理后，请在目标设备上再检查一次。",
    ),
    zh
      ? [
          "| 使用场景 | 建议操作 |",
          "| --- | --- |",
          ...partial.map(({ id }) => {
            const [title, action] = limits[id][1];
            return `| ${title} | ${action} |`;
          }),
        ].join("\n")
      : partial.map(({ id }) => `- **${id}** · ${limits[id][0]}`).join("\n"),
    ...(zh
      ? [
          reference(
            "查看已检查的示例和对应条款",
            partial
              .map(({ id }) => `- **${limits[id][1][0]}**（${id}）${limits[id][1][2]}`)
              .join("\n"),
          ),
        ]
      : []),
    t("## Page responsibilities", "## 页面还需要提供什么"),
    t(
      "Give controls clear labels, supply alternative text and explain how to recover from errors. Include timing controls when needed. [Diagnostics](/docs/diagnostics) can flag omissions. Set the page language and title, provide media alternatives, and keep navigation and help consistent.",
      "组件可以把提示和输入框关联起来，提示的内容需要由你提供。例如，邮箱格式有误时，告诉用户“请输入完整的邮箱地址，例如 name@example.com”。也可以用[诊断工具](/docs/diagnostics)查找缺少标签的控件。",
    ),
    t(
      "Review headings, link text and time limits across the entire user journey.",
      "为每个页面设置准确的标题和语言，为图片提供替代文本，为视频提供字幕。检查链接文字能否说明目的，限时操作能否延长，以及导航和帮助入口在各页面的位置是否一致。",
    ),
    reference(
      t("Page-level criteria", "查看页面和组件各自负责的条款"),
      [
        t(
          `Of ${active.length} A and AA criteria, WeiUI controls ${owned.length}.`,
          `A 和 AA 级共 ${active.length} 项，其中 ${owned.length} 项涉及组件本身的样式或行为。`,
        ),
        t(
          `**Component support, application content (${shared.length})**`,
          `**组件提供功能，应用填写内容（${shared.length} 项）**`,
        ),
        ids(shared),
        t(`**Page content (${host.length})**`, `**页面内容与组织方式（${host.length} 项）**`),
        ids(host),
      ].join("\n\n"),
    ),
    t("## Level AAA", "## 是否支持 AAA 级"),
    t(
      "WeiUI makes no overall AAA claim. Selected components offer additional keyboard support, reduced motion, larger targets and multiple input methods.",
      "WeiUI 没有声明整体达到 AAA 级。部分组件在键盘操作、减少动效、点击区域大小和多种输入方式上提供额外支持。",
    ),
    reference(
      t("AAA criteria", "查看 AAA 级条款范围"),
      t(
        `The reviewed components support ${enhanced.length} of 31 criteria (${ids(enhanced)}). Retired criterion 4.1.1 is excluded from all counts.`,
        `在 31 项 AAA 级要求中，已检查的组件对其中 ${enhanced.length} 项提供额外支持（${ids(enhanced)}）。统计时已排除废止的 4.1.1 条款。`,
      ),
    ),
    t("## What is not verified", "## 哪些体验需要在真机上确认"),
    t(
      "Real screen reader output remains unverified. Check speech, reading order, zoom and translated labels with NVDA, JAWS, VoiceOver, TalkBack or Narrator on the devices you support.",
      "目前尚未验证读屏软件的实际播报。请在目标设备上使用 NVDA、JAWS、VoiceOver、TalkBack 或 Narrator，听一遍字段名称、错误提示和提交结果，确认播报顺序和翻译符合预期。",
    ),
    t(
      "Chromium emulation covers selected examples of dark mode, right-to-left layout, forced colors, reduced motion, high contrast, touch and reflow. WebKit checks do not verify Safari under load. See [browser support](/docs/browser-support).",
      "深色模式、从右到左的布局、强制颜色、减少动效、高对比度、触控和页面重排只在部分示例中用 Chromium 模拟过。WebKit 检查也无法反映 Safari 在高负载下的表现。详见[浏览器支持范围](/docs/browser-support)。",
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
