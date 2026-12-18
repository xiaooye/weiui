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
- [x] 给代理的面：MCP（12 个工具）、CLI、`llms.txt`、`weiui init` 写入规则文件和技能包、使用规则 `WUI001`–`WUI009`、开发诊断 `WUI1xx` / `WUI2xx`、随包分发的文档。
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

- [~] **M1 纵向试点**：私有包 `packages/composer-engine`（不依赖框架）；Stack、Heading、Text、Button、Switch 五个组件的拖入、嵌套、重排、画布改字、改属性、撤销重做、键盘等价操作、JSON 交接、中英双语、四端同源预览与代码导出。已本地提交 `1ff564bb`；三浏览器 × 四运行时实操过，四端 `check:fixtures` 通过。还差：引擎没有随仓的单元测试；`apps/docs/e2e/composer*.spec.ts` 七份还是旧编辑器的断言（Card、Pricing grid、CodeSandbox），新流程没有随仓的端到端测试；`apps/docs/src/i18n/config.ts` 仍把 Composer 记为只有英文的工具（演练场和主题页要做中文版时是同一处改动，由主会话统一加“带语言前缀的工具页”，这边只登记 `/composer`）；Vue / Svelte 模板的完整类型检查缺 `vue-tsc`、`svelte-check`（未安装）。
- [~] **M1.5 代理编辑协议**（已本地提交）：引擎 `packages/composer-engine/src/protocol.ts`：一组命令原子应用（一条被拒则全部不生效，成功占一格历史）、按内容计算的修订号与过期拒绝、按节点读局部、变更差异、结构化问题（节点、路径、原因、允许的取值）。MCP 增加 `describe_design`、`read_design`、`edit_design`、`export_design`（8 → 12 个工具）：`weiui-mcp` 命令读写使用者指名的 `.json` 文件，HTTP 端点不碰文件、文档进文档出、全部只读；引擎打进 MCP 的产物，不新增发布包。基线：`@wx-dev/ui/genui` 新增导出 `planPart`；`@wx-dev/ui-mcp` 入口预算 30800 → 42000（实测 39971 B gzip），压缩包 86800 → 98400（实测 93655）。验证：一次性脚本对引擎产物和内存里的 MCP 客户端逐项实跑；MCP 现有测试 148 项、文档站 190 项、`check:api`、`check:size`、`check:package`、`check:fixtures`、包边界通过；界面编辑路径在 Chromium、Firefox、WebKit 实操通过（合并 `53620a24` 之后重跑）。实测 405 个节点的文档改一个属性：发 59 字节、回 101 字节，整份文档 24086 字节。还差：新代码没有随仓的单元测试（等用户决定是否由本会话写）；整仓 `verify` 未跑。
- [~] **M2 人与代理共用的工作台**。2026-12-18 用户的三个决定：(1) 演练场并入 Composer，`/playground` 是它的“单组件”入口，主会话不再重做演练场；(2) GenUI 的目录要映射注册表里的全部组件（现在 44 个），默认给模型用的清单不变，新加的由宿主点名开放，Composer 点名全部；(3) 按 `SUBAGENT-PLAN.md` 的运行规则用子代理做，测试也由子代理写，波次和验收记录在 `docs/design/composer.md`。分四步：
  - [~] **M2.0 引擎打样**（已本地提交；`/composer` 的界面要到 M2.1 才接上新引擎，这之前文档站的类型检查在 `apps/docs/src/app/(en)/composer` 有 17 处报错）：目录不再限五个组件。生成器 `packages/composer-engine/scripts/catalog.ts` 由 GenUI 目录与档案、Core 蓝图、Elements 解剖表推出 67 个目录名各自的元素族、部件、导出名和每个属性的落点，没有手写组件表，归不了类的属性让生成失败；一棵中性渲染树同时给四个运行时的预览和代码导出，Elements 的 HTML 由仓库已有的打印器给出（生成副本并查漂移）；新增 `graft` 命令（一条命令放入一棵子树）和 `starter`（复合组件带上各部件）。验证：Node 里一份文档覆盖 67/67 个目录名并导出四端，恶意文本无一处未转义；Chromium、Firefox、WebKit 里 44 个组件逐个放进四个运行时的预览页，空属性和填满属性各一轮，全部渲染、无报错，React / Vue / Svelte 完全一致；MCP 148 项测试通过。之后补了单元测试：引擎 405 项、MCP 设计工具 35 项（MCP 共 183 项），测试查出的两处导出缺陷（属性值里 `>` 紧跟 `<` 被切行、Elements 不拒绝 `on` 开头的属性名）已修。发现并已转给主会话的 Elements 缺陷：InputNumber 同时写 prefix 和 suffix 插槽时死循环、Field 的 error 位置、Kbd 的 shortcut 与文字并存、Switch 开关文字样式。GenUI 的一处自相矛盾留到 M2.2 修：EmptyState 声明了 action 插槽，校验器却拒绝它带子节点。
  - [x] **M2.1 工作台界面**（已本地提交）：画布用 GenUI 自己的 React 渲染器加几何命中，不给组件套包装层，设计内容 `inert`；组件面板（全部根组件，按类别分组、可搜索，中文界面下用文档站组件索引页的中文摘要显示和搜索，部件按上下文出现）、图层树（ARIA tree，可拖动）、按字段类型生成的属性面板（引擎拒绝时在字段旁给出原因和改法）、原地改文字、拖动与键盘移动、撤销重做、四端预览、代码、JSON 交接；多选（Ctrl / Shift 点击、框选、Ctrl+A，删除、移动、复制都是一步）、复制剪切粘贴（系统剪贴板，带格式标记，外来文本不当设计贴）、缩放 25–400% 与平移、设备宽度（390 / 820 / 1280 / 适应 / 任意，画板是容器查询的容器）、设计画面自己的明暗、文字方向、密度（四个预览页同步）、尺寸与间距标注、载入后的改动面板（逐条可选中，一步撤销整次载入）。界面里没有按组件名写的分支。触屏：轻点选中，划动滚页面，按住 300 毫秒或用选中框上的把手才拖动。验证（Chromium、Firefox、WebKit 一致，页面无报错）：45 个组件逐个加到画布并可点选（含 `display: contents` 包着的 10 个）；空容器有 44 像素的落点；真实双击进入原地编辑；拖动、键盘、多选、成组移动与撤销、复制粘贴、各级缩放下选中框与节点框偏差为 0、设备宽度、主题方向密度、改动面板、中文全流程、纯键盘、320 像素宽无横向溢出；触屏手势在 Chromium 的手机模拟里验证。没能验证的：WebKit 自动化里脚本读写不了系统剪贴板，“外来文本不当设计贴”只在 Chromium 和 Firefox 里确认。
  - [~] **M2.2 GenUI 补全组件**（机制和浮层已本地提交，API / 体积基线随构建补；其余 19 个在做）：目录没收的组件改为“宿主点名才开放”。宿主写 `createCatalog({ extend: extendedCatalog, components: [...] })`，数据在 `@weiui/genui/extended`，React 一侧在 `@weiui/genui/react/extended`；原排除理由成了每个组件的风险说明（`OPT_IN_COMPONENTS`）。不选开的宿主没有变化：默认目录、给模型的提示词（逐字节由测试钉住）和根入口的数据文件都与之前相同，可选开组件的数据不进根入口（有测试沿 import 走一遍来保证）。已映射 Dialog、Drawer、Popover、Tooltip、Menu；带插槽的组件接受填进插槽的子节点（EmptyState 的 action 原先填不进去）；Stepper 的每一步带节点标识；试点时多导出的 `planPart` 删了，默认渲染器不再把整份目录数据带进去。GenUI 203 项测试通过。没做到的：Menu 的分组、复选项、单选项——核心注册表里没有这些部件名，要先在 `packages/core` 补。其余 19 个 stable 组件也已映射（`notExposed` 为空，GenUI 243 项测试，API 与体积基线已更新，根入口体积未变）。引擎已选开全部：目录名 67 → 123，四端预览与代码导出都通，手写结构形状仍是六个；三个浏览器里 23 个新组件 × 四个运行时全部渲染（引擎 576 项、MCP 185 项测试）。还没做：注册表里 preview 状态的 21 个组件（18 个 AI 组件、Form、CodeBlock、UsageMeter 等）和只有 React 的 Chart、DataTable、Editor 进目录；用 `graft` 起手的组件加上后没有选中新节点（AspectRatio）；CommandPalette 关着时画布上没有占位。已做并在三个浏览器里验证：GenUI 渲染器的 `contained` 选项让浮层、portal 和通知留在自己的区域里、不进浏览器顶层、不让页面 inert；画布据此把六个浮层和固定定位的组件收在画板里，选中关着的浮层里的节点时在画布那份文档里把它打开、移开即关；SidebarSubMenu 只能放在 Sidebar.group 里（目录数据里的 `parent` 规则）。
  - [ ] **M2.3 演练场入口**：`/playground` 进入 Composer 的单组件文档；旧演练场代码、样式和测试删除；`/composer`、`/playground` 登记为带语言前缀的工具页。
- [ ] **M3 文档与设计资产**：新建、命名、本地自动保存与恢复、文件导入导出、链接分享、文档格式版本与迁移、起步模板（登录、设置、数据表页、对话）、主题令牌调整与 CSS 变量导出。
- [ ] **M4 闭环**：结构化无障碍诊断接入画布和代理（用 Core 的判定，不另写；等 `refactor/core-behavior` 那批提交合入）；按坐标的场景驱动用于拖放的端到端测试（同一批）；MCP 与正在运行的工作台之间的文档交接。
- [ ] **M5 交付验证**：三浏览器 × 四运行时的端到端、中英 × 明暗的 axe、纯键盘从空白搭出模板、导出代码在 `fixtures/runtimes` 里类型检查并构建、整仓 `verify`、基线前后对照。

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
