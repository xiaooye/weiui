# P5 · 跨端集成与证据收口

[路线图](../../../ROADMAP.md#里程碑一收尾) · [交接规则](../../../ROADMAP.md#任务交接规则)

对照 [WCAG 第 5 节](../../design/wcag.md#5-gaps-the-work-list)。P2 负责 WCAG-01 与 D-01。P3 负责 G-11、D-02 至 D-06 和 D-09。P4 负责 G-06、G-12 至 G-14、G-19、D-07、D-08、D-10。该阶段只收口与复核。

| 状态 | ID      | 直接前置                          | 交付与入口                                                                                            | 通过条件与证据                                                                                                                                                       |
| ---- | ------- | --------------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [x]  | SPEC-05 | LAY-07                            | 六个零覆盖项逐个归因                                                                                  | Choice、SidebarSubmenu、Disclosure、Toaster、SwipeDismiss、TooltipGroup 各有行为入口、已有证据、缺少证据或无法判定原因。修复提取问题，真实缺口保留。                 |
| [x]  | SPEC-06 | SPEC-05                           | 从源重生成，复核 `check:spec`、`check:contract`、`check:consistency`、`check:api` 和 `check:coverage` | 按类别报告总数＝已覆盖＋未覆盖＋无法判定。数量增减可回溯，新增可判项有来源，不删除要求、放宽基线或把缺失记录为通过。交付给文档生成器的输入可复现。                   |
| [x]  | PIPE-13 | PIPE-01                           | G-0 对标与取舍                                                                                        | 从项目原始对比表找回十个库的名称，按公开源码记录选取、缓存、分层及 CI 做法，注明链接与日期。缺失名单单列，不编造。只采用对本仓有收益且能复核的项。                   |
| [x]  | PIPE-14 | PIPE-04、PIPE-05                  | G-2 查询接口                                                                                          | 本地命令与 MCP 复用同一规划结果，能按文件查原因与影响范围。MCP 只读，限定仓库内路径，不执行外部传入的命令，未提供工作树时明确说明。                                  |
| [x]  | SAFE-01 | SPEC-06、PIPE-14                  | I-5 兼容性和四端现有护栏                                                                              | 从实际导出核对注册表、手写例外、类型与运行时可用性。复核 SSR 导入、水合、React StrictMode 和跨端差异。列不适用和证据范围，已有 2026-12-18 记录不能替代变更后的结果。 |
| [x]  | SAFE-02 | SAFE-01                           | 代理和 Composer 的共同来源                                                                            | 从同批规格核对 JSON Schema、MCP、CLI、GenUI、Composer、WebMCP、llms.txt、迁移表。工具名、可见组件、约束、错误码与公开子路径一致，区分默认目录与按需开放。            |
| [x]  | SAFE-03 | SAFE-02、WCAG-01、NAME-07、LAY-07 | WCAG 证据收口                                                                                         | 逐个核对 P2 至 P4 的 16 项和此前已完成条目。保留结果、环境、范围、证据路径、缺口及宿主责任，所有声明的保证能追溯。遗漏或失效项退回源任务，不能靠降级措辞结项。       |
| [x]  | WCAG-02 | SAFE-03                           | 声明生成                                                                                              | 由已核对的对照表生成中英声明和约束摘要。分列已证实、部分支持、宿主责任与人工待核。核实条目数量、链接和首页措辞来源。最终页面实看归 DOC-08。                          |

**阶段出口**　接口、语义、生成器和工具可依赖同一份输入。冻结用于生成文档的组件清单、规格、导入和样式。若有变化，标记关联证据失效。真实读屏、Safari 满载和原生文件夹同步未实际完成时单列。

## 规格与集成记录

- SPEC-05、06　[六项归因与全量分类统计](../../design/interaction-coverage.md#shared-controller-evidence-after-p4-spec-05-and-spec-06)。p5before.json → p5after.json 按源位置比对全部 2233 项，544 → 560 已覆盖，818 → 802 缺失，871 不可判。增量均带有真实场景定位，基线新增 0，移除 16 条已覆盖项。p5-spec-final.log 从源重生成 61 个控制器、389 个部件、56 个组件，未发生生成差异。p5-shared.log 的 40 项直接检查不计入跨端覆盖。实现 72e5c8fc，全差异命中 21/22，全部通过，见 C:/Code/weiui-m1-evidence/p5-spec-run.log，无浏览器命中。

- SAFE-01　基于 72e5c8fc 的 p5-spec-run.log，check:parity 从声明核对值导出。esbuild 0.28.2 在组装包读取入口的 ESM 导出表（Svelte 文件仅作静态符号，实际编译见 check:fixtures）。主入口、AI、三个 React 集成和 Elements 各族合计 93 / 90 / 90 / 90，363 个支持组合与 Core 差异 0，见 p5entries.json。Chart 用 BarChart，Stepper 对应 defineStep。九个不适用项是 Chart、DataTable、Editor 的非 React 组合。手写 Portal 四端；三个集成仅 React；WeiUIProvider 和 AiProvider 为上下文设施，不计注册表组件。p5contracts.json 从 61 个控制器、89 个组件、220 个部件提取 723 项属性、75 个事件，未解释差异、缺少监听器均为 0。754 个选项中显式默认值 186，条件 225，无默认值 145，未解析 198，不以推测值补齐。
- SAFE-01　复用同批 Turbo 测试日志，React 2851、Vue 823、Svelte 936、Elements 1575 项通过，包括已有水合夹具和覆盖清单。React 行为场景以普通模式和 StrictMode 各运行一遍，未登记 StrictMode 失败。Elements 验证升级已有标记。check:ssr 检查打包入口的无 DOM 导入和服务端渲染样例，check:fixtures 包含 Svelte 编译和两种类型解析。适用范围见[渲染与水合例外](../../design/server-rendering.md)，五个控制器不声明独立 SSR 覆盖。没有把类型存在计作交互通过。
- SAFE-02　p5schema.json 用 Ajv 8.20.0 按发布的 2020-12 Schema 分别核对 Core 条目 93、注册记录 93、控制器规格 61，差异 0。p5-tools.json 核对同批 CLI（指定组装包 ui-mcp/registry）、MCP、静态索引各 93 个同名条目，llms 两份清单均无缺名。开发目录裸跑 CLI 缺本地注册表会查询线上回退，曾返回 65 条，不能用于本地候选验收。GenUI 默认 45 根、含部件 67，Composer 显式打开扩展、预览和布局后 156 个节点与校验目录完全一致。所有者和排除说明合计 93。GridItem、StackItem 的部分布局在子项表达，PromptTrigger 的触发定义未映射。MCP 源码注册 14 个工具，远程能力依配置。WebMCP 对应 search_components、get_component、get_example，另有浏览器专属 open_playground。36 个诊断均有修复文本（静态 14、运行时 22），迁移表 52 条，CLI 与 MCP 读取同一份。生产端点由 check:agents 核对。
- SAFE-02　从公开入口过滤 17 个无效导出，Chart 使用图表子路径，AI 组件保留专用入口及样式，Elements Stepper 注册 wui-step，安装说明与 import 在序列化前按行处理。p5-examples.json 核对 363 组 CLI add 和 MCP get_example 的名称与导入路径，含 Combobox 的公开 headless 用法。此处不代替 DOC-03 的逐例编译。p5sm-size.log 的 157 项预算通过，get-example 实测 gzip 680 / 700 字节。p5sm-api.log 的 148 项入口签名不变。
- SAFE-02 签收　7247ad65，p5-safe4.log，全差异计划 14/22，150 秒，14 项全过。生产站 2JuRfC2gkePXqRP-wAuaW，工具改动未命中浏览器。所有本机记录位于 C:/Code/weiui-m1-evidence/。

- SAFE-03　[逐项复核](../../design/wcag.md#54-integration-review-safe-03)。P2–P4 的六项 G、十项 D 及原有 15 个 G 和集成样本均已回查。Chromium 159.0.8154.6，Windows。p5-audit.log 抽查 78 项，76 通过，1 项强制颜色专用证明在普通模式跳过，Editor 四处可见文字缺失。修复后 p5-modes.log 在 8 个 Chromium 项目抽查 93 项，92 通过，含此前跳过的证明与 Editor 普通模式。强制颜色暴露编辑区无边界，修复后仅该模式的样式受影响，p5-editor-final.log 1/1 通过。无新增豁免。2702c6cc，p5-editor-guard.log，19 项通过含浏览器选取计划，283 秒。范围超过浏览器矩阵一半，按约定推迟全量。无真实读屏、Safari 满载和原生文件夹同步结论。

- WCAG-02　b12cb50。更新 docs/design/wcag.md 后运行 `node apps/docs/scripts/build-accessibility.mjs`。中英各 55 条现行 A/AA（21 项场景范围完整、7 项部分或人工、12 项共同责任、15 项宿主），另列 4 项 AAA 增强和退役 4.1.1。生产站 QsYDEDBtLIVwqQ6Z-Q_s5 的 112 页预渲染通过。p5-locale.json 核对两页各 60 个不同编号、6 个一致的二级锚点和 4 条本地链接，首页 ValueProps 两种语言都已改为目标与范围。p5-wcag.log，9 项全过，96 秒，无浏览器命中。实看归 DOC-08。
- P5 出口　文档输入以 b12cb50 为准。Core 源树 5d862c9f681f，CSS 源树 dbd3700c8d21，注册生成器 4d5cbc9a6c36。四端支持与导入见 p5entries.json、p5-examples.json；任一输入改变时重验受影响项。独立 SSR、真机与手动事项沿用上文限制。

## 独立管线项

仅按直接依赖推进两项管线工作，不关闭 P2、P3 或进入跨端验收。

- PIPE-13　从 G-0 原文确认 Base UI、MUI、React Aria、Primer、Ant Design。按 [九份上游源码与取舍](../../design/pipeline-comparison.md) 复核五库。原十行对比表不在可追溯资料中，原作者提示可能只在会话中。按关键词查询可访问的 WeiUI 会话和计划历史仍无原表。用户明确按五库和单列缺失记录验收，其余五名标为未确认，不再阻塞 RC-01。未以首页对照或其他审计猜补。
- PIPE-14　[本地查询入口与安全边界](../../design/pipeline.md)。独立开发 MCP 仅暴露 plan_checks，工作树由启动方指定，工具只接收仓内文件，使用 CLI 同一 filePlan，不执行检查。未配置时明确报错。实际查询 packages/mcp/src/naming-rules.ts，14 项步骤、影响包和原因与 CLI 逐项一致，原始结果在 C:/Code/weiui-m1-evidence/p14-{local,remote}.json。已有规划器与缓存检查 27/27。基于 c77fbff6 独立提交 42167ce5。离线冻结安装，完整差异计划 14/22，check:changed --bail 用时 117.6 秒，14 项全部通过。构建缓存 12/15，类型 8/10，测试 14/18。未命中浏览器。见 p14-ready.log 与 p14-check.log。
