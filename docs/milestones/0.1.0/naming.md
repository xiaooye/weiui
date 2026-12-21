# P3 · Core、命名与交互

[路线图](../../../ROADMAP.md#里程碑一收尾) · [交接规则](../../../ROADMAP.md#任务交接规则)

四端指 React、Vue、Svelte、Elements。旧环境 200 条 Chromium 定向检查和 API 单项通过只作线索。先用 P2 的字段解决控制器、属性合并与诊断问题，再核对生成物。G、D 沿用 [WCAG 编号](../../design/wcag.md#5-gaps-the-work-list)。

| 状态 | ID      | 直接前置                                                   | 交付与入口                                                                                    | 通过条件与证据                                                                                                                                                     |
| ---- | ------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [x]  | NAME-03 | SPEC-07                                                    | Select、Combobox、MultiSelect、AutoComplete、Tabs。核对 Core 蓝图与实际触发器、输入、标签列表 | 四端实际控件收到名称和描述。部件自带名称优先，外层 `aria-labelledby` 不压过显式 `aria-label`。描述独立继承。记录控件角色、计算名称和描述。                         |
| [x]  | NAME-04 | SPEC-07                                                    | DatePicker、InputNumber、FileUpload、Slider 的控制器和运行时绑定                              | DatePicker 四端分别对齐 trigger 与 input 模式，日期内容可感知。数值框、上传区和滑块可命名，双滑块上下界可区分，引用 ID 有目标。                                    |
| [x]  | NAME-05 | SPEC-07                                                    | CodeBlock、MessageList、TaskList、WorkingStatus 的实际语义部件                                | 四端命名与描述到对应部件，默认文案和显式覆盖一致，外壳不重复命名，状态变化后无陈旧引用。                                                                           |
| [x]  | NAME-06 | NAME-03、NAME-04、NAME-05                                  | Elements 生成器和 `runtime/element.ts` 的属性归属                                             | 复核 13 个目标及同批受影响的 Checkbox、Input、InputOTP、SearchInput、Switch、Textarea。覆盖、更新、移除后归属正确，不因首次读取额外重绘。                          |
| [x]  | G-11    | SPEC-07                                                    | 指针取消                                                                                      | 按下后移出再释放不误激活。逐类说明按下即响应的控件以及撤销、取消或必要例外，不能仅引用 Button。                                                                    |
| [x]  | D-02    | D-01、NAME-04                                              | 表单控件名称                                                                                  | 静态诊断与 WUI104 对齐。识别 Field、外部标签和显式名称，缺名称指向实际控件。                                                                                       |
| [x]  | D-03    | D-01、SPEC-07                                              | 浮层名称                                                                                      | 除 Dialog、Drawer 外涵盖 Popover、CommandPalette 和警告对话框。按实际角色判断，与 WUI102 对齐。                                                                    |
| [x]  | D-04    | D-01、SPEC-07                                              | 图像替代文本                                                                                  | Avatar 和图像部件区分缺失、有效替代和明确装饰。静态与运行时结论可对应。                                                                                            |
| [x]  | D-05    | D-01、SPEC-07                                              | Toast 时限                                                                                    | 带操作或长内容的自动消失通知能定位到时限风险，列出长内容判定规则及持久展示边界。                                                                                   |
| [x]  | D-06    | D-01、NAME-03、NAME-04、NAME-05                            | 可见文字与名称                                                                                | 可静态判断的文字与实际可访问名分别核对。不包含可见文字时指出控件和名称来源。                                                                                       |
| [x]  | D-09    | D-01、NAME-03                                              | 纯图标部件                                                                                    | 标签、菜单项、选项、树项按角色检查有效名称，缺失时指向部件。                                                                                                       |
| [x]  | NAME-07 | NAME-02、NAME-06、G-11、D-02、D-03、D-04、D-05、D-06、D-09 | 按源头重生成四端及受影响的 Composer 目录，归档差异                                            | 13 个目标 × 4 端有观察记录，注明不适用项。生成、API、体积、按需引入和定向浏览器结果均对应合并后的输入，目录无漂移。 先走命名、指针和诊断共用的源头，再统一重生成。 |

**阶段出口**　13 个目标组件与受影响同类均有对应证据。命名、事件取消和运行时／静态诊断结论一致。共享修复注明受影响的组件族、运行时和生成入口。

## 合并前观察（下方复核已取代早期阻塞结论）

在隔离 Chromium 中读取四端各 20 个现有页面的无障碍树和 ID 引用。原始记录见 C:/Code/weiui-m1-evidence/p3-ax.json，对应命名工作接回后、指针与诊断改动前。以下是观察结果，更新和移除还需单独验证。

- NAME-03　Select、Combobox 等的 Fruit，MultiSelect 的 Toppings，AutoComplete 的 Fruit 与 Vegetable，tablist 的 Account 均到实际控件。组合字段 City 的描述为 Choose a city from the list.
- NAME-04　日期按钮有 Start date 与选择提示、Due date 与 Mar 14, 2025，输入模式 combobox 名称 Due date、值 Mar 14, 2025。spinbutton Quantity、上传按钮 Attachments 和 Receipts、slider Volume 和 Price minimum / Price maximum。非空引用均有目标。
- NAME-05　region 的 typescript code、log 的 Conversation、列表 Plan 2 of 5 done、status 以内容传达状态，React 用原有 Next step 从 Reading files 变为 Running tests。
- NAME-06　checkbox Subscribe to the newsletter、switch Wi-Fi on this device、textbox Bio、Home city（描述 As on your passport.）、searchbox Find、group Verification code。Elements 的 wui-input 宿主空引用未参与命名，实际输入引用 named-city 和 named-hint。

- NAME-06　命名页的 7 个宿主各有两次渲染，CDP 断点显示第一轮由连接、第二轮由 MutationObserver 触发。首次挂载区分内部生成和使用方修改后，Profiler 在同一页记录 7 次连接、7 次渲染，稳定后无追加渲染。无障碍树仍读出 Email、Home city 及说明、Bio、Find、Subscribe to the newsletter、Wi-Fi on this device 和 Close。宿主覆盖、变更、移除、升级、延迟数据与诊断 guard 共 75 项通过，p3-host2.log。
- G-11　见[分族记录与剩余风险](../../design/pointer-cancellation.md)。Slider 可回退预览、Splitter 连续拖动及移出取消步进、ColorPicker、Drawer 和 Toast 取消、浮层等释放、Editor 保持选区并在 click 执行、DataTable 调整宽度可取消。Editor 的 URL 提示与插入均在点击时触发，避免按下即打开对话框导致无法移出取消。React 原始按下观察接口保留，库内关闭动作在释放时发生。Core 拖动和浮层定向 guard 104 项及监听器 56 项通过。Chromium 四端 204 项通过，监听器合并后复核 88 项，首次渲染调整后复核 Elements 51 项，范围有重叠。使用本机 Playwright 已有的 Chromium shell 1234，非完整矩阵。p3-final.log、p3-recheck.log、p3-first.log。阻塞在 Editor 的旧断言仅发送 mousedown 就要求插图，和移出可取消的要求冲突。React 定向 111/112，见 p3-react-f.log。
- D-02、03、04、05、06、09　诊断判据与限制见 [WCAG 工作单](../../design/wcag.md)。WUI010 对应 WUI104，WUI005 对应 WUI102，WUI012 对应 WUI109，WUI013 对应 WUI110，WUI011 对应 WUI111，WUI004 对应 WUI103。四端按同一 Core 计划生成。MCP README 用现有规则表入口生成。Elements 仅运行组件源码生成环节。Composer 目录因 AvatarImage.alt 需同步，生成后相对接回版本只新增该部件的 data-alt 映射。未手改生成物。
- 诊断阻塞　p3-core-f.log 定向 27/32。既有清单固定旧代码、旧部件元数据、旧覆盖范围，空白包裹 label 也被期望为有标签。p3-ts.out 的 Core 类型错误仅在 inspect.test.ts:236，既有 Record 缺 image、timing、visible。其余四端和 MCP 类型检查通过。p3-mcpt-guard.log 77/78，唯一差异为 WUI010–013 不在原清单内。实际动态场景及触摸边界尚未完全取证。保留真实诊断与公开代码表，现有清单可覆盖这组代码且无类型错误后复核。未改测试、未添加豁免。
- 体积与产物　从 78 个体积和 6 个按需引入超限项降到零。Core 与 MCP 仅新增已锁定的 Terser 5.51.4 为构建依赖。Core 压缩增量 JS 并串接源映射，MCP 独立构建查询入口、延迟加载解析器并共用类型声明，显式重导出 TokenTable 和 UsageSyntax。共用事件监听清理逻辑。完整核对真实 API 差异再 api:update，check:api 148、check:size 157、check:treeshake 24、check:package 148 个类型子路径通过。日志见 C:/Code/weiui-m1-evidence/finish-*.log。保留原预算。
- 最后门禁　c35e3954 上 338 个文件，m1-wip-plan.log 选中 21/22 项，未触发全局回退。锁仅变更 Core 和 MCP 两个 importer，Core 被四端共享。m1-wip.log 中 check:changed --bail 用时 24 秒，lint、边界、豁免、规格、一致性、CSS 契约、脚本和四端生成共 8 项通过，check:coverage 因 Tabs 两个缺项及旧行失败，后续 12 项未执行。单独复核 m1-parity.log 的 93 个组件、m1-ssr.log 的 129 个导入与三端服务端渲染、m1-el.out 的 Elements 类型均通过。未执行完整验收。
- NAME-07　NAME-02、Tabs、G-11 与诊断阻塞未解除，不做阶段签收。当前局部生成与复核不代替前置满足后的集体验收。后续 LAY-01 等待 NAME-07。

## 授权维护测试后的复核

- G-11　Editor 保留按下时选区，移出释放未弹窗、未插入；点击一次插入一次。g11-editor.log 26/26。
- D-02 至 06、09　Core 公开检查种类、静态代码表与既有场景同步。修正空白和隐藏图像的标签判读，以及复合控件内部输入的可见标签比对，p23-core-adjust.log 40/40。MCP 规则 guard 134/134，包括四语法、阈值、动态边界和行号。合并结果如下。

- NAME-07 签收　fdbb2af4，证据目录 C:/Code/weiui-m1-evidence/。p23-run9-plan.log 为完整差异 362 个文件，21/22 项。p23-run9.log 用时 352 秒，16 项运行、5 项缓存，构建缓存 14/16、类型 25/26、测试 26/28。生成一致性、目录、API、体积、按需引入均通过。浏览器计划为全矩阵，按约定留至冻结。另用同一批输入与 Chromium 1255，p23-pw-final.log 定向 216/216；四端各 20 页的名称、描述、值和非空 ID 引用复核无缺失（p23-ax.json）。上方 NAME-03 至 06 分组包含全部 13 个目标和相关控件，旧截图不作新证据。
- G-11 / D　更新并复核嵌套浮层、GenUI 宿主隔离和 SpeedDial 释放行为，手动推进 SpeedDial 的模拟时间保留 199 与 200 毫秒原判据。命令面板快捷键与 aria-describedby 的说明独立于可见标签。Composer 中英诊断与三条帮助锚点已同步。示例重新构建后无警告。文档测试 16 线程主机上调整为 25% 并发，487 项 67.3 秒，保留 5 秒交互时限。MCP 规则定向 135/135。后续布局变更按影响重验。触摸、真实读屏和完整浏览器矩阵不在本次观察范围。
