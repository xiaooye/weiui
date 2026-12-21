# M4 任务单

[路线图](README.md) · [执行计划](../../../SUBAGENT-PLAN.md)

| 状态 | ID  | 前置     | 工作与交付条件                                                                     |
| ---- | --- | -------- | ---------------------------------------------------------------------------------- |
| [x]  | D01 | 0.1.0    | 核对 npm 三包、标签、官网、AI 搜索与 Registry。记录可重复定位的来源                |
| [x]  | D02 | D01      | 生成 facts.json，分开记录已发布版本和当前构建覆盖，列出来源、各端、状态和工具      |
| [x]  | D03 | D02      | 修正中英文发布文案、README 与结构化数据，消除首发和 Preview 歧义                   |
| [x]  | D04 | D02      | 统一 llms、Skills、MCP、包文档的版本和事实入口，避免独立维护计数                   |
| [x]  | D05 | D02      | 提供不受根域托管搜索拦截的只读站内检索地址，保留标准地址和中英文来源               |
| [x]  | D06 | D03      | 优化双语高意图标题与摘要，明确 AI 开发反馈、组件接入与选型差异                     |
| [x]  | D07 | D05、D06 | 补齐独立 Markdown 规范链接和站点地图，核实 HTML 和 Markdown 可见内容               |
| [x]  | D08 | D04、D06 | 发布双语验证范围说明，列出真实读屏、模型评测和应用证据边界                         |
| [x]  | D09 | D07      | 按已部署内容差异准备 IndexNow 通知，标明密钥和站长权限边界                         |
| [x]  | D10 | D08      | 记录无项目上下文复核方法和实际抓取证据，区分旧缓存与当前响应                       |
| [x]  | D11 | D02–D10  | 重建受影响产物，复用既有检查，逐项记录输出与未决问题                               |
| [~]  | D12 | D11      | 生产部署后复核自定义域、标准搜索入口、站长索引和更新通知；真实模型与读屏仍走 Q8/Q7 |

D01：首发提交 `be01dd89` 的三个包与 npm SHA-512 一致。主包 Registry 含 93 项，90 项四端共享，3 项 React 集成。官网曾同时显示 Preview 和发布版本。Cloudflare 托管搜索对 dialog 返回 Quillframe 来源，收窄绑定会使其他主机返回 404，已恢复原绑定。

### AI 引用质量

- [x] D13 · 从实际开发问题检查英语和中文结果，保留 API 标识符，检索正文后半段并链接到准确的章节。
- [x] D14 · 在现有选型、组件和开发指南中补充可独立引用的答案。为文档标出语言、主项目和原文地址，核对 Markdown 与 HTML。
- [~] D15 · 用同一批问题复核首条来源、锚点和摘要。上线后对照生产站、外部索引和实际引用，记录还无法观察的结果。

- [x] D16 · 修复主线 Linux 进程组退出时序，保留超时、清理和异常退出码。核对浏览器输入和已有分片。
- [x] D17 · 核对主域托管搜索与 WeiUI 独立查询的来源，区分 Cloudflare 配置和站内检索。
- [~] D18 · 补充跨框架选型、AI 生成代码与工具审批的双语答案，核对发布页面、索引通知范围和外部搜索。
- [~] D19 · 在中英文首页、发布资料、源码与机器可读索引中区分产品 WeiUI、发布方 Wei Dev（wei-dev、wx-dev）和 npm 作用域 `@wx-dev`。核对规范域名、发布包和来源链接。分别记录品牌检索与外部引用。

### 本轮证据

- D15 · [#80](https://github.com/xiaooye/weiui/pull/80) 已上线。相同 18 个问题中，首条来源能直达章节的从 1 个增加到 8 个。外部工具能直接读取新的 MCP 和 CLI 包名，搜索摘要仍有旧包名。尚无外部 AI 引用率数据。

基点为 `eb6f48d9`，工作分支为 `feat/m4-search-discovery`。2026-12-21 在本地记录。旧 Git 标签和已发布 npm 包保持原样。

- D02–D04 · `node scripts/refresh-public-release.mjs` 从 npm 确认三个 latest 版本均为 0.1.0。记录见 [published-release.json](../../../apps/docs/src/lib/published-release.json)。README 的首发数字和站点清单使用同一份构建数据。当前 Registry 为 71 个 stable、19 个 preview、3 个 ecosystem。React 93 个，Vue、Svelte、Web Components 各 90 个，MCP 14 个工具。MCP 自报版本和 CLI 生成的 Skills 读取发行包版本。
- D05–D06 · 本机生产构建 `/api/docs/search` 首条来源，`install weiui` 与“怎么安装 WeiUI”分别为英文与中文安装页，`AI components` 为 AI 组件页，`WUI102` 为 AI 开发指南，`Dialog` 为浮层页的对应章节。每个结果都指向 WeiUI。
- D07–D08 · 116 个 HTML 页面各有独立标题、摘要，规范地址与站点地图一致。110 个主页与文档 Markdown 文件对应 HTML。54 篇文档均有中文页。新建的[验证范围](../../../apps/docs/src/content/zh/docs/verification/page.mdx)说明视觉回归、真实读屏和模型证据的边界。Next 已实测 Markdown 规范链接。Workers 静态响应头待部署核验。
- D09 · `node scripts/notify-indexnow.mjs` 首次预览 110 条，同一份清单对比结果为 0。未向外提交。增量规则和每月复核方法见[路线图](README.md)。
- D10 · 以公开搜索查询 `site:ui.wei-dev.com WeiUI @wx-dev/ui React Vue WCAG component library` 复核，返回标为三周前抓取的[入门页](https://ui.wei-dev.com/docs/getting-started)，摘要仍引用旧的 React 包。同期直连 HTML、Markdown 均为 HTTP 200，均包含 `@wx-dev/ui`。未从该次观察推断全站收录率。
- D11 · 本地构建、类型检查、包边界、三个 tarball 的 148 个类型入口、14 项 agent readiness 通过。CLI 55 项、MCP 306 项通过。文档检查首次发现双语链接不一致和链接分类问题，修正文档后相关 5 个文件 25 项通过。页面标题沿用站点后缀。最终 51 个文档文件共 487 项通过。未修改用例、断言或基线。
- D12 · [#79](https://github.com/xiaooye/weiui/pull/79) 已部署，生产域和 Workers 域均指向 `76c2fd0e`。公开版本、110 个 Markdown 入口清单、116 条站点地图记录和中英文安装指令已核对。自定义域 `/api/docs/search?q=dialog` 指向 Dialog 章节，`/.well-known/search` 仍返回 Quillframe。保留既有 Cloudflare 设置，单独跟进托管入口与站长平台。
- D11 · `pnpm check:changed --plan --json` 和 `pnpm check:changed --bail` 共 22 步通过或复用。MCP 包精简为 141,518 字节，上限仍为 142,400。三个包另在空目录组装，SHA-256 与缓存构建一致。CLI 的 docs、MCP 的 data 和站点 registry 均已恢复。未运行全量浏览器矩阵和独立文档 E2E。
- D12 · [#78](https://github.com/xiaooye/weiui/pull/78) 已合并，13 项检查通过，16 项按条件跳过。[汇总任务](https://github.com/xiaooye/weiui/actions/runs/50779415940/job/156702793414) 复用了全部 16 份浏览器报告。首次 Workers Builds 部署失败，生产站仍返回旧提交。
- D12 · 修复时发现 Cloudflare 的 [100 条响应头规则上限](https://developers.cloudflare.com/workers/static-assets/headers/)。生成器将 110 条规则合并为 6 条。Wrangler 本地逐页读取 110 个 Markdown 地址，状态、内容类型和规范链接均正确。Linux 下 OpenNext 构建、静态缓存填充、部署预演和中英文搜索通过。线上验收以生产提交、站点响应及实际检索来源为准。
- D13–D15 · 本地生成 108 篇中英文 TechArticle，规范地址与页面一致。412 个章节链接在 HTML 中均有对应标题。检索时保留 API 名和诊断编号，同等命中时优先展示指定组件。已核对 Dialog 焦点、Vue 对话框、组件用法检查和配色对比度。公开检索来源与第三方引用分开记录。

- D16 · 基点 `3046e3d1` 的主线 GenUI 345 项通过后，POSIX 守卫在父进程退出当下清理整个进程组，返回 125。改为仅在成功退出后等进程组自行结束，最多 1 秒。超时、异常退出和真正残留仍执行强制清理。主线只在文档或本次 CI 维护范围内恢复同系统、同依赖锁和 Turbo 配置的缓存。Windows 本地 `check:changed --bail` 通过，Linux 以远端日志为准。
- D17 · 已在 `ui.wei-dev.com` 实测 `/.well-known/search` 返回 302，保留 `q` 和 `lang` 并跳至 `/api/docs/search`。中英文查询最终返回 200，结果均指向 WeiUI。
- D18 · 英文和中文各更新选型、AI 开发与工具审批三页。中文首页的 Markdown 也引用了新的选型摘要，对照生产清单共预览到 7 条变化。未将站内搜索命中计入外部引用。

### 2026-12-21 · 转入持续观察

- D16 · [#81](https://github.com/xiaooye/weiui/pull/81) 与 [#82](https://github.com/xiaooye/weiui/pull/82) 已合并。[第一次主线 CI](https://github.com/xiaooye/weiui/actions/runs/50862998858) 和 [第二次主线 CI](https://github.com/xiaooye/weiui/actions/runs/50868500972) 均通过。两次 PR 复用同一批 16 份浏览器报告。已核实这两次运行，后续若有残留进程仍按原守卫处置。
- D12 · [主线部署](https://github.com/xiaooye/weiui/actions/runs/50868500964) 与自定义域提交 `688282d8` 一致。IndexNow 首批 110 个网址返回 HTTP 202，等待密钥验证。Google 站点地图报告已成功，线上 XML 有 116 个不同网址。Bing 已接入，观察到 Bingbot 获取首页和 robots.txt。以上均不能证明全部页面已收录。
- D15、D18、D19 · 发布方、双语页面与机器资料已上线。站内检索可定位安装页和发布方。Google 检查 AI 指南时显示已发现、尚未收录。后续记录页面最近抓取与所选规范地址、品牌查询来源、Bing AI Performance 被引用页面及可核实的外部回答。外部观测与 [M5](../m5/README.md) 并行。
