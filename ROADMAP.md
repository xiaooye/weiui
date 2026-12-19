# WeiUI 开发清单

目标：面向 AI 开发的、工程化完整、能自我更新、有竞争力的多运行时组件库。
品牌 WeiUI，CSS / DOM 前缀 `wui`，npm 名 `@wx-dev/ui`，首个版本 0.1.0。

状态核对于 2026-12-18，依据仓库里的代码、测试和文档。`[x]` 有代码和检查支撑并已提交；`[~]` 已写或在写，未通过完整验证、未提交；`[ ]` 没开始。**这份文件随代码更新：每个工作包交稿、每次提交时改，条目的状态以当时在仓库里核对到的为准，不凭印象。**

## 现在在哪

- 首次发布：一个包 `@wx-dev/ui`（所有运行时和层都是子路径）加 `@wx-dev/ui-cli`、`@wx-dev/ui-mcp`，版本 0.1.0，已准备好，**尚未发布**（流程见 [RELEASING.md](RELEASING.md)）。
- 工作都在本地分支 `refactor/core-behavior`，没有推送。
- `pnpm verify` 覆盖 CI 的检查（见 [CLAUDE.md](CLAUDE.md)）；真浏览器测试 `pnpm test:browser` 在 CI 里是单独的任务，不在 `verify` 里。
- 规则与承诺：[VERSIONING.md](VERSIONING.md)；改名与迁移：[MIGRATION.md](MIGRATION.md)。

## 已完成

- [x] 工程底座：Biome、豁免只减不增、包边界、打包检查、公开接口快照、命名一致性、体积与摇树预算、类型检查、SSR 导入安全、消费夹具、token 对比度验证，全在 `pnpm verify`。
- [x] React 的行为迁入 core：36 个组件；注册表 86 个组件。
- [x] 规格是单一事实来源：由 core 的控制器生成，注册表、文档表格、MCP、CLI、`llms.txt`、JSON Schema 都从它出（有漂移检查）。
- [x] 其他运行时：Vue、Svelte、Elements 各有 20 个组件，在 core 上重做，跑同一套行为场景；跨运行时一致性由场景和规格保证，不再是源码字符串的契约测试。Solid 已移除。
- [x] 行为场景（`packages/scenarios`）：按角色和名称查询，四个运行时各跑一遍。
- [x] 真浏览器矩阵（`packages/browser-tests`）：Chromium 下的明 / 暗、从右到左、强制颜色、减少动效、更高对比度、触控、重排；Firefox 和 WebKit 在装了引擎的地方运行；axe（WCAG 2.2 A / AA 的规则，外加按 id 打开的四条；AAA 的对比度规则关闭，保证级别是 AA）、目标尺寸、已知问题登记。CI 有单独的任务。
- [x] 改名与包形态：一个包多个子路径；`@weiui/*` 改为内部构建单元；接口命名统一，改名附 codemod（`weiui migrate`）。
- [x] 原生优先：`<dialog>`、Popover API、CSS 锚点定位，带特性检测和回退；8 个 React 浮层组件使用（Dialog、Drawer、Menu、Popover、Tooltip、CommandPalette、Select、Combobox）。
- [x] 动效三档（完整 / 减少 / 关闭）、强制颜色、更高对比度、减少透明度、安全区、动态视口单位、44px 目标尺寸（紧凑密度可选）。
- [x] 主题生成：`createTheme`，对比度由构造保证（212 个对比对），DTCG 输出。文档站的 `/themes`（中文 `/zh/themes`）是它的界面：状态在链接里，预览、对比度表、CSS / DTCG / 调用代码三种导出都来自 `createTheme`，有端到端与 axe 检查。
- [x] AI 界面组件（React，预览）：对话、流式文本与 Markdown、输入框、工具调用、思考、引用、需要人确认的操作、任务清单、用量、反馈；读屏播报；不可信内容规则。
- [x] 给代理的面：MCP（13 个工具）、CLI、`llms.txt`、`weiui init` 写入规则文件和技能包、使用规则 `WUI001`–`WUI009`、开发诊断 `WUI1xx` / `WUI2xx`、随包分发的文档。
- [x] 代理评测任务集（48 个任务、四种条件、不用模型的评分器）和它的自测。
- [x] 文档：每个运行时的入门、主题、AI 组件、给代理的指南、无障碍声明、浏览器支持、迁移；文档里的 `tsx` 示例都过类型检查并运行；每个组件页的属性对照规格检查；静态端点 `/weiui.min.css`、`/schema.json`、`/custom-elements.json`、`/tokens.dtcg.json`、`llms.txt`。
- [x] 发布流程写好（Changesets、可信发布、依赖冷却期）；推送前无法验证。
- [x] `robots.txt` 的内容使用声明。

## 两个里程碑

- **里程碑一：可以发布 0.1.0** —— 蓝图生成收尾、集成与完整验证、管线工程化、依赖升级与发布链路、生成器的护栏、四个运行时的文档与水合测试。
- **里程碑二：做深** —— 页面级区块、Figma 库、视觉与性能的每 PR 对比、变异与模糊测试、测试工具、编辑器提示数据、ADR 等，都是加法，在 0.1.x 里陆续做。

每组工作属于哪个里程碑、先后顺序，见 `SUBAGENT-PLAN.md`。

## 还没做

图例：`[~]` 已写完或正在做，但**还没通过完整验证、没提交**，不能当作完成；`[ ]` 没开始。

### 做完待验证提交（工作区里，未提交）

- [x] 表单：`createFormValidationController`、Standard Schema、React 的 `Form` / `FormErrorSummary` / `Field` 的 `name` 和 `validate`。
- [x] 内置文案本地化：core 一张文案表，`zh-CN`、`ar` 语言包，`WeiUIProvider`；core 和 React 的硬编码英文已清，有扫描测试。
- [x] 输入用途（`purpose` 给出键盘类型等）、快捷键按平台显示、`@weiui/core/environment`、原生平台 token 输出（Swift、Kotlin、XAML）。
- [x] 文档站：API 参考由规格生成（手写属性表 0 张，双向测试）；每页预渲染检查接在 `postbuild`；`next build` 61 页；死链 0；Composer 服务端内容；图标浏览页已有。
- [x] 其余 34 个组件的行为场景（336 个）；Firefox 148、WebKit 26.4 已装好。 2026-12-18 闸门（主会话独立跑）：chromium、firefox、webkit、chromium-touch、reduced-motion、dark、contrast-more 七个项目全过。
- [x] 蓝图：89 份蓝图；Vue 和 Svelte 的全部 86 个组件（含 AI 组件）由蓝图生成，各自的共享场景全过、已知失败 0（Svelte 我已独立跑过：650 个测试）；`check:generated` 在 `verify` 里。待整仓验证。
- [x] 按需引入的体积修复、`weiui add` 改为打印用法。

### 正在做

- [x] Elements：63 个家族已由蓝图生成，场景的测试页面在补，体积待降。React 带样式层：改为生成进行中，保留手写的清单在缩短。 体积另见下面「单个组件的引入体积」。
- [x] React 与 core 收尾：已写完，待整仓验证。场景查出的 48 个组件缺陷清零；AutoComplete、DatePicker、MultiSelect、SpeedDial 弹层进顶层；嵌套浮层；表单校验覆盖组合控件；文件上传缺口；core 和 React 的豁免 29 → 5（剩下的在带样式层和测试里，随生成器处理）；通用行为收回 core。
- [x] 生成式界面 `packages/genui`：功能写完（重复渲染、表达式、双向绑定、表单提交、日期、45 个组件的目录，175 个测试）；还没接进 `@wx-dev/ui/genui`，没过整仓验证。

### 没开始（2026-12-17 已放行全部去做，顺序见 `SUBAGENT-PLAN.md` 的 E-1 … E-8）

- ~~**新版主页**~~ —— 已取消（2026-12-18 用户决定不做）。现有主页保持原样。
- [x] **网站对 AI 代理就绪**（2026-12-18 写完：`check:agents` 对构建后的站点核对 14 项全过，已进 `verify`；设计见 `docs/design/agent-readiness.md`；未提交；部署、DNS 记录、重扫是用户的事）（2026-12-17 用户提出，依据 Cloudflare 的诊断清单：Markdown 协商、API 目录、Link 头、MCP Server Card、WebMCP、Skills Index 等；适用项全做，不适用项写明原因）。里程碑一，与新版主页同做。细节见 `SUBAGENT-PLAN.md` 的 I-2。
- [x] **浏览器审计的三个项目的 116 条发现已清零**（2026-12-18）：重排 66、强制颜色 48、从右到左 2，修在 CSS；其间查出并修掉 Svelte / Elements 的 Slider 不定位（Core 的 style 键写成了驼峰），加了两道防线（Core 的 style 键名测试、`Slider/thumb-is-placed-at-its-value` 场景）。主会话独立跑：十个项目 14661 条全过；`pnpm verify` 通过。`known/` 里只有 WebKit 的 5 条引擎行为 × 4 个运行时。
- [x] **单个组件的引入体积**（2026-12-18）：组件只带自己那组默认文案，Provider 只存覆盖项；“读配置”与 Provider 组件分开；不定位的浮层（Dialog、Drawer、CommandPalette）不带定位代码；React 诊断在生产构建下摇掉。打包器原样字节：vue Button 25.0→6.0 kB，react Button 15.2→5.8，react Dialog 加部件 21.0（原仅根 37.6），svelte Button 21.1→7.2，elements defineButton 18.2（下限是约 12 kB 的共享运行时，已记录的取舍）。`check:treeshake` 21 个样本（原来 Svelte 没有），`--json`，预算只降不升，守护“Button 的包不含别组文案”。主会话独立跑：`verify` 通过，浏览器十个项目 14661 条全过。
- [x] **运行时支持补齐**（2026-12-18）：注册表 91 个组件，react 91 / vue 88 / svelte 88 / elements 88（原 86 / 82 / 82 / 59）；只有 React 有的是 Chart、DataTable、Editor，名单在 `check:parity` 里只许缩短。Elements 的 13 个纯视觉组件走 `defineVisual`（defineCard 2.7 kB），9 个要生成节点的走家族编译器，由生成器按蓝图形状判定；Portal 在 Vue / Svelte / Elements 都有。文档站总览页的说明由注册表生成。
- [x] **无障碍是 WeiUI 自己的能力：组件层面保证 WCAG 2.2 AA，第一批**（2026-12-18，`docs/design/wcag.md` 是逐条对照与工作单）：28 条保证里自动检查完整 22、部分 5、没有 1。这一批修在 Core 并重新生成：CodeBlock 复制键与 DatePicker 触发键的名称（`known/findings.json` 已清空）；Tooltip 内容可悬停、贴边翻转；Field 的标签给复合控件（Select、DatePicker、Slider 等）命名；Editor 可编辑区有名称、Chart brush 不再嵌套可聚焦；Editor / Chart / DataTable 有浏览器测试页；WUI102 / 103 / 104 / 107 / 108 诊断进 Core，四个运行时都报；场景驱动能按坐标按下（`clickAt` / `pointerDown` / `pointerUp`），Splitter 有单指步进，2.5.7 有检查；`<wui-code>` 块级。主会话独立跑：`verify` 通过；浏览器十个项目 15912 条，15902 过、10 条按设计跳过、0 败。
- [ ] **无障碍保证的剩余缺口**（`wcag.md` 第 5 节，16 条）：检查 6 条——G-06 粘性条遮挡焦点（2.4.11）、G-11 按下移开不触发只测了 Button（2.5.2）、G-12 无尽动画的暂停或定为必要（2.2.2）、G-13 状态不只靠颜色与选中标记 3:1（1.4.1、1.4.11）、G-14 阅读顺序（1.3.2）、G-19 紧凑密度没有项目覆盖（2.5.8）；诊断 10 条 D-01 … D-10（`check_usage` 只读 JSX 等）；声明页改为由对照表生成；条目名称与级别对照 W3C 正式清单核对。原先的三处收尾（Tooltip 被浏览器翻转后 `data-side` 与箭头跟随、InputOTP 的组名取 Field 标签、Combobox 接 Field 的校验状态）已做完并提交。
- [x] **文档站中英双语与自身无障碍**（2026-12-18）：英文保持原地址，中文在 `/zh`，`/en/*` 308 回无前缀；只有 `/` 按 cookie / Accept-Language 协商；`/locale` 路由由服务端记住语言。52/52 页已译（`i18n:status --strict`，译文的代码块 / 组件 / 锚点与英文页一致由脚本检查），词典 257 键两份强制一致，术语表 `apps/docs/src/i18n/GLOSSARY.md`。英文原文里 31 处与代码不符的事实已改正；无障碍声明改为属实（保证 2.2 AA，AAA 只列四条）；逐组件清单由场景数据生成。axe：53 页 × 中英 × 明暗 212 次，208 次零违规，其余 8 次是 Editor 与 Chart 两处组件层问题（记在 `docs/design/wcag.md`，归 I-4）。未验证：Cloudflare 上的重定向与 `Vary`（部署后看）；API 表格与场景标题的中文说明（规范里还没有中文）。
- [ ] 205 个选项缺说明文字（文档现用回退描述；名单在 docs 的 `fallbackNames`）。
- [x] 用 Firefox 和 WebKit 实跑浏览器测试：两个引擎各是全量十个项目之一，每次闸门都跑（2026-12-18 最近一次全过）。
- [ ] 依赖升到"最新且发布满 14 天"（含 pnpm）；加入 `svelte-check`。
- [ ] 视觉回归的基线截图比对（`shots` 现在只生成不比较）。
- [ ] 渲染性能基准。
- [ ] 让代理只靠无障碍树把每个组件操作一遍的测试。
- [ ] 环境适配里代码中查不到的：窄屏时对话框改为底部面板、广色域（P3）token、桌面外壳（窗口控件叠加）。已有的：悬停只在能悬停的设备上生效、软键盘避让、滚动穿透控制。
- [ ] 容器查询：只有 1 个样式文件用了。
- [ ] 页面级区块（登录、设置、数据表页、仪表盘、对话）：没有任何代码。
- [ ] 清理 `docs/superpowers`、`docs/audit`、`docs/internal`（2026-04 的历史记录）。
- [ ] 规格里的 `serverRendering` 字段已有类型，是否每个组件都填了没核对。

### 工程化差距（2026-12-17 对照 10 个主流库，细节见 `SUBAGENT-PLAN.md` 的 F-1 … F-5）

- [ ] Vue、Svelte、Elements 各自的 API 参考和示例（现在只有入门页和部分示例标签，且未提交）。
- [ ] 每个组件、每个运行时的打包体积进基线并在文档显示（现在只量了 8 个入口）。
- [ ] 写明并测试支持的框架版本范围；组装包声明 peerDependencies；CI 版本矩阵。
- [ ] 四个运行时的水合测试；React 的 StrictMode 测试；真实框架应用的安装构建测试。
- [ ] 发布链路：action 锁到提交哈希、代码安全扫描、PR 预览包。
- [ ] 读屏实测：写明测过的读屏和版本；CI 里用 NVDA 跑少量用例；每个组件的人工评审记录。
- [ ] 协作和决策记录：行为准则、CODEOWNERS、PR 模板、ADR 目录。
- [ ] 可扩展性：应用级的组件默认属性；四个运行时都有全局配置入口；Shadow DOM 里的用法和测试。
- [ ] 给使用者的测试工具：公开的测试助手子路径和"如何测试"文档页。
- [ ] 文档站：每个示例按运行时可在 StackBlitz 打开。
- [ ] 编辑器提示数据（VS Code、JetBrains）；Figma 库：由 token 和蓝图生成的 Figma 插件脚本（建 Variables 和组件集）加 Code Connect 文件；在你的 Figma 账号里运行一次即可建出文件。
- [ ] 版本政策写细（哪类改动算破坏性、发版节奏、旧版本支持期）；视觉和性能基准做到每个 PR 对比。

### 构建与测试管线（2026-12-17，细节见 `SUBAGENT-PLAN.md` 的 G-0 … G-6）

- [ ] 所有检查进任务图并可缓存；只测受影响的包和改动的文件；轻重分层；CI 远程缓存、分片、取消旧运行；测试耗时报告；增量构建和每个 PR 的体积报告。
- [~] 测试原子化（每个组件一个测试文件）：各运行时正在拆。
- [x] 浏览器测试只跑受影响的部分：`pnpm test:browser:affected` / `test:browser:plan --json`（`scripts/browser-affected.mjs`，映射从仓库现读，19 条脚本测试，已进 `verify`）。单个组件的样式改动跑全量的 8%，控制器 2%。

### 还没关注到的环节（2026-12-17，细节见 `SUBAGENT-PLAN.md` 的 H-1 … H-9）

- [ ] 公开接口检查到签名级，加类型层面的测试（现在只比导出的名字）。
- [ ] 蓝图与 CSS 的契约检查（类名两边对得上）。
- [ ] 给代理读的测试输出：结构化的失败结果、"这个文件由哪些测试覆盖"的查询、精简日志；视觉差异的文字摘要。
- [ ] 交互覆盖率：由规格推出该测的键、状态和属性值，对照场景算覆盖。
- [ ] 基于性质的测试和模糊测试：core 的控制器、生成式界面的校验器和表达式求值器。
- [ ] 供应链：许可证审计、漏洞闸门、密钥扫描、工作流最小权限、SBOM。
- [ ] 本地开发回路：蓝图改动自动重新生成、四个运行时的组件沙盒、提交前只检查改动文件。
- [ ] 工程指标的历史记录：体积、测试耗时、不稳定率。
- [ ] 内存泄漏测试、交互延迟测试；发布包的 source map。

### Composer 重做：AI 原生的可视化开发环境（2026-12-18，分支 `feat/composer`，计划与进度见 `docs/design/composer.md`）

定位：人和代理编辑同一份 GenUI 文档，实时预览，直接交付四个运行时的代码。AI 原生快速开发是第一目标，与"四端一致""组件知识只有一份"并列；代理接口不排在最后，在工作台铺开之前先做。产品里不调用模型、不存密钥、不设后端，代理经 `packages/mcp` 读写文档。

对照本文件顶部的目标：

- 代理要的东西：文档是 GenUI JSON，编辑是可序列化的命令，出错时给出节点、属性、允许的取值（机器可读）；设计目录和文档的局部可查询（少 token，改一个按钮不重发整页）；校验、差异、四端导出不开浏览器就能跑（能自己验证）。
- 缓存、只测受影响、分层、可度量：设计目录在构建时生成并查漂移；开发期只验改动涉及的包和页面，整仓 `verify` 只在交付时跑；预览构建耗时和四端产物字节数已记在设计文档里。代理效率（一次生成即合法的比例、局部修改的 token 量）还没有测量办法，随 M1.5 建立，现在没有数字。
- 由规范或蓝图推出：组件清单来自 `@weiui/core/registry`，属性、取值、默认值来自蓝图，文档格式与校验来自 `packages/genui`；Composer 里不维护组件表。

- [~] **M1 纵向试点**：私有包 `packages/composer-engine`（不依赖框架）；Stack、Heading、Text、Button、Switch 五个组件的拖入、嵌套、重排、画布改字、改属性、撤销重做、键盘等价操作、JSON 交接、中英双语、四端同源预览与代码导出。已本地提交 `1ff564bb`；三浏览器 × 四运行时实操过，四端 `check:fixtures` 通过。当时的四项欠账已清：引擎有随仓的单元测试（828 项）；旧编辑器的七份端到端文件已删或改写（见 M4）；`/composer`、`/playground` 已登记为带语言前缀的工具页；`vue-tsc` 3.3.14、`svelte-check` 4.7.9 已装（2026-12-18 用户同意），导出的 Vue / Svelte 文件连模板一起做类型检查（见 M5）。剩整仓 `verify`（M5）。
- [~] **M1.5 代理编辑协议**（已本地提交）：引擎 `packages/composer-engine/src/protocol.ts`：一组命令原子应用（一条被拒则全部不生效，成功占一格历史）、按内容计算的修订号与过期拒绝、按节点读局部、变更差异、结构化问题（节点、路径、原因、允许的取值）。MCP 增加 `describe_design`、`read_design`、`edit_design`、`export_design`（8 → 12 个工具）：`weiui-mcp` 命令读写使用者指名的 `.json` 文件，HTTP 端点不碰文件、文档进文档出、全部只读；引擎打进 MCP 的产物，不新增发布包。基线：`@wx-dev/ui/genui` 新增导出 `planPart`；`@wx-dev/ui-mcp` 入口预算 30800 → 42000（实测 39971 B gzip），压缩包 86800 → 98400（实测 93655）。验证：一次性脚本对引擎产物和内存里的 MCP 客户端逐项实跑；MCP 现有测试 148 项、文档站 190 项、`check:api`、`check:size`、`check:package`、`check:fixtures`、包边界通过；界面编辑路径在 Chromium、Firefox、WebKit 实操通过（合并 `53620a24` 之后重跑）。实测 405 个节点的文档改一个属性：发 59 字节、回 101 字节，整份文档 24086 字节。还差：新代码没有随仓的单元测试（等用户决定是否由本会话写）；整仓 `verify` 未跑。
- [~] **M2 人与代理共用的工作台**。2026-12-18 用户的三个决定：(1) 演练场并入 Composer，`/playground` 是它的“单组件”入口，主会话不再重做演练场；(2) GenUI 的目录要映射注册表里的全部组件（现在 44 个），默认给模型用的清单不变，新加的由宿主点名开放，Composer 点名全部；(3) 按 `SUBAGENT-PLAN.md` 的运行规则用子代理做，测试也由子代理写，波次和验收记录在 `docs/design/composer.md`。分四步：
  - [~] **M2.0 引擎打样**（已本地提交；`/composer` 的界面要到 M2.1 才接上新引擎，这之前文档站的类型检查在 `apps/docs/src/app/(en)/composer` 有 17 处报错）：目录不再限五个组件。生成器 `packages/composer-engine/scripts/catalog.ts` 由 GenUI 目录与档案、Core 蓝图、Elements 解剖表推出 67 个目录名各自的元素族、部件、导出名和每个属性的落点，没有手写组件表，归不了类的属性让生成失败；一棵中性渲染树同时给四个运行时的预览和代码导出，Elements 的 HTML 由仓库已有的打印器给出（生成副本并查漂移）；新增 `graft` 命令（一条命令放入一棵子树）和 `starter`（复合组件带上各部件）。验证：Node 里一份文档覆盖 67/67 个目录名并导出四端，恶意文本无一处未转义；Chromium、Firefox、WebKit 里 44 个组件逐个放进四个运行时的预览页，空属性和填满属性各一轮，全部渲染、无报错，React / Vue / Svelte 完全一致；MCP 148 项测试通过。之后补了单元测试：引擎 405 项、MCP 设计工具 35 项（MCP 共 183 项），测试查出的两处导出缺陷（属性值里 `>` 紧跟 `<` 被切行、Elements 不拒绝 `on` 开头的属性名）已修。发现并已转给主会话的 Elements 缺陷：InputNumber 同时写 prefix 和 suffix 插槽时死循环、Field 的 error 位置、Kbd 的 shortcut 与文字并存、Switch 开关文字样式。GenUI 的一处自相矛盾留到 M2.2 修：EmptyState 声明了 action 插槽，校验器却拒绝它带子节点。
  - [x] **M2.1 工作台界面**（已本地提交）：画布用 GenUI 自己的 React 渲染器加几何命中，不给组件套包装层，设计内容 `inert`；组件面板（全部根组件，按类别分组、可搜索，中文界面下用文档站组件索引页的中文摘要显示和搜索，部件按上下文出现）、图层树（ARIA tree，可拖动）、按字段类型生成的属性面板（引擎拒绝时在字段旁给出原因和改法）、原地改文字、拖动与键盘移动、撤销重做、四端预览、代码、JSON 交接；多选（Ctrl / Shift 点击、框选、Ctrl+A，删除、移动、复制都是一步）、复制剪切粘贴（系统剪贴板，带格式标记，外来文本不当设计贴）、缩放 25–400% 与平移、设备宽度（390 / 820 / 1280 / 适应 / 任意，画板是容器查询的容器）、设计画面自己的明暗、文字方向、密度（四个预览页同步）、尺寸与间距标注、载入后的改动面板（逐条可选中，一步撤销整次载入）。界面里没有按组件名写的分支。触屏：轻点选中，划动滚页面，按住 300 毫秒或用选中框上的把手才拖动。验证（Chromium、Firefox、WebKit 一致，页面无报错）：45 个组件逐个加到画布并可点选（含 `display: contents` 包着的 10 个）；空容器有 44 像素的落点；真实双击进入原地编辑；拖动、键盘、多选、成组移动与撤销、复制粘贴、各级缩放下选中框与节点框偏差为 0、设备宽度、主题方向密度、改动面板、中文全流程、纯键盘、320 像素宽无横向溢出；触屏手势在 Chromium 的手机模拟里验证。没能验证的：WebKit 自动化里脚本读写不了系统剪贴板，“外来文本不当设计贴”只在 Chromium 和 Firefox 里确认。
  - [~] **M2.2 GenUI 补全组件**（机制和浮层已本地提交，API / 体积基线随构建补；其余 19 个在做）：目录没收的组件改为“宿主点名才开放”。宿主写 `createCatalog({ extend: extendedCatalog, components: [...] })`，数据在 `@weiui/genui/extended`，React 一侧在 `@weiui/genui/react/extended`；原排除理由成了每个组件的风险说明（`OPT_IN_COMPONENTS`）。不选开的宿主没有变化：默认目录、给模型的提示词（逐字节由测试钉住）和根入口的数据文件都与之前相同，可选开组件的数据不进根入口（有测试沿 import 走一遍来保证）。已映射 Dialog、Drawer、Popover、Tooltip、Menu；带插槽的组件接受填进插槽的子节点（EmptyState 的 action 原先填不进去）；Stepper 的每一步带节点标识；试点时多导出的 `planPart` 删了，默认渲染器不再把整份目录数据带进去。GenUI 203 项测试通过。没做到的：Menu 的分组、复选项、单选项——核心注册表里没有这些部件名，要先在 `packages/core` 补。其余 19 个 stable 组件也已映射（`notExposed` 为空，GenUI 243 项测试，API 与体积基线已更新，根入口体积未变）。引擎已选开全部：目录名 67 → 123，四端预览与代码导出都通，手写结构形状仍是六个；三个浏览器里 23 个新组件 × 四个运行时全部渲染（引擎 576 项、MCP 185 项测试）。注册表里其余组件也已全部进 GenUI 目录和引擎目录（只剩 PromptTrigger，注册表缺“单个触发定义”这一部件，已转主会话）；主会话 `a146e45f` 给注册表新增的 Menu `group` 与 Sidebar `header` / `content` / `footer` / `groupLabel` 也已映射（都在点名开放的目录里；`Menu.group` 放在 `Menu.content` 内，`Sidebar.group` 现在必须放在 `Sidebar.content` 内——以前直接放在 Sidebar 下的写法会被拒），四端预览和代码实测一致；Chart、DataTable 新加时带示例数据；`packages/cli` 的代理说明列全了 13 个 MCP 工具并有测试对着实际注册的工具核对：16 个 AI 组件、Form、CodeBlock、UsageMeter 由宿主点名开放，Editor、DataTable、Chart 只在 React 可用、各有独立入口；引擎目录 123 → 151 个名字，仅 React 的组件在其他运行时导出时给结构化拒绝，工作台的代码视图显示这份拒绝；对话起步模板四端可导出；三个浏览器实测一致。用 `graft` 起手的组件加上后没有选中新节点（AspectRatio）；CommandPalette 关着时画布上没有占位。已做并在三个浏览器里验证：GenUI 渲染器的 `contained` 选项让浮层、portal 和通知留在自己的区域里、不进浏览器顶层、不让页面 inert；画布据此把六个浮层和固定定位的组件收在画板里，选中关着的浮层里的节点时在画布那份文档里把它打开、移开即关；SidebarSubMenu 只能放在 Sidebar.group 里（目录数据里的 `parent` 规则）。
  - [x] **M2.3 演练场入口**：`/playground`（`?component=<目录里的组件名>`，不区分大小写，名字不认识时回到 Button 并说明）是 Composer 的单组件模式——一份不保存的临时设计，只有画布和属性面板，可搜索的组件选择器（带“预览版 / 仅 React”标记，Ctrl/⌘+K），换组件写进地址历史，前进后退跟着换；画布 / 四端预览 / 四端代码照常，代码只出这个组件自己的代码；“在 Composer 中打开”把它存成一份新设计。旧演练场的代码、样式和测试已删（豁免计数 41 → 27）；`/composer`、`/playground` 已登记为带语言前缀的工具页（`/zh/composer`、`/zh/playground`）。三个浏览器实测通过；实测发现并修掉一处：真实的后退事件里路由先触发重渲染，逐次重新注册的监听收不到这一次，改为只注册一次。
  - [~] **M2.4 二维布局与手感**（2026-12-18 用户试用后的结论，排在演练场入口和端到端测试之前）：试用反馈是“基本只有 flexbox、感觉不到二维布局、不能改尺寸、不好选布局、不好把不同元素放进同一个容器、没有动效”。原因在文档模型，不只在界面：目录里 Stack 只有 `gap` / `direction` / `wrap`，Grid 只有 `columns` / `gap`，节点上没有尺寸、对齐和定位。要做的：(1) 设计文档的每个节点有一份经校验的布局数据——宽高（随内容 / 填满 / 固定值，含最小最大）、在父容器里的对齐与跨格、流内或绝对定位（相对最近的定位容器的四边距离、层级）；容器另有布局方式（纵向、横向、换行、网格、自由摆放）、主轴与交叉轴对齐、间距、内边距。取值只允许令牌和百分比（用户 2026-12-18 定：不写任意像素），拖动时吸附到令牌档位；不接受任意 CSS。GenUI 里是宿主点名才开的能力，默认给模型的目录不变。(2) 四个运行时的预览和导出代码都带上它。(3) 画布：选中框八个拖柄改尺寸，拖动时显示数值并吸附；自由摆放的节点可拖动、有对齐参考线；每个指针操作都有键盘等价（方向键微调、属性面板的数值栏）。(4) 选中容器时就地出现布局条：布局方式、九宫格对齐、间距、内边距；“把所选包进一行 / 一列 / 网格”和“解除包裹”。(5) 放置：任何能收子节点的容器都高亮可放，横竖两个方向都有插入线，拖到某个元素左右侧会自动成行，网格按格放，自由容器按落点放。(6) 工作台操作的动效（用户 2026-12-18 定：指工作台自己的操作反馈，不做“给设计加动画”）：插入线、重排与改尺寸的位移过渡、面板与选中框，遵守“减少动效”。人和代理用同一套命令改这些数据。进度：(1) 的数据模型已做——GenUI 节点的 `layout` 字段（宿主写 `createCatalog({ layout: true })` 才开；长度是基础间距令牌的 0–480 倍或 0%–100%；换算成样式的函数在 `@weiui/genui/layout`，四端共用），引擎和四端导出还没接；(5) 的放置与 (6) 的动效已做并在三个浏览器里验证（容器描边并标名、两轴插入线、拖到元素一侧自动成行或成列、空容器可放、拒绝时说明原因；`wrap` / `unwrap` 两条引擎命令，人和代理共用，带键盘操作；移动有位移过渡，开“减少动效”时没有）；网格按格放和自由容器按落点放、(2)(3)引擎与四端导出已接上节点布局（命令 `{ type: "layout", id, layout }`，补丁语义，`null` 删键；移动、包裹、拆开后不再成立的键自动去掉并进变更记录，撤销可还原；渲染计划带 `style`，React 写成 `style={{…}}`，其余三端写成 `style="…"`；自身没有盒子的 28 个组件由生成器从 GenUI 适配器推出，导出时外包一个带样式的元素，和画布一致；登录模板的卡片用它限宽居中），三个浏览器里画布、四端预览、四端代码的位置尺寸一致。(2)(3)(4) 的界面已做并在三个浏览器里验证：选中节点出八个拖柄（24×24 的可点区域，主要伸在盒子外，本体仍可抓；边短时只留角柄），拖动按 4 px 一格吸附、读数跟随、拖到可用空间即“撑满”、Alt 按父容器百分比、Esc 取消、一次拖动一步撤销，键盘方向键 / Shift 方向键 / Home / End 等价；自由摆放的节点按住本体移动，带对齐参考线，不出父容器，Ctrl/⌘ + 方向键微调；属性面板的“布局”区（宽高的包住内容 / 撑满 / 固定、令牌倍数或百分比、最小最大、自身对齐、跨格、随排版 / 自由摆放且切换时不跳位、内边距、3×3 对齐板），引擎拒绝时说明显示在字段上；画布上方的布局条（行 / 列 / 网格互转且一步撤销、间距、换行、列数按目录里属性的定义生成、对齐板、内边距；非容器给宽高快捷切换；包裹 / 解除包裹并到这里）。引擎已有原地更换组件的命令 `{ type: "replace", id, component, props? }`（id、子节点、位置不变，不成立的属性和布局键去掉，变更记录 `replaced`），Stack ↔ Grid 互转用它：id 不变、根节点也能转、一步撤销，三个浏览器实测。没做：画布方向不随文档语言变，RTL 只有单元测试；拖到 Grid 指定格、拖进容器直接成为自由摆放，等主会话的 Stack / Grid 属性落地后一起做。主会话 2026-12-18 转述用户的决定：Stack 和 Grid 要真正符合 Web 上 flexbox 与 grid 的定义，由它在蓝图里加主轴 / 交叉轴对齐、Grid 模板与子项跨格，四个运行时随之生成；属性表定下来后节点布局里重复的部分改用属性。主会话拟定的属性表（未实现）：Stack 的 `direction`（含 reverse）、`wrap`（由布尔改为 nowrap / wrap / wrap-reverse，破坏性改动）、`gap` / `rowGap` / `columnGap`、`justifyContent`、`alignItems`、`alignContent`、`inline`，子项 `grow` / `shrink` / `basis` / `alignSelf`；Grid 的 `columns` / `rows`、`templateColumns` / `templateRows` / `templateAreas`、`autoFlow`、`autoColumns` / `autoRows`、gap 系列、四个对齐属性、`inline`，子项 `column` / `row`、`columnSpan` / `rowSpan`、`area`、`justifySelf` / `alignSelf`。Elements 保持“使用者写原生元素、外面包 `wui-*`”的写法，`markup.ts` 打印的形态不变。四端的 Table 先不做，“数据表页”模板因此不做。
- [~] **M3 文档与设计资产**（已本地提交；差两个模板，各有明确的阻塞）：设计文件是一个外壳 `{ format: "weiui-composer", version, name, theme?, document }`，`document` 仍是 GenUI 文档；读取同时接受裸 GenUI 文档，更新的版本被拒并说明，旧版本走迁移表（现在为空，机制由测试注入步骤验证）。工作台：多份命名设计存在浏览器里，新建（空白或模板）、改名、复制、删除（可撤销）、切换；改动后自动保存，重开恢复；存储不可用、已满、记录读不出时都说明且不丢内存里的设计；两个标签页改同一份时弹框让人选。文件下载、文件选择与拖入导入（被拒时列出节点、属性、原因，当前设计不动）。分享链接把设计放在网址 `#` 之后（不发给服务器），打开为未保存的副本；过长时提醒并给文件。主题面板用主题页的 `theme-state.ts`，只作用于画板和四端预览，随设计保存，导出多两项（CSS 变量与 `createTheme` 调用）。起步模板在引擎里（登录、设置），代理经 MCP 的 `start_design` 也能用（工具 12 → 13）。三个浏览器实测一致。对话模板已做（消息列表、工具调用、引用、建议、输入框，四端可导出）。不做：数据表页模板——用户 2026-12-18 定四端的 Table 先不做。
- [~] **M4 闭环**（分三件，做完两件）：
  - [x] **代理与工作台用分享链接交接设计**：分享链接的编解码在引擎里（`encodeShare` / `decodeShare` / `shareFragment`，Node 与浏览器同一份，链接格式未变）；MCP 第 14 个工具 `open_in_composer`（`file` / `document` / `link` 三选一，返回 `{ url, bytes, compressed, revision, note }`；基础地址默认取 `@weiui/core/distribution` 的 `docsUrl`，可用 `WEIUI_COMPOSER_URL` 或 `base` 参数换）；`read_design` / `edit_design` / `export_design` / `start_design` 接受 `link`（整条链接、`#design=…` 片段或工作台复制出的整段文字），坏链接、版本不认识、不支持解压、超限各有结构化拒绝，不发任何网络请求；工作台的设计菜单和演练场工具栏有“复制给代理”（链接加修订号和读入方法）。设计内容在 `#` 之后，不经过服务器。三个浏览器实测往返一致。
  - [x] **按节点驱动画布的端到端测试**：`apps/docs/e2e/support/composer-scene.ts`（从分享链接打开已知设计、按节点 id 量盒子、指针不出视口的拖动、读回文档、拦掉非本机请求、断言无页面错误）；`composer-drag`（6）、`composer-layout`（13）、`composer-keyboard`（6）、`composer-zoom`（5）共 30 条，断言结构不断言像素，Chromium / Firefox / WebKit 各 30 条通过；给旧工作台写的 7 个过期文件已删或改写。第二批：`composer-documents`（12）、`composer-preview`（8，其中 2 条因下面两处产品缺陷标为 `fixme`）、`composer-playground`（6），三个浏览器各 24 条通过。axe 与纯键盘搭模板归 M5。
  - [ ] **结构化无障碍诊断接入画布和代理**：用 Core 的判定，不另写。**阻塞**：需要 Core 提供按需调用的 `inspect(root)`（2026-12-19 已向主会话提出，在它的计划里）；到手后画布按节点归类显示，并经“文件夹同步”（File System Access，仅 Chromium）连同修订号写给代理，MCP 写文件同时改成先写临时文件再改名。不做本机端口桥（公开网页不应去连用户本机的端口）。
- [~] **M5 交付验证**：
  - [x] **三浏览器的端到端**：七个 `composer-*.spec.ts` 共 56 条，Chromium / Firefox / WebKit 各 56 条通过（168 条，3.4 分钟），没有 `fixme`。WebKit 跑开发版脚本约慢三倍（同一条 15–28 秒对 5–7.5 秒），测试辅助里对 WebKit 统一三倍时限（一处）。端到端查出并已修的两处产品缺陷：有文字内容的节点不再被当成空容器（判定依据目录里“子内容是节点还是文字”，原来被误判的有 Text、Label、Breadcrumb.item、AppBar.brand、Sidebar.header、Sidebar.footer、Reasoning）；四端预览页用站点的字体（工作台把自己样式表里的 `@font-face` 和算好的字体令牌交给同源的预览页，画布与四端里同一个按钮宽度一致）。待办：Playwright 运行改经主会话的防护脚本（卡住时结束整棵进程树），等它同步过来；在那之前每次运行后核对并按 PID 清理。
  - [~] **导出代码在 `fixtures/runtimes` 里类型检查并构建**：`check:fixtures` 对 9 份设计（空白、三个模板中英文各一、布局与新部件、仅 React 的 Chart 与 DataTable）× 4 个运行时导出：React 整份 TSX 类型检查，`.vue` 用 `vue-tsc`、`.svelte` 用 `svelte-check` 连模板一起查（`bundler` 与 `node16`），全部打包；仅 React 的设计在另外三端确认是结构化拒绝。手写的 `main.vue`、`main.svelte` 也进了这两个工具。**现在失败，等主会话两处修复合入**：`PromptInput.onSubmit` 在 React / Vue / Svelte 必填（对话模板六份报错；它定了改成可选），Elements 的 `markup.ts` 拒绝 Menu 的 item 放在 group 里。局限：Vue / Svelte 模板里写错的属性名查不出（组件把未知属性当作透传的 HTML 属性），类型不对和缺必填属性能查出。
  - [ ] 中英 × 明暗的 axe；纯键盘从空白搭出模板。
  - [ ] 整仓 `verify`、基线前后对照、`check:agents`。

### 需要你

- [ ] 推送、CI 在 GitHub 上第一次跑通、首次发布（先手工发布三个包，再换可信发布）。
- [ ] 逐条确认"有意改变的行为"清单（`MIGRATION.md`）。
- [ ] 真实读屏软件（NVDA、JAWS、VoiceOver、TalkBack、Narrator）的人工检查。
- [ ] 代理评测：已放行，先跑 12 个任务量成本，全量 192 次是否跑由你看了成本后定。core 的变异测试已放行，随依赖升级加入。
- [ ] 依赖自动合并、定时任务（要推送后在 GitHub 上才能跑）。

## 已定

- 2026-12-16：G（环境适配）和 K–Q 全部纳入范围；事件合并按 Radix 的约定；使用者传的属性盖过 core 推导的默认值。
- 2026-12-16：Web Components 保留为独立的发行版，light DOM，不用 Shadow DOM。
- 2026-12-16：验证通过后本地提交，不推送；不做独立复核；token 性价比优先。
- 2026-12-17：文档站允许搜索、回答时引用和模型训练。
- 2026-12-17：布尔类的 `data-*` 状态只看有无，值为空；CSS 只按属性存在选择。
- 2026-12-17：接口命名统一为"状态 / default 状态 / on 状态 Change"；不留旧名的别名，改名随 `@wx-dev/ui` 的首次发布一次做完，并附迁移脚本。
- 2026-12-17：包的形态定为一个包多个子路径；`weiui add` 只打印用法，不复制源码（样式组件依赖不公开的内部工具，复制的源码编译不过）。

## 等你决定

- 何时推送、何时发布（放行后才做）。
- 评测运行的 token 预算。
- 浏览器支持线：现在按特性检测，不写版本号；要不要另定一条 Baseline 底线。
