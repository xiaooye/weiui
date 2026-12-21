# 在应用里使用 WeiUI 编码助手

先从应用目录确认技术栈和组件版本，再把当前任务需要的资料交给助手。下面假设项目已安装对应版本的 `@wx-dev/ui-cli`，并且[离线工具包](0.1.x-toolkit.md)位于相邻的 weiui-kit 目录。

## 选择入口

```sh
pnpm exec weiui context Button Message DataTable
pnpm exec weiui context Button | node ../weiui-kit/brief.mjs --variant weiui/Button/Button/variant/outline
pnpm exec weiui context | node ../weiui-kit/brief.mjs --block conversation --locale zh
pnpm exec weiui context | node ../weiui-kit/brief.mjs --block settings --locale zh
pnpm exec weiui context | node ../weiui-kit/brief.mjs --block dashboard --locale en
```

在包含多个框架的仓库里，先进入目标应用目录。遇到 `ambiguous` 或 `unknown` 时，明确传入 `--framework vue` 等目标。若 `installed` 为空，先检查工作区提升与实际安装版本。上下文只报告当前目录的直接安装。不同构建可以使用相同版本号，合并资料前仍需核对包来源。

## 审阅一处修改

本节需要 [M6 候选](m6/tasks.md)及同批工具包。已发布的 0.1.0 可继续用 `check-usage` 查看本地详情。先用 `weiui context --help` 确认支持 `--file`。候选沿用开发中的版本号，安装时还需核对归档来源。

```sh
pnpm exec weiui context Dialog --file app/Family.tsx | node ../weiui-kit/brief.mjs --file app/Family.tsx --line 52 --locale zh
pnpm exec weiui context Dialog | node ../weiui-kit/brief.mjs --diagnostic WUI102
```

从应用目录运行，用本次修改的实际文件和行号替换路径、位置。省略 `--line` 可看全文件。先在 `review.totals` 看警告和未决数量，再看选中位置。`no-match` 只说明该行没有发现。`verify-in-app` 需要检查实际界面，例如展开子组件的各个分支确认弹窗标题。`lookup` 只解释主动查询的编号，无法证明运行时已经触发该诊断。

仅 `preview` 给出一段可审阅的替换。导入问题需传入相应组件名，如 `DataTable`。核实 `sha256` 与原值，对照当前差异，只改选定位置。行列从 1 开始，结束列不含在内。保存后重新运行命令，核实焦点顺序或可选依赖，保留其他改动。遇到 `manual` 时对照本地详细提示自行判断。详见[适用条件](../design/local-repairs.md)。

## 接入已有应用

新版工具包的设置和仪表盘摘要会列出 `workflow.callbacks`、`behavior` 和 `cleanup`。旧资料没有这些字段时，先读 `workflow.host` 和示例目录里的 `behavior.js`，按本地实际接口接入。已复制的示例需要自行合并更改。

- 设置页在 `main.js` 传入 `submit` 才能持久化。使用 `onDirtyChange` 决定离开时是否提示。取消编辑只重置表单，关闭弹窗和强制锁定由宿主处理。
- 仪表盘传入 `load` 后使用实际数据。用空数组表示没有记录，加载失败时拒绝请求，留给用户重试。
- 卸载时调用 `connect` 的返回函数，并让异步回调响应中止信号。详见[接入与迁移](../design/application-workflows.md#嵌入和迁移)。

## 给助手的工作说明

1. 读取项目上下文，采用对应运行时的公开导入和样式。遇到 unknown 或 unsupported 时报告限制。保留 preview 标识，检查生态集成所需的额外依赖。
2. 优先使用返回的属性、内容位置和可访问性说明。部件的必填属性在使用该部件时才适用。Elements 的原生属性与事件以 index.json 中的 element 为准。按需运行 `pnpm exec weiui docs Button`，或使用 MCP 的 get_component 查询详情。
3. 打开 workflow.path 指向的本地工程，从 main.js 接入数据、取消信号和授权。保留输入标签、键盘操作、焦点恢复、状态播报和明暗主题。审批按钮只收集意图，服务端必须重新核对权限。
4. 在目标应用中运行 `pnpm exec weiui check-usage src/App.vue`，按实际入口更换文件名。检查输出中的 unresolved，人工核对动态属性、表单错误和真实读屏体验。不要根据一次静态检查推断应用符合 WCAG。

工具包校验读取文件与本地清单的一致性。仅使用来源可信的工具包。查询不上传文件、执行应用脚本或安装依赖。workflow.start 是供开发者在示例目录运行的命令。

已有 check-usage 命令会优先读 MCP 包内的注册表。若本地文件缺失，加载器会尝试在线回退。需要严格离线时，核对完整的本地包，并在禁网环境运行诊断。
