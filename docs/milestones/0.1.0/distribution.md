# P7 · 真实安装、打包与迁移

[路线图](../../../ROADMAP.md#里程碑一收尾) · [交接规则](../../../ROADMAP.md#任务交接规则)

F-3/4/5、H-6。[迁移](../../../MIGRATION.md)和[发布](../../../RELEASING.md)按同一份稳定输入核对。优先复用 P6 产物。若源码、包内容、锁定依赖、工具链或平台改变，重新标识候选并只重验受影响的消费路径。

| 状态 | ID      | 直接前置                               | 交付与入口                                                                      | 通过条件与证据                                                                                                                                                                                |
| ---- | ------- | -------------------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [x]  | RC-02   | DOC-08                                 | 迁移与文档核对                                                                  | 公开子路径、重命名、行为变化、迁移脚本能处理或需手改的条目逐项对应。待用户确认的有意行为变化有明确清单，不代替确认。 覆盖行为变化、Changesets、依赖最低版本与回退办法。                       |
| [x]  | DEP-05  | RC-02                                  | 同一份真实候选包。核对 packages/ui/dist/tarballs、check:package、check:fixtures | UI、CLI、MCP 三包版本与相互依赖一致，清单、导出、类型、CLI 与 MCP 入口可消费。记录摘要、锁文件及工具版本。以下各行复用同批产物，禁止用源码别名替代安装。 核实包内文档与体积来源是否保持一致。 |
| [x]  | RC-03   | DEP-05                                 | 三个实际交付包                                                                  | 核对 `@wx-dev/ui`、`@wx-dev/ui-cli`、`@wx-dev/ui-mcp` 的目标版本、内部引用、导出、类型、文件清单、安装命令及版本策略。区分工作区占位版本与发布版。复核 P1 兼容性记录，内容变化需重验。        |
| [x]  | DEP-06  | RC-03                                  | Next + React 应用                                                               | 最低和最新适用组合分别从包安装、类型检查、生产构建、SSR 与水合成功。记录版本、应用路径、产物来源和浏览器观察。                                                                                |
| [x]  | DEP-07  | RC-03                                  | Nuxt + Vue 应用                                                                 | 两端版本组合的安装、Vue 类型、生产构建、SSR 与水合通过。记录实际加载的子路径与样式来源。                                                                                                      |
| [x]  | DEP-08  | RC-03                                  | SvelteKit + Svelte 应用                                                         | 两端版本组合的安装、Svelte 类型、生产构建、SSR 与水合通过。记录服务端与客户端解析入口。                                                                                                       |
| [x]  | DEP-09  | RC-03                                  | 纯 HTML + Elements                                                              | 使用打包后的模块和 CSS，安装、构建或静态交付、注册、交互均可用，无隐式框架依赖。记录浏览器与资源来源，SSR 不适用。                                                                            |
| [x]  | DEP-11  | RC-03、DEP-14                          | 供应链与发布材料                                                                | 漏洞、密钥、许可证扫描各有范围、结果及处置，SBOM 对应本批包。未处置阻断项为零，未实际运行的云端能力标待核。 SBOM 和三包摘要对应，区别初审和最终依赖。                                         |
| [x]  | PACK-01 | DEP-06、DEP-07、DEP-08、DEP-09、DEP-11 | 消费矩阵收口                                                                    | 记录四类实际应用、最低和最新适用版本、Node/TS、服务端和浏览器结果。比较导入与用法是否符合 DOC-03，列所有不适用项与原因，未解释差异为零。                                                      |

**阶段出口**　所有应用的实际依赖来源可追溯到同一候选。发包、云端和真实设备权限不包含在本地验收内。

## 验收记录

- RC-02　2659406f，p7-migrations.json 所列 52 条规则与根迁移指南核对。中英升级页同步 TreeView 三处手动改名、手工行为、回退和路径范围。命令排序与最近记录、滑块默认值、日期序列化、混合态、非活动标签挂载、浮层时机、紧凑布局等交用户审阅，未代为确认。p7changes.json 为两份 minor 合并到 0.1.0。修复 Changesets 把包名当命令的问题，pnpm run version 本地生成 changelog，显式调用 Biome。CLI 从安装清单读取版本，根锁未改。p7versioned.log 22 项全过，浏览器只做计划。委派迁移表核对 gpt-6.2-sol medium 约 15 次调用，峰值 2，实际 token 不可得。
- DEP-05　25a8cd72，原 5f22039 批次因 Floating UI 间接引入 React 废止。React 和 React GenUI 需同时安装 @floating-ui/react@^0.27.20，已同步 CLI 和文档。新批次 p7inputs.json 及 p7-apps/5f3422e-47f81a6-ace31c7/source.json 含三包 SHA-256、锁及构建 ID。Node 26.8.1、npm 11.19.0、pnpm 12.27.0。p7peer.log 14 项全过，含 package、fixtures、API、size、SSR。p7measure.log 再测 363 + 90，符合 DOC-05。delivery 独立安装以 file: 压缩包解析 3 条同版依赖，CLI 实跑 --version、docs、四端 add，MCP stdio 初始化、14 工具、97 资源、读取 Button 成功，见 delivery.json。
- RC-03　25a8cd72 批次 rc03.json。三个实际清单、CLI 和 MCP 报告 0.1.0。UI 2363 文件和 151 个导出键，MCP 148 文件和 15 个键，CLI 109 文件。伴随包的 3 个内部引用均为精确版，解析到同一安装位置。MCP 93 项注册表逐份等于站点，CLI 93 份组件文档。19 个可选 peer，新增 React 定位依赖，P1 框架和 Node 最低版本未提高。私有单元独立占位版本不参与发布。
- DEP-06 至 09　25a8cd72 的 5f3422e-47f81a6-ace31c7/consumers.json（位于证据目录 p7-apps 下）对应 7 个真实应用、锁、解析入口、页面源码 delivered.html、资源和 observations.json。p7-应用名-阶段.log 及 p7-应用名.png 另存证据根。每个应用从同一 SHA 文件安装，只有请求的框架。各框架两档分别 Node 20.19.0 + TS 5.9.3 和 Node 26.14.0 + TS 6.0.3，均完成类型、生产构建、SSR 和 Chromium 水合实看。首屏包含加入书架，点击显示移出书架，7 页 HTTP 200、目标高 44px、无控制台异常或资源失败。
- DEP-06　next-min、next-high 使用 Next 16.5.0 Pages SSR，React 与 DOM 19.0.0 / 19.3.1。Next 内部 webpack 等声明独立全检报错，分开运行应用源码和 WeiUI 的严格 tsc（skipLibCheck 关闭）及 Next 自带类型检查和 Webpack 构建。仓内 package 声明检查不变。
- DEP-07　nuxt-min、nuxt-high 为 Nuxt 3.13.1 + Vue 3.5.0 和 4.7.1 + 3.5.47，vue-tsc、Nitro 生产服务。旧版 PostCSS 对相对颜色 calc(1 - l) 警告 6 次，SSR 内联样式保留两处表达式。新版 devSourcemap 弃用提示。实际颜色一致。
- DEP-08　kit-min、kit-high 使用 SvelteKit 2.70.4 + Svelte 5.29.0 和 3.5.0 + 5.60.2，Vite 7.3.8 / 8.4.1。svelte-check 双端零错误零警告，adapter-node 实际服务，Kit 2 生成代码有一项未使用导入提示。
- DEP-09　html 使用安装后的 tokens.css、weiui.css、elements/button.js 和 import map。静态服务 85 项资源，WuiButtonElement 已注册，依赖树无 React、Vue 或 Svelte。SSR 与水合不适用。
- DEP-11　25a8cd72 三包与 delivery 实装比对 2620 个文件，差异为零。p7-supply/ 中 audit-root 与 audit-delivery 结果分别 1056、130 条，无已报告漏洞。licenses.json 含 130 实例，7 个疑似凭据为 jose 边界字符串及 zod 示例，经锁 SHA-512 和上游原文件核对排除，见 secret-disposition.json。is-reference 与 locate-character 的上游包以清单和 README 声明 MIT，外部依赖未打进三包，若另行再分发需补上游许可通知。三个 tarball 和合装分别对应 4 份 CycloneDX 1.5 *.cdx.json，schema-validation.json 全通过，不支持的格式未用在输出字段。当前树与交付文本扫描不含历史和二进制。云端检查待核，未处置本地阻断项为零。
- PACK-01　25a8cd72，详见 consumers.json 和 p7-supply/SUMMARY.md。三种框架的 Button 入口与 DOC-03 一致，应用把 CSS 与令牌移到框架全局入口，以便 SSR 首屏加载；HTML 用导入映射定位同一 elements/button 的公开 ESM 和样式文件。交互通过框架原生事件或原生 DOM 绑定。两档按 P1 截止日及 peer 约束选择，Nuxt 3.13.1 支持 Vue 3.5.0，Kit 3 要求更高 Svelte，故最低档使用 Kit 2。静态页不需要 Node 运行时及 TS 编译。未解释差异为零。
