import type { Locale } from "../i18n/config";

export const libraries = [
  ["WeiUI", "/docs/why-weiui"],
  ["shadcn/ui", "https://ui.shadcn.com/docs"],
  ["HeroUI v3", "https://heroui.com/en/docs/react/getting-started"],
  ["Headless UI", "https://headlessui.com/"],
  ["Radix Primitives", "https://www.radix-ui.com/primitives/docs/overview/introduction"],
] as const;

// The same comparison is rendered to HTML and Markdown. Blank cells mean no
// documented equivalent in the linked product, never an assertion of impossibility.
type Row = [
  feature: string,
  weiui: string,
  shadcn: string,
  hero: string,
  headless: string,
  radix: string,
  path: string,
];
export function libraryComparison(locale: Locale) {
  const zh = locale === "zh";
  const rows: Row[] = zh
    ? [
        [
          "无障碍基础",
          "WCAG 2.2 AA 目标",
          "Base UI / Radix",
          "React Aria",
          "无样式交互",
          "WAI-ARIA 模式",
          "/docs/accessibility-statement",
        ],
        ["构建时检查主题对比度", "明暗主题各 106 组", "", "", "", "", "/docs/accessibility"],
        [
          "纯 CSS 接入",
          "原生 HTML + CSS",
          "Tailwind CSS",
          "Tailwind CSS v4",
          "自行编写",
          "自行编写",
          "/docs/css",
        ],
        [
          "无样式组件",
          "React Headless",
          "Base UI / Radix",
          "React Aria",
          "React、Vue",
          "React",
          "/docs/getting-started/react",
        ],
        [
          "设计令牌",
          "JSON + CSS 变量",
          "CSS 变量",
          "CSS 变量",
          "自行定义",
          "另有 Radix Themes",
          "/docs/tokens",
        ],
        [
          "AI 对话与工具审批",
          "流式输出、引用、审批",
          "可配合 AI Elements",
          "",
          "",
          "",
          "/docs/ai-components",
        ],
        ["编码助手接入", "MCP、WebMCP、CLI", "MCP、CLI", "MCP、Skills", "", "", "/docs/ai-guide"],
        [
          "Web 运行时",
          "React、Vue、Svelte、Elements",
          "React",
          "React",
          "React、Vue",
          "React",
          "/docs/components",
        ],
      ]
    : [
        [
          "Accessibility",
          "WCAG 2.2 AA target",
          "Base UI / Radix",
          "React Aria",
          "Unstyled controls",
          "WAI-ARIA patterns",
          "/docs/accessibility-statement",
        ],
        [
          "Build-time contrast checks",
          "106 pairs per theme",
          "",
          "",
          "",
          "",
          "/docs/accessibility",
        ],
        [
          "CSS integration",
          "Plain HTML + CSS",
          "Tailwind CSS",
          "Tailwind CSS v4",
          "Custom styles",
          "Custom styles",
          "/docs/css",
        ],
        [
          "Headless components",
          "React Headless",
          "Base UI / Radix",
          "React Aria",
          "React, Vue",
          "React",
          "/docs/getting-started/react",
        ],
        [
          "Design tokens",
          "JSON + CSS variables",
          "CSS variables",
          "CSS variables",
          "Custom tokens",
          "Separate Radix Themes",
          "/docs/tokens",
        ],
        [
          "AI chat and approval",
          "Streaming, citations, approval",
          "With AI Elements",
          "",
          "",
          "",
          "/docs/ai-components",
        ],
        ["Coding agents", "MCP, WebMCP, CLI", "MCP, CLI", "MCP, Skills", "", "", "/docs/ai-guide"],
        [
          "Web runtimes",
          "React, Vue, Svelte, Elements",
          "React",
          "React",
          "React, Vue",
          "React",
          "/docs/components",
        ],
      ];
  return {
    title: zh ? "组件库特性对比" : "Compare component libraries",
    label: zh ? "特性" : "Feature",
    unknown: zh ? "未列出" : "Not listed",
    note: zh
      ? "比较各库官方 Web 版本的接入方式。横线表示所列资料未明确说明同等能力。"
      : "Based on the official web libraries. A dash means the cited guides do not document an equivalent feature.",
    sources: zh ? "核对来源" : "Sources",
    rows,
  };
}

export const references = [
  ["shadcn/ui · Base UI", "https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default"],
  ["shadcn/ui · MCP", "https://ui.shadcn.com/docs/mcp"],
  ["AI Elements", "https://elements.ai-sdk.dev/components/confirmation"],
  ["HeroUI · CSS", "https://heroui.com/en/docs/react/getting-started/styling"],
  ["HeroUI · MCP", "https://heroui.com/en/docs/react/getting-started/mcp-server"],
  ["Headless UI", "https://headlessui.com/"],
  ["Radix · WAI-ARIA", "https://www.radix-ui.com/primitives/docs/overview/accessibility"],
  ["Radix Themes", "https://www.radix-ui.com/themes/docs/overview/styling"],
] as const;

export function comparisonMarkdown(locale: Locale) {
  const { label, note, rows } = libraryComparison(locale);
  return (
    [
      [label, ...libraries.map(([name]) => name)],
      Array.from({ length: libraries.length + 1 }, () => "---"),
      ...rows.map((row) => row.slice(0, -1).map((cell) => cell || "—")),
    ]
      .map((row) => `| ${row.join(" | ")} |`)
      .join("\n") +
    "\n\n" +
    note +
    "\n\n" +
    references.map(([name, href]) => `[${name}](${href})`).join(" · ") +
    "\n"
  );
}
