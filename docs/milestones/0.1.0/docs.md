# P6 · 文档、体积和生产站

[路线图](../../../ROADMAP.md#里程碑一收尾) · [交接规则](../../../ROADMAP.md#任务交接规则)

F-1/2、E-2、I-2/3。按合并后注册表及实际导出生成清单，复用同一批源和包。中英页面、代理入口及体积表都使用同一版本。保留主页设计，纠正旧组件数、React 单端和 CLI 复制源码等过时说法。

| 状态 | ID      | 直接前置               | 交付与入口                                                             | 通过条件与证据                                                                                                                                                                                                              |
| ---- | ------- | ---------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [x]  | DOC-01  | WCAG-02                | 从注册表和实际导出生成可用组合清单                                     | 按运行时列可用、受限和缺失。历史为 React 93、其他各 90，合计 363 个可用组合。用当前注册表重算，禁止硬编码历史总数。                                                                                                         |
| [x]  | DOC-02  | DOC-01                 | `apps/docs/scripts/build-api-reference.ts` 与各端绑定                  | 每个支持组合都有正确导入、属性、默认值、绑定、事件、插槽或子部件。框架特例有依据，未支持组合不展示错误用法。                                                                                                                |
| [x]  | DOC-04  | DOC-02                 | 消除 API 说明回退。按 `fallbackNames` 合并同源问题后回到声明补充       | `buildApiReference()` 的 `fallbackDescriptions` 由旧记录 345 处降至 0，保留前后统计。无空文案、套话或过滤属性充数。                                                                                                         |
| [x]  | DOC-03  | DOC-02                 | 组件示例与可复制代码                                                   | 展示语言、子路径和框架语法一致。示例能从已组装的包解析和构建，现有验证未涵盖的组合单列核实。缺失示例数为零。                                                                                                                |
| [x]  | DOC-05  | DOC-01                 | `scripts/check-size.mjs`、`check-treeshake.mjs` 对应的逐组合体积与基线 | 每个可用组合记录实际导入、打包器版本、外置依赖、单位、压缩口径和字节数。公共运行时成本单列，同口径可比较。已有预算不放宽。 分开记录 Elements 直接模块加载与经过打包器的开销。                                               |
| [x]  | PIPE-10 | DOC-05、DEP-10         | PR 体积对比、CI 与类型解析                                             | 同口径列基点、候选、各导出字节差及新增删除，核对 Node16 与 bundler 解析。核对缓存、分片、取消旧运行和结果合并。远端缓存、GitHub 首跑单列，不能以本地配置充当云端结果。 核对轻重任务触发条件，既有超时与重试不掩盖真实失败。 |
| [x]  | DOC-06  | DOC-03、DOC-04、DOC-05 | 组件页按端展示 API、示例和体积                                         | 页面数据与同批生成物逐项一致，支持组合缺失为零。按运行时切换后数据同步，缓存没有混用旧版本。                                                                                                                                |
| [x]  | DOC-07  | DOC-06                 | 中英文内容与发布事实。核对首页、入门、CLI、迁移、无障碍口径            | 中英文路由、锚点、术语与示例对应。组件数和运行时清单有来源，`weiui add` 如实说明打印用法，安装使用公开包名，不宣称未验证的保证。                                                                                            |
| [x]  | DOC-09  | DOC-07                 | I-2、I-3 双语与代理端点                                                | 核对静态注册表、schema.json、custom-elements.json、tokens.dtcg.json、weiui.min.css、语言协商和 Markdown 的组件数量。核对 WebMCP、代理指南和工具发现。记录 check:agents、翻译和预渲染结果，以及浏览器禁用存储时的降级。      |
| [x]  | DOC-08  | DOC-09、PIPE-10        | 生产站实看。核对预渲染结果及中英页面                                   | 用构建产物记录构建 ID 和页面。1024px 页头无重叠，翻页卡片在有无相邻页、长标题时均可用，键盘焦点可见。留关键页面及截图位置，开发态不能代替。                                                                                 |

**阶段出口**　可用组合的参考、示例、体积和无障碍声明一致，无缺失或回退说明。留生产构建标识。

## 验收记录

- DOC-01　41b3cb4e，apps/docs/scripts/runtime-matrix.ts 从 Core 和实际 ESM 导出读取。四端均有 71 个稳定、19 个预览组合。React 另 3 个生态集成，其他端各缺这 3 个，合计 284 个稳定、79 个受限可用、9 个不支持。组装包和开发包矩阵逐项一致，Elements 另含直接导入。生产站 l5_95IWyTkqmN0h1RQsWW，8 项受影响检查通过，98 秒，未命中浏览器。C:/Code/weiui-m1-evidence/p6-doc1.log、p6-matrix.json 和 p6-doc1-before.json。当前缺 37 份示例，有 345 处回退文案。
- DOC-02　d1eee683，363 组原生绑定，89 个蓝图族的 3027 条字段映射另加 4 个手写族。对照 p5contracts.json，额外核对 asChild、81 个 Svelte child、SearchInput 转交范围、prompt-submit 和组件级默认值。未支持的 9 组不生成绑定。见 C:/Code/weiui-m1-evidence/p6bindings.json、p6-doc25.log，8 项通过，98 秒，浏览器未命中。
- DOC-05　d1eee683，同批组装包，esbuild 0.28.2、Svelte 5.60.2。measure-components.ts 生成 363 份按导出打包、90 份 Elements 直接加载和公共运行时明细。原始与 gzip 字节、外置项和方法见 component-sizes.jsonl。p6-sizes.json 和 p6-size-final.json 的 SHA-256 均为 46e89247fe3db7d9e3a199e721ad2ae274d2ab7d26608be30e01330465e112c1。预算未变，检查同 DOC-02。
- DOC-03　cada6258，示例从 326 补到 363，模板不依赖内部测试夹具。按四端组装包的真实导出拼装，额外校正公开 React Select 的手写绑定与不可导出的内部部件，Combobox 改用两端文档一致的公开绑定。93 个 TSX、90 个 Vue、90 个 Svelte、90 个 HTML 模块经 esbuild 和框架编译器构建，363 个入口、0 警告，导入值和路径不匹配 0。tsc、vue-tsc、svelte-check 均通过。见 C:/Code/weiui-m1-evidence/p6-samples/summary.json、build.json 与 p6docs3-*.log。
- PIPE-10　cada6258，3656a88f 与本次的 157 个预算项、363 个组件、4 个公共运行时见 p6-ci-results/report.md，组件参考差异为零。CLI 与 MCP 压缩包减 2759、2228 字节。PR 使用实际基点和候选 SHA，异构口径不算差值，无组装包的旧基点不算新增。保持预算失败阻断。148 个入口的 API、Node16 和 bundler 检查及消费夹具通过。两项共用 p6-doc3ci5.log，15 项通过，175 秒，浏览器未命中。
- CI 本地核对见 p6-ci.json。7 个作业、41 段 shell 语法通过，Action 用 SHA 固定。PR 受影响检查与双系统完整验收分开，按 ref 取消旧运行，pnpm、Turbo、Next 和浏览器分开缓存。浏览器 3 引擎各 4 片，0 重试、60 秒单项超时，新增收齐 12 片后合并报告，保留失败输出。Firefox、WebKit 的历史报告模式未变。GitHub 首跑、云端合并和远端缓存未验。
- DOC-04　149b6176，从 Core 声明的 TSDoc remarks、蓝图和 React 声明补足说明，包含不渲染默认内容的具体行为。p6-doc1-before.json 对照 p6-api-summary.json，1454 条保留，345 → 0，空说明和标签泄漏均为零。初版改变 GenUI 两项固定输出，现将详细备注与模型简介分开，按 Core 顺序放置 label。两份目录与原件一致，未改测试或基准，p6-model-contract.log 33 项通过。p6-doc04final.log 共 21 项通过，297 秒，浏览器计划命中全矩阵留 P8。
- DOC-06　286a8ed5，生产构建 c5UTXqnV1an7cYsRGBICt，112 页。中英各 93 个注册组件，逐项比较 726 组 RSC 示例、绑定和体积，缺失及差异为零。修复 HTML Calendar 示例的外部日期函数依赖，重新编译 363 份零警告。Chromium 159 在中文 Button 实切四端，跨页到英文 Input 保留 Elements，页面错误 0。p6reference.json、p6tabSwitch.json、doc06-button.png、p6-doc6b.log，17 项通过，162 秒，浏览器计划超过半仓留 P8。
- DOC-07　a729a702、812b610a、77807f98，门禁 15、8、8 项全部通过。修正首页、入门、安装、CLI、迁移、目标尺寸、主题导出与 Markdown，React 93，另三端各 90。CLI add 实跑只打印，静态规则 WUI001–014。9 对指南 63 对代码块相同，52/52 翻译通过。生产 S26y8R3qAJbeBsRXWBZXG 112 页，14 处失效链接归零，884 处站内引用含 72 个锚点，p6routes.json。旧包名仅迁移和仓内验证指令保留。
- DOC-09　dadb5978，生产 vXNMgWDdZjqmKFNfZXgQx。p6agent.log 8 项通过，含 check:agents 实读本地 MCP 和 WebMCP 注册模拟（不代表真实浏览器原生支持）。p6agent-facts.json 含摘要。注册 93 条符合 schema 必填字段，90 个元素，DTCG 与平铺各 153，CSS 194127 字节。中英各 52 份 Markdown 含 93 组件矩阵、14 MCP 工具、4 WebMCP 工具、14 静态规则和 22 运行诊断，未解析表达式归零。严格翻译 52/52，预渲染 112。p6negotiation.json 为上批同一路由实现，语言、Cookie、Markdown 协商通过，独立 Edge 配置禁用存储，localStorage、sessionStorage 均报 SecurityError，页面仍切换 Vue 和 Svelte，零页面异常。
- DOC-08　946a099f，8 项通过，生产 cdhcSeNQitkQPzd6Z04mI。Chromium 实看中英首页、文档入口、入门、浏览器支持、侧栏和迁移共 8 页。1024px 页头英文从 1072px 缩回 1024px，控件无交叠。翻页卡片没有邻页时不渲染，单向占满，两端长标题与 3px 键盘焦点可见。320 至 1121px 的 21 个布局观测无水平溢出。见 p6visual.json、p6mobile.json、p6-docs-browser-support.png、p6-zh-docs-getting-started.png 和 p6-small-browser-support.png。
