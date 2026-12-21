# P2 · 合并、规格与无障碍约定

[路线图](../../../ROADMAP.md#里程碑一收尾) · [交接规则](../../../ROADMAP.md#任务交接规则)

H-1/2/4、I-4。保留原分支未提交的 13 个组件改动。先查 [WCAG 工作单](../../design/wcag.md#5-gaps-the-work-list) 和 [规格字段](../../design/interaction-coverage.md)，标出已实现和需补的数据，避免基于旧字段重做四端。

| 状态 | ID      | 直接前置                  | 交付与入口                                           | 通过条件与证据                                                                                                                                                                              |
| ---- | ------- | ------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [x]  | NAME-01 | DEP-12                    | 核对原分支与 P0、P1 的合并基点、改动归属和可恢复副本 | 记录合并前后提交、文件差异和保留方式。旧工作未丢，升级后的工具链可用，冲突逐项处理。                                                                                                        |
| [x]  | WCAG-01 | NAME-01                   | I-4 提前定适用范围与判据                             | 按 W3C 正式清单核对编号、名称、等级和日期，对照 `docs/design/wcag.md` 第 5 节。六项 G、十项 D 逐项列责任层、适用部件、运行时、预期证据和主责 ID。区分 AA 目标、已有增强、页面责任及人工项。 |
| [x]  | SPEC-01 | NAME-01                   | 对照 Core 规格、蓝图、四端公开声明                   | 逐组件列属性名、类型、可选性与框架惯用映射。所有差异有源位置，未解释差异为零。核对每个组件的 `serverRendering` 声明和实际支持。 标明控制器、蓝图、注册表、生成器与消费端的依赖方向。        |
| [x]  | NAME-02 | SPEC-01                   | `packages/genui/src/catalog` 与 Core 选项映射        | 逐个解释 Slider、DatePicker、FileUpload 的两项及 InputNumber 的一项新增选项，核对 MessageList 排序。公开项、内部项和排除原因吻合。现有目录检查仍失败则标阻塞，不能改测试或快照消除差异。    |
| [x]  | SPEC-02 | SPEC-01                   | 控制器动作到方法映射，先查原先 524 个无法判断的方法  | 每个方法均有可追溯的动作映射或无法映射的具体理由。区分公共操作和内部辅助方法，不按同名猜测。列改前改后计数。                                                                                |
| [x]  | SPEC-03 | SPEC-01、WCAG-01          | 键表与焦点去向                                       | 从控制器和蓝图提取按键、前置状态、目标部件、结果状态及焦点落点。按组件列缺失字段与依据，无法判断的值不伪填。                                                                                |
| [x]  | SPEC-04 | SPEC-01、WCAG-01          | 默认值、可缺性、部件元素、状态与角色                 | 来源与公开声明一致，区分显式默认、条件默认和无默认。生成后能按组件、部件查询，缺失或运行时特例可解释。                                                                                      |
| [x]  | SPEC-07 | SPEC-02、SPEC-03、SPEC-04 | 先验证一个完整组件族                                 | 选包含焦点切换、部件命名和状态的组件族，沿 Core → 蓝图 → 四端 → 文档与代理核对字段。示例能查询到源和差异，再扩展到同类组件，禁止手改生成物。                                                |
| [x]  | D-01    | SPEC-07                   | `check_usage` 跨语法                                 | JSX、Vue、Svelte、Elements HTML 的适用规则共用判定依据，返回源位置。动态表达式无法判断时说明限制。                                                                                          |

**阶段出口**　共享规则有来源、代表组件有四端证据，GenUI 目录有结论。NAME-02 已知目录快照失败，禁止改写测试及快照绕过；如只余快照冲突，保留阻塞、汇报差异，可继续无关工作。最终覆盖统计留在 P5。

## 合并前观察（下方复核已取代早期阻塞结论）

- NAME-01　原 refactor/core-behavior b5471ae3 保留 120 项修改和 22 项新增。C:/Code/weiui-m1-evidence/wip-b5471ae3/ 有二进制差异、逐文件副本与 SHA-256。P0 9505023d → P1 c77fbff6 → integrate/m1-core，接入 137 项逐字节核对，19 份 Markdown 仅由 Biome 对齐表格与空白。四份进度文档沿用已合入原计划的 P0/P1 版本，React headless 交集通过 api:update 重生成，恰好恢复七个公开选项。lint、check:spec 和 check:generated 通过，UI 打包 15 项成功、缓存命中 4 项。验收范围仅含基点、归属与可恢复性。受 NAME-02 影响，组件代码尚未提交。后续快进至 c35e3954，仅合入已独立验收的管线查询和交接。原树 b5471ae3 的 142 个文件重新比对 SHA-256 全部一致。集成改动保存在 C:/Code/weiui-m1-evidence/integration-c35e3954/，含相对该提交的 tracked.patch、未跟踪文件副本及 manifest.json。在 c35e3954 干净树执行 git apply --check 成功，36 份未跟踪文件副本逐项核对摘要。该记录是合入独立工具前的可恢复点。
- WCAG-01　[工作单](../../design/wcag.md) 对照 [W3C 2024-12-12](https://www.w3.org/TR/2024/REC-WCAG22-20241212/)，A 31、AA 24、AAA 31 及移除的 4.1.1，编号、标题、等级差异 0。六项 G、十项 D 逐项列出部件、责任、四端、证据与任务。复核结果见 wcag-review.json 及 WCAG22-20241212.html。工作单判据核对已完成。组件表现尚待各任务验收，紧凑密度 G-19 仍缺实测。
- SPEC-01　pnpm exec tsx scripts/component-contracts.ts --out <文件>。61 个控制器含 754 个选项，89 份蓝图、220 个部件、722 项属性与 75 个事件，四端声明映射无未解释差异。各自类型与可选性保留，Elements 的 JS 属性读值与 HTML 属性可缺性分别记录。见 [SSR 证据](../../design/server-rendering.md)，56 项在已有状态下有依据，5 项保留未知。新脚本严格类型检查通过。
- NAME-02　阻塞。P1 GenUI 345 项通过，接回后 guard 定向 catalog-drift 13/14，唯一失败是 left-out-props.txt，见 C:/Code/weiui-m1-evidence/p2-cat-final.log。Slider、DatePicker、FileUpload 各新增 labelledBy 和 describedBy，InputNumber 新增 describedBy。它们是 Core 和 headless 的公开选项，蓝图用宿主 aria-labelledby / aria-describedby 绑定，非 React 组件的同名 prop，GenUI 不应持有页面 ID。MessageList.labelledBy 仍是显式 prop 优先、宿主属性回退，profiles.ts 明确排除，顺序从 count 前移到 historyThreshold 后，理由未变。实际目录相符。未改测试或快照。保留公开选项及宿主页 ID 边界。依任务单保留快照冲突，原有目录检查与公开契约一致后再验。
- SPEC-02 至 04　同一命令可加 --component Tabs --part TabsTrigger。接回时原先 524 个待判方法均定位到声明与实现，168 个经符号与调用链回溯到监听器，213 个为绑定、渲染或生命周期，143 个逐项保留无可证触发源的原因。此分类不计入行为覆盖。31 个控制器 45 个处理器、245 个按键发现、128 处状态写入、29 处焦点调用，另记策略及文档级按键。选项默认值显式 150、条件 132、无默认 138、未知 334（含 130 个注释待核）。734 个元素位置含 436 个条件分支、40 个组合未知。详见本地 contracts.json。
- SPEC-01 至 04　独立工具 53645e0e 在 c35e3954 上严格类型检查通过，完整差异只选 4 项，全部通过（contract-only-result.log）。干净输入见 contracts-cli.json，747 个选项、722 项属性。合入后 contracts-integrated.json 有 754 个选项、723 项属性，显式 186、条件 225、无默认 145、未知 198（含 52 个注释待核）。132 个选项有可追溯的参数转交。check:spec 复核 61 个控制器、389 个部件和 56 个组件通过。其他数字为各批当时的观察。
- SPEC-07　Tabs 从 trigger.click 经 select 到条件同步，list 六键与焦点源写入 facts，spec:update 派生四个部件、九属性、一事件。文档与 MCP 均读到六键。Core 定向 14、React 147、Vue 131、Svelte 131、Elements 133、Chromium 四端 Tabs 32 项通过。提交阻塞在 check:coverage，旧基线的无键表行已过期，垂直 ArrowDown 和 ArrowUp 无四端共享证据。Core 和单端证据不计作四端覆盖。详见 spec07-coverage.log。保留真实键表和原覆盖要求。
- D-01　MCP 与 CLI 共用带源位置的语法读取和规则。对实际文档示例逐项调用构建后的 check_usage，JSX 66、Vue 85、Svelte 85、HTML 89 共 325，无解析错误或规则报告，动态等限制分别 5、178、226、9 条，见 usage-final.json（后续新增规则需另核）。MCP 73、CLI 8、文档 18 项定向通过，三者类型检查通过。文档生成调用现有 Vue 示例有 onMounted 提示，留给 P6。
- 后续复核　D-04 引入 AvatarImage.alt 后重查，contracts.json 共 723 项属性、75 个事件，未解释差异与缺失监听器为零。D-02 至 06、09 加入后对 325 份实际示例再次调用已构建的 check_usage，修正 JSX 注释后的 Field 范围、原生标签和选择值判读，补齐六份中英文文档源中的控件名。p3-optimized.json 无规则或解析错误，动态限制单列。MCP 规则清单的现有 guard 仍阻塞，详见 P3。

## 授权维护测试后的复核

- NAME-02　宿主页 ID 统一由 EXCLUDED_PROPS 说明。核对七项新增、四项理由更新和 MessageList 顺序，目录数据未改变。仅对排除清单使用 guard 定向更新，随后独立只读 catalog-drift 14/14，genui-id-final.log。
- SPEC-07　保留横向场景，新增共享 vertical-arrows-select 与四端 fixture，重生成规格。匹配当前 Playwright 的 Chromium 1255 定向 36/36。覆盖率检查新增缺口 0，coverage:update 只移除旧的无键表、垂直选项及状态三行。复核 544/2233、缺失 818、未知 871。p23-tabs-pw.log、p23-cover.log、p23-cov-final.log。

- P2 签收　fdbb2af4。已授权维护现有测试。合并前四端组件规格检查、生成一致性、类型、API 与覆盖均通过。目录、标签、键表各自的历史阻塞已解除。5 个控制器的独立 SSR 仍无充分证据，保留未声明。默认值等无法证明的字段见 contracts-integrated.json，逐项注明来源和限制。合并检查详见 P3 的 NAME-07。
