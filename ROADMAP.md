# WeiUI 开发路线图

## 里程碑四

**让搜索引擎和编程助手找到与安装版本一致的 WeiUI 文档。** [M4 路线图](docs/milestones/m4/README.md) · [任务单](docs/milestones/m4/tasks.md)。从 0.1.0 发布包和线上抓取结果出发，先统一发布事实，再打通中英文检索、页面与发布入口。

目标是让开发者与代理都能从同一份规格使用、组合和核实四端组件。公开产品为 `@wx-dev/ui` 及其子路径、`@wx-dev/ui-cli` 和 `@wx-dev/ui-mcp`。

**[WeiUI 0.1.0](https://github.com/xiaooye/weiui/releases/tag/%40wx-dev/ui%400.1.0) 已发布。** [M1](docs/milestones/0.1.0/candidate.md) 完成 89 项候选验收。首发整合了 M2 的 51 项本地成果和 [M3](docs/milestones/m3/handoff.md) 的 9 项开发工具改进。三个 npm 包均来自 `be01dd89`。

[Q8 样本](docs/milestones/0.1.x/evaluation.md)待授权。[Q7](docs/milestones/0.1.x/quality.md) 本地复核完成，真实读屏待核。[Q6](docs/milestones/0.1.x/integrations.md) 8 项本地完成。[Q5](docs/milestones/0.1.x/blocks.md) 7 项完成。[Q4](docs/milestones/0.1.x/environment.md) 6 项完成。[Q3](docs/milestones/0.1.x/extension.md) 8 项完成。[Q2](docs/milestones/0.1.x/workflow.md) 4 项完成。[Q1](docs/milestones/0.1.x/measurement.md) 6 项完成。[Q0](docs/milestones/0.1.x/foundation.md) 6 项完成。

- [范围复核与旧编号对照](docs/milestones/scope.md) · [人工与外部放行](docs/milestones/external.md) · [版本政策](VERSIONING.md) · [迁移](MIGRATION.md) · [发布](RELEASING.md)
- 共享 Core、蓝图生成、四端原生渲染、GenUI、Composer、主题与双语站均已有实现。按当前候选核实差异。已完成记录和旧排期保存在[原路线图](https://github.com/xiaooye/weiui/blob/bbb0699234cd27fe1d95f1ff765a30bbb90d7a43/ROADMAP.history.md)与[原工作包](https://github.com/xiaooye/weiui/blob/bbb0699234cd27fe1d95f1ff765a30bbb90d7a43/SUBAGENT-PLAN.history.md)，旧指令不再执行。

## 里程碑一收尾

**0.1.0 的目标是可安装、能按文档使用、可复核的本地候选。** 先让局部改动的验证成本可控，再升级依赖。规格先定判据，组件、布局和诊断同步处理，产物稳定后再做最终消费验收。具体任务见下列 9 张单。

| 阶段 | 任务单                                                        | 任务数 | 阶段出口                                                       |
| ---- | ------------------------------------------------------------- | -----: | -------------------------------------------------------------- |
| P0   | [升级前先缩小检查范围](docs/milestones/0.1.0/pipeline.md)     |     10 | 局部锁变化缩小影响范围，全局变化能安全回退，提交经核对的管线。 |
| P1   | [工具链与依赖](docs/milestones/0.1.0/dependencies.md)         |      8 | 单次解析、干净复装，代表入口可用。升级单独提交。               |
| P2   | [合并、规格与无障碍约定](docs/milestones/0.1.0/spec.md)       |      9 | 合并工具链，先定适用范围、角色、字段、焦点和验收依据。         |
| P3   | [Core、命名与交互](docs/milestones/0.1.0/naming.md)           |     12 | 共享行为、13 个组件命名与误用诊断一并处理。                    |
| P4   | [共享 CSS、布局与导出](docs/milestones/0.1.0/layout.md)       |     17 | 对齐宿主、预览与导出，核对焦点、阅读顺序、动效和密度。         |
| P5   | [跨端集成与证据收口](docs/milestones/0.1.0/accessibility.md)  |      8 | 锁定四端契约、交互统计、代理目录与可证明的无障碍声明。         |
| P6   | [文档、体积和生产站](docs/milestones/0.1.0/docs.md)           |     10 | 每个支持组合有示例、API 和实测体积，回退说明为零。             |
| P7   | [真实安装、打包与迁移](docs/milestones/0.1.0/distribution.md) |      9 | 同批三包完成四类应用验收、供应链检查和迁移核对。               |
| P8   | [冻结与集中验收](docs/milestones/0.1.0/candidate.md)          |      6 | 先冻结，获准后统一验收。只交本地候选。                         |

**无障碍贯穿 M1。** P0 保留诊断取证，P1 核实工具支持，P2 定范围并处理 D-01。P3 负责 G-11、D-02 至 D-06 和 D-09。P4 负责 G-06、G-12 至 G-14、G-19、D-07、D-08、D-10。P5 按现有证据生成声明，P6 核对展示，P7/P8 核对消费与最终候选。共用结构或样式的变化沿依赖回查，不能因一处变化认定所有组件都要重写。

## 里程碑二

**0.1.x 的目标是让扩展能力、页面区块和设计工具在可比较的条件下落地。** 按本次授权从 RC-04 的冻结版本单独演进，保留首发候选。外部发布与本地开发状态分别记录。Q0–Q8 是开发顺序，不承诺具体发版号。

| 阶段 | 任务单                                                             | 任务数 | 阶段出口                                                       |
| ---- | ------------------------------------------------------------------ | -----: | -------------------------------------------------------------- |
| Q0   | [冻结参照与版本边界](docs/milestones/0.1.x/foundation.md)          |      6 | 保留 M1 参照，厘清兼容性、决策与协作规则。                     |
| Q1   | [先留视觉、性能与无障碍基线](docs/milestones/0.1.x/measurement.md) |      6 | 先记录实际表现与计算口径，后续变化可比较。                     |
| Q2   | [缩短开发反馈时间](docs/milestones/0.1.x/workflow.md)              |      4 | 按需生成、复用四端沙盒、提交前快速反馈。                       |
| Q3   | [扩展能力与公共接口](docs/milestones/0.1.x/extension.md)           |      8 | 默认值、宿主、浮层与加载边界稳定后再扩展界面。                 |
| Q4   | [环境与主题适配](docs/milestones/0.1.x/environment.md)             |      6 | 容器、窄屏、广色域与桌面适配有回退。                           |
| Q5   | [可复用页面区块](docs/milestones/0.1.x/blocks.md)                  |      7 | 登录打样，扩展设置、仪表盘与对话，保留表格边界。               |
| Q6   | [文档、编辑器与设计工具](docs/milestones/0.1.x/integrations.md)    |      8 | 由同版元数据生成免费开放的本地示例、主题、组件图册与代码映射。 |
| Q7   | [复核用户与代理的实际体验](docs/milestones/0.1.x/quality.md)       |      5 | 逐组件回看人工与代理证据、性能差和遗留风险。                   |
| Q8   | [最后做模型评测](docs/milestones/0.1.x/evaluation.md)              |      4 | 先核算样本成本，再决定完整矩阵。                               |

## 里程碑三

让编码助手在真实工程里先识别环境，再按当前任务获取可用组件、交互限制和本地示例。独立于 M2 付费评测，沿用四端原生和既有公共包约束。没有模型胜率结论。

- [R0 识别项目与组件能力](docs/milestones/m3/project.md)
- [R1 按任务取用设计与代码资料](docs/milestones/m3/brief.md)
- [R2 接入开发流程与交付](docs/milestones/m3/handoff.md)

## 任务交接规则

1. **定位。** 阶段表给出推荐顺序，任务单每行列直接前置。先看当前 ID、该行产物和验收条件。数字是稳定编号，跨阶段沿用，不按编号大小猜执行顺序。M1、M2 与 Composer 内部阶段分开。
2. **分批。** 每批处理同一来源、可一起验收的若干行。前置成果在同一批可先核实再使用。遇到阻塞可推进不依赖它的任务，不能关闭有缺证项的阶段。不得跨过 RC-08 把 M2 的功能混入候选。
3. **变更。** 开工标明源文件、机器可读结果、范围与复用依据。优先改控制器、蓝图、token 或生成器，用一组代表组件打通后再生成。涉及共享行为、ARIA、样式或默认值时同步核对角色、名称、键盘与焦点、主题和必要的下游。只用现有检查和人工观察，不编写或改写测试代码。
4. **验证。** 开发期先看本批影响并运行轻量项，失败先定位。提交前按完整改动看 `pnpm check:changed --plan --json`，再跑 `pnpm check:changed --bail`。不得用手选范围代替提交验收，不给每行重复跑整组。共享生成、基线、根构建和浏览器串行。全量仅在对应里程碑收尾获明确授权后进行。
5. **证据。** 任务单是唯一状态表。`[ ]` 待办，`[~]` 已有工作待核，`[!]` 阻塞，`[x]` 已验收并提交。在该单末尾按 ID 留短记录：基点与输入、命令或观察、结果与证据路径、跳过或阻塞原因、下一步。改动后仅重开证据失效的行及其下游，无法界定时保守扩大。任务数不代表完成百分比。
6. **收尾。** 更新任务单和 Agent Plan 当前 ID，阶段结论变化再同步本表。文档站及其部署修复可在本地验收后推送 PR，远端检查通过后合并，由 Workers Builds 自动部署。核对生产提交和受影响页面后再标记上线。同一任务的部署修复沿用此流程，无需逐次确认。发布 npm 包、改 DNS 或 Cloudflare 规则、开付费评测及其他第三方账号操作仍需单独授权。人工缺口如影响发布承诺，列为阻塞。

## 保留决定

- Core 负责可移植行为，各运行时原生渲染。组件与注册表、代理、文档从同一来源派生。Elements 使用 light DOM 和原生包装升级。样式按 `wui` 公共契约，布尔 `data-*` 以存在为真，用户显式属性优先，事件合并沿用现有约定。
- 公开命名沿用状态、默认状态与变更回调约定。首次改名配迁移工具，不保留旧别名。`weiui add` 打印用法。文档允许搜索、引用及训练。按特性探测浏览器能力，新增硬性版本线待用户决定。
- 不改版首页。Playground 是 Composer 单组件入口。四端 Table 与相应模板暂缓。`Card.footer` 越界[反馈](docs/milestones/scope.md#明确保留的边界)只记录。保持原工作区及旧 Composer 工作树。
