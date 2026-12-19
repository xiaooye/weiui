# Composer · 计划与进度

`feat/composer` · 起点 `185434a1`。一份 GenUI 文档，一个私有 TypeScript 引擎，四个原生运行时。本文件是工作树内的计划和进度记录。`ROADMAP.md` 里有 Composer 一节（2026-12-18 按用户要求写入，只在本工作树），里程碑状态两处一起改；`SUBAGENT-PLAN.md` 不动，由主会话维护。

## 路线（2026-12-18 调整：代理接口前置）

用户定的第一目标是 AI 原生快速开发：人和代理编辑同一份文档、同一套命令、同一份约束、同一条历史。因此代理接口从原来的 M4 提到工作台铺开之前，之后每加一个组件或一项编辑能力，人和代理同时得到。

- **M1 纵向试点**：已本地提交，收口项见下面"进度与验证范围"。
- **M1.5 代理编辑协议**：都落在现有引擎上，不另起一个。
  - 不开浏览器：创建、读取、修改、校验、导出全部在 `packages/composer-engine` 里完成。
  - 原子批量：一组命令在临时状态上应用，全部通过校验才提交，占一格历史，失败时原稿不变。
  - 修订号：文档每次提交递增；带旧修订号的提交被拒绝并返回当前修订号，不覆盖人的改动。
  - 局部读取：按节点取子树、父级和所用组件的目录条目，不必取整份文档。
  - 差异：两个修订之间增、删、移、改了哪些节点和属性。
  - 结构化错误：节点、属性、原因、允许的取值；无障碍部分等 Core 的诊断合入后接上。
  - MCP：`packages/mcp` 增加读目录、读文档、应用命令、校验、导出的工具。这是共享包，工具数量还写在 `ROADMAP.md` 和给代理的清单里，动之前先列改动。
  - 测量：一次生成即合法的比例、一次局部修改的往返字节数，办法在这一步定，现在没有数字。
- **M2 工作台与可移植目录**、**M3 文档与设计资产**、**M4 闭环（诊断、坐标场景驱动、与运行中工作台的交接）**、**M5 交付验证**：条目见 `ROADMAP.md`。

不做：产品内调用模型或保存密钥、后端与账号、向量库、多人实时协作、另一套界面描述语言、执行任意脚本、每个框架各写一套生成器。

## 决定与范围

- `/composer` 保留站点外壳与服务端首屏。M1 限 Stack、Heading、Text、Button、Switch，不含 Card、Grid。拖入、嵌套、重排、改字、改属性、历史、键盘等价操作、JSON 交接、双语、四端原生预览和可复制代码是同一条验收路径。编辑态不触发控件；预览态的临时操作不写入文档。
- `packages/composer-engine` 不进发行包，不依赖框架。以 GenUI 扁平节点和稳定 ID 编辑，选择与有限历史不写入 JSON。使用场景是设计静态层级与控件初值，不执行任意代码；不能无损表达的文档拒绝导入，原稿保留。可供后续 MCP 查询和复用，不在 M1 增加代理接口。
- 设计目录独立生成：Core 注册表核对四端，蓝图筛选原生字段及默认值，GenUI 目录约束标量取值和子项。`packages/genui/src/render-plan.ts` 负责共享映射，`packages/genui/src/react/adapters.tsx` 消费；不改公开入口、模型目录、校验器或安全排除项。构建检查漂移，客户端不打包蓝图或编译器。
- 不改蓝图、生成运行时、规范或接口基线。若需改动，先列出蓝图、属性、取值，等用户指定负责人。诊断不在本次范围内；等用户通知后再合并 `refactor/core-behavior`，坐标场景驱动同批接入。
- M1 交用户验收后再扩展，顺序见上面"路线"。四端消费构建始终沿用 `fixtures/runtimes`、`check:fixtures` 和 tarball，不新建 examples。

## 进度与验证范围

M1 已有本地试点，未通过完整交付验收。开发期间仅查受影响的包、预览和浏览器路径；全仓 `verify` 留到最终交付，不作为每次编辑或 M1 收尾的默认动作。构建时比对目录，预览只加载当前运行时。旧编辑器、组件树和沙盒导出已移除。保留拖动距离阈值和兄弟中点判位的思路，改用视口坐标、深层容器命中及合法父级校验。Playground 仍依赖的旧代码生成器与原有检查移回 Playground，不供 Composer 使用。

- pnpm 10.33.0 离线恢复；Playwright 1.59.1 使用本机 Chromium 1234（显式路径）、Firefox 1511、WebKit 2272。未下载依赖或浏览器。GenUI 通过 175 项；四端 `check:fixtures` 消费构建通过。React 检查 TSX，Vue/Svelte 编译模板、检查脚本，Elements 检查模块；不能等同于完整模板类型检查。当前工作树未解析到 `vue-tsc` 或 `svelte-check`。
- 现有拖入 Button 用例三浏览器通过。另通过 Playwright CLI 在三浏览器实操嵌套 Stack、双击编辑 Heading、鼠标重排、撤销、重做、Alt+↓、改标题层级、中英切换和 JSON 回填。对照同源原生预览和代码面板实际导出后独立打包的页面：三浏览器 × 四运行时的标题层级、文案、顺序、Switch 初值相符；不是像素比对。Chromium 对照示例，Firefox/WebKit 对照嵌套的自定义文档。
- 修正画布按钮拉伸（三引擎实测 574/574 px）、Select 样式和 Ctrl+K 双弹窗。拖动时用候选节点的逻辑边缘标明插入位，不让指示线挤开布局。Chromium 实测在“保存偏好”前指示第 4 位，放下 Text 后出现在第 4 位，撤销还原。
- 三浏览器从空白纯键盘搭出 Weekly digest：通过命令面板插入五个组件，F2 改字，Tab、方向键、空格修改 Text 颜色、Switch 标签和初值。图层方向键选择同级和父子，Alt + 方向键移入、移出和重排；撤销、重做、移出所有子项并删除空容器。三份导出 JSON 逐字节相同。成功应用 JSON 后焦点回到根图层，错误 JSON 留下输入和原稿。三浏览器 × 四端重查标题、文案、顺序和开关初值相符，Elements 预览中关闭开关后返回设计态仍开启。
- `apps/docs/scripts/build-composer-previews.mjs` 从引擎目录生成静态导入和 Elements 注册，React 画布与预览读取同一份绑定。`--bindings-only` 用于独立类型检查；派生文件位于 `apps/docs/src/generated/composer/`，不入库。本次预览单独构建 1.912 秒，压缩前的 minified JS 字节数：React 212897、Vue 72854、Svelte 87144、Elements 33447。
- 最新增量验证：引擎构建、文档站类型检查、受影响文件 Biome、包边界、`check:fixtures`、两份已有 Vitest 文件 7 项、既有 Playwright 拖入用例三浏览器均通过。Chromium 键盘搭建后的设计页 axe 4.11.3 中英 × 明暗四组零违规，不代表完整 AA 认证。另修复窄屏页头搜索图标和溢出，320、390 px 视口实测无整页横向滚动，搜索按钮 44×44 px。调试时发现文档站开发模式自动加载 Vercel Analytics 调试脚本，随即为三个会话拦截外部 HTTPS；后续开发预览应在首次导航前拦截外部请求。
- 未满足的交付条件：实操记录没有变成随仓的新引擎单测或完整 E2E。旧浏览器用例仍要求 Card、Pricing grid、CodeSandbox 等非试点内容，不能作为当前版本的通过依据。没有更改这些断言，也没有把 CLI 实操算成自动化套件。Vue/Svelte 模板完整类型检查仍缺相应工具，未联网补装。
- 全仓检查曾通过一轮（构建 2m01.977s，双语路由 First Load JS 207 kB，API/体积/文件清单基线未改）。最新一轮构建、类型检查通过，文档站 `build-llms-txt`、`build-registry`、`docs-usage` 各超时 30s，退出 1，未调高限制、未重跑，原因尚未确定。

## M1.5 进度（2026-12-18）

引擎部分已写，未提交。都在 `packages/composer-engine`，没有动 Core、GenUI、蓝图和 `packages/mcp`。

- `document.ts`：`checkDocument` 不抛错，收集全部问题；`readDocument` 抛 `DocumentError`（带 `issues`）。问题沿用 GenUI 的 `GenError` 形状，加 `allowed`（可写的取值）和 `command`（批量里第几条）。`revisionOf` 是规范化 JSON 的 64 位散列：内容相同修订号就相同，不需要保存计数，撤销回去修订号也回去。
- `editor.ts`：`refuse` 说明一条命令为什么不生效，`canPlace` 与它共用同一个判断；`insert` 可带 `id`、`props`、`text`，`locale` 省略时取文档的语言。`edit` 对界面的行为不变。
- `protocol.ts`：`apply(editor, commands, base?)`、`diff`、`inspect(doc, id?, depth?)`、`describe(names?)`。命令按未知输入检查形状。`undo`、`redo` 只能单独发。批量应用后保留人的选中，除非批量里有 `select` 或选中的节点被删。
- 没有用 GenUI 自带的补丁操作（`applyOp`）：它面向流式生成，`child` 不会把节点从原父级摘下，表达不了重排和移动。代理和人用同一套 Composer 命令。
- 验证：一次性脚本（不在仓库里）对 `dist` 实跑批量、过期修订、整批回滚、十四种错误输入、差异、撤销、局部读取、四端导出，全部符合预期。界面在三个浏览器里实操拖入、Alt+↑ 移动、Ctrl+Z / Ctrl+Y、Delete、撤销按钮、拖动重排，画布顺序、JSON、代码三者一致，无页面错误。引擎编译、文档站类型检查、Biome、包边界、已有的 `composer-server-content` 测试（3 项）通过。没有重跑 `check:fixtures`（导出器没改）和整仓 `verify`。
- 实测（Node 26，一次）：405 个节点的文档，404 条命令的批量 111 ms，单条改属性 2.7 ms；该修改发 59 字节、回 101 字节，整份文档紧凑 JSON 24086 字节，读单个节点 213 字节。超过 GenUI 的 500 节点上限时整批拒绝，并指出是第几条。

## MCP 工具（2026-12-18，用户放行后做）

`packages/mcp/src/tools/design.ts`，四个工具，回答都是 JSON：

- `describe_design`：设计目录（可按组件名取）和各条命令的写法。
- `read_design`：整份或某个节点往下若干层，带修订号。
- `edit_design`：一批命令，全部通过才生效，返回新修订号和差异；被拒时返回问题。
- `export_design`：react、vue、svelte、elements、json。

决定与更正：

- 文件读写只在 `weiui-mcp` 命令（本机 stdio，`createServer({ designFiles: true })`）里开启。HTTP 端点对任何来源开放，那里不读不写文件：文档作为 `document` 传入，新文档在回答里返回，四个工具的 `readOnlyHint` 都是 true。此前写的“`check_usage` 有读文件的先例”是错的，它接收的是代码文本。
- 写文件的保护：只接受 `.json`；已存在的文件必须带读到的修订号才改；不是合法设计文档的文件拒绝（不会覆盖 `package.json` 之类）；不存在的文件从空白设计建起。文件没有历史，撤销只在运行中的工作台里成立。
- 引擎是 MCP 的 devDependency，由 tsup 打进产物；`@weiui/genui` 是运行依赖，组装后是 `@wx-dev/ui/genui`。为避免把 GenUI 目录再打一份进 MCP，`planPart` 从 `@weiui/genui` 根入口导出（接口基线 +1），引擎不再按相对路径引用 GenUI 的产物。
- `pnpm install` 重新解析会被锁文件里已有的 Biome 2.6.11（发布 6 天）挡住；锁文件的两条 workspace 链接是手工加的，再用 `--frozen-lockfile --offline` 校验通过。没有下载任何依赖。
- 改了一处现有断言：`packages/mcp/src/__tests__/server.test.ts` 的工具清单加入四个新名字。没有新增测试用例。
- `scripts/baselines/size.txt` 只改了 `@wx-dev/ui-mcp` 两行；`size:update` 顺带改写的其它行已还原。

没做：`packages/cli` 写进 `AGENTS.md` 的工具说明没有加这四个工具；`check:agents` 要构建文档站，未跑。

## 子代理用量脚本

`scripts/agent-usage.mjs <会话 id>` 读本机 Claude Code 的会话记录，输出一行 JSON：各模型的调用数和 token、子代理的上下文峰值、同时在跑的最大数量、子代理自己派生的次数、最费的几个子代理。对主重构会话实跑过，没有配测试。

## 没动的事

M1 收口里的双语路由没有动：`isLocalizedRoute` 同时决定“有无 Markdown 副本”“站点地图”“预渲染检查”，`src/i18n/__tests__/config.test.ts` 断言 `/composer` 不带语言前缀。演练场和主题页做中文版时要改同一处，由主会话统一做，这边只登记 `/composer`。

## 2026-12-18 的决定与波次

用户的决定：

- 演练场并入 Composer。`/playground` 保留，作为“单组件”入口；主会话不再重做演练场（它已改了 `SUBAGENT-PLAN.md`）。
- GenUI 的目录映射注册表里的全部组件。默认给模型用的清单不变（现有 44 个）；新加的组件由宿主点名开放；`notExposed` 里的理由改成组件上的风险说明。Composer 点名全部。这是对此前“不放宽 GenUI 安全排除项”的修正：排除项不删，从“目录里没有”变成“默认不开放”。
- 用子代理做，遵守 `SUBAGENT-PLAN.md` 的运行规则；测试也由子代理写。主代理负责任务说明、验收、浏览器实操、提交和更新路线图。

引擎的做法（M2.0）：

- 目录是推出来的。`scripts/catalog.ts` 读 GenUI 的 `catalogData` 与 `componentProfiles`、Core 的 `blueprints`、Elements 的 `anatomies`，对每个目录名得出元素族、部件标记、导出名，以及每个属性的去处：同名属性、换名（状态属性写成 `defaultValue` 之类，`label` 写成 `aria-label`）、具名插槽、写在外围部件上（Select 的触发器和值）、作为宿主数据属性的一项（`options`、`sourceItems`、`nodes`）。归不了类的属性让生成失败，不默默丢掉。67 个目录名全部归类成功。
- 一棵中性渲染树（族 / 部件 / 属性 / 插槽 / 子项）供四端使用。React、Vue、Svelte 共用一个打印器；Elements 用仓库里已有的 `packages/elements/scripts/markup.ts`，引擎里是生成的副本，构建时查漂移。为此把该文件的 `NATIVE` 常量改成了导出。
- 手写的结构规则只有六条，都对应 `packages/genui/src/react/adapters.tsx` 里的同一处：Select 的外围部件、Stepper 的分隔、Tabs 的默认页、Slider 与 ToggleGroup 的初值形状、Combobox 不接受自由输入。
- 画布不再给每个节点套包装层（会破坏复合组件）。画布用 GenUI 的 React 渲染器，节点位置从 `data-genui-node` 量出，指针命中按几何算。
- 日期范围的初值在三个运行时里是一对 `Date`，属性写不出，设计文档里拒绝并说明。

波次（同时在跑的子代理不超过 3 个；每个不超过 150 次工具调用，上下文到 20 万交稿；不得派生；浏览器和根目录构建只由主代理跑）：

| 波次 | 内容                                                                                                             | 执行        | 状态                       |
| ---- | ---------------------------------------------------------------------------------------------------------------- | ----------- | -------------------------- |
| 0    | 引擎其余模块、MCP 适配、四端预览页、Node 里逐组件证明                                                            | 1 个 Opus   | 已验收并提交               |
| 1a   | 工作台界面前半：画布、组件面板、图层树、属性面板                                                                 | 1 个 Opus   | 已验收并提交（缺陷转 1c）  |
| 1c   | 工作台界面后半：1a 的缺陷、多选、复制粘贴、缩放、设备宽度、明暗、方向、密度、Agent 改动对比                      | 1 个 Opus   | 已验收并提交               |
| 1b   | 引擎单测、MCP 设计工具测试                                                                                       | 1 个 Sonnet | 已验收并提交               |
| 2a   | GenUI：可选开机制与浮层打样（Opus），数据拆出根入口（Sonnet）                                                    | 2 个        | 已验收并提交（基线待构建） |
| 2b   | GenUI：其余 19 个组件（Sonnet）                                                                                  | 1 个        | 已验收并提交（基线待构建） |
| 2c   | 引擎选开全部已映射组件，四端预览与导出（Opus）                                                                   | 1 个        | 已验收并提交               |
| 2d   | 画布上的浮层、portal 与固定定位组件；GenUI 让宿主决定这些内容画在哪；SidebarSubMenu 只能在 Sidebar 里（Opus）    | 1 个        | 已验收并提交               |
| 2e   | preview 状态的 21 个组件与 Chart / DataTable / Editor 进目录，引擎随之                                           | 3 个 Opus   | 已验收并提交               |
| 3    | 文档与资产（1 个 Opus，已验收并提交）；演练场入口、端到端测试排在二维布局之后                                    | Opus        | 部分完成                   |
| 2.4a | 二维布局：GenUI 节点布局数据；二维放置、包裹 / 解除、操作动效                                                    | 2 个 Opus   | 已验收并提交               |
| 2.4b | 二维布局：引擎与四端导出接上节点布局；属性面板布局区与布局条；画布拖柄改尺寸、自由摆放、参考线（均已验收并提交） | Opus        | 已验收并提交               |
| 2.3  | 演练场改为组合器的单组件入口，删旧演练场，登记双语工具页（与 2.4b 的引擎部分并行）                               | Opus        | 已验收并提交               |
| 4    | 诊断接入、与运行中工作台的交接                                                                                   | Opus        | 未开始                     |

每波结束用 `scripts/agent-usage.mjs` 核对实际用量并记在这里。

### 波次 0 的验收（2026-12-18）

- 子代理：1 个 Opus，63 次工具调用，上下文 21.3 万，17 分钟；没有派生。
- 主代理复核：引擎构建（含漂移检查）、子代理的证明脚本重跑（74 个节点覆盖 67/67 个目录名，四端导出，往返修订号不变）、Biome、包边界、MCP 类型检查与 148 项测试。
- 浏览器：一次性脚本起一个只服务 `apps/docs/public` 的本地静态服务，把每个根组件的渲染树逐个发给四个预览页，比较文字、`wui-*` 样式块和按钮 / 输入 / role 数量。空属性一轮、填满属性一轮（每个字段都有值：插槽文字、标签、日期、枚举、数字、列表项、初值），Chromium、Firefox、WebKit 各跑一遍。React、Vue、Svelte 完全一致；Elements 的差异都在运行时自身，不在渲染树：
  - InputNumber 同时有 `prefix` 和 `suffix` 插槽时主线程死循环（三个浏览器都复现，单写一个不会）。
  - Field 的 `error` 文字在标签之前，其它三端在最后。
  - Kbd 同时有 `shortcut` 和文字时两者都显示，其它三端只显示快捷键。
  - Switch 的开 / 关文字没有大写样式；Button、Input 的插槽内容没有 `wui-button-icon`、`wui-input-group` 包装类。
  - 表单控件多一个隐藏输入、Divider / Pagination / Timeline 的宿主多一个 role：结构差异，不是缺陷。
    这些已转给主会话（它名下的包）。
- 子代理报告的偏离，复核后接受：Elements 导出里把属性脚本中的 `<` 写成 `\u003c`（`pageOf` 用 `JSON.stringify`，字符串里的 `</script>` 会提前结束脚本）；React 的插槽属性按解剖表里的插槽名放行（Switch 的 `onLabel` / `offLabel` 是插槽，属性名检查仍拒绝其它 `on*`）；Stepper 的步骤和分隔带显式序号；Select 触发器显示已选项的文字。
- 没按适配器照搬、要在浏览器里再看的：Splitter 的 `sizes` 与面板数不一致时、TreeView 单选用 `defaultSelectedIds`。
- 预览包体积（minified，未压缩）：React 429603、Vue 279574、Svelte 326519、Elements 270009 字节（试点时是 212897 / 72854 / 87144 / 33447；组件从 5 个到 44 个）。
- GenUI 的问题，留到补全组件时修：EmptyState 的 `action` 插槽填不进去，校验器拒绝 `children: "none"` 的组件带任何子节点。

### 波次 1b 的验收（2026-12-18）

- 子代理：1 个 Sonnet 写测试（29 次工具调用，上下文 16.6 万，11 分钟），1 个 Sonnet 收拾测试查出的问题（20 次，6.5 万，3 分钟）；都没有派生。
- 引擎 7 个测试文件 405 项（目录、文档、编辑器、协议、渲染树、导出、落点），MCP 设计工具 35 项（连同原有共 183 项）。主代理重跑：两个包的测试、类型检查、目录漂移检查、Biome，以及 Elements 包的 1032 项（打印器改了一行）。
- 测试查出并已修的：
  - 属性值里 `>` 紧跟 `<` 时，`pageOf` 按尖括号切行，把换行和缩进切进了属性值。改在源头：`packages/elements/scripts/markup.ts` 的属性转义把 `<`、`>` 也写成实体，打印出的属性值里不再有裸尖括号。
  - Elements 导出不拒绝 `on` 开头的属性名（另三端拒绝）。现在四端用同一个检查。
  - `checkDocument` 里报 `unknown-field` 的两段走不到：GenUI 的严格校验先拒绝了所有未知字段。已删，`Issue.code` 少一个成员。
- 引擎的测试进了类型检查：`tsconfig.json` 含测试，构建用 `tsconfig.build.json` 排除测试，与 `packages/genui` 相同。
- 测试没覆盖的：同一父节点下换插槽的 `diff`（目录里没有哪个父节点有两个收同一种子节点的插槽）；Elements 的 HTML 用正则切分核对，没用 DOM（引擎包里解析不到 jsdom，没有为此装依赖）。

### 波次 1a 的验收（2026-12-18）

- 子代理：1 个 Opus，61 次工具调用，上下文 21.3 万，20 分钟；没有派生，没有改引擎。
- 画布：`<GenUI>` 渲染文档，按修订号重挂；覆盖层量 `[data-genui-node]` 的框做命中、选中框、悬停和落点线。看不见的节点（未激活的标签页面板、收起的折叠项）被选中时，画布渲染的那份文档里把所属组件的初值改成它，规则只看目录（带 `value` 字段的部件，所属组件的 `state` 收这种值），不看组件名。
- 主代理改的一处：`build-composer-previews.mjs` 生成的绑定表加了类型标注（44 个组件后 TypeScript 推不出可移植的类型，文档站类型检查报 TS2742）。
- 主代理复核：文档站类型检查、Biome、文档站 190 项测试；三个浏览器里跑子代理留下的流程脚本并补了两个（逐个添加全部组件；图层树与面板拖动）。结果三个浏览器一致，页面无报错，只有开发模式的统计脚本被按规矩拦下。
- 复核发现、子代理没报的：
  - `display: contents` 的节点框是 0×0：10 个组件在画布上点不中、没有选中框。量框要对这种节点取后代框的并集。
  - WebKit 里双击不打开原地编辑框。
  - 子代理报告“图层树拖动成功”，它脚本里的起拖点其实落在展开箭头上（那里吞掉按下），没有拖动；从名字处起拖是通的。叶子行的箭头位置不该吞按下。
- 子代理自己报的：Stepper.step 在画布上没有框（GenUI 没给它 `data-genui-node`，归 M2.2）；`touch-action: none`；日期范围输入框；属性面板下拉框上的 Ctrl+Z。
- Elements 预览里收起的折叠项内容仍可见（React / Vue / Svelte 不可见），待确认后转主会话。

### 波次 2a 的验收（2026-12-18）

- 子代理：1 个 Opus 建机制并映射五个浮层（84 次工具调用，上下文 25.2 万，15 分钟——超过了 20 万的交卷线，下次任务书里把这条线写得更靠前）；1 个 Sonnet 把可选开组件的数据拆出根入口（12 次，6.9 万，1.5 分钟）。都没有派生，都没有构建。
- 为什么拆：Opus 把浮层的数据生成进了根入口用的 `catalog.generated.ts`，所有宿主的根入口压缩后多 11 KB，映射完其余组件会是几倍。约定是不选开的宿主行为和体积都不变，所以数据放进 `catalog-extended.generated.ts`，只经 `@weiui/genui/extended` 到达，由宿主交给 `createCatalog({ extend })`；带了数据不等于开放，仍要在 `components` 里点名。
- 主代理复核（只从源码，界面子代理的开发服务器在用 `dist`）：GenUI 203 项测试、类型检查、Biome；`catalog.generated.ts` 相对上一提交无差异；`createCatalog`、类型和公开导出的差异逐行看过。构建、API 与体积基线、引擎选开留到开发服务器停下之后。
- 浮层在文档里的写法：触发器是一个部件，里面恰好一个 Button；内容是一个部件，装普通子节点；`open` 是声明的状态，所以设计工具能让它一开始就打开。内容渲染进 portal 时 `data-genui-node` 仍在内容元素上。

### 波次 1c 与 2b 的验收（2026-12-18）

- 子代理：1c 是 1 个 Opus（69 次工具调用，上下文 26.2 万，25 分钟）；2b 是 1 个 Sonnet（86 次，23.6 万，11 分钟）。都没有派生。两个都越过了任务书里的上下文交卷线才交卷，但都交了完整的活。
- 1c 主代理复核：文档站类型检查、Biome、文档站 204 项测试、引擎 406 项、MCP 183 项；三个浏览器里跑子代理的五段脚本并比对输出。Firefox 与 Chromium 完全一致。WebKit 的差别都出在脚本自己：授予剪贴板权限的调用只有 Chromium 支持，脚本读写不了 WebKit 的系统剪贴板。用真实双击在 WebKit 里重测了原地编辑（子代理只用合成事件测过）：能打开、回车提交、Escape 取消。
- 1c 子代理报的“多选拖到嵌套容器最后一个子节点的下边缘，落到了根的末尾”：这是 `dropAt` 的边缘区规则（嵌套容器的边缘归外层），不是缺陷。
- 1c 的引擎改动一处：目录里，组件状态字段若是“日期或日期范围”，在设计里写成一个日期（`checkDocument` 对外来文档里的范围仍拒绝），属性面板因此只给一个日期输入框。
- 中文摘要的来源：`src/content/zh/docs/components/page.mdx` 的组件索引，每个组件一行。新增静态路由 `composer/summaries.json` 在构建时读它。索引里没有的组件仍显示英文说明。
- 2b 主代理复核（只从源码）：GenUI 243 项测试、类型检查、Biome；`catalog.generated.ts` 相对上一提交无差异；`notExposed` 为空。推导逻辑改了三处：按名字找规范时不分大小写（`SidebarSubMenu` 的控制器叫 `SidebarSubmenu`）、没有默认值的状态按访问器的返回类型定型（CommandPalette 的 `open`）、部件档案可以写明它装在哪个部件里。
- 2b 里文档说不了的：Toaster 只是一块区域，里面的通知来自页面的命令式调用；FileUpload 没有可绑定的值，事件里也不带文件名；Portal 的位置固定在页尾；InputOTP 的 `pattern` 是正则，没有 JSON 形式；BottomNav 没有控制器规范，当前页不是声明的状态；Sidebar 的头、尾、分组标题不是注册表里的部件。

### 波次 2c 的验收（2026-12-18）

- 子代理：1 个 Opus（118 次工具调用，上下文 26.3 万，23 分钟），没有派生。
- 引擎的目录名 67 → 123，元素族 44 → 68，JSX 导出 65 → 119。`plan.ts` 的手写结构形状仍是六个，没有新增。
- 触发器怎么合并到按钮是推导出来的：部件的子节点规则是“恰好一个”，且它收的组件自己的标签与部件的标签相同。React 和 Vue 写 `asChild`，Svelte 写 `{#snippet child({ props })}`，Elements 没有等价物，写成部件自己的 `<button data-part="trigger">`，里面是按钮的文字——所以 Elements 里触发器没有 Button 的外观。
- 生成器现在一次报出所有归不了位的属性。碰到两处，都靠扩展推导解决：Portal 有解剖表没有蓝图（导出表改从解剖表建）；CommandPalette 的 `open` 没有非受控初值（状态值写在它本来的名字上）。
- 编辑：被要求的部件（对话框内容里的标题）和“恰好一个”的那个子节点不能单独删掉或移走，`refuse` 给出原因；这类节点的起手式用一条 `graft` 放进去。
- `notInCatalog` 剩 22 项，理由来自数据：Chart、DataTable、Editor（注册表状态 ecosystem，只有 React）；18 个 AI 组件和 Form、CodeBlock 等（注册表状态 preview，GenUI 只映射 stable）；UsageMeter（GenUI 把它映射为 preview）。这些还没进 Composer。
- 主代理复核：引擎构建与 576 项测试、MCP 185 项、三处类型检查、Biome；三个浏览器里 23 个新组件 × 四个运行时，关闭和打开各一轮，全部渲染，结果三个浏览器一致。
- 运行时自身的问题（不在 Composer，已转主会话）：
  - Vue、Svelte：Menu 和 Tooltip 带 `defaultOpen` 时不画内容；Vue 的 Menu 同时用 `asChild` 和 `defaultOpen` 时抛 `ResizeObserver.observe` 的 TypeError。
  - Elements：触发器不能是一个 `wui-button`；Dialog、Drawer、Popover 关着时内容仍在 DOM 里（文字可被读到）。
- 待查、可能在我们自己的打印器里：Elements 的 CommandPalette 设 `open` 后什么都不画（打印器把 `open` 当原生属性放到了内层 `<dialog>` 上）；Breadcrumb 的分隔符部件打印出来是空的。
- GenUI 的一处：SidebarSubMenu 是根组件，放在 Sidebar 之外也通过校验，渲染时它的子项抛错。要有“只能在某组件里”的规则。
- 预览包（minified）：React 429603 → 525621，Vue 279574 → 372969，Svelte 326519 → 432271，Elements 270051 → 366924 字节。`describe_design` 不带名字的回答约 57 KB → 86 KB。

### 合并 a4886800 与进程规矩（2026-12-18）

- 合并主会话的 `a4886800`（Tooltip 翻转后的朝向、InputOTP 取 Field 的标签、Combobox 接入字段校验）无冲突。整仓构建后：GenUI 的“没收的属性”清单多一行 `InputOTP.field`，引擎目录无漂移；GenUI 243、引擎 576、MCP 185 项测试通过；API、打包清单、包边界、摇树、运行时示例检查通过。体积基线只动了 MCP 两行（42000 → 59700 字节，tarball 98400 → 116300）：MCP 服务器现在带着全部 123 个目录名的设计目录。
- 进程：本地时间 11:32 主代理清理卡死的浏览器脚本时，按可执行路径匹配 `ms-playwright` 结束了全部进程，误杀了主会话正在跑的 WebKit，造成它 12 条连续失败并重跑。此后只按 PID 或自己起的进程树结束进程，任务书里写明。

### 波次 2d 的验收（2026-12-18）

- 子代理：1 个 Opus，158 次工具调用，上下文 30.9 万，57 分钟——超出了 150 次和 17 万的线。慢的主因是它的浏览器脚本每轮有两处点击找不到按钮、各白等 30 秒；任务书以后要求“每个定位都带短超时”。
- GenUI 的 React 渲染器新增 `contained`（默认 false）：界面画的一切留在它自己的区域里。做法：区域带上 Core 的 `data-wui-overlay="fallback"`，浮层因此不调 `showModal` / `showPopover`、不进浏览器顶层、页面不变 inert；Portal 的内容进区域末尾的一个 `display: contents` 层；Dialog、Popover 不作模态。区域外的按下、按键、焦点、滚动不改写节点状态（否则工作台上的点击会把正在设计的浮层关掉）——这一条靠在 window 捕获阶段记下“这次事件来自宿主页面”实现，是因为 Menu、CommandPalette、SpeedDial 没有“区域外交互”的钩子，记为待还的技术债。不传 `contained` 时行为与之前相同。
- 目录里“只能放在某处”的规则：组件档案可写 `parent`，SidebarSubMenu 设为 `Sidebar.group`；校验器用原有的 `disallowed-child`，引擎的 `takes` / `canPlace` 和面板的上下文推荐跟着生效。默认目录数据无差异。
- 画布：`revealed()` 多一条通用规则——状态是布尔 `open` 的祖先（含节点自己）在画布渲染的那份文档里设为 true；选到别处就关上，真实文档不动；在属性面板里设 `open` 则一直开着。画板在 100% 缩放时也带 transform，固定定位的组件（BottomNav、SpeedDial、Toaster）因此收在画板里；`.wc-surface` 用 `overflow: clip`，粘性 AppBar 能吸住。
- 打印器：`markup.ts` 里 `NATIVE.dialog = ["open"]` 把根上的 `open` 写到了内层 `<dialog>`，已删（Elements 1035 项测试通过）。
- 主代理复核：GenUI 261、引擎 578、MCP 185、Elements 1035、文档站 207 项测试；三处类型检查；Biome。三个浏览器：六个浮层逐个走完“选中内容即打开且在画板内、不在顶层、页面不 inert、焦点不进设计、面板仍可用、放大到 150% 仍在画板内、移开即关、属性面板设 open 后保持打开”，结果一致、无页面报错。脚本标出的 Popover 选中框偏差和 Tooltip 改字失败，单独重测都不成立（选中框与节点框完全相同；F2 改字成功）。69 个面板条目：58 个直接画出，8 个空着时给占位（Accordion、TooltipProvider、Portal、AppBar、Label、Breadcrumb、Toaster、Text），SidebarSubMenu 只在 Sidebar.group 里可加，CommandPalette 选中时才可见；Firefox 与 Chromium 完全一致，WebKit 在我给的时限内跑完 67 个且一致。
- 留下的缺陷：用 `graft` 起手的组件（AspectRatio）加上后选中的仍是原来的节点，不是新节点；CommandPalette 关着时画布上没有占位。
- 组件自身、要主会话处理的：React 的 DialogContent / DrawerContent / TooltipContent / MenuContent / CommandPalette 声明了 `to` / `inline` 但没用上（没有顶层的环境里仍 portal 到 body）；Drawer、CommandPalette 固定是模态，打开时锁宿主页面滚动；Menu、CommandPalette、SpeedDial 没有区域外交互的钩子；Elements 的 CommandPalette 先设 `open` 再设 `items` 时什么都不画；Elements 的 Breadcrumb 分隔符部件由使用者写出时没有默认的 “/”。

## M3 设计文件、模板、本地文档与分享（2026-12-18）

### 设计文件格式

GenUI 文档里没有放名称和主题的地方：`data` 是节点绑定的值，严格校验拒绝其它字段。所以保存的设计是一层外壳，文档原样放在里面：

```json
{
  "format": "weiui-composer",
  "version": 1,
  "name": "登录",
  "theme": { "brand": "#0f766e" },
  "document": { "version": "…", "root": "root", "nodes": [] }
}
```

- `theme` 可省略；有则是 `@weiui/tokens` 的 `createTheme` 的输入（`brand` 必填，`neutral`、`radius`、`density`、`fonts.sans/mono/display` 可选）。引擎只查形状（`checkTheme`），颜色写法、取值范围和对比度由 `createTheme` 判定，工作台用主题页的 `evaluate` 显示。
- 读（`checkDesign` / `parseDesign`，都不抛错、不改输入）同时接受设计文件和裸 GenUI 文档；裸文档仍是 `<GenUI>` 渲染的东西、代理可以直接发的东西，读进来时用调用方给的名字。问题的路径带 `document.` 前缀，形状与其它问题相同。
- 版本：`DESIGN_VERSION = MIGRATIONS.length + 1`。比它新的文件拒绝，问题码 `unsupported-version`，`allowed` 是能读的版本；旧文件按 `MIGRATIONS` 的顺序逐步迁移（第 n 步把 n 版变成 n+1 版），现在表是空的，机制由测试注入两步来验证。读不出的输入不产生设计，调用方的当前设计不动。
- 写（`designJson`）：键的顺序固定，文档是规范化 JSON。修订号仍只按文档算（`revisionOf`），名称和主题不进修订号。
- MCP：文件读写与工作台同一形式。新文件写成设计文件（名字取文件名）；原来就是裸文档的文件写回仍是裸文档，以免打断直接渲染它的 `<GenUI>`；`read_design` 回答里多 `name`、`theme`；不读文件的端点里，传入什么形式就回什么形式。

### 起步模板

`templates.ts`：登录、设置两个。每个是一串 `insert` 命令（目录名、属性、中英文字），在空白设计上逐条经 `refuse` 和 `edit` 应用，目录不再允许时构建即失败；测试对两种语言逐个校验 `checkDocument` 并导出四端。`protocol.ts` 的 `templates(locale)` 列出、`startDesign({ template?, locale?, name? })` 新建；MCP 新增 `start_design`（有 `file` 时写新文件、不覆盖已有文件），`describe_design` 不带组件名时附模板清单。工具数 12 → 13。

没做的两个：数据表页要用 Table，而注册表、GenUI 目录和引擎目录里都还没有 Table（只有 React 的 DataTable）；对话页的 Message、PromptInput 等在并行的波次里进目录。两者进目录后各加一条模板数据。

### 工作台里的文档

- 存储在 `designs.ts`：每个设计一条记录（键 `weiui-composer:design:<id>`，值就是设计文件），上次打开的 id 在 `weiui-composer:open`。所有函数接收注入的 `Storage` 形对象，不碰 `window`；读写失败分“存储不可用”（无痕、策略关闭、取用即抛错）和“已满”两种，界面上写成“未保存：……”，内存里的设计不动。读不出的记录列在菜单里供下载原文，不打开、不删除。
- 页面首次渲染之后才读存储（服务端渲染和导入时都不读）。自动保存在最后一次提交后 500 ms 写入，切换、删除、离开页面前先把待写的那次写掉；选中、历史和视图不保存。
- 两个标签页：`storage` 事件里，打开的那条记录被另一页改了（按名称、主题和 `revisionOf` 比较，等于本页持有的或上次写入的则不算），就停下自动保存、弹框让人选：用另一页的（作为一步可撤销的载入）、保留这一份（写回），记录被删时可写回或关闭，读不出时另存为新设计。
- 删除先确认；删除后到离开页面前可以撤销，按原字节写回。
- 文件：菜单里下载 `<名称>.json`、导入；也可把文件拖到页面上。导入的设计作为新设计打开；被拒时列出引擎的问题（路径、原因、改法），当前设计不动。原来的 JSON 文本面板保留，它是“用一份文档替换当前设计并列出改动”的交接，与文件导入不重复。
- 分享链接在 `share.ts`：`#design=1.z.<base64url>`（`CompressionStream("deflate-raw")`）或 `#design=1.b.<base64url>`（不能压缩时），`1` 是编码版本；解压上限 4 MiB。整条链接超过 2000 个字符时提示可能被应用截断，并给出改发文件的按钮。打开链接得到一份未保存的副本，不覆盖任何已存设计，点“保存到我的设计”才存；解不开的链接只报告。

### 主题

主题面板用主题页 `theme-state.ts` 的字段、`evaluate` 和对比度数据，不另写校验。`createTheme` 接受的值即时生效，拒绝的值留在输入框里并显示原因，设计保留上一份主题。生效范围：画板（`previewCss` 的选择器是 `PREVIEW_ATTRIBUTE`，只加在画板根上，工作台外壳不受影响）、四端预览（样式注入预览页的根元素）、保存的文件、代码页里两个单独的条目“主题 CSS”（`exportCss`）和 `createTheme`（`createThemeCode`）。没有主题的设计不多导出任何东西。主题改动不进撤销历史。

### 波次 3（文档与资产）与 2e（GenUI 部分）的验收（2026-12-18）

- 文档与资产：1 个 Opus，125 次工具调用，上下文 27 万（超线）。主代理复核：引擎 619、MCP 194、文档站 273 项测试，三处类型检查，Biome；子代理多加的一条 lint 豁免由主代理去掉（两处相同的问题列表合成一个 `IssueList`）。三个浏览器各跑七个脚本加一个三轮的双标签页脚本，结果一致；Firefox / WebKit 在自动化下读不了剪贴板，脚本改为截取页面交给剪贴板的文字。禁用整个 `localStorage` 时页面崩溃来自站点页头（`ThemeToggle.tsx` 直接读存储），不在 Composer 里，已转主会话；Composer 自己的“写入即失败”和“存储已满”两种情况验证过。
- GenUI 其余组件：两个 Opus 接力（第一个 66 次调用就用掉 21 万上下文——整读了生成文件；第二个的任务书写明只用 Grep 和分段读，135 次调用、21.7 万）。主代理复核：19 个文件 299 项测试，类型检查，Biome，`catalog.generated.ts` 无差异，无新增豁免。结果：注册表里的组件全部映射，只剩 PromptTrigger 在 `notExposed`（注册表缺“单个触发定义”这一部件，已转主会话）。新机制：自带表单的组件（`Adapter.submits`、`AdapterProps.fire(event, values)`、`checkForm()`）；参数形式 `record`（值为字符串、数字、布尔或 null 的扁平记录，作为数组元素），DataTable 的 `data` / `columns` 和 Chart 的 `data` 用它；Chart 的 `kind` 由适配器选 React 的导出。新入口 `@weiui/genui/react/editor`、`/react/data-table`、`/react/chart`，各只引入自己的集成。
- 用户试用后的结论（M2.4）见 `ROADMAP.md`：下一波是二维布局与手感，演练场入口和端到端测试往后排。

### 波次 2e（引擎部分）与 2.4a 的验收（2026-12-18）

- 三个 Opus 同时跑，文件范围互不重叠：引擎收新组件（159 次调用，上下文 25.8 万）、GenUI 节点布局（120 次，23.2 万）、二维放置与动效（104 次，25.8 万）。任务书都写了“不整读生成文件、17 万交稿”，实际峰值仍在 23–26 万——这个线对 Opus 的整波任务偏紧，以后按 25 万估，任务切小一些。
- 主代理复核：GenUI 335、引擎 732、MCP 196、文档站 291 项测试，四处类型检查，全仓 Biome，豁免数不变（41），引擎目录漂移 0；整仓构建 15 个任务；API 基线多 `genui/layout` 一个入口，体积基线新增 `genui/layout` 并上调 MCP 两行（目录 123 → 151 个名字、模板、两条新命令），其余不动；摇树与四端样例检查通过。
- 引擎：目录 151 个名字，只剩 PromptTrigger 不收。新增两种属性去处（`{ in: "source" }`、`{ read: true }`）和 7 条手写结构规则（各对应 `ai.tsx` / `chart.tsx` 的一处适配器行为），手写规则现在 13 条。仅 React 的组件在其他运行时导出时给结构化拒绝（`not-in-runtime`，带节点、组件、`allowed: ["react"]`）。预览包改成 ES 模块分块，Editor / Chart / DataTable 用到才加载；四端预览包各大了约 15–17 万字节（React 526185 → 694014，Vue 373517 → 527924，Svelte 432823 → 602097，Elements 369535 → 542800）。临时补丁 `NATIVE_MORE = { form: ["name"] }` 等 Elements 的 `markup.ts` 补上后删。
- 二维放置与动效：Chromium、Firefox 结果逐行一致；WebKit 的两处差异查明是脚本问题（取样早于 WebKit 处理最后一次指针移动；目标行不在视口内），落点一致。WebKit（Windows 上的 Playwright 构建）60 个节点同时位移时帧间隔中位 30 ms，Chromium / Firefox 是 4 ms。
- 浏览器里查出、随即修掉的两处接线：设计里有仅 React 的组件时代码视图切到其他运行时整页报错（工作台直接调了会抛错的 `exportCode`）；画布画不出 UsageMeter、Editor、DataTable、Chart。
- 用量（`scripts/agent-usage.mjs`，截至这次提交 `fadefdfb`）：本会话共 20 个子代理（15 个 Opus、5 个 Sonnet），同时最多 3 个，没有派生；子代理上下文峰值的中位数 21.5 万、90 分位 26.9 万、最大 30.6 万（画布浮层那一波）。整波的 Opus 代理都在 20–27 万之间，所以任务书按 25 万估算、任务再切小的规则不变。
- 提交前的最后一轮：四个包的测试整体重跑（GenUI 335、引擎 732、MCP 196、文档站 294；文档站第一遍有 3 项在机器高负载下超时，单独重跑和整体重跑都通过），三个浏览器里对话模板的画布、四端预览、四端代码一致，仅 React 的三个组件在其他运行时显示拒绝说明。HTML 迁移的审阅子代理被用户中止，留下的两个探测测试文件已删除，没有报告。

### 波次 2.3 与 2.4b 之一的验收（2026-12-18）

- 子代理：2 个 Opus 并行，互不碰同一批文件。引擎布局 102 次调用、上下文 24.5 万、16 分钟；演练场 131 次、26.3 万、16 分钟，另被我的一条补充消息唤醒一次（25 次、到 28.3 万）。教训：给已交稿的代理发消息会把它唤醒，这期间我不能改同一处——这次我和它同时补了同一行文案，重复的那份由我撤掉。
- 主代理复核：整仓构建 15 项；公开接口、体积（154 项）、包内容（143 个子路径）、包边界、摇树（24 项）、目录漂移都通过；测试 GenUI 335、引擎 760、MCP 197、文档站 302；四个包类型检查 0 错；Biome 干净；豁免 27。
- 浏览器（三个都跑）：
  - 布局：一份带撑满、定宽靠右、半宽居中、跨两列、容器内绝对定位、无盒子组件外包的文档，画布与四个运行时预览里各元素的位置尺寸逐个一致（1 px 以内），四端代码都带对应的 `style`。
  - 演练场八项：地址参数打开、选择器换组件、仅 React 组件在其他运行时的拒绝说明、后退前进、四端代码不带外层容器、四端预览、不认识的名字、“在 Composer 中打开”、中文页、320 px 无横向滚动且属性面板在画布下方。
  - 后退前进最初不通过（见 ROADMAP M2.3），修后通过；子代理的单元测试用手动派发的事件，测不出这一点，留给端到端测试覆盖。
- 转给主会话的组件问题：Elements 的 `Button`、`CommandPalette`、`Form`、`Heading`、`Kbd`、`Label`、`Link`、`PromptInput`、`Text` 宿主里套着自己的元素，宿主是行内盒子，既不是那个盒子也不是 `display: contents`；导出时引擎给宿主写 `style="display: contents"` 把布局样式放到里面的元素上，应当由组件 CSS 自己解决。实测到的后果：Grid 里没有布局的 `<wui-button>`，按钮宽 54 px，其余三端 208 px。
- GenUI 待补（小）：`@weiui/genui/layout` 没有导出布局键表和长度上限，引擎说明文字里的 0–480、1–12 是写死的。
- 合并 `refactor/core-behavior` 的 `a146e45f`（浮层默认打开、Vue asChild 与水合、Menu 初始焦点、Elements 关闭态；注册表新增 Menu 的 `group` 与 Sidebar 的 `header` / `content` / `footer` / `groupLabel`）：无冲突；引擎目录重新生成，只有结构数据变了三行（Sidebar 的 `group-label` 改名 `groupLabel` 并归到 `group` 下），GenUI 目录没有漂移；整仓构建、接口 / 体积 / 包内容 / 边界 / 摇树 / 生成物 / 夹具检查、四个包的测试（335 / 760 / 197 / 302）与类型检查全部通过。新部件还没映射进 GenUI 目录，记在遗留清单。

### 波次 2.4b 之二的验收（2026-12-19）

- 子代理：2 个 Opus 并行（属性面板布局区与布局条 53 次调用、18.4 万；画布拖柄 71 次、22.2 万），会话进程中途重启把它们打断过一次，当时还没写文件，合并主会话的提交后用消息恢复；另 1 个 Opus 修实测缺陷（72 次、18.0 万）。共用文件（两份文案、`composer.css`）按“各写各的键和段、不整体格式化”的规则并行，没有撞车。
- 两个代理之间差一行接线（画布没拿到 `commit`），由我补上；操作提示里补了拖柄和自由摆放的说明。
- 第一轮浏览器实测，拖柄一侧不通过（单元测试全过）：可点区域实际 24×44 且互相重叠、盖住整个节点（站点给按钮的 44 px 最小高度），拖边实际拖的是角、按住本体变成改高度；没动的方向被写成“撑满”，按钮塌成 20 px；拖过头写出 1540 px 而不是撑满；自由摆放节点改尺寸能超出父容器。修法：拖柄位置由纯函数算并有“不重叠、本体不被盖住”的测试；只写拖动过的方向；只有父容器在该方向给得出确定空间时才提供撑满；限制在父容器内。教训：jsdom 不排版，凡是靠几何的交互，单元测试通过不能说明什么，任务书里要求把几何做成纯函数，并且必须真实浏览器过一遍。
- 第二轮（三个浏览器一致）：八个拖柄 24×24、节点中心命中的是画布而不是拖柄；右边拖 −200 px 得 `width: 110` 且高度不动，一步撤销；拖过头得“撑满”；Alt 得 `69%`；Esc 不改；下边 +40 px 得 `height: 21`；键盘 ←← / End / Home，焦点留在拖柄上；50% 缩放下屏幕 40 px 换算成 20 个单位；自由摆放节点拖本体只改 `inset`、顺序不变，Ctrl+方向键微调，拖远了停在父容器边上，对齐兄弟节点的边和父容器中线时出现两条参考线并吸附；属性面板切“自由摆放”位置不变（含缩小两级、带内边距的容器、Card 内），只固定父容器给的那个方向；行 / 列 / 网格互转一步撤销；对齐板、宽高字段、引擎拒绝的说明；320 px 不溢出。回归：二维拖放脚本输出与之前一致，演练场正常。
- 测试工具的差异（不是缺陷）：Playwright 的 Firefox 把移出视口的指针坐标报成 (0, −85) 且按键为 0，拖动留在视口内时结果一致。
- 没验证：RTL——画布方向取页面方向，文档语言不影响它，产品里目前走不到，只有单元测试。
- 遗留（已写进 ROADMAP）：引擎缺“原地更换组件、保留 id”；选中框右上的移动柄与右上角柄的可点区域有约 8×18 px 重叠（角柄在上）；令牌倍数旁显示的像素按 4 px 写死，主题改了间距时会不一致；拖动中途收到按键已松开的指针事件时没有结束拖动。

## M4 闭环的方案（2026-12-19 只读调研的结论，1 个 Opus，33 次调用、10.3 万）

**诊断接入画布和代理**

- 现状：Core 的 `configureDiagnostics` 只有 `silence`，没有接收诊断的回调；`warnOnce` 只往控制台写字符串、按文本去重、生产构建不发，消息里没有元素。React 在 ref 挂上时查一次、同一元素不重查，生产里这些钩子是空操作。所以接控制台或加回调都不够：线上画布收不到诊断，补上标签后旧诊断不消失，两个节点犯同一个错分不清是谁。
- 方案：请 Core 提供按需调用的 `inspect(root)`（判定与报出拆开，只有一套判定；部件到检查的对照从蓝图的 `partChecks` 生成），已于 2026-12-19 向主会话提出。画布每次重新测量时调用，用 `element.closest("[data-genui-node]")` 归到节点，整理成 `{ code, nodeId, component, message, docs }`，外包 `{ revision, diagnostics }`；显示在图层标记和问题面板里。诊断不进设计文件（信封拒收未知字段）。
- 代理一侧：MCP 不加 DOM 依赖。由运行中的工作台算好，连同修订号经下面的交接通道给代理；修订号对不上时明确回答“这个版本还没检查过”。
- 没核实：`contained` 模式下浮层内容是否仍在触发它的节点元素之内（不在的话 `closest` 归不上）。

**拖放的端到端测试驱动**

- 辅助文件 `apps/docs/e2e/support/composer-scene.ts`：从分享链接打开一份已知设计；按节点 id 量盒子（同一节点的元素取并集）；给出节点内相对位置换算成坐标；拖动（先过 4 px 阈值、分步、留在视口内——Playwright 的 Firefox 在视口外会报错坐标）；读回文档。断言写结构期望。
- 旧的 7 个 `composer*.spec.ts` 用的类名和断言的组件都已不存在：删 `composer.spec.ts`，其余按新工作台改写。`composerSpecs` 的正则只匹配 e2e 根目录下的 `composer-*.spec.ts`，新 spec 要放在那里才会在 Firefox / WebKit 上跑。
- 顺带：引擎的 `dropAt` 全仓库没人调用（工作台用的是 `model.ts` 的 `placeDrop` / `dropCommands`），删掉或说明保留的理由；`chrome.css` 里旧工作台的类名清掉。

**MCP 与运行中的工作台之间的交接**

- 现状：`weiui-mcp` 走 stdio，只有它能读写设计文件；公开的 HTTP 端点是无状态只读的。工作台已有分享链接的编解码、`hashchange` / `storage` 监听和“别处改了这份设计”的提示流程。
- 三种方式的比较：(a) 分享链接——实现量小、三个浏览器都行、设计放在 `#` 之后不发给服务器，但每次要点链接；(b) 文件系统（File System Access）——只有 Chromium，只碰用户亲手选的文件夹，近实时（轮询）；(c) 本机桥——最实时，但公开网页能找到本机端口，要配对码、Origin / Host 校验防 DNS 重绑定，Chrome 的本地网络访问提示和 Safari 的混合内容拦截都不确定。
- 决定：**先做 (a)，再做 (b)，不做 (c)**——公开的文档站不应去连用户本机的端口。(a)：分享链接的编解码挪进引擎（Node 自带 `CompressionStream`，不装依赖），MCP 加 `open_in_composer → { url }`（基础地址可配置），读写设计的工具接受链接；工作台加“复制给代理”。(b)：用户选一个文件夹，工作台在其中读写设计文件并把诊断写在旁边，文件变化时走已有的提示流程；MCP 写文件改成先写临时文件再改名。原生的选择窗口 Playwright 驱动不了，端到端测试里替换掉选择器，另需人工验一遍。
- 顺序：端到端驱动和 (a) 现在就能做；画布诊断和 (b) 等 Core 的 `inspect`。

### 收尾波次的验收（2026-12-19）

- 子代理：2 个 Opus 并行（引擎换组件与工作台收尾 79 次调用、20.5 万；GenUI 新部件与组件表 128 次、23.2 万），另 1 个只读调研。两个代理之间差两处接线由我补：`Menu.group` 列入无盒子部件表；引擎生成新节点时用目录条目上的示例数据（`document.ts` 的 `makeNode`，这一处还没有单元测试，交给下一个动引擎的代理补）。
- 基线（有意的变化）：`@wx-dev/ui/genui/layout` 新增 `LAYOUT_KEYS`、`LAYOUT_MAX_UNITS`、`LAYOUT_MAX_SPAN`、`LAYOUT_MAX_LAYER`；`@wx-dev/ui-mcp` 体积上限 71800 → 75900。其余行未动。
- 复核：整仓构建 15 项；接口、体积、包内容、边界、摇树、夹具、目录漂移通过；测试 GenUI 342、引擎 775、MCP 198、CLI 55、文档站 399；五个包类型检查 0 错；Biome 干净；豁免 27。
- 浏览器（三个一致）：行 → 网格后节点 id 与子节点、内边距不变，撤销一步回到原样；根节点可转；新加的 Chart 画出图形、DataTable 有两行数据；Sidebar 起步内容含 header / content〔group〔groupLabel、item〕〕/ footer，Menu 含 group，四端预览文字一致、四端代码都不拒绝（Elements 用 `data-part` 写法）；UsageMeter 去掉画布补丁后仍能画；拖柄与布局条回归正常；像素提示显示实测的单位大小。
- 没在浏览器里验：指针捕获丢失、窗口外松手后移回（单元测试覆盖）。
- 遗留：Menu 的起步内容末尾有一个空的 `Menu.group`（它画不出东西，属于起步内容的规则问题）；`NATIVE_MORE` 仍在（Elements 的 `markup.ts` 还没有 `form: ["name"]`）；引擎给人看的拒绝说明只有英文。

### 交接与端到端第一批的验收（2026-12-19）

- 子代理：2 个 Opus 并行。分享链接交接与引擎小收尾 109 次调用、19.5 万；端到端驱动与画布操作 spec 117 次、19.6 万（它自己在本机 38202 起开发服务器并按 PID 结束，交稿后我核对端口已空）。两者都没超线。
- 交接：见 `ROADMAP.md` 的 M4 第一件。上限：链接 2 MiB 字符、解压后 4 MiB（防解压炸弹，流式计数，超了就停）。`bytes` 是链接的字符数。“复制给代理”的说明跟随界面语言。工作台把新的 `too-large` 仍报成“链接损坏”，与以前一致。
- 引擎小收尾：`makeNode` 用目录条目的 `example` 有了测试，类型断言换成类型守卫；Menu 起步内容的空 `Menu.group` 来自 `editor.ts` 的 `starter()`“每个部件放一个”，现在的规则是“只用来重新编组、其内容本来另有位置的部件，起步时不放”，全部容器部件里只有 `Menu.group` 受影响。GenUI 没动。
- 我补的一处：`apps/docs/.../__tests__/share.test.ts` 里流的类型参数（`ReadableStream<BufferSource>`），否则文档站类型检查报 1 个错。
- 基线（有意的变化）：`@wx-dev/ui-mcp (tarball)` 上限 128400 → 136800（新工具与链接编解码）；其余行未动。公开接口快照无变化。
- 复核：整仓构建 15 项；接口、体积、包内容（143 个子路径）、边界、摇树通过；测试 GenUI 342、引擎 794、MCP 209、CLI 55、文档站 404；引擎、MCP、CLI、文档站类型检查 0 错；Biome 干净；引擎目录无漂移；豁免 27。
- 浏览器（三个一致）：用引擎编码的链接打开，画布里是那三个节点、文档条提示“未保存：从链接打开”；设计菜单里有“复制给代理”，复制出的文字含名字、修订号、读入方法和链接；把这段文字交回引擎解码，名字、节点和 `layout` 原样。四个新的端到端文件三个项目共 90 条通过（1.8 分钟），是我自己重跑的结果。
- 端到端里按“设计如此”断言的两处，记在这里以免以后当缺陷：拖到不接收的容器（如 ButtonGroup）上时状态栏说明原因，松手后落进外层接收它的容器；切到“自由摆放”时 inset 取整到一个间距单位，位置最多偏 2 px。
- 测试辅助的三个要点：文档一变画布有归位动画，量盒子前先等 `.wc-surface` 上有限时长的动画结束；默认 1280×720 放不下画布，spec 用 1600×1200；读回文档走 JSON 视图，会让焦点落到 Design 按钮上，键盘测试中途改从图层树读结构。
- 发现、未修：`protocol.ts` 的 `isValue` 不认行数组，所以代理不能用 `edit_design` 的 `prop` 命令设置 Chart 的 `data`、DataTable 的 `columns` / `data`（工作台的属性面板同理）。排进下一个动引擎的任务。
- 遗留不变：`NATIVE_MORE`、拒绝说明只有英文、`dropAt` 没人调用、`chrome.css` 的旧类名。

### 行数据、中文拒绝说明、导出代码检查、端到端第二批的验收（2026-12-19）

- 子代理：端到端第二批（Opus，114 次调用、21.5 万）、引擎行数据与拒绝说明（Opus，106 次、21.1 万）、构建检查扩展与旧样式清理（Sonnet，25 次、8.1 万）、`vue-tsc` / `svelte-check` 接入（Opus，32 次、9.4 万）。另有一个“导出时给必填回调写占位”的 Opus（110 次、19.3 万）做到一半被取消：主会话决定把 `PromptInput.onSubmit` 改成可选，它撤回了全部改动，留下的事实是“导出能写出的 167 个组件里必填的函数属性只有这一个，来源是 Core 蓝图的 `asProp({ required: true })`；Elements 的 `wui-prompt-input` 没设置 `onSubmit` 前什么都不构建”（后半句未在浏览器里复核，已转主会话）。教训：对别的会话提了“二选一”的问题，就等到答复再派工。
- 行数据：值的判定只有 `document.ts` 的 `isValue` 一处；行数上限取目录里该字段的 `maxItems`（Chart.data 500、DataTable.data 1000、columns 50），另有 `ROW_LIMITS`（每行 50 个键、键名 64 字符、整份 65,536 字符，拒绝 `__proto__` / `constructor` / `prototype`）；属性面板里是 JSON 文本框（失焦、“应用”、Ctrl+Enter）。
- 拒绝说明：引擎 `explain(issue, language)` 按 `code` 出中文（38 种，类型要求每种都有）；MCP 不调用它，产物里没有中文。代价：英文说明里的具体数字不进中文。JSON 语法错误的 `code` 改为 `invalid-json`。
- 删除：引擎的 `dropAt`；`chrome.css` 里旧工作台的 53 条规则（285 行），逐个类名确认无引用。豁免 27 → 25。
- 依赖：根 `devDependencies` 加 `vue-tsc` 3.3.14、`svelte-check` 4.7.9（精确版本）。安装时仓库的 `minimumReleaseAge` 因已在用的 Biome 2.6.11（发布 6 天）而拒绝整个解析；用户同意后只为那一次安装临时排除 `@biomejs/*`，装完恢复，`pnpm-workspace.yaml` 无改动；锁文件只新增这两个包及其 14 个依赖。
- 基线（有意的变化）：`@wx-dev/ui-mcp` 入口上限 75900 → 79900（行数据的校验）；其余行未动。公开接口快照无变化。
- 复核：整仓构建 15 项；接口、体积、包内容、边界、摇树通过；测试 GenUI 342、引擎 828、MCP 210、CLI 55、文档站 409；四处类型检查 0 错；Biome 干净；引擎目录无漂移。`check:fixtures` 失败，问题行正是路线图 M5 里写的两类（共 9 行），没有别的。
- 浏览器（三个一致，我自己跑）：中文界面里选中 DataTable，属性面板有 data、columns 两个 JSON 字段；写入两行合法数据后文档和画布都是那两行；坏 JSON 显示“这不是合法的 JSON”且文档不变；嵌套对象显示引擎的中文说明；JSON 视图里写不存在的组件，拒绝说明是中文并带路径。端到端：第二批三个文件三个项目 72 条通过、6 条跳过（2 条 `fixme` × 3）；第一批四个文件 90 条里 WebKit 有 2 条超时，单独重复三遍时 6 次里再现 1 次，量得 WebKit 上这类测试 19–28 秒（Chromium 6–7.5 秒），是时限问题不是回归。
- 进程：2026-12-18 08:40 在本工作树里启动的一条 `playwright test` → `pnpm start` → `next start`（端口 38197）的进程链卡住后一直留着，经用户转达后逐个核对命令行和启动时间、按 PID 结束。此后每次 Playwright 运行结束都核对并清理自己留下的进程；主会话的 Playwright 防护同步过来后一律经它跑。
- 遗留不变：`NATIVE_MORE`、Elements 九个宿主的 `display: contents` 补丁（主会话已确认是缺陷，排在它这一批之后）。上文“遗留”里的 `dropAt`、`chrome.css` 旧类名、拒绝说明只有英文三项已了结。

### 画布与预览两处不一致的修复（2026-12-19）

- 子代理：1 个 Opus，124 次调用、18.6 万；自己起停开发服务器（38202），交稿后我核对端口已空、无残留进程。
- 空容器的判定：`model.ts` 新增 `holdsContent`（有子节点，或目录允许放文字且文字非空）；`emptyTargets` 只把“能放子节点且什么都没有”的节点当空容器。引擎没改。
- 预览字体：站点的 Inter 由 `next/font` 托管在同源的 `/_next/static/media`，预览页的 CSP 原是 `default-src 'none'`、加载不了任何字体。`RuntimePreview.tsx` 在 `iframe` 载入时写入站点的 `@font-face` 规则和三个字体令牌（放在 `wui-tokens` 层，设计主题自带的字体仍优先）；预览页的 CSP 加 `font-src 'self'`。预览页产物不进仓库，没有针对它的体积检查。
- 测试辅助：`frame()` 滚动后当场检查、`open()` 等页面完成水合、量尺寸前等字体加载完；WebKit 统一三倍时限，原来按条放宽的七处并进这一处。
- 复核（我自己跑）：文档站测试 411 条、类型检查 0 错、Biome 干净；七个端到端文件三个项目 168 条通过，0 跳过。上一节提交时 `docs/design/composer.md` 末尾多了一个空行、Biome 报格式错，这次一并改掉——那次提交前我只看了输出的最后一行，没看到报错，之后检查 Biome 一律看 `Found` / `Checked` 两行。

### 端到端最后一批与它查出的缺陷（2026-12-19）

- 子代理：axe、纯键盘搭模板、行数据与中文拒绝的防线（Opus，110 次调用、20.8 万）；修代码块与行数据拒绝说明（Opus，102 次、18.8 万，之后为一条不稳的扫描又被唤起 9 次）。
- 行数据的拒绝现在指到位置：`[{"name":{"first":"Grace"}}]` 得到 `{ code: "invalid-prop", path: "nodes.t.props.data.0.name", message: 'Row 1: "name" holds an object: a record is flat.', found: "object" }`，中文“节点 "t" 的属性 data 第 1 行的 name 放了对象……”。这一类的 `code` 由 `invalid-command` 改为已有的 `invalid-prop`（与目录检查一致）；`Issue` 多一个可选字段 `found`。`insert` / `replace` / `graft` 的 `props` 形状不对时仍是笼统的说明。
- 代码视图：`pre` 改为只读 `textarea.wc-code`（Biome 不允许给非交互元素加 `tabIndex`，而我们不加豁免），名字“这份设计的 {runtime} 代码”。
- axe 扫描前把页面滚回顶部并断言到位：工作台滚到视口顶端时文档栏会滑到站点固定页头下面，axe 报按钮被遮住（`target-size`），那是滚动位置造成的。真实使用里这是正常现象；但站点根元素没有 `scroll-padding-block-start`，Tab 到压在页头下的控件时浏览器不会把它滚出来（WCAG 2.4.11），这该由站点的样式补，已转主会话。
- 复核（我自己跑）：整仓构建 15 项；接口、体积、包内容、边界、摇树通过，基线无变化；引擎 829、MCP 210、文档站 411；三处类型检查 0 错；Biome `Checked 3108 files`、无 `Found`。端到端十个文件三个项目 300 条：第一组六个文件 210 条里 209 条通过。
- **那 1 条失败的原因（实测）**：WebKit，“选中节点后立刻点预览”，点击后模式没变。逐帧记录按钮位置：选中叶子节点时布局条从 279 px 变为 135 px，它在画布上方，页面高度随之缩短，滚动位置被钳回（413 → 244），顶栏和画布整体下移 169 px。Playwright 算好坐标后页面移动，点击落空。之前两次“点模式按钮没反应”是同一件事；“自动保存文字把文档栏挤换行”的猜测实测不成立（载入全程顶栏位置不变）。这是产品缺陷：选中不同节点时画布会跳。下一波修。

### 闸门的节奏（用户 2026-12-19 定，经主会话转达）

- 每次提交前只跑改动能影响到的部分：`pnpm lint`、`pnpm check:exemptions`、改过的包的类型检查与测试、读到这次改动的那几项检查（动了蓝图 / 生成器 / 控制器 → `check:generated`、`check:spec`；动了导出或依赖 → `check:api`、`check:size`、`check:treeshake`；动了运行时 → `check:parity`、`check:ssr`、`check:fixtures`）、受影响的浏览器测试。目标是几分钟到十来分钟。
- 完整的 `pnpm verify` 和浏览器全量只跑一次：里程碑收尾、推送到 `main` 之前。不在每次提交前跑，也不让子代理跑。“每批提交前都跑完整 verify 和浏览器全量”出自更早一份交接说明，作废。
- 每次的报告里写明跑了哪些、没跑哪些。
- 对这个分支的含义：Composer 的改动落在 `apps/docs`、`packages/composer-engine`、`packages/genui`、`packages/mcp`、`packages/cli`，日常跑这几个包的测试与类型检查、Biome、豁免计数，动了引擎或 MCP 的导出时加接口、体积、包内容、摇树，动了导出器时加 `check:fixtures`；端到端只跑改动涉及的 `composer-*.spec.ts`（改了测试辅助或工作台的公共部分才跑十个文件）。之前我每一批都跑整仓构建、五个包的全部测试和三个浏览器的全部端到端，今后按受影响的范围收窄。“主会话的几项都到手后跑一次整仓 `verify` 交付”属于合并交付，保留。
- 仓库的 `CLAUDE.md`（Required checks 开头的 “When to run what” 段与 Testing 一节）和 `AGENTS.md` 已写入同样的规矩，文字取自主会话那边的段落；合并时这两份文件以主会话的为准。

### 选中节点时画布不跳（2026-12-19）

- 子代理：Opus，134 次调用、24.1 万。
- 布局条：恒定高 101 px，一行，不折行，放不下时条内横向滚动（底部留 16 px 给滚动条）。条首一格写当前对象（组件名和 id，或“已选 N 个”）。容器：行 / 列 / 网格、目录里的属性、“子项对齐”按钮、包裹；叶子：宽、高各一组“包裹内容 / 填满”、包裹。对齐按钮画 3×3 小点阵并写出当前对齐，点开是仓库的 `Popover`：九宫格、拉伸 / 两端分布 / 清除、内边距；Esc 关闭、焦点回到按钮。条上字段被拒时说明浮在条下方，不撑高条。
- 画布上方被动变高的几处一并定住：`.wc-panel` 加 `position: relative`（面板里视觉隐藏的标签是绝对定位的，原来把页面撑长，页面高度因此随属性面板内容变）；多选计数从操作栏移到布局条；保存状态固定槽位；状态行预留两行；缩放百分比定宽；文件被拒的说明改为固定在视口右下的浮层（先试过放在设计条下方，会盖住模式按钮）。主题面板、JSON / 代码视图、载入后出现的改动列表是用户明确操作的结果，不算。
- 取舍，待用户看：条底那 16 px 不滚动时是空白；1280 宽选中容器时包裹按钮要横向滚才看得到；内边距的当前值打开浮层前看不到；两种拒绝说明会盖着内容直到下一次成功写入、换选择或关闭。
- 没动的：1024 宽时页面有横向溢出，来自站点顶栏的 `wui-app-bar__actions`（`chrome.css`，站点的事）。
- 复核（我自己跑，按受影响的范围）：Biome `Checked 3108 files`、无 `Found`；豁免 25；文档站类型检查 0 错（开发服务器刚启动时跑会报一条 `.next/types` 文件找不到，是它在重写目录，稍后重跑为 0）；文档站测试 414。端到端只跑受影响的四个文件（布局、无障碍、文档、纯键盘搭建）× 三个浏览器：225 条里 224 条通过。我用自己的量测脚本在 WebKit 和 Chromium 里重量：选中节点前后布局条高度 101、顶栏位置、`scrollY` 都不变（修之前是 279 → 135、413 → 244）。没跑：整仓构建与基线（没动任何包的导出）、其余六个端到端文件、其他包的测试。
- **那 1 条失败**（WebKit，“对齐板给一行的子项对齐”，单独重复 12 遍全过）：浮层打开后被关掉。我用带事件记录的脚本在 6 个 WebKit 并行下复现到（48 轮里 4 轮）：失败的每一轮里，点图层选中节点后页面自己平滑下滚约 155 px，按下对齐按钮前后页面又滚回 0，`Popover` 在它之外的滚动发生时按设计关闭；没失败的轮次里页面一次都不滚。选中后的程序滚动只有一处：`Canvas.tsx` 用 `scrollIntoView({ block: "nearest" })` 把选中的节点滚入视野，它会连页面一起滚（站点根元素还设了平滑滚动，滚动要持续一百多毫秒）。第二次滚回 0 的发起者没有确定；已排除：`Popover` 的聚焦（带 `preventScroll`）、WebKit 按下按钮时焦点落到 `.wc-editor`（空闲时页面先滚 200 px 再点四个按钮，页面都不动）。加上调用栈记录后 118 轮没有再复现，所以没抓到失败现场的调用栈。结论：选中不应让页面滚动，画布只该滚它自己的滚动区；这是原有行为，不是这一批引入的，下一步修。

### 合并主会话的 Playwright 防护与 Stack / Grid（2026-12-19）

- 合入 `refactor/core-behavior` 的 `e1a9ca3b`（Playwright 防护脚本、全量闸）与 `3377fa9e`（Stack / Grid 按 flexbox / grid 补全、StackItem / GridItem、浮层三处）。5 处冲突：`CLAUDE.md`、`AGENTS.md` 取主会话的；`packages/genui/src/catalog/profiles.ts` 的 `notExposed` 保留本分支的列表（只剩 PromptTrigger）并加上 StackItem、GridItem；体积基线除本分支本来就改过的 8 行按合并后的实测重写外，其余取主会话的；`apps/docs/src/app/(en)/playground/page.tsx` 取本分支的（演练场是进入组合器的薄页面）——我先把它当成“已删除”处理错了，文档站的类型检查和四条测试立刻指出，已恢复。
- 今后所有 Playwright 运行经 `scripts/playwright-guard.mjs`：`cd apps/docs && node ../../scripts/playwright-guard.mjs e2e/<文件> --project=<项目>`，不再直接 `playwright test`。代理环境里 `pnpm verify` 和不带范围的 `pnpm test:browser` 被 `scripts/full-run-gate.mjs` 以退出码 3 拒绝；放行变量只在用户于对话里明确要求时用。
- 合并后跑了的：整仓构建 15 项；接口、包内容（145 个带类型的子路径）、边界、生成物（89 个组件）、规范、体积（156 项，按上面的办法重写后通过）、摇树（24 项）；Biome `Checked 3142 files`、无 `Found`；豁免 25；GenUI、引擎、MCP、CLI、文档站的类型检查 0 错；引擎 829、MCP 210、CLI 55 条测试通过；`check:fixtures` 仍是那 9 行已知失败（Menu 的 group、`onSubmit`），没有新增。没跑：四个组件包和 Core 自己的测试、`check:parity`、`check:ssr`、浏览器测试（这些是主会话那边提交前验过的内容，本分支没改它们）。
- **合并后还红着的 5 条测试，都是 Stack / Grid 的属性变了、组合器还没跟上**（下一步修，不是合并弄坏的）：GenUI `exposure.test.ts` 2 条（默认目录给模型的描述“与以前逐字节相同”——Stack 的 `direction` 现在四个值、`wrap` 是枚举、多了 `rowGap` / `columnGap` / 对齐等属性）；文档站 `layout-model.test.ts` 1 条、`layout-ui.test.tsx` 2 条（布局条按“布尔的 Wrap”找控件，并且还没有给新属性类型配控件）。

### 容器怎样排子项只由组件属性说：包这一层（2026-12-19）

- 子代理：Opus，两次共 111 次调用、19.5 万。
- 决定：一件事只有一种说法，组件有属性的用属性。节点布局删去 `alignItems` 和 `justify`（流式容器只有 Stack 和 Grid，这两个字段与它们的新属性完全重复）；保留节点自己的盒子（宽高、最小最大、`align`、`span`、`position` / `inset` / `layer`）和容器的 `padding`。不做兼容垫片也不静默迁移（没发布过）：文档里再出现这两个键时拒绝，说明指向新位置，例如 `justify is not a layout key: how a Stack shares the space along its axis among its children is its prop justifyContent.`，提示 `Write it as props.justifyContent ("between" is "space-between" there …)`；`justify` 在 Grid 上对应 `justifyItems`。去向只有一张表 `MOVED_TO_PROPS`，有测试对着目录核对。
- 默认目录（给模型的）包含 Stack / Grid 的完整属性，但收窄到每件事一种写法：三个间距同一档 `0|1|2|3|4|5|6|8`；Stack `justifyContent` `start|center|end|space-between|space-around|space-evenly`、`alignItems` `start|center|end|stretch|baseline`；Grid `rows` 与 `columns` 同为 1–12 的整数。组件声明里的 `flex-start`、`normal`、`self-start`、`first baseline` 等同义或对生成界面无用的值不进目录，写了会被 `invalid-prop` 拒绝并列出允许的值。默认目录的描述因此有意变化，`exposure.test.ts` 的期望随之更新。
- 流向：`row` / `row-reverse` 是行，其余是列；`wrap` 不是 `nowrap` 才算换行。`replace` 命令换组件时，旧属性只在新组件也接受该取值时保留。
- 导出：对齐直接写成组件属性，四端各有逐字断言（React / Svelte `justifyContent="space-between"`，Vue 同名属性，Elements `justify-content="space-between"`）。`check:fixtures` 的布局设计加了一个覆盖 `row-reverse`、`wrap`、`rowGap`、`justifyContent`、`alignItems` 的 Stack。
- 复核（我自己跑）：GenUI 345、引擎 834、MCP 210、CLI 55 条测试通过；四个包类型检查 0 错；Biome `Checked 3143 files`、无 `Found`；豁免 25；接口基线只变 `genui/layout` 一处（去 `LayoutJustify`，加 `MOVED_TO_PROPS` 等四个）；体积只改 `genui/layout` 一行（6100 → 6700）；包内容、摇树通过；`check:fixtures` 仍是那 9 行。没跑：浏览器测试、组件包与 Core 的测试（没改它们）。
- **验证时踩到的坑**：文档站此刻编译不过（它还在用被删的字段，见下一条），整仓 `turbo run build` 因此中断，发布包 `packages/ui` 没有重新组装——接口、体积、`check:fixtures` 读的都是装好的发布包，第一遍读到的是旧产物，接口检查“通过”是假的。单独 `pnpm --filter @wx-dev/ui build` 之后重跑才是上面的结果。以后整仓构建有任何一项失败时，读发布包的检查一律重建发布包后再跑。
- **此刻仍红**：文档站 26 处类型错误和 3 条测试（工作台的布局条、布局字段、缩放模型还在读写被删的两个字段），归下一步“工作台界面与端到端”。

### 工作台跟上 Stack / Grid 的新属性；选中时整页不滚（2026-12-19）

- 子代理：Opus，118 次调用、24.2 万。
- 布局条（仍是恒高一行）：排列、`gap`、Grid 的 `columns`、换行开关、“子项对齐”按钮、包裹；条上放哪些只列键名（`BAR_KEYS`），取值来自属性类型。浮层：九宫格，以及从这两个属性在目录里的取值中挑出来的“两端 / 环绕 / 均分 / 拉伸 / 基线”（Grid 因此没有“分布”）、清除、内边距。属性面板：每个属性一个由类型派生的控件，另加“反向”开关。控件发的是 `{ type: "prop" }` 命令，与智能体写的文档同一种说法。
- 九宫格的映射：行（含反向）列 → `justifyContent`、行 → `alignItems`；列（含反向）列 → `alignItems`、行 → `justifyContent`；Grid 列 → `justifyItems`、行 → `alignItems`。**反向时不对调**——我的任务书写的是要对调，错了：站点 CSS 用的是 `start` / `end`（不是 `flex-start` / `flex-end`），它们始终是书写方向的起止边，`-reverse` 和 `wrap-reverse` 不改变它；子代理在三个浏览器里实测后没有照做，是对的。行 / 列 / 网格互转时按格子的视觉位置换写到新属性上，子项看上去不动。
- 反向 / 换行下的拖放原来是错的：落点把文档顺序当成视觉顺序。改为从计算样式量出是否反向，按画出来的顺序找相邻子项再换算成文档位置。单元测试覆盖反向行（含 RTL）、反向列、`wrap-reverse`；端到端核对 `row-reverse` 的中间、视觉最前、视觉最后和 `column-reverse`：指示线位置 = 落下后画出的位置 = 读回的文档顺序。
- 选中后只滚 `.wc-board`。那条偶发失败的全过程（子代理在端到端里插桩抓到调用栈）：Playwright 点击前把目标“滚入视野”，页面动 1 px，前后没有任何脚本调用；`Popover` 因外部滚动按设计关闭；关闭时 `returnFocus`（`packages/core/src/overlay.ts`）调 `focus()` 不带 `preventScroll`，WebKit 把页面从 286 平滑滚回 0。前两步之前我没查到，第三步是 Core 的缺陷，已报主会话，本分支没有改包。测试里浮层内的点击改为在控件画出的位置直接按鼠标（`press()`，原因写在注释里）：这是人按下去的方式，绕开的是工具自己的滚动，我接受。
- 复核（我自己跑，按受影响的范围）：Biome `Checked 3147 files`、无 `Found`；豁免 25；文档站类型检查 0 错；整仓构建 15 项成功；经 `playwright-guard` 在三个浏览器上跑布局、拖动、无障碍、纯键盘搭建四个文件，225 条全过（4.7 分钟）。没跑：其余六个端到端文件（子代理在 Chromium 上跑过）、包的测试（这一步没改包）。
- 文档站单元测试 432 条：我跑了两遍整套，第一遍 4 条失败、第二遍 1 条超时，失败的单独重跑都过。超时的是 `changes-panel.test.tsx` 的“names a node whose layout changed”：它挂载整个工作台，单独跑 1.6 秒，机器负载 76% 时超过 5 秒上限。不是这一步改的，但离上限太近，是个脆弱点，待处理（让它不必挂载整个工作台，而不是调大上限）。
- 子代理另报一次未复现的页面错误：开发模式下“CommandPalette 代码块加载失败”，只出现一次，没查。

### 合并主会话的临时目录、`onSubmit` 可选、`via`（2026-12-19）

- 合入 `7e05c5a2`（读发布包的检查用按工作树区分的临时目录，本工作树是 `…-73ddeff3`）、`f6e254f4`（`PromptInput.onSubmit` 可选；Elements 只写标记也画出来，新增 `prompt-submit` 事件；Vue / Svelte 的回调属性调用时读当前值）、`6d7ebee7`（规范加 `via`：可以夹在部件与它的 parent 之间的可选包裹部件；Menu 的 group 的 parent 改为 content）。无冲突。引擎的 `anatomy.generated.ts` / `markup.generated.ts` 重新生成。`bindings.ts` 按 parent 把相邻部件归进设计里没有节点的那层部件：只读 parent，不把 `via` 当必经祖先，核对后不用改。
- 合并后跑了的：整仓构建 15 项；接口、包内容（146 个子路径）、规范、生成物、边界、体积（157 项）通过，基线无变化；**`check:fixtures` 第一次全绿**（9 份设计 × 4 端）；Biome `Checked 3152 files`、无 `Found`；豁免 25；GenUI 345、引擎 834、MCP 210、CLI 55 条测试通过；五处类型检查 0 错。没跑：浏览器测试、组件包与 Core 自己的测试。
- **合并带来 1 条红**（主会话那边的，已报它修，本分支没改）：文档站 `scripts/__tests__/build-static-endpoints.test.ts` 的“schema.json accepts every component specification”——`apps/docs/scripts/build-static-endpoints.ts` 给部件写的 JSON schema 没有 `via`，站点发给智能体的 `schema.json` 因此拒绝自己的规范（Menu 3 处、CommandPalette 1 处、Sidebar 1 处）。文档站其余 431 条通过。

### 画布的无障碍诊断（2026-12-19）

- 子代理：写诊断（Opus，129 次调用、25.7 万——超过 24 万的交稿线，下次任务书要切小）；修闪烁并查页面错误（Opus，104 次、19.6 万）。
- 模型 `diagnostics-model.ts`（纯函数）与 `Diagnostics.tsx`：画布画完（展开后的文档、语言变了）静止 150 ms、空闲时跑一次 `inspect(document)`，按 `root.closest("[data-genui-node]")` 归到节点，归不到的不算设计的问题；只换颜色主题不重跑。60 个节点（整页约 1700 个元素，Chromium 开发构建）首次 5.7 ms、之后 3.3–4.1 ms。码的集合用 `keyof InspectedPart["checks"]` 约束，中英说明表要求逐码覆盖；“检查种类 → 码”那张表目前是工作台里手写的，已请主会话让 Core 导出码的集合，到手后删掉。
- 两种读法分开：界面用 `shownOf(result, doc)`（上一次的结果留到新结果到来，被删节点的立即去掉），交给智能体用 `ofRevision(result, revision)`（只认当前修订号，对不上当场算一次，算不了是 `null`）。**第一版只有后一种**，是我任务书里“过期的结果不显示”造成的：每次编辑后标记消失约 150 ms，这时打开列表是空的，我验收时在 WebKit 上抓到（288 条里 1 条）。改后用逐帧加每次 DOM 变化的记录证明重新检查期间标记和数字一直在。
- 界面：顶栏入口三种文字叠在同一格里、宽度取最宽的一句，数字变化不挤动布局；重新检查时只有入口下沿一条不占位的细线和 `aria-busy`；问题数与显示着的数不同才礼貌播报一次。画布上是虚线框加“⚠ N”，叠在设计之上、手柄之下，不改任何盒子。“去填”指向目录里映射到 `aria-label` 的字段，没有就是节点的文字框。
- “复制给智能体”：诊断是链接前单独一行 JSON，链接仍是最后一行，现有往返不变。MCP 要读到它需要：引擎 `share.ts` 加解析函数取出那一行，`read_design` 与 `revisionOf(document)` 核对后放进返回值，更新工具说明。
- 顺带：变更面板拆成 `ChangesPanel.tsx`，那条挂载整个工作台的慢测试只挂面板，1.6 秒 → 约 0.1 秒。
- 测试里一处同步我接受了：`toTop()` 把页面滚回顶部后等那次 `scroll` 事件到了再打开列表（WebKit 晚一帧才补发这个事件，会把刚打开的浮层按“外部滚动”关掉）。这是等一个确定的事件，不是加时间等待。
- **开发模式下偶发的页面错误，机制查清了，我原来的猜测只对一半**：导航确实会取消在途的代码块请求、旧页面抛出加载错误（早期刷新 30 轮里 29 轮出现，不导航 24 轮 0 次）；但失败的那些测试自己并没有导航——是别的路由首次编译时 Next 开发端自己整页刷新（30 轮里 10 轮），或同一工作进程上一条测试的导航还没结束。所以夹具没有改成“放过导航期间的错误”。办法记在路线图：开测前预先访问用到的路由；交付时对生产构建跑。复现脚本在草稿目录的 `chunk-repro.mjs`。
- 复核（我自己跑，按受影响的范围）：Biome `Checked 3158 files`、无 `Found`；豁免 25；文档站类型检查 0 错；文档站测试 448 条里 447 条通过（红的是已知的 `schema.json` 不认识 `via`，修复在主会话的提交里，下一步合入）。端到端经 `playwright-guard`，诊断、无障碍、布局、文档四个文件 × 三个浏览器共 291 条：287 条通过，4 条失败全在 Firefox 的 `composer-documents`，都是 30 秒超时（`page.goto` / `reload` / `click`），整轮 8.8 分钟、比上一次慢 2 分钟；随后在负载 22% 时把这个文件在 Firefox 上重复两遍，26 条全过。我判断是当时机器负载，没有别的证据。没跑：其余六个端到端文件、包的测试（这一步没改包）、整仓构建。

### 合并主会话的 `schema.json`、`check:changed`、归还焦点（2026-12-19）

- 合入 `e6ccec3a`（站点的 `schema.json` 认识部件的 `via`）、`7881541f`（`pnpm check:changed`：按改动算出 `verify` 的哪些步骤受影响并只跑那些；`turbo.json` 的 build / typecheck / test 有精确输入）、`6594b61d`（Core：浮层关闭时归还焦点不再逆着用户把页面滚走——按浮层开着时最后一次输入决定，键盘关闭照常滚进视野，指针或滚动关闭带 `preventScroll`）。无冲突。
- 这个分支多出的事实登记进了流水线（子代理，Sonnet，28 次调用、9.9 万）：`CROSS_READS` 加引擎的 build（未声明地读 `packages/elements/scripts/**` 与 `scripts/baselines/api/**`），`turbo.json` 加对应的 `@weiui/composer-engine#build`，`check:fixtures` 的 `builtFrom` 加引擎。引擎的 build 不写回自己的 `src`（不带 `--write` 时只比对生成物，不一致就失败），所以输出只有 `dist/**`。脚本测试里“改一个运行时组件的源码影响谁”的期望改成这个分支的事实：文档站声明依赖 `@weiui/vue`（四端预览），所以也受影响。
- `check:changed --plan` 试算：改引擎源码、改 Elements 的 `markup.ts`、改 GenUI 的 `profiles.ts`，算出的范围都符合预期。只改画布也会带出 CLI 的构建与测试、MCP 的测试和发布包的检查——主会话登记了这两个包读 `apps/docs/src/**`（生成注册表用），登记偏宽；没有改，转告主会话。
- 合并后跑了的：整仓构建 15 项（新的 `turbo.json` 下再跑一遍，10 项命中缓存）；接口、包内容（146 个子路径）、规范、边界、体积（157 项）、摇树（24 项）通过；仓库脚本的测试 44 条通过；Biome `Checked 3163 files`、无 `Found`；豁免 25；GenUI 345、引擎 834、MCP 210、CLI 55、**文档站 448 条全过**（上一步红着的 `schema.json` 那条转绿）；五处类型检查 0 错；`check:fixtures` 全绿。**此刻没有已知红着的测试。** 没跑：浏览器测试（合入的 Core 改动影响浮层关闭后的焦点；本分支端到端里浮层相关的文件下一批会跑到）、组件包与 Core 自己的测试、`check:generated`（没动蓝图和生成器）。

### 代理读到画布的诊断；MCP 原子写（2026-12-19）

- 子代理：1 个 Opus（两轮共 98 次调用、17.2 万），只动引擎、MCP、CLI 的一句工具说明。
- 引擎 `share.ts`：`checkHandoff(value)` 校验 `{ revision, diagnostics: [...] | null }`（修订号 16 位十六进制；每条六个字段都是文字，码是 `WUI` 加数字，`docs` 是站内路径；上限 2000 条、单条 1000 字符、整段 100 万字符），`handoffDiagnostics(text)` 从“复制给智能体”的整段文字里取那一行。读不出时给原因（`absent` / `ambiguous` / `corrupt` / `shape` / `too-large`），不抛错。`file.ts`：设计文件多一个可选的 `diagnostics`，坏了当作没带、不拒绝设计；`designFile` / `designJson` 多一个可选参数。
- MCP：`read_design` 返回 `diagnostics`（规则见路线图），`fix` 取自 `diagnostics-table.ts`、不另抄；`start_design` / `edit_design` 写出的设计只在修订号没变时带着诊断——“诊断成不成立只看修订号”这一条规则管读也管写。`tools/write-file.ts` 的 `writeAtomic`：同目录临时文件（名字带进程号和随机数，`wx` 打开）→ 写完 → `fsync` → `rename`；`EPERM` / `EBUSY` / `EACCES` 从 25 ms 起翻倍重试、总共不超过 1 秒；失败时删临时文件，返回 `path: "file"` 的结构化拒绝。目录本身不 `fsync`（Windows 上做不到）。交稿后我改了一行：写入用 `writeFileSync(handle, …)`，它会一直写到全部写完。
- 工具说明：`read_design` 加长 222 字符，`edit_design` / `start_design` 各一句。每次不带诊断的 `read_design` 返回会多一句 `note`（约 30 个 token），换来代理知道怎么拿到诊断。
- 对照项目目标：(a) 代理拿到结构化清单、能按修订号核对自己看的是不是这一版、每条有怎么修；(b) `pnpm check:changed` 只跑了受影响的 14 步；(c) 码与修法来自已有的码表，判定来自 Core 的 `inspect`，修订号用引擎的 `revisionOf`。
- 跑了的（`pnpm check:changed`，5 分 28 秒，全部通过）：lint、豁免计数、边界、构建（15 项，10 项缓存）、包内容、接口、体积、摇树、类型检查、测试（引擎 844、MCP 225、CLI 55、文档站、发布包）、评测自检、SSR、`check:fixtures`、`check:agents`。基线没有变化（引擎没有接口基线，MCP 的导出名没变、体积仍在上限内）。没跑：规范、生成物、命名一致性、脚本测试、运行时对等、令牌对比度（它们读的东西没变）；浏览器测试与文档站端到端（没有受影响的）。
- 给“文件夹同步”的约定：工作台写 `designJson(design, { revision: revisionOf(doc), diagnostics })`，只在拿到这个修订的诊断后带上，否则不带；读到的文件修订号变了且没有 `diagnostics`，重新画、重新查、再写回。
- 遗留：码表里的 `fix` 是按写代码的口吻写的（如“加 `aria-label`”），不是“在 Composer 里填哪个属性”。

### 文件夹同步的验收（2026-12-19）

- 子代理：1 个 Opus（84 次调用、22 万）。新文件 `folder-sync.ts`（纯模块，只做决定，不碰文件和 `window`：`openingOf` / `readingOf` / `writingOf` / `failureOf`）、`FolderSync.tsx`（`useFolderSync`，读写经传入的目录句柄）、两份单元测试、`e2e/composer-sync.spec.ts`；`ComposerApp.tsx` 只接线（冲突对话框多一个“文件”的分支）；`diagnostics-model.ts` 抽出 `handoffValue`，“复制给智能体”和写文件用同一个值。
- 决定表：开始时——没有文件：写入；同一份设计：直接开始；另一份设计：冲突对话框；读不成设计：不覆盖、不开始。读到变化——文件没了：停止；文本等于自己写的或修订号相同：不动；读不成：标为读不了，不载入不覆盖；修订号不同且本地有未写出的改动：冲突对话框；否则载入。写——不在设计视图：不带诊断；有这一修订的诊断：带上；没有且没等满 1 秒：等；等满：先写不带的，诊断出来后再写；文本与上次相同：不写。
- 与任务书的出入（都采纳）：写之前先看文件有没有在上次读之后变过，变过先读；冲突里的“另存为副本”是载入文件的版本、把我的版本另存为浏览器里的一份新设计但不切过去（切过去就停止同步了）；文件写过一次后再找不到一律算“文件被删除”，因为句柄分不出文件没了还是文件夹没了。
- 端到端里的选择器：原生的文件夹选择窗口驱动不了，测试把 `showDirectoryPicker` 换成返回 OPFS 根目录的函数，在页面里改 OPFS 的文件扮演代理。Chromium、Firefox 跑同一套 7 条；Playwright 的 WebKit（Windows 版）没有 `navigator.storage.getDirectory`，那里断言入口不出现、其余菜单项不变（按能力分支，没有 `skip`）。真实的文件夹选择窗口和磁盘上的文件没有被自动化测到，要人工验一遍。
- 实测耗时（文件变化 → 画布画出 → 带诊断写回）：Chromium 209–830 ms → 492–1075 ms，Firefox 573–772 ms → 888–1072 ms。前一段主要是轮询间隔，后一段是诊断的静止等待加空闲回调。
- 我复核时跑的：Biome `Checked 3170 files`、无 `Found`；豁免 25；文档站类型检查 0 错；文档站单元测试 50 个文件 478 条通过（新增 30 条）；经防护脚本，`composer-sync` 与 `composer-documents` × 三个浏览器 60 条通过，`composer-a11y`（多了“菜单里有这一项”“同步中”两个状态）与 `composer-diagnostics` × Chromium、WebKit 通过。子代理另报这四个文件在三个浏览器上全过、期间 Firefox 出现一次开发模式的“代码块加载失败”（重跑通过）。没跑：其余七个端到端文件、各包的测试、整仓构建（只动了文档站）。第一次运行没有执行任何测试：Playwright 配置用 `pnpm` 起服务器，而这台机器的 `pnpm` 不在 PATH 上——要先自己起开发服务器再跑。
- 下一批要改的两处：因“切换 / 删除设计”而停止时，状态切过去后不该留在另一份设计上；文件的修订号相同但名字或主题不同，现在被忽略、会在下次本地改动时被覆盖，应当载入。

### 合并主会话的按钮图标、诊断码导出、遮罩归还焦点（2026-12-19）

- 合入 `024f43ca`（点模态遮罩关闭后焦点回到触发器；React 无样式层的 Dialog / Menu 归还焦点改走 Core）、`c07a9744`（Button 的图标包裹元素带 `aria-hidden`、不再算进名字——只有图标又没有 `aria-label` 的 Button 现在报 WUI103；`iconOnly` 两个方向定死尺寸，纵向 Stack / Grid 里不再被拉大；`@weiui/core/inspect` 导出 `INSPECT_CODES`、`INSPECT_CHECK_CODES`、`InspectCode`）、`7c078e4e`（计划文件）。无冲突。
- 我这边跟着做的：引擎的 `anatomy.generated.ts` 重新生成（图标槽多了 `attrs`）；`diagnostics-model.test.ts` 里造问题的辅助函数参数类型由 `string` 改成 `Problem["code"]`（Core 把问题的码收窄成了联合类型）。
- 跑了的（`pnpm check:changed --no-browser`，9 分 47 秒）：lint、豁免、边界、构建 15 项、包内容、规范、生成物、接口、命名一致性、体积、摇树、测试（28 项任务全过）、脚本测试、评测自检、运行时对等、SSR、`check:fixtures`、`check:agents` 通过；类型检查第一次红在上面那个辅助函数，改后文档站类型检查 0 错、该文件 13 条通过。没跑：令牌对比度（没变）；浏览器——计划是整套 18084 条（改了共享文件），按规则不在提交前跑，主会话在它那边跑过受影响的 840 条；文档站端到端（下一批改文档站时跑）。
- 待做（下一批）：`diagnostics-model.ts` 里手写的“检查种类 → 码”改用 Core 的 `INSPECT_CHECK_CODES`；端到端里为绕开 `iconOnly` 被拉大而写的 `align: start` 去掉；Elements 的打印器在转发元素里把具名槽内容打成没有 `slot=` 的普通文字（实测 Button 带前后图标导出成 `<button type="button">★Save→</button>`，运行时在转发元素里只认带标记的子节点）。

### Elements 的打印器给自有元素里的具名槽加标记（2026-12-19）

- 缺陷（主会话的子代理报、我实测属实）：带前后图标的 Button 导出成 `<button type="button">★Save→</button>`。运行时的规则（`render.ts` 的 `slotContent`）：槽的容器是元素本身或它的**自有元素**（`n.o`，Button 的 `<button>`）时，具名槽只认带 `slot="<kebab 名>"` 的直接子节点；容器是别的计划元素（带部件名的，或 input / select / textarea / label）时不分名字都算。打印器原来在“使用者写的元素里面”一律不标。
- 修法（子代理，Opus，105 次调用、16.5 万）：`packages/elements/scripts/markup.ts` 的 `#body` 多收 `own`（生成物的 `Anatomy.own`），自有元素的直接子槽走 `marked(slot, attrs)`；没有按组件名写的特例，也没用 `forward`（它把自有元素和转发元素混在一起，Chip 的按钮是转发元素，会误标）。引擎的 `markup.generated.ts` 经 `catalog:update` 重新生成。
- 范围：40 处“槽在使用者写的元素里”里必须标的只有 Button 的 `startIcon` / `endIcon` 和 CommandPalette 的 `emptyState`；其余（Alert、Checkbox、RadioGroup、MessageFeedback、MessageList、SidebarSubMenu、SpeedDial、SourceCard、Toast、Form.summary）在带部件名的元素里，不必标，保持原样。README 的 87 个示例没有变化；文档站的示例是构建产物，不入库。主会话在夹具里手写的 `slot="start-icon"` 换回了 `$slots` 写法。
- 现在的导出：`<button type="button"><span slot="start-icon" aria-hidden="true">★</span>Save<span slot="end-icon" aria-hidden="true">→</span></button>`。
- 顺带：`read_design` 读**文件**时，“没有诊断 / 不是这一修订”的 `note` 末尾多半句——Composer 正同步这个文件夹的话，约 1.5 秒后再读一次（各加 75 个字符；读链接时不变）。MCP 的 README 补了同一件事。
- 跑了的（`pnpm check:changed --no-browser`，7 分 3 秒，全部通过）：lint、豁免、边界、构建、包内容、生成物、接口、体积、摇树、类型检查、测试（Elements 1374、引擎 845、MCP 226 等）、评测自检、运行时对等、SSR、`check:fixtures`、`check:agents`；基线没有变化。真实浏览器：`packages/browser-tests` 的 `button-icons.spec.ts` 里 Elements 的 12 条（四个项目）通过，夹具是打印器打印的。没跑：规范、命名一致性、脚本测试、令牌对比度（读的东西没变）；浏览器整套（计划是 18063 条，按规则不在提交前跑）。
- 转给主会话的运行时缺口：可点击的 Chip，按钮里的图标标不标都认不出——生成器的 `findable()` 不把转发元素算进槽的路径，容器落到宿主上；标在按钮外面能拿到包裹但位置和 React 不一样。另记：以后若有自有元素出现在 `inner` 里并直接装具名槽，生成器要在 Inner 上写 `own`，否则打印器漏标（现在的生成物里没有这种情况，测试锁住了清单）。

### 合并主会话的检查缓存与注册表任务（2026-12-19）

- 合入 `88f68f8a`：`check:changed` 的每项检查按它登记的读取、脚本闭包和所读构建的哈希缓存（失败不记，未命中会列出变了的输入，`--no-cache` 强制重跑，`verify` 不走缓存）；文档站的注册表成了单独的 turbo 任务 `@weiui/docs#build:registry`，CLI 的构建、MCP 的测试、发布包的构建改为依赖它而不是整个文档站——只改画布不再带出 CLI、MCP 和读发布包的检查（这是我提的那处偏宽）。
- 冲突两处，两边都留：`apps/docs/package.json`（我的 `dev` / `build` 前面有 `build-composer-previews.mjs`，加上主会话的 `build:registry`）；`scripts/lib/checks.mjs`（留我登记的 `@weiui/composer-engine#build`，按主会话删掉 `@weiui/cli#build` 的跨包读取；`check:fixtures` 的 `builtFrom` 是发布包、Core、引擎三个）。`turbo.json` 自动合并无误；发布包没有声明引擎，“发布包构建的依赖清单 = 它声明的依赖减去文档站”那条新测试不受影响。
- 跑了的：脚本测试 56 条；Biome `Checked 3175 files`、无 `Found`；`pnpm check:changed --no-browser` 6 分 57 秒，20 步里该跑的全部通过（缓存第一次都是未命中）。
- 探针（主会话要求）：给 `packages/composer-engine/src/issues.ts` 加一行注释再跑，`check:fixtures` 显示 `cache miss (4 changed: (build @weiui/composer-engine), …)`，没有误命中；之后还原。同一次还看到：只改引擎一行注释，读发布包的 6 项都因 `tarballs/index.json` 和注册表的 `index.json` 变了而重跑（主会话已知，注册表里的时间戳，它在去掉）。
- 记一处环境事实：这台机器 `pnpm` 不在 PATH 上，`apps/docs/playwright.config.ts` 用 `pnpm dev` 起服务器会直接失败（0 条测试执行）；跑文档站端到端要先自己起开发服务器（`npx --yes pnpm@10.33.0 dev --port <端口> --hostname 127.0.0.1`），Playwright 会复用它。

### 文档站收尾：码表改用 Core 的、同步两处修正、端到端预热（2026-12-19）

- 子代理：1 个 Opus（139 次调用、21.6 万）。只动文档站。
- 诊断码：`diagnostics-model.ts` 手写的 `CHECK_CODES` / `InspectCode` / `INSPECT_CODES` 删掉，改用 `@weiui/core/inspect` 导出的 `INSPECT_CHECK_CODES` 等。
- 文件夹同步：(a) `readingOf` 按整份设计比（`sameDesign`），只改了名字或主题的文件也载入；撤销历史只记文档，所以“从文件载入”这一步另记前后的名字和主题，撤销 / 重做时一起换回。(b) 因切换或删除设计而停止时状态直接变“关”，不再把“已停止同步到 X.json”留在另一份设计上；其余原因的停止在当前设计下照旧显示。
- 按钮：去掉了 `composer-a11y`、`composer-diagnostics`、`composer-sync` 里为绕开 `iconOnly` 被拉大而写的三处 `align: "start"`。“只有图标又没有名字的 Button 报 WUI103”的新判定没有带来新诊断：模板和工作台界面里没有这样的按钮。
- 预热：`composer-scene.ts` 里每个工作进程一次的自动夹具，访问九个路由（中英文 `/composer`、`/playground?component=Button`，`/composer/summaries.json`，`/composer-preview/{react,vue,svelte,elements}.html`），生产模式跳过；冷启动约 50 秒，之后每个进程 11–25 秒。另查到页面错误的第二个来源：测试在页面还在加载站点搜索面板的代码块时就跳走，于是 `loaded()` / `openTall` 里等到没有 `script[data-webpack]` 再继续（最多等 30 秒；机器很忙时这一等待自己超时过两次）。
- 新测试：四端预览里带前后图标的 Button 名字都只有 `Save`、图标都在 `aria-hidden` 的包裹里、Elements 的代码里有 `slot="start-icon"`（四端一致）；页面滚到中间、用滚动关闭“子项对齐”弹层后 `scrollY` 不变（三个浏览器都是 413 → 206 → 206），键盘打开后按 Esc 焦点回到触发按钮。`press()` 留着（它绕开的是 Playwright 的滚动）。
- 我复核时跑的：Biome `Checked 3175 files`、无 `Found`；豁免 25；文档站类型检查 0 错；单元测试 50 个文件 485 条通过；经防护脚本，十二个 `composer-*.spec.ts` 在 Chromium（3.0 分）、Firefox（3.8 分）、WebKit（7.8 分）上各 150 条通过、页面错误 0。子代理自己的整轮：Chromium 两遍全过，WebKit 第一遍红一条（下面的焦点问题，测试改成键盘打开）后全过，Firefox 三遍里前两遍各有失败（一遍 1 条、一遍 3 条：两条超时在新加的等待上、一条纯键盘搭建超过 90 秒，当时机器很忙），第三遍全过。没跑：各包的测试和整仓构建（只动了文档站）。
- 没查清的一处（已进路线图）：`composer-sync` 第一条在 Firefox 并行时约 1/15 失败，替身选择器在、菜单里却没有入口。
- 转给主会话判断的一处：WebKit 里用鼠标点开浮层再按 Esc，焦点不回到触发按钮——WebKit 点按钮不给它焦点，Core 把焦点还给“打开时有焦点的元素”，那时是 `body`。

### 合并主会话的测试输出、Chip 图标、端到端服务器（2026-12-19）

- 合入 `36e3a99e`（注册表的 `generatedAt` 改成内容哈希；生成器每个运行时只起一个格式化进程；CI 的缓存与分片）、`33743144`（经 `vitest-guard` 的测试在非 CI 下通过时只打一行 JSON、失败时每条一行，`WUI_TEST_OUTPUT=human` 拿回原样；`pnpm test:for <文件>` 答出哪些测试用到它；Elements 内嵌元素不再每次渲染都重设属性）、`91e381fd`（可点击的 Chip 里的图标：生成器把转发元素写进槽的路径，运行时把**转发元素也当作按 `slot=` 认领的容器**；写在 HTML 里的 `open` / `selected` 一开始就生效）、`e473171b`（文档站端到端的服务器不再靠 PATH 上的 `pnpm`）、`a79efae5`（计划文件）。
- 冲突一处：`apps/docs/playwright.config.ts` 的服务器命令。取主会话的写法（用本进程的 Node 直接跑），补回这个分支需要的三样：`PLAYWRIGHT_PRODUCTION` 时用 `next start`；开发模式先跑 `build-composer-previews.mjs`（四端预览页是它写出来的）；`--hostname 127.0.0.1`（开发服务器只给本机）。
- 跑了的：脚本测试 74 条；`pnpm check:changed --no-browser` 11 分 56 秒，20 步全部通过（构建 16 项、测试 32 项任务）。引擎的生成物重新生成后没有变化。没跑：浏览器整套；文档站端到端（上一个提交刚在三个浏览器上各跑过 150 条，这次合入的改动里动到文档站的只有服务器命令——下一批跑端到端时会用到它）。
- 因此要跟着改的（下一批）：打印器在**转发元素**里也要给具名槽打标记（现在只有自有元素打）——范围是 Chip 的图标：`<wui-chip><button type="button"><span slot="icon" aria-hidden="true">★</span>Starred</button></wui-chip>`；主会话在夹具里手写的 `slot="icon"` 换回 `$slots`，“锁定清单”的测试多出 Chip 一项。GenUI 的 `stream.test.ts` 有一条在机器满载时离 5 秒的默认时限太近（单独跑 18 条 9.2 秒）。

### 打印器跟上“转发元素也按 `slot=` 认领”；GenUI 流式测试变快（2026-12-19）

- 子代理：1 个 Opus（87 次调用、13.2 万）。
- 规则（按合入 `91e381fd` 后的运行时核实，`render.ts` 的 `marking()`）：具名槽的容器是元素本身、它的自有元素、或它的转发元素时，只认带 `slot=` 的子节点。打印器一处改动：`print(each.children, each !== own && each !== target)`，`target` 是使用者的属性要去的那个转发元素；没有按组件名的特例。
- 现在带标记的三处：Button 的 `startIcon` / `endIcon`、CommandPalette 的 `emptyState`（自有元素），Chip 的 `icon`（转发元素 `<button>`：`…<span slot="icon" aria-hidden="true">★</span>Starred</button>`）。逐个核对过的其余带转发元素的家族（checkbox、radio-group、switch、input、search-input、textarea、code、citations、source-card、response-error）打印结果不变。`open` 都打在宿主上（CommandPalette、Select、Combobox 有断言）。
- Chip 的夹具换回 `$slots` 写法；“锁定清单”的测试扩成“自有或转发元素里直接装着的具名槽”。引擎导出没有加 Chip 的断言：目录里 Chip 没有事件，设计表达不出“可点击”，导出不会打出那个 `<button>`。
- GenUI `stream.test.ts`：慢的不是等待，是 `expectValidTree` 每推一个字符就对每个节点、每个属性各调一次 `expect`（约十万次）；改成纯判断收集问题、最后断言一次，检查内容和逐字符的覆盖不变。整份 11.4 秒 → 1.4 秒；没有加时限、没改被测源码。
- 跑了的（`pnpm check:changed --no-browser`，10 分 55 秒，该跑的全部通过）：lint、豁免、边界、构建、包内容、生成物、接口、体积、摇树、类型检查、测试（Elements 1398、引擎 845、GenUI 345 等）、评测自检、运行时对等、SSR、`check:fixtures`、`check:agents`；基线没有变化。真实浏览器：`packages/browser-tests` 里 `-g "elements Chip"` 49 条（四个项目）通过。没跑：规范、命名一致性、脚本测试、令牌对比度；浏览器整套；文档站端到端（没动文档站）。
- 转给主会话的运行时缺陷：Elements 里 Input 的前缀 / 后缀认不出来——打印出的 `<span slot="prefix">$</span>` 升级后原样散在元素里、没有包裹；子代理查到槽的路径指向运行时的自有元素，而 Input 的自有元素就是 `<input>` 本身（它用临时测试确认过，我没复核）。

### 启动状态晚到的定因与修复；预热在冷服务器上（2026-12-19）

- 定因（子代理，Opus，109 次调用、17.1 万）：Firefox 上“同步到文件夹”入口约 1/15 不出现。失败那一次抓到：替身脚本在页面脚本之前执行、只有一次导航、启动副作用只真正跑了一次且当时 `showDirectoryPicker` 已是函数，但设 `ready` 的那次提交里没有它；直接读到被动副作用里更新的优先级是空闲级（18 次全是），布局副作用里是同步级。原因在 React 19.2 对脱水的 Suspense 边界用最低优先级接管，接管那次提交的被动副作用里发出的更新继承了它。排除了：初始化脚本顺序、同文档导航或缓存恢复、严格模式早退、两个实例、Suspense 把内容藏起来。
- 修复：`ComposerApp.tsx` 的启动副作用由 `useEffect` 改成 `useLayoutEffect`（+15/−3 行）。代价：启动时读存储、解析设计在首帧绘制前同步执行。没有选只修入口的做法（`useSyncExternalStore` 读有没有选择器），因为分享链接的设计列表和演练场的就绪状态有同样的晚到。新测试 `__tests__/startup-priority.test.tsx`。
- 修复后我在三个浏览器上整跑十二个文件：Firefox 150 条通过；Chromium 149 / 1、WebKit 140 / 10——WebKit 重跑抓到 9 条全是**预热夹具自己**的 `page.goto` 被“另一次导航”打断（开发服务器首次编译时让上一个页面整页刷新），都在各进程的第一条测试。之前没遇到是因为我先手动起好了服务器；这次由配置自己起，每次都是冷的。Chromium 那 1 条没记下是哪条。
- 预热的修法（子代理，Sonnet，24 次调用、6.4 万）：单个路由被打断就对它重来（至多 5 次，只对“被另一次导航打断”一类错误——实测抓到的只有 `interrupted by another navigation`，另四种是同类、注释里写明没见过）；所有路由走完一遍后若有过打断就整遍再来，直到一遍都不被打断（至多 4 遍——别的进程触发的编译会刷新本进程的页面，WebKit 冷跑里每个进程都要 2 遍）。冷服务器上实测：改之前 WebKit 三个文件 65 / 17；改之后 WebKit 两遍 82 / 0、Chromium 82 / 0、Firefox 82 / 0，十二个文件在 WebKit 上 150 / 0。预热耗时 Chromium 约 20 秒、Firefox 23–27 秒、WebKit 42–52 秒。
- 提交前我复核的：Biome、文档站类型检查、文档站单元测试 51 个文件 487 条。预热修好之后十二个文件在 Chromium、Firefox 上的整轮我还没有自己重跑（子代理跑的是三个文件）；合入主会话的下一批提交并做完跟进后三个浏览器一起跑。
- 一处留意：Firefox 上 `composer-documents` 里“新标签页打开分享链接后等保存状态”偶发 30 秒超时，这次修改之前我就见过四次，很可能与启动状态晚到同因；没有对照实验。

### 合并主会话的宿主盒子、退场等待、归还焦点兜底（2026-12-19）

- 合入 `16969e25`（Elements 的宿主取它所代表的根的盒子：`wui-button` / `wui-kbd` 是列方向的 inline-flex，`wui-heading` / `wui-form` / `wui-prompt-input` 是 block，等；槽的默认内容写进使用者写的空元素）、`b83a397a`（只改 `placement.spec.ts`）、`7658d5fb`（Core 记住最近一次按下的目标，打开浮层的按钮不指向浮层时焦点也能还回去；已关闭的浮层在退场期间 `inert`）、`7e1be39d`（计划文件）。无冲突；引擎生成物重新生成后没有变化。
- 体积：`@wx-dev/ui/genui` 实测 214515 字节，超过上限 213400（Core 这批的增长叠在这个分支更大的 GenUI 目录上）。只把这一行更新为 225300（`check-size --write` 给的值），其余行保持主会话的；`treeshake.txt` 用主会话的。体积表里属于这个分支的行因此是九行。
- 跑了的：脚本测试 74 条；`pnpm check:changed --no-browser` 7 分 19 秒，除体积外全部通过；改上限后 `check:size` 157 项通过。没跑：浏览器整套；文档站端到端（接下来三个浏览器整跑）。
- **导出里宿主的 `display: contents` 补丁这次不去掉**（`bindings.ts`：节点有布局样式、家族有自有元素时，样式放在自有元素上、宿主不成盒）。读过主会话新写的宿主样式：与补丁不冲突（行内样式优先；按钮靠列方向 flex 的拉伸跟随宿主，没有落在按钮自身上的规则）。主会话自己列的没收的——`wui-label` 仍是行内、`iconOnly` 的宿主设宽度不生效、另有 28 个宿主没逐个过——去掉补丁会让这些差异直接进导出的代码。**阻塞条件**：主会话把宿主盒子收完，再去补丁并在三个浏览器里对四端几何。

### 合并主会话的签名比对与契约检查（2026-12-19）

- 合入 `36cc36f7`：`check:api` 现在连签名一起比（每个入口多一个 `.sig.txt`）；新检查 `check:contract`（蓝图能写出的每个 `wui-*` 类与 data 属性在 `packages/css` 里要有选择器，反过来组件类要有人写）；删了 10 条没人写的 CSS 规则。无冲突；`check:contract` 在 `CHECKS` 和 `verify` 链里都在。
- 我这边做的：`pnpm api:update` 生成这个分支入口的签名快照——变化只有 `genui/{index,react,extended,layout,react__chart,react__data-table,react__editor,react__extended}.sig.txt` 和 `mcp/index.sig.txt` 九个文件，别的入口的快照没有变。被删的 10 个类名在画布、演练场、引擎、GenUI、MCP、预览脚本、端到端里都没有写（唯一命中是元素标签名 `wui-tooltip`，不是类）。
- 跑了的：脚本测试 85 条；`pnpm check:changed --no-browser` 8 分 18 秒，除 `check:api`（缺签名快照，更新后通过：146 个入口）外全部通过，含新的 `check:contract`。没跑：浏览器整套；文档站端到端（接下来整跑）。
- 焦点兜底（`7658d5fb`）在“子项对齐”弹层上的实测：鼠标点开再按 Esc，Chromium、Firefox 各 10/10 回到触发按钮，WebKit 0/10——焦点落在 `<main class="wc-editor">`。触发按钮就是 Popover 自己的触发器部件、带 `aria-controls`；推断是 WebKit 点按钮时把焦点给了最近的可聚焦祖先（`main`），不是 `body`，Core “焦点在 body 时”那一级没触发。标记已发主会话；测试保持键盘打开的写法。

### 合并回主分支之后（2026-12-19）

- 主会话把 `feat/composer`（`bb4faa9d`）合进了 `refactor/core-behavior`（`bc7984ea`，本地）。之后这个分支从 `bc7984ea` 起，只有三个提交：两条测试改动和一次合并（到主会话的 `c6d8b083`）。
- **“子项对齐”弹层用鼠标打开再按 Esc，焦点回到按钮**：Core 的 `b56c133b` 修掉了 WebKit 上的缺口（打开时有焦点的元素包着最近一次指针按下的控件时，焦点归还给那个控件；原来落在工作台可聚焦的 `<main>` 上，10 次全败）。布局条那条测试加了鼠标打开的一段，键盘打开的一段保留；三个浏览器各重复 10 次全过。
- **“自由定位的节点拖出很远仍留在父容器内”在 Chromium 上约五次败一次**（之前两次整轮里“败 1 条、重跑全过”就是它）：父容器的盒子在拖动前量、节点的盒子在拖动后量；中间 `window.scrollY` 从 287 变成 0（`scene.select` 用的 `locator.click` 点图层行时测试工具自己滚了页面——页面脚本没有滚动调用，画布的滚动区 `.wc-board` 全程 `scrollTop` 为 0，改用 `page.mouse.click` 点同一行 30 次都不滚），`read()` 又把页面摆回 287，两个盒子差 287 px。文档每次都是对的；“选中不让整页滚”没有被破坏。改为拖动之后同一时刻量两个盒子，断言不变；Chromium 30/30，Firefox、WebKit 各 10/10。没查清：行在视野内时测试工具为什么还滚页面；别的测试也用 `scene.select`，目前没见到因此失败的。
- 合入 `b56c133b`、`5f3d9a2d`（`check:coverage`）、`c6d8b083`（Elements Input 的 `prefix` / `suffix` 写在带 `<input>` 的宿主里时被认出——这边报的那条；打印器和生成物没变，`catalog:update` 后引擎生成文件无差异）、`b9085812`（签名程序加库，GenUI / MCP 的 `.sig.txt` 没变）。
- 跑了的：脚本测试 94 条；`pnpm check:changed --no-browser` 4 分 25 秒，21 步全部通过（含新的 `check:coverage`），`tokens:validate` 因所读未变没跑。没跑：浏览器整套；合入 `c6d8b083` 之后的文档站端到端（`composer-layout.spec.ts` 整份在 `cbdf4184` / `eabb0a77` 上三个浏览器各 25 条通过；WebKit 有一遍在预热的 `page.goto` 上 30 秒超时一条，重跑全过）。
