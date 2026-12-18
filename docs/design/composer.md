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
