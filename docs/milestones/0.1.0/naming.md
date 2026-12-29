# P3 · Core、命名与交互

[路线图](../../../ROADMAP.md#里程碑一收尾) · [交接规则](../../../ROADMAP.md#任务交接规则)

四端指 React、Vue、Svelte、Elements。旧环境 200 条 Chromium 定向检查和 API 单项通过只作线索。先用 P2 的字段解决控制器、属性合并与诊断问题，再核对生成物。G、D 沿用 [WCAG 编号](../../design/wcag.md#5-gaps-the-work-list)。

| 状态 | ID | 直接前置 | 交付与入口 | 通过条件与证据 |
| --- | --- | --- | --- | --- |
| [~] | NAME-03 | SPEC-07 | Select、Combobox、MultiSelect、AutoComplete、Tabs。核对 Core 蓝图与实际触发器、输入、标签列表 | 四端实际控件收到名称和描述。部件自带名称优先，外层 `aria-labelledby` 不压过显式 `aria-label`。描述独立继承。记录控件角色、计算名称和描述。 |
| [~] | NAME-04 | SPEC-07 | DatePicker、InputNumber、FileUpload、Slider 的控制器和运行时绑定 | DatePicker 四端分别对齐 trigger 与 input 模式，日期内容可感知。数值框、上传区和滑块可命名，双滑块上下界可区分，引用 ID 有目标。 |
| [~] | NAME-05 | SPEC-07 | CodeBlock、MessageList、TaskList、WorkingStatus 的实际语义部件 | 四端命名与描述到对应部件，默认文案和显式覆盖一致，外壳不重复命名，状态变化后无陈旧引用。 |
| [~] | NAME-06 | NAME-03、NAME-04、NAME-05 | Elements 生成器和 `runtime/element.ts` 的属性归属 | 复核 13 个目标及同批受影响的 Checkbox、Input、InputOTP、SearchInput、Switch、Textarea。覆盖、更新、移除后归属正确，不因首次读取额外重绘。 |
| [ ] | G-11 | SPEC-07 | 指针取消 | 按下后移出再释放不误激活。逐类说明按下即响应的控件以及撤销、取消或必要例外，不能仅引用 Button。 |
| [ ] | D-02 | D-01、NAME-04 | 表单控件名称 | 静态诊断与 WUI104 对齐。识别 Field、外部标签和显式名称，缺名称指向实际控件。 |
| [ ] | D-03 | D-01、SPEC-07 | 浮层名称 | 除 Dialog、Drawer 外涵盖 Popover、CommandPalette 和警告对话框。按实际角色判断，与 WUI102 对齐。 |
| [ ] | D-04 | D-01、SPEC-07 | 图像替代文本 | Avatar 和图像部件区分缺失、有效替代和明确装饰。静态与运行时结论可对应。 |
| [ ] | D-05 | D-01、SPEC-07 | Toast 时限 | 带操作或长内容的自动消失通知能定位到时限风险，列出长内容判定规则及持久展示边界。 |
| [ ] | D-06 | D-01、NAME-03、NAME-04、NAME-05 | 可见文字与名称 | 可静态判断的文字与实际可访问名分别核对。不包含可见文字时指出控件和名称来源。 |
| [ ] | D-09 | D-01、NAME-03 | 纯图标部件 | 标签、菜单项、选项、树项按角色检查有效名称，缺失时指向部件。 |
| [ ] | NAME-07 | NAME-02、NAME-06、G-11、D-02、D-03、D-04、D-05、D-06、D-09 | 按源头重生成四端及受影响的 Composer 目录，归档差异 | 13 个目标 × 4 端有观察记录，注明不适用项。生成、API、体积、按需引入和定向浏览器结果均对应合并后的输入，目录无漂移。 先走命名、指针和诊断共用的源头，再统一重生成。 |

**阶段出口**　13 个目标组件与受影响同类均有对应证据。命名、事件取消和运行时／静态诊断结论一致。共享修复注明受影响的组件族、运行时和生成入口。
