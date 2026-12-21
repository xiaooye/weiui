# 动效选型与现有应用

[M7 任务单](../milestones/m7/tasks.md) · [动效设计](motion.md) · [已有持续动效约束](continuous-motion.md)

## 先看实际需求

Dashboard 从列表打开详情时，用户需要认出刚才选了哪张卡。Education 完成练习时，孩子需要看清结果并能立即继续。普通菜单只需交代开关状态。三者都需要可靠的取消、焦点和静态结果，只有部分场合值得加载额外引擎。

**建议先用原生能力完成默认体验。** 组件已有 CSS 继续承担基础进出场。需要交互控制时优先用 Web Animations API。复杂编排先比较 Motion 和 Anime.js 的可选接入成本。下表是取舍依据，不代表已集成。

## 十个外部方案

| 参考                                                                                                                                                              | 最值得借鉴                                           | 在 WeiUI 的取舍                                                                                                |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| [Animate.css](https://github.com/animate-css/animate.css) · [预设与变量](https://animate.style/)                                                                  | 可以直接预览和复用的命名动作，时长、延迟与重复分开调 | 文档做可回放的预设目录。浮层用短淡入，庆祝可选轻弹。避免整张样式表、全局类名、循环播放和大幅甩动进入默认组件。 |
| [Open Props](https://open-props.style/)                                                                                                                           | 缓动、关键帧分开按需取用                             | 沿用 WeiUI 的时长和曲线。把方向、位移、透明度组合成预设，避免把每个组合都固化成 Token。                        |
| [tw-animate-css](https://github.com/Wombosvideo/tw-animate-css)                                                                                                   | 进出状态与缩放、方向等修饰可组合                     | 参考其组合方式。WeiUI 组件仍使用公开状态属性和 CSS 变量，消费端无需 Tailwind 构建链。                          |
| [AutoAnimate](https://auto-animate.formkit.com/)                                                                                                                  | 选择父级即可让直接子项随增删、换位过渡               | 适合稳定键的小列表。虚拟滚动、跨父级、弹性分栏与嵌套滚动先显式确定所有权，避免把节点回收当成新数据。           |
| [Motion](https://motion.dev/docs/animate) · [Presence](https://motion.dev/docs/react-animate-presence) · [布局](https://motion.dev/docs/react-layout-animations)  | 离场保留、布局投影和中途改向，轻量与完整入口分开     | 复杂手势和共享布局的优先对照。保持普通组件可独立安装，React 的对象和生命周期不进入四端协议。                   |
| [Anime.js](https://animejs.com/documentation/timeline/) · [Scope](https://animejs.com/documentation/scope/) · [Layout](https://animejs.com/documentation/layout/) | 时间轴分段、批量撤销、变更前后记录布局               | 适合 Education 的多段奖励与 Composer 的演示。按局部根创建作用域，切页时撤销。优先验证宿主能否直接接入。        |
| [React Spring](https://www.react-spring.dev/docs/components/use-spring)                                                                                           | 连续目标值和控制器                                   | 对照拖动释放与快速反向。已有 spring 缓动只是曲线，无法保存速度。仅在交互确实依赖速度连续性时引入物理求解器。   |
| [Tween.js](https://github.com/tweenjs/tween.js)                                                                                                                   | 由调用者传入时间，分组更新数值                       | 已有帧循环的 Canvas 宿主可复用。DOM 的进出场、焦点和布局仍由组件负责。                                         |
| [GSAP Flip](https://gsap.com/docs/v3/Plugins/Flip/) · [Context](https://gsap.com/docs/v3/GSAP/gsap.context/)                                                      | 跨布局前后状态捕获，成组回收                         | 用作复杂重排参考。现有使用者保留自己的实例。涉及分发时先复核[官方许可](https://gsap.com/licensing/)。          |
| [NumberFlow](https://number-flow.barvian.me/vanilla)                                                                                                              | 数字格式与逐位变化结合，尊重系统偏好                 | 适合仪表盘统计和成绩变化。始终保留格式化后的最终值，辅助技术只读结果，避免逐帧播报。先作为应用配方。           |

## 按相同构建条件看成本

在仓库外单独安装固定版本。Node 26.8.1、esbuild 0.28.2，每个 JS 入口独立打包，浏览器 ESM、ES2022、压缩、React 与 React DOM 外置，体积测量时剥离法律注释。CSS 取 npm 包预压缩文件原样。最后用 Node zlib gzip 等级 9，单位为字节。每行独立计量，入口间有重叠，不能相加推断真实页面成本。

| 包与版本                     | 导出或文件                                | 压缩前文件字节 | gzip 字节 |
| ---------------------------- | ----------------------------------------- | -------------: | --------: |
| animate.css 4.1.1            | animate.min.css                           |          71750 |      5089 |
| open-props 1.7.23            | animations.min.css                        |           3434 |       681 |
| open-props 1.7.23            | easings.min.css                           |           5504 |      1481 |
| motion 15.0.3                | motion/mini 的 animate                    |           8591 |      3294 |
| motion 15.0.3                | motion 的 animate                         |          81390 |     31036 |
| motion 15.0.3                | motion/react 的 motion 和 AnimatePresence |         164184 |     59280 |
| animejs 5.1.0                | animate                                   |          34967 |     14360 |
| animejs 5.1.0                | createTimeline、stagger、createScope      |          50545 |     20149 |
| animejs 5.1.0                | createLayout                              |          71720 |     26336 |
| @formkit/auto-animate 0.11.0 | 默认导出                                  |          10656 |      4194 |
| @react-spring/web 10.1.2     | useSpring、animated                       |          42747 |     17338 |
| @tweenjs/tween.js 25.0.0     | Tween、Group、Easing                      |          12596 |      3606 |
| gsap 3.15.1                  | gsap                                      |          70597 |     27621 |
| gsap 3.15.1                  | gsap 和 gsap/Flip 的 Flip                 |          95338 |     36379 |
| number-flow 0.6.2            | 注册自定义元素的副作用导入                |          15757 |      5229 |

tw-animate-css 1.5.0 的结果随 Tailwind 选用的类变化，未把构建输入计作页面产物。原始记录在工作区相邻的 weiui-m7-evidence 目录，sizes.txt 及 package-lock.json，锁文件 SHA-256 前缀 `ff2da6aa957f`。这些数字不能说明设备帧率、能耗或加载时延。尚未对真实界面进行性能对比。

Animate.css 的 npm 4.1.1 归档内 LICENSE、package.json 和 CSS 文件头标为 MIT。核对时 GitHub 主分支的 [package.json](https://github.com/animate-css/animate.css/blob/main/package.json) 同样标 4.1.1，但[许可文件](https://github.com/animate-css/animate.css/blob/main/LICENSE)写的是 Hippocratic 2.1。此次仅研究用法。若后续要分发第三方实现，应锁定实际文件来源与对应条款，保留所需声明。

## Dashboard 的实验档

以下为 dashboard-cloud `786a63d` 源码观察，路径相对于该仓库。未启动服务、传感器或 GPU 场景。

| 位置                                                     | 现有实现                                                                                                       | 可迁移的决定                                                                                 |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| core/web/tokens.css、docs/waiting.md                     | 按压、面板、庆祝用不同回弹强度。错峰间隔 16 ms，子项有 12 项上限。                                             | 连同时间命名曲线。列表首批少量入场，滚回与相同数据刷新不重播。保留宿主风格差异。             |
| core/web/shell.js、theme.js                              | 导航先更新内容，仅可见面板沿方向进入。封面和主题切换单独用 View Transitions。切换序号隔离旧回调。              | 保持导航栏、播放器与键盘目标稳定。连续返回只接受最近一次提交，能力缺失时直接切换。           |
| core/web/motion.js                                       | 同帧先读后写。最近八帧有三帧超过估算间隔的 1.5 倍时进入繁忙状态。实验档有其他工作时可推迟标了 canWait 的绘制。 | 输入、焦点、状态提交永远不排队等装饰效果。宿主可以提供自己的时钟，普通组件无需启动常驻循环。 |
| core/ui/quality.ts、glass.ts                             | 画质档与动效偏好分开。实验档玻璃最高每像素 12 个样本，静止时无需持续重绘。节电信号会降低预算。                 | 提取可暂停和静态替代的规则。光线采样、设备探测与 GPU 预算留在 Dashboard。                    |
| plugins/depth/web/depth.js、plugins/depth/ui/renderer.ts | 仅在实验档且 feed 可见、允许动态、未休眠和非节电时开启深度封面。深度贴图、共享光源和倾斜都可缺席。             | Card 提供稳定封面区域和静态图。应用按需加载深度层，拒绝授权仍能操作。WeiUI 不读传感器。      |

Education 的 app/Home.tsx 有场景动画偏好，app/frames.ts 管理帧，app/motion/stage.ts 绘制角色。共享偏好时应由应用显式连接 UI 与场景，保留“仅关闭走路和进门”的现有含义。WeiUI 不接管角色、物理或游戏的时间。

## Huashu Design 给 Composer 的启发

[Huashu Design](https://github.com/alchaincyf/huashu-design) 的[时间轴](https://github.com/alchaincyf/huashu-design/blob/main/references/modules/motion.md)、[实时调参](https://github.com/alchaincyf/huashu-design/blob/main/references/tweaks-system.md)与[评审](https://github.com/alchaincyf/huashu-design/blob/main/references/critique-guide.md)适合作为设计流程参考。M8 可把它们收窄到同一个交互的选择与复核。

1. 同一份内容、尺寸和交互起点，可并排看静态、克制与活泼方案。用户能直接保留原状。遵循系统减弱偏好，无法播放的方案用关键状态说明。
2. 以同一事件重播，支持暂停、慢放、拖到中间和中途反向。仅改变预览时钟，真实保存和权限请求不参与重播。
3. 参数面板显示修改前后的预设、时长、方向和错峰上限。选择后只保存可序列化差异，可撤销。导出器不能表示的部分显式提示。
4. 评审先问用户能否认出状态变化、能否立即继续、关闭动态后信息是否完整。视觉偏好由用户选择。剪辑、音轨与视频导出不进入组件依赖。
