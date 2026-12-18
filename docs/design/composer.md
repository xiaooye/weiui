# Composer · M1 纵向试点

`feat/composer` · 起点 `185434a1`。一份 GenUI 文档，一个私有 TypeScript 引擎，四个原生运行时。本文件是工作树内的计划和进度记录，路线图由主会话在合并时维护。

## 决定与范围

- `/composer` 保留站点外壳与服务端首屏。M1 限 Stack、Heading、Text、Button、Switch，不含 Card、Grid。拖入、嵌套、重排、改字、改属性、历史、键盘等价操作、JSON 交接、双语、四端原生预览和可复制代码是同一条验收路径。编辑态不触发控件；预览态的临时操作不写入文档。
- `packages/composer-engine` 不进发行包，不依赖框架。以 GenUI 扁平节点和稳定 ID 编辑，选择与有限历史不写入 JSON。使用场景是设计静态层级与控件初值，不执行任意代码；不能无损表达的文档拒绝导入，原稿保留。可供后续 MCP 查询和复用，不在 M1 增加代理接口。
- 设计目录独立生成：Core 注册表核对四端，蓝图筛选原生字段及默认值，GenUI 目录约束标量取值和子项。`packages/genui/src/render-plan.ts` 负责共享映射，`packages/genui/src/react/adapters.tsx` 消费；不改公开入口、模型目录、校验器或安全排除项。构建检查漂移，客户端不打包蓝图或编译器。
- 不改蓝图、生成运行时、规范或接口基线。若需改动，先列出蓝图、属性、取值，等用户指定负责人。诊断不在本次范围内；等用户通知后再合并 `refactor/core-behavior`，坐标场景驱动同批接入。
- M1 交用户验收后再扩展。M2 工作台与可移植目录；M3 文档持久化、分享与主题；M4 MCP 与诊断；M5 完整验证。四端消费构建始终沿用 `fixtures/runtimes`、`check:fixtures` 和 tarball，不新建 examples。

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
