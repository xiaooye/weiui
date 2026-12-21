# 术语表（English → 简体中文）

文档站的中文——界面文字（`messages/zh.ts`）和译文（`src/content/zh`）——都按这张表用词。
新增或改动术语，先改这里，再改用到它的地方。

## 原则

- 写地道的技术中文：按中文的语序和习惯重写句子，不逐词对译；一句话太长就拆开。
- 代码、命令、文件路径、属性名、类名、事件名、键名（Enter、Escape、ArrowDown）一律保留原文，放在行内代码里。
- 代码块与英文原文逐字节相同（`scripts/check-i18n.ts` 会检查）；代码里的字符串和注释不翻译。
- 链接写不带语言前缀的地址（`/docs/tokens`），页面渲染和 Markdown 版会自动换成 `/zh/docs/tokens`。
- 中英文、中文与数字之间加一个空格；中文语境用全角标点，行内代码和英文片段里的标点保持原样。
- 侧栏按用途使用中文短名。组件页标题可写成“按钮（Button）”，保留英文标识符供检索。用于定位组件的章节标题（如 `## Dialog`）保留原名。
- 入门指南只给出接入步骤和组件总览链接。支持数量从注册表读取，避免在正文中重复列出组件名。

## 不翻译

| 类别             | 例子                                                                                                                                |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 产品与包名       | WeiUI、Core、Elements、`@weiui/react`、`@wx-dev/ui`                                                                                 |
| 组件名           | Button、Dialog、Popover、Tooltip、Menu、Toast、Tabs、Accordion、Select、Combobox                                                    |
| 工具与页面名     | Playground、Composer、CLI、MCP、`llms.txt`                                                                                          |
| 标准与技术名     | WCAG、ARIA、WAI-ARIA Authoring Practices、OKLCH、Shadow DOM、Custom Elements Manifest、top layer（首次出现写作“顶层（top layer）”） |
| 框架自己的术语   | hooks、runes、snippet、`v-model`、provide/inject、Teleport、effect、attribute / property（两者需要区分时）                          |
| 约定俗成不译的词 | headless、peer 依赖、codemod、bug                                                                                                   |

## 译法

| English                    | 中文                | 说明                                  |
| -------------------------- | ------------------- | ------------------------------------- |
| accessibility (a11y)       | 无障碍              | 不用“可访问性”                        |
| accessible name            | 可访问名称          |                                       |
| assistive technology       | 辅助技术            |                                       |
| screen reader              | 读屏软件            |                                       |
| live region                | 实时区域            | 首次出现可注“（live region）”         |
| role / state               | 角色 / 状态         |                                       |
| focus                      | 焦点                | 动词用“聚焦”                          |
| focus ring                 | 焦点环              |                                       |
| focus trap                 | 把焦点限制在……内    | 不造“焦点陷阱”这个名词                |
| keyboard                   | 键盘                |                                       |
| typeahead                  | 键入查找            |                                       |
| target size / touch target | 目标尺寸 / 触控目标 |                                       |
| contrast                   | 对比度              |                                       |
| reduced motion             | 减少动效            |                                       |
| forced colors              | 强制颜色            |                                       |
| more contrast              | 更高对比度          |                                       |
| reflow                     | 重排                |                                       |
| right-to-left (RTL)        | 从右到左（RTL）     |                                       |
| logical properties         | 逻辑属性            |                                       |
| overlay                    | 浮层                | Dialog、Popover、Tooltip、Menu 的统称 |
| backdrop / scrim           | 遮罩                |                                       |
| trigger                    | 触发器              |                                       |
| portal / teleport          | 传送                | 组件名 Portal、Teleport 不译          |
| popup (generic)            | 弹出层              | 指组件时用 Popover                    |
| dialog (generic)           | 对话框              | 指组件时用 Dialog                     |
| tooltip (generic)          | 提示                | 指组件时用 Tooltip                    |
| runtime                    | 运行时              | React、Vue、Svelte、Elements          |
| framework-neutral core     | 与框架无关的核心    | 包名写 Core                           |
| design tokens              | 设计令牌            | 可简称“令牌”                          |
| theme / theming            | 主题 / 主题定制     |                                       |
| dark / light mode          | 深色 / 浅色模式     |                                       |
| density                    | 密度                |                                       |
| color scheme (light/dark)  | 配色（浅色 / 深色） | 指一套令牌的取值，如主题生成器的预览  |
| brand color / neutral      | 品牌色 / 中性色     |                                       |
| motion                     | 动效                |                                       |
| compound component         | 复合组件            |                                       |
| part                       | 部件                | 复合组件的组成部分                    |
| root                       | 根                  |                                       |
| slot                       | 插槽                |                                       |
| prop                       | 属性                | 与 HTML attribute 需要区分时保留英文  |
| callback                   | 回调                |                                       |
| controlled / uncontrolled  | 受控 / 非受控       | 更常写作“由你持有 / 由组件持有”       |
| variant                    | 变体                |                                       |
| destructive                | 破坏性（操作）      |                                       |
| server rendering (SSR)     | 服务端渲染          |                                       |
| hydrate / hydration        | 水合                |                                       |
| tree-shake                 | 摇树                |                                       |
| bundler                    | 打包工具            |                                       |
| budget                     | 预算                | 体积上限                              |
| stylesheet                 | 样式表              |                                       |
| cascade layer              | 级联层              |                                       |
| registry                   | 注册表              |                                       |
| specification (spec)       | 规范                | 组件规范                              |
| scenario                   | 场景                | 行为场景                              |
| diagnostics                | 诊断信息            |                                       |
| agent (AI)                 | 代理                |                                       |
| viewport                   | 视口                |                                       |
| getting started            | 快速上手            |                                       |
| overview                   | 总览                |                                       |
| changelog                  | 更新日志            |                                       |
| migration                  | 迁移                |                                       |
