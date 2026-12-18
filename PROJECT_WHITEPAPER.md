# CIE AS Physics (9702) Interactive Studio 项目白皮书

> **文档版本**：v8.0（**Classroom Edition 课堂正式版：7.5 精密 2.5D 光具座 + 端面矢量投影仪 + 可调第三片偏振角 $\theta_2$ + 4.3 流体密度连续渐变水色 + 全站 21 实验灵动岛零截断审计** · 上游 PR #8 `ef8fd8e` / `v7.7` 已合入，本次同步发布 `v8.0` 并提交 PR #9）  
> **适用考纲**：Cambridge International AS & A Level Physics (9702) 2025–2027 Syllabus — Topics 1–11（Waves & Superposition · Electricity & D.C. Circuits · Particle Physics · Mechanics & Materials）  
> **在线体验（GitHub Pages）**：<https://ziangqwq.github.io/double-slit/>  
> **上游仓库**：<https://github.com/luy143504-sudo/double-slit>  
> **文档定位**：本文档与当前代码库（`feat/mechanics-as-complete` · `v8.0`）保持 100% 同步，系统阐述多学科架构定位、CIE 9702 全考纲覆盖与超纲红线、四大单元 **21 个全实操交互实验室（64 个考纲子视图、84 组双语预设、0 残余蓝图）** 的物理模型、Apple iOS 26 液态玻璃光学与 visionOS 烟熏玻璃视图栏架构、本地零构建运行与端到端 Chrome CDP 自动化回归基线。

---

## 1. 项目概览与定位

**CIE AS Physics (9702) Interactive Studio（double-slit）** 是一个严格对标 **剑桥国际 AS 物理（9702）2025–2027 考纲 Topics 1–11** 的零构建、原生 ES Modules 交互式数字物理实验室。项目将 AS 物理核心考点转化为高帧率客户端实时仿真实验，帮助学生与教师直观打通「物理图景—图象判读—官方公式—Paper 3 测量误差」完整链路。

仓库采用**主平台 + 归档原型双轨统一规范架构**：
1. **主平台 — 零构建原生 ES Modules 多学科 Web 物理工作室（`index.html` + `styles/` + `src/`）**：无需任何打包工具或后端服务，通过 GitHub Pages 或 macOS 静默启动器（`Open_Physics_Studio.app`）即可在桌面与移动端（`390px+`）即开即用；当前已全量上线 **4 大单元、21 个实操交互实验室、63 个考纲子视图、84 组全双语一键经典预设（全 AS Topics 1–11 零蓝图残余）**，内置 `⌘K` 品牌胶囊切换器与四单元顶栏直达传送胶囊（`Mechanics ↔ Waves ↔ Electricity ↔ Particles`）、实时 `EN / 中文` 双语切换、暖陶瓷纸面 / 暗色墨黑双主题配统一仪器黑舞台、四向联动（滑块 ↔ 活公式 ↔ 底部 HUD ↔ 画布）、Ghost 参考虚线对比、`390px` 紧凑可拖底部抽屉，以及 Apple iOS 26 液态玻璃光学与水珠弹簧引擎。
2. **归档辅助原型 — Python / Streamlit 双缝干涉脚本（`legacy/app.py` + `legacy/requirements.txt`）**：基于 `NumPy` 与 `Matplotlib` 提供 8.3 杨氏双缝干涉的高分辨率单色光条纹与 $I(y)$ 对齐曲线，公式符号已统一为 CIE 9702 官方标准 $\lambda = \frac{ax}{D}$。

---

## 2. 目录结构与版本演进

```text
double-slit/
├── .git/                         # 完整 Git 版本库（保留上游提交历史与独立 PR 分支）
├── index.html                    # 精简应用外壳：CSP & Referrer 安全策略、顶栏品牌切换器、舞台容器与 Snell SVG 滤镜
├── Open_Physics_Studio.app/      # macOS 原生静默启动器（绕开 Terminal/Oh My Zsh，no-store HTTP）
├── Open_Physics_Studio.command   # Terminal 版 macOS 双击启动器（自动分配 8097+ 空闲端口）
├── assets/                       # 站点图标与静态媒体资源（tall-nut.png / tall-nut.ico）
├── LICENSE                       # MIT 开源协议（Copyright (c) 2026 ziang & qwq）
├── README.md                     # GitHub 项目主页说明（四单元全景、交互速查、快速运行与结构）
├── PROJECT_WHITEPAPER.md         # 本项目技术白皮书（v8.0 全同步）
├── styles/                       # 模块化 CSS（5 个文件）
│   ├── tokens.css                # 设计令牌、亮/暗主题变量、双层环境色光晕与 Safari 回退
│   ├── liquid-glass.css          # 水珠(.lg-drop)、锁相胶囊(.tab-pill/.seg-thumb)与折射材质
│   ├── layout.css                # 顶栏/四单元传送胶囊/PopOver/蓝图舞台/检查器/Hero 公式与预设底座
│   ├── controls.css              # 3px 发丝刻度滑块、磁吸停顿、纯 GPU Odometer 滚轮
│   └── mobile.css                # <=640px 响应式双行分组、安全留白与紧凑抽屉隔离样式
├── src/                          # 原生 ES Modules 源码（57 个 .js 文件）
│   ├── main.js                   # 入口：四单元注册、路由恢复、双语同步与 60fps 主循环
│   ├── core/                     # 无循环依赖核心层（6 文件）：dom / audio / registry / state / i18n / theme
│   ├── ui/                       # 通用交互引擎（11 文件）：liquid-optics / liquid-pills / sliders / equations /
│   │                             #   presets / odometer / dyn-pill / stage-shell / mobile-sheet / nav-switcher / panel-builder
│   ├── render/                   # Canvas 绘图原语（5 文件，全链路零 shadowBlur）：
│   │                             #   palette / instruments / circuit-kit / graph-kit / mechanics-kit
│   └── labs/                     # 按 CIE 9702 AS 单元拆分的实验模块
│       ├── waves/                # Topic 7 & 8（7 实操 · 22 视图 · 28 预设 · 完结，11 文件）
│       ├── electricity/          # Topic 9 & 10（6 实操 · 18 视图 · 24 预设 · 完结，9 文件）
│       ├── particles/            # Topic 11（2 实操 · 6 视图 · 8 预设 · 完结，5 文件）
│       └── mechanics/            # Topic 1–6（6 实操 · 18 视图 · 24 预设 · 完结，9 文件）
├── scripts/                      # 零依赖自动化验收（1 个 .mjs 文件）
│   └── qa.mjs                    # 静态语法/ES Module 校验 + Headless Chrome 1366/390px 全回归
└── legacy/                       # 归档 Streamlit 早期双缝原型（app.py / requirements.txt）
```

### 演进里程碑
- **v0.x（上游 `1167466`–`9e80566`）**：由单一 Streamlit 双缝干涉脚本演进为包含 5 个基础物理模块的 HTML5 单文件原型。
- **v1.1（基线 Bug 修复）**：修复原始仓库全部 9 项高分屏 DPR 模糊、渲染错位、状态时钟与物理模型缺陷，并建立初版项目白皮书。
- **v2.0（CIE 9702 全考纲重构 · PR #1）**：严格对齐 2025–2027 考纲，剔除超纲项、统一官方公式符号（$\lambda = ax/D$ 严格区分于 $d\sin\theta = n\lambda$），扩展为覆盖 Topic 7 & 8 全部 9 个小节的 7 大模块。
- **v2.1（信息降噪与双语切换 · PR #2）**：精简界面冗余文字与灰体说明，上线顶部 `EN / 中文` 实时双语切换。
- **v3.0（Studio 视觉与动效重构 · PR #3）**：确立左右分栏大画布 Studio 布局、亮/暗双主题、3D 透视偏振、临界阻尼 Spring 参数缓动与精密等宽坐标标尺层级。
- **v4.0–v4.6（Apple Liquid Glass × 17 子视图 × 方案 C 140ms 切页 × 28 组预设）**：
  - 引入 Snell 定律 SVG `<feDisplacementMap>` 折射、`1:1` 锁相水珠引擎（`SEG_SPRINGS` + `LiquidDrops`，$\zeta \approx 0.18$）、`140ms` 纯 GPU 切页与空闲帧预热；
  - 移除全部 `9702 Exam Key Point` 折叠区（`.kp-box`），将 `.dyn-pill` 改为高对比纯实心胶囊（`backdrop-filter: none`），补齐 28 组全双语一键经典预设。
- **v5.0（「Prism · 棱镜」整体视觉升级 & 移动端专项优化）**：确立 Glass / Paper / Ink 三层材质与三档动效体系、统一仪器黑舞台与光谱主题色、桌面视口锁高 `docH === winH === 880 px`、3px 发丝刻度滑块 + GPU Odometer 滚轮 + 40px 衬线 Hero 杂志公式 + 移动端双行分组与紧凑底部抽屉。
- **v6.0–v6.2（原生 ES Modules 模块化重构 + 四向联动 + Ghost 曲线 + 零依赖 CDP 验收）**：
  - 将原 6,905 行单文件无损拆分为原生 ES Modules 目录结构，上线 `⌘K` 品牌胶囊切换器（`#unitPopover`）、零白光闪烁切页（`stageContentIn`）与 macOS 原生静默启动器 `Open_Physics_Studio.app`；
  - 打通「滑块 ↔ 公式 ↔ HUD ↔ 画布」四向联动、Ghost 参考虚线对比、`Space`/`R` 快捷键、全链路零 `shadowBlur` 双层描边发光与 `scripts/qa.mjs` 自动化验收基建。
- **v6.3–v6.5（Electricity Topic 9–10 全 6 节完结）**：依次上线 `9.1` 电流与漂移速度、`9.2` 电势差与功率、`9.3` 电阻/I–V/电阻率/LDR/NTC、`10.1` 电动势与内阻、`10.2` 基尔霍夫双回路与串并联推导、`10.3` 分压电路与电位计零偏法，配套标准 IEC 电路绘图库 `circuit-kit.js` 与 `no-store` 本地服务。
- **v6.6–v6.7（对称跨单元传送胶囊 + visionOS 烟熏玻璃视图条 + Safari 兼容性加固）**：顶栏增设跨单元传送胶囊，重构画布底部视图条为 visionOS 烟熏透明浮岛与微光状态点，根除 Safari 嵌套 `backdrop-filter` 穿孔白块与跨单元预设串台 Bug，补全 `roundRect` Polyfill 与标准 `mask` 配对。
- **v6.8（Particle Physics Topic 11 全 2 节完结 · 线上基线 `32b860f`）**：上线 `11.1` α 金箔散射 / 核衰变配平 / α 离散与 β 连续能谱、`11.2` 强子夸克拼装器 / β 夸克味变 / 基本粒子考纲图鉴，并串联 `Waves ↔ Electricity ↔ Particles` 三单元直达链路。
- **v6.9–v6.11（Mechanics Topics 1–6 全 6 节完结 + 瑞士极简公式重构）**：依次上线 `2.1` 运动学与抛体、`3.1` 气垫导轨/风洞终端速度/缓冲冲量、`4.1` 力矩力偶与三力矢量三角、`4.3` 流体静压强与浮力、`5.1` 功/能/功率、`6.1` 胡克定律与杨氏模量（全 AS 21 节 0 残余蓝图），并完成全站 `.eq-math` / `.eq-sub-grid` 瑞士分栏公式视觉升级。
- **v6.12（移动端 iOS 原生单屏工作台 App-Shell 重构与全机型/跨浏览器兼容）**：彻底废弃旧版「多层顶栏 + 悬浮抽屉截断公式卡」结构，重构为 `100dvh`（含 `--app-vh` 旧浏览器回退与安全区 `viewport-fit=cover`）零整页滚动单屏工作台——单行极简顶栏 + 四单元 21 实验底部选课面板（Lab Picker）、顶部零截断视图短标签栏、高净空画布（`287px` / 专注模式 `651px`、`touch-action: none` 防误滚）、单行 4 格精密 HUD 与底部三段工作舱（`调参 [含四向联动迷你公式条] | 公式 [含完整提示] | 预设`），完整通过 `320×568`、`360×640`、`390×844`、`430×932` 及横屏多尺寸自动化回归。
- **v7.1–v7.4（「Atelier · 精密工坊」皮肤体系、灵动岛 v2 与老画布工业硬件统一）**：上线 5 套大师级工坊皮肤（Ceramic / Obsidian / Braun / Phosphor / Blueprint）、陀螺仪与光标动态液态玻璃光场、物理状态灵动岛 v2（稳态/临界自动识别 + 声呐脉冲）、程序化拟物机械微声效、平板自适应 Tab 居中、移动端双击画布专注与底栏拖拽切页，全站取消 Reference Trace 按钮并统一电路与早期波动画布工业级硬件质感。
- **v7.5–v7.6（深度物理模型升级：11.1 β+ν 能量分配 · 8.1 定 λ 共振管 · 8.3 开口宽 b 与单缝）**：`11.1` 新增恒定总衰变能 $\beta+\bar{\nu}_e/\nu_e$ 实时速率发射道与等高堆叠柱；`8.1` 新增第 4 视图「定 $\lambda$ 共振管」扫频验证 $\Delta L = \lambda/2$；`4.1` 修正竖直力方向；`8.3` 新增开口宽 `b` 包络、单缝衍射对比与精简右半平面波前。
- **v7.7（品牌署名、CSP 内容安全策略与 MIT 开源协议）**：跨端植入 `Crafted by ziang & qwq` GitHub 署名胶囊，在 `index.html` 部署 `Content-Security-Policy` 与 `Referrer-Policy`，并在根目录新增 MIT `LICENSE`。
- **v8.0（Classroom Edition 课堂正式版）**：重构 `7.5` 为固定黄金 2.5D 精密光学导轨 + 端面矢量投影仪 + 可调第三片偏振角 $\theta_2$；`4.3` 升级流体密度 `600–2000 kg/m³` 连续 RGB 渐变水色；完成全站 472 态中英文灵动岛零截断/零碰撞审计，并接入 `assets/tall-nut` 站点图标。
- **v8.1（8.3 真实毫米比例尺与四档可缩放长光屏）**：将 `8.3 杨氏双缝与单缝衍射` 光具座、光屏、竖标尺、探针 `P`、2D 光扇与 `P` 点叠加视图全面统一为 **100% 真实毫米物理比例尺**（含子像素过采样抗锯齿、$b < a$ 防重叠保护与真 $x$ / $4x$ 卡尺），默认加长光屏至 `±30 mm`（总长 `60 mm`）并新增画布内四档手动缩放胶囊 **`[ − | ±5 / ±15 / ±30 / ±60 mm | + ]`**（支持滚轮缩放，调参锁死坐标轴不跳变），同时将双缝间距 `a` 调整为 `0.20–2.00 mm`（步进 `0.05 mm`）。

---

## 3. CIE 9702 考纲全景映射与边界规范

### 3.1 四单元交付进度与全考纲覆盖对照表

#### 交付进度速览（截至 `v8.0`）

| 单元 | Hash 路由 | 线上基线（上游 PR #8 · `ef8fd8e` / `v7.7`） | 当前版本（`v8.0` · PR #9） | 已上线实操 / 子视图 / 预设 | 待建蓝图 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **Waves & Superposition** (T7–8) | `#waves` | 已上线 · 含 `7.5` / `8.1` / `8.3` | 已上线 · 升级 `7.5` 2.5D 光具座 + `θ₂` | 7 节 · 22 视图 · 28 预设 | 无 |
| **Electricity & D.C. Circuits** (T9–10) | `#electricity` | 已上线 · 完结 | 已上线 · 灵动岛文案精简零截断 | 6 节 · 18 视图 · 24 预设 | 无 |
| **Particle Physics** (T11) | `#particles` | 已上线 · 完结 | 已上线 · 灵动岛文案精简零截断 | 2 节 · 6 视图 · 8 预设 | 无 |
| **Mechanics & Materials** (T1–6) | `#mechanics` | 已上线 · 完结 | 已上线 · `4.3` 密度渐变水色 + 灵动岛零截断 | 6 节 · 18 视图 · 24 预设 | 无 |
| **全站合计** | 4 单元直达互跳 | 21 节实操线上运行 | **21 节全实操通过 QA** | **21 节 · 64 视图 · 84 预设** | **0（AS 完结）** |

#### 全考纲小节映射表（Topics 1–11）

| 单元 | 考纲编号 | 考纲小节 | 模块 ID | 核心子视图 | 核心官方公式与考点 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Waves** | **7.1–7.2** | Progressive waves & CRO | `#m1` | `y–x Wave`（含纵波 C/R）、`y–t (P & Q)`、`I = P/A`、CRO `Live` / `Grid Calipers` | $v = f\lambda$、$T = 1/f$、$\Delta\phi = \frac{2\pi\Delta x}{\lambda}$、$I = \frac{P}{4\pi r^2} \propto A^2$、CRO $T / V_0$ |
| **Waves** | **7.3** | Doppler effect (sound) | `#m2` | `Wavefronts`、`Graphs (fₒ–t & fₒ–vₛ)` | **运动声源 + 静止观察者**：$f_o = f_s \frac{v}{v \pm v_s}$ |
| **Waves** | **7.4–7.5** | EM spectrum & Polarisation | `#m3` | 7 波段交互条、`Optical Bench`（2.5D 导轨 + 端面表盘）、`Vector Scope`、`Malus Graphs (I & A)` | $400\text{--}700\text{ nm}$、$c = 3.0\times 10^8\text{ m s}^{-1}$、CT 切片自然光→线偏振、两片/可调三片（$\theta_1, \theta_2$）马吕斯定律 |
| **Waves** | **8.1** | Stationary waves | `#m4` | `Apparatus`、`Graphical (0–3T/4)`、`Phase & y–t`、`Fixed-λ Resonance` | 反向行波叠加、弦/闭口管/开口管/微波反射、同环 $0^\circ$ / 跨节 $180^\circ$、定 $\lambda$ 调管长共振扫频 |
| **Waves** | **8.2** | Diffraction | `#m5` | `Single Gap`、`w≈λ vs w≫λ`、`Obstacle Edge` | 定性 $w/\lambda$ 扩散与障碍物边缘绕射，$v, f, \lambda$ 均不变 |
| **Waves** | **8.3** | Two-source interference | `#m6` | `Optical Bench`（双缝/单缝对照）、`Superposition at P (y–t)`、`Wavefronts` | 相干性、$\Delta r = n\lambda$ / $(n+\frac{1}{2})\lambda$、$\lambda = \frac{ax}{D}$、开口宽 $b$ 包络与衍射张角、拓展单缝对比 |
| **Waves** | **8.4** | The diffraction grating | `#m7` | `Angular Protractor`、`Flat Screen Lab (2y, D)` | $d = \frac{1}{N\times 10^3}$、$d\sin\theta = n\lambda$、$n_{\max} = \lfloor d/\lambda \rfloor$、$\tan\theta = y/D$、白光光谱 |
| **Electricity** | **9.1** | Electric current & drift | `#e1` | `Microscopic Drift`、`Series Area Change`、`Q = It = Ne` | $Q = It$、电荷量子化 $Ne$、$I = Anvq$、串联变截面 $v_2/v_1 = A_1/A_2$ |
| **Electricity** | **9.2** | p.d. & electrical power | `#e2` | `Energy V = W/Q`、`Series vs Parallel Power`、`P–V / P–I Curve` | $V = W/Q$、$P = VI = I^2R = V^2/R$、串联 $P\propto R$ vs 并联 $P\propto 1/R$ |
| **Electricity** | **9.3** | Resistance, I–V, ρ & sensors | `#e3` | `I–V Curves`、`Resistivity R = ρL/A`、`LDR & NTC` | 欧姆定律、$R = V/I$（非斜率倒数）、灯丝与二极管特性、$R = \rho L/A$、LDR/NTC 负响应 |
| **Electricity** | **10.1** | Practical circuits, e.m.f. & r | `#e4` | `e.m.f. & r Bench`、`V–I Line (V = E − Ir)`、`12 IEC Symbols` | $E = V + Ir$、纵截距 $E$ 与斜率 $-r$、断路 $V = E$、12 项 CIE 标准符号 |
| **Electricity** | **10.2** | Kirchhoff's laws | `#e5` | `2-Loop Solver`、`Series / Parallel Proof`、`Potential Ladder` | 第一定律 $\Sigma I_{\text{in}} = \Sigma I_{\text{out}}$（电荷守恒）、第二定律 $\Sigma E = \Sigma IR$（能量守恒）、电阻公式推导 |
| **Electricity** | **10.3** | Potential dividers & null | `#e6` | `Divider & Slide-Wire`、`LDR / NTC Divider`、`Potentiometer Null` | $V_{\text{out}} = \frac{R_2}{R_1+R_2}V_{\text{in}}$、传感槽位互换、零偏平衡 $I_G = 0$ 与 $V_1/V_2 = L_1/L_2$ |
| **Particles** | **11.1** | Atoms, nuclei & radiation | `#p1` | `α Gold-Foil Scattering`、`Decay Balancer`、`α vs β Spectra` | 库仑大角散射反证枣糕模型、$\alpha/\beta^-/\beta^+/\gamma$ 的 $A,Z$ 守恒、β 连续能谱证明中微子存在 |
| **Particles** | **11.2** | Fundamental particles & quarks | `#p2` | `Hadron Quark Builder`、`β Flavour Change`、`Particle Table` | 六味夸克及反夸克电荷、质子 $uud$ / 中子 $udd$ / 介子 $q\bar{q}$、$d\leftrightarrow u$ 味变、轻子为基本粒子 |
| **Mechanics** | **1.4 + 2.1** | Kinematics & projectiles | `#k1` | `s–t / v–t / a–t Linked`、`2D Projectile (Vectors)`、`Free Fall & Vertical Throw` | SUVAT、$s\text{–}t$ / $v\text{–}t$ 斜率与面积、正交分解 $u_x=u\cos\theta,\ u_y=u\sin\theta$、定性空气阻力、最高点 $v=0,\ a=-g$ |
| **Mechanics** | **3.1–3.3** | Dynamics, momentum & drag | `#k2` | `1D Air-Track Collisions`、`Drag & Terminal Velocity`、`F = Δp / Δt Cushioning` | $p=mv$ 守恒、弹性相对速度 $u_1-u_2=v_2-v_1$、非弹性动能损、阻力与开伞终极速度、缓冲冲量 $F=\Delta p/\Delta t$ |
| **Mechanics** | **1.4 + 4.1–4.2** | Equilibrium, moments & couples | `#k3` | `Beam & Moments`、`Torque of Couple`、`3-Force Triangle` | $M = Fd\sin\theta$、力矩平衡 $\Sigma M_{\text{cw}} = \Sigma M_{\text{acw}}$、偏心转轴力偶矩不变 $\tau = Fd$、三共面力闭合矢量三角形 |
| **Mechanics** | **4.3** | Density, pressure & upthrust | `#k4` | `Hydrostatic p = ρgh`、`Pressure-Diff Upthrust`、`Float, Sink & Apparent W` | $\rho = m/V$、$\Delta p = \rho gh$（表压/总压）、上下压差浮力 $F_u = (p_2 - p_1)A = \rho gV$、浮沉与浸没比 $\rho_{\text{obj}}/\rho_{\text{fluid}}$ |
| **Mechanics** | **5.1–5.2** | Work, energy & power | `#k5` | `Work W = Fs cos θ`、`Ramp Energy Bars`、`Motive Power P = Fv` | $W = Fs\cos\theta$、效率 $\eta$、$\Delta E_p = mgh \leftrightarrow E_k = \frac{1}{2}mv^2$ 能量柱、$P = Fv$ 牵引双曲线与极速 $v_{\max}$ |
| **Mechanics** | **6.1–6.2** | Deformation of solids & Young modulus | `#k6` | `Hooke's Law & ½Fx`、`Wire Young Modulus`、`Stress–Strain Library` | $F = kx$（单/并/串）、弹性势能 $\frac{1}{2}Fx$、$E = \sigma/\varepsilon = FL/(Ax)$、韧性塑性残余 / 脆性骤断 / 橡胶滞回环 |

### 3.2 严格超纲排除边界（Syllabus Guardrails）
为确保完全贴合 CIE AS 9702（2025–2027）而不引入 A2 或其他考局干扰，以下内容被**明确排除**：
- **Waves (T7–8)**：移动观察者多普勒公式及相对论红移；非偏振光过首片偏振片 $I_0/2$ 定量计算；气柱管口末端修正与弦波波速 $v = \sqrt{T/\mu}$；单缝衍射 $\text{sinc}^2$ 与 $\sin\theta = \lambda/b$；分光计机械游标细节。
- **Electricity (T9–10)**：交流电（A.C.）、电容器充放电、电感器、二极管肖克利指数解析式、超 2 回路高阶矩阵解法以及美式锯齿电阻符号（全站统一 IEC 矩形电阻）。
- **Particle Physics (T11)**：放射性指数衰减定律 $N = N_0 e^{-\lambda t}$、半衰期 $t_{1/2}$、质能方程 $E = \Delta m c^2$、奇异数 / 重子数 / 轻子数守恒表及 $W^\pm$ 费曼图（严格遵守「夸克仅考核电荷属性」要求）。
- **Mechanics (T1–6)**：微积分符号 $\int$（统一使用几何面积与斜率表述）、二次空气阻力微分方程解析式、恢复系数 $e$ 以及转动惯量。

### 3.3 系统总体架构图

```mermaid
flowchart TD
    Repo["double-slit 仓库 (CIE 9702 v6.11 Native ES Modules)"]
    Repo --> Shell["入口外壳: index.html + styles/ (5 CSS 模块)"]
    Repo --> Boot["本地启动器: Open_Physics_Studio.app / .command (no-store HTTP)"]
    Repo --> QA["自动化验收: scripts/qa.mjs (静态语法 + Chrome CDP 1366/390px)"]
    Repo --> Legacy["归档原型: legacy/app.py + legacy/requirements.txt"]
    Repo --> Docs["文档: README.md + PROJECT_WHITEPAPER.md"]

    Shell --> Core["src/core/ (dom · state · registry · i18n · theme · audio)"]
    Shell --> UI["src/ui/ (liquid-optics · liquid-pills · sliders · equations · presets · nav-switcher · mobile-sheet · panel-builder)"]
    Shell --> Render["src/render/ (palette · instruments · circuit-kit · graph-kit · mechanics-kit · 零 shadowBlur)"]
    Shell --> Labs["src/labs/ (CIE 9702 四大单元 · 21 实操 · 零蓝图)"]

    Labs --> W["waves/ (T7–8: 7 实操 · 20 视图 · 28 预设)"]
    Labs --> E["electricity/ (T9–10: 6 实操 · 18 视图 · 24 预设)"]
    Labs --> P["particles/ (T11: 2 实操 · 6 视图 · 8 预设)"]
    Labs --> M["mechanics/ (T1–6: 6 实操 · 18 视图 · 24 预设)"]
```

---

## 4. 四大单元物理实验模块详解

### 4.1 Waves & Superposition（Topic 7–8 · 7 大实操 · 21 子视图 · 28 预设 · 已完结）

### 模块 1：7.1–7.2 Progressive Waves, Intensity & CRO（`#m1` / `c1`）
- **顶部模式**：`Transverse`（横波）、`Longitudinal`（纵波）、`CRO`（荧光绿网格示波器，自动切换光学暗房）。
- **5 个子视图**：
  1. `y–x Wave (Distance)`：全画布位移–距离图，支持在画布上**直接上下拖波形改振幅 $A$**、**左右拖探针 $Q$ 改 $\Delta x$**；纵波模式下上方展示水平振动质点、下方实时对齐绘制纵波 $y\text{–}x$ 曲线，自动追踪并标注负斜率过零密部 **C** 与正斜率过零疏部 **R**。
  2. `y–t Time (P & Q)`：同屏绘制质点 `P` 与 `Q` 在 $0\text{--}3\text{ s}$ 内的振动时间曲线，动态标注周期 $T$ 与时间滞后 $\Delta t$ 卡尺。
  3. `I = P/A Intensity`：右侧滑块自动切换为波源功率 $P$ 与传播距离 $r$，左侧展示点波源球面波扩散（可**直接左右拖动探测球壳改 $r$**），右侧同步绘制 $I \propto 1/r^2$ 与 $A \propto 1/r$ 衰减曲线。
  4. CRO `Live Trace`：可调峰值电压 $V_0$、信号频率 $f$、`Time-base`（ms/div）与 `Y-gain`（V/div），实时计算周期占格数与峰值占格数。
  5. CRO `Grid Calipers (T & V₀)`：定格波形并叠加横向 `1T` 与纵向 `V₀` 精密格数测量卡尺。
- **4 组一键预设**：`Antiphase 180°`、`2×A ⇒ 4×I`、`Longitudinal C/R`、`CRO 50 Hz Lab`。

### 模块 2：7.3 Doppler Effect for Sound Waves（`#m2` / `c2`）
- **顶部模式**：`Pass-by`（经过观察者）、`Towards`（逼近）、`Away`（远离）；严格采用 $f_o = f_s \frac{v}{v \pm v_s}$。
- **2 个子视图**：
  1. `Wavefronts`：全幅动态声波波前压缩与拉伸，实时标注前方波长 $\lambda_{\text{front}}$ 与后方波长 $\lambda_{\text{back}}$ 卡尺。
  2. `Graphs (fₒ–t & fₒ–vₛ)`：双栏并列呈现经过观察者的 $f_o\text{–}t$ 阶跃频率图与 $f_o\text{–}v_s$ 非线性特征曲线；采用全量程固定纵轴（$0\text{--}3000\text{ Hz}$），拖动声源频率 $f_s$ 时曲线平滑等比例升降、零量程跳变，并以珊瑚红实线（逼近）对比暖白虚线（远离）。
- **4 组一键预设**：`Ambulance 30 m/s`、`Fast Car Graphs`、`Mach 0.5 (2×fₛ)`、`Receding 100 m/s`。

### 模块 3：7.4 EM Spectrum & 7.5 Polarisation（`#m3` / `c3`）
- **顶部 7.4 交互式电磁波谱栏（`#emBar`）**：点击 7 大波段切换环境折射主题色并查看自由空间波长数量级、真空光速 $c = 3.0\times 10^8\text{ m s}^{-1}$ 与典型应用。
- **模式与 2 个子视图（光学暗房）**：支持 `2 Filters`（$I = I_0\cos^2\theta$）与 `3 Filters (0°→θ→90°)`（$I = I_0\cos^2\theta\sin^2\theta$）：
  1. `3D Optical Bench`：支持自由 3D 轨道旋转视角的透视液态玻璃光路，起偏器左侧以 **6 方位角（$0^\circ\text{--}150^\circ$）+ 端面星形截面 `✳`** 立体呈现四面八方自然光振动，穿透 `Polariser 0°` 后滤为单一竖直平面线偏振光（严格不引入超纲 $I_0/2$ 定量公式）；支持**拖拽玻璃片旋转检偏角 $\theta$**（带 $0^\circ/45^\circ/90^\circ/135^\circ/180^\circ$ 磁吸）与**拖拽空白区 3D 旋转视角（双击复位）**，实时分解透射振幅 $A_\parallel = A_0\cos\theta$ 与阻挡分量 $A_\perp$。
  2. `Malus Graphs (I & A)`：同屏对比光强曲线 $I/I_0 = \cos^2\theta$ 与振幅曲线 $A/A_0 = |\cos\theta|$，支持沿曲线直接横向拖改 $\theta$。
- **4 组一键预设**：`Malus 45° (50%)`、`Crossed 90° (0%)`、`3-Filter 45° Peak`、`I vs A Curve`。

### 模块 4：8.1 Stationary Waves（`#m4` / `c4`）
- **4 种官方实验装置（2×2 分段网格）**：`String`（N—N）、`Closed Pipe`（N—A，仅奇次谐波）、`Open Pipe`（A—A）、`Microwaves`（发射器 + 金属反射板），配 `Show 2 travelling waves` 独立 iOS 玻璃开关。
- **4 个子视图**：
  1. `Apparatus`：实时驻波与两列反向行波叠加动画，支持**点击波形拨弦共振（含音效）**以及**直接拖动右端边界改变长度 $L$**。
  2. `Graphical (0–3T/4)`：严格呈现考纲 8.1(3) 在 $t = 0, T/4, T/2, 3T/4$ 四个时刻的两列反向行波与合波叠加四行对照图，附波节辅助虚线。
  3. `Phase & y–t`：驻波上内置可**直接拖拽的双探针 `X`、`Y`**，下方同步绘制两者 $y\text{–}t$ 时间曲线，直观验证同波腹环内同相（$0^\circ$）、跨波节反相（$180^\circ$）。
  4. `Fixed-λ Resonance`（定 $\lambda$ 共振管）：锁定固定波长 $\lambda$（上方附恒定 $\lambda$ 参考标尺），连续调节管长 $L$（`5–120 cm`）并支持**直接拖拽活塞与扫频曲线**；非共振管长呈现微弱失配抖动，仅当命中共振条件（闭口管 $L = \frac{(2k-1)\lambda}{4}$；开口管/弦/微波 $L = \frac{k\lambda}{2}$，严格不计管口修正 $e$）时亮起高振幅驻波 `N`/`A` 与共振拨弦音效，下方 1:1 对齐的**扫频共振曲线（振幅 $R$ vs $L$）**实时绘峰并自动标注相邻共振差卡尺 $\Delta L = L_2 - L_1 = \lambda / 2$。
- **4 组一键预设**：`String n = 3`、`Closed Pipe f₁`、`Open Pipe Phase`、`Resonance Tube (Fixed λ)`。

### 模块 5：8.2 Diffraction — Ripple Tank（`#m5` / `c5`）
- **3 个子视图**：
  1. `Single Gap`：水波槽单缝衍射，支持**直接上下拖动挡板缝口调整 $w$**（带 $w = \lambda$ 临界磁吸），实时指示比值 $w/\lambda$ 与波速/波长不变性。
  2. `w≈λ vs w≫λ`：上下双水波槽同波长同波速实时对照，直观区分强扩散与近似直线几何阴影。
  3. `Obstacle Edge`：平面波绕过锐利障碍物边缘进入几何阴影区的绕射波前，波长与波速保持不变。
- **4 组一键预设**：`Max Spread w=λ`、`Narrow w < λ`、`Compare w≈λ/w≫λ`、`Obstacle Edge`。

### 模块 6：8.3 Two-Source Interference — Young's Double-Slit & Single-Slit Comparison（`#m6` / `c6`）
- **双模式对照与官方符号**：新增 `Double-Slit`（双缝干涉）与 `Single-Slit`（单缝衍射拓展对照）模式切换，并增设独立 **`Slit width b`（单缝开口宽）** 与双缝间距 $a$ 区分联动；双缝模式严格遵循 CIE 官方 $\lambda = \frac{ax}{D}$ 与 `5-fringe span (4x)`。
- **3 个子视图**：
  1. `Optical Bench`：双缝模式呈现等距干涉条纹与开口宽 $b$ 的虚线衍射包络调制；单缝模式直接对照宽大明亮中央主极大（$\approx 2\times$ 侧纹宽）与对称次级暗淡明纹；画布支持**直接拖动双缝 $a$ / 开口 $b$、观察屏 $D$ 或探测点 `P`**。
  2. `Superposition at P (y–t)`：双缝模式展示两列相干波 $y_1, y_2$ 矢量叠加（配相干开关与振幅比）；单缝模式展示同一波前内 **5 列惠更斯子波的相位错位叠加**，直观对比「两列波叠加 vs 同一波前不同部分叠加」。
  3. `Wavefronts`：左侧入射平面波撞击金属挡板开口，右侧半平面清晰渲染约 7–10 个完整波长的弧形波峰/波谷；开口 $b$ 实时控制衍射扇形张角 $\pm\theta_{\text{spread}}$，双缝腹线（$n\lambda$）与节线（$(n+\frac{1}{2})\lambda$）仅在双扇形重叠干涉区干净呈现。
- **4 组一键预设**：`He-Ne Red 630nm`、`Single-Slit Diffraction`、`Incoherent Test`、`Wavefronts & Gap b`。

### 模块 7：8.4 The Diffraction Grating（`#m7` / `c7`）
- **模式与 2 个子视图（光学暗房）**：支持 `Monochromatic`（单色激光）与 `White Light`（白光连续光谱）：
  1. `Angular Protractor`：量角器光路视图，支持**悬停任意衍射光线高亮检验级数 $n$ 与 $\theta_n$**，自动计算 $d = 1/(N\times 10^3)$、$n_{\max} = \lfloor d/\lambda \rfloor$ 与总亮纹数 $2n_{\max}+1$。
  2. `Flat Screen Lab (2y, D)`：严格还原考纲 8.4(2) 平屏测波长实验，支持调节光栅屏距 $D$，直观呈现平屏上外疏内密的非均匀光斑（$y = D\tan\theta$），**点击任意级光斑测量对称跨度 $2y_n$** 并实时联动 $\tan\theta = y/D \to \lambda$ 推导与 $\sin\theta\text{–}n$ 线性拟合小窗。
- **4 组一键预设**：`300 /mm · Red`、`600 /mm · 2y Lab`、`White Spectrum`、`1000 /mm · Blue`。

### 4.2 Electricity & D.C. Circuits（Topic 9–10 · 6 大实操 · 18 子视图 · 24 预设 · 已完结）
- **9.1 Current & Drift Velocity（`#e1`）**：微观漂移管（`I = Anvq`，区分自由电子逆习惯电流 $I$ 漂移与正离子顺漂移，拖管壁改面积 $A$）、串联变截面（$I_1 = I_2 \Rightarrow v_2/v_1 = A_1/A_2$）、电荷累加 $Q = It = Ne$（斜率三角形与量子化电荷包）；4 组预设 + `#be1g` Ghost。
- **9.2 p.d. & Electrical Power（`#e2`）**：能量转化视图（$V = W/Q$，拖改电压）、串并联功率分配（串联同流 $P \propto R$ vs 并联同压 $P \propto 1/R$）、固定量程 `P–V` / `P–I` 平方曲线；4 组预设 + `#be2g` Ghost。
- **9.3 Resistance, I–V, ρ & LDR/NTC（`#e3`）**：固定 `[-6,+6] V` I–V 曲线仪（欧姆金属 / 白炽灯丝 / 半导体二极管，原点割线强调 $R = V/I$）、$R = \rho L/A$ 可拖拽几何台、LDR 与 NTC 敏感元件双图对照；4 组预设 + `#be3g` Ghost。
- **10.1 Practical Circuits, e.m.f. & r（`#e4`）**：虚线框实际电源（$E$ 串 $r$）与开关/变阻器/端压堆叠柱、固定 `0–6 A / 0–12 V` $V = E - Ir$ 直线（纵截距 $E$ 与斜率 $-r$）、12 项 CIE 标准 IEC 电路符号图鉴；4 组预设 + `#be4g` Ghost。
- **10.2 Kirchhoff's Laws（`#e5`）**：双回路节点电压精确求解器（支持同/反向电源与倒灌电流自动换向、画布拖改中支路 $R_3$）、串并联等效电阻 3 步考纲推导台、回路电势阶梯图（$0\text{–}12\text{ V}$）；4 组预设 + `#be5g` Ghost。
- **10.3 Potential Dividers & Potentiometer（`#e6`）**：定值/滑线双模式分压台、LDR/NTC 传感分压（一键互换上/下槽位与 `0.5 V_in` 阈值线）、电位计与零偏检流计（平衡点 $I_G = 0$ 触发 `SFX.detent()` 机械段落音 + 比值法 $V_1/V_2 = L_1/L_2$）；4 组预设 + `#be6g` Ghost。

### 4.3 Particle Physics（Topic 11 · 2 大实操 · 6 子视图 · 8 预设 · 已完结）
- **11.1 Atoms, Nuclei & Radiation（`#p1`）**：α 粒子金箔库仑双曲线散射仪（平行束 / 单粒子偏转角 + $b$ 拖拽 / 对比汤姆孙枣糕模型）、核素与 $\alpha/\beta^-/\beta^+/\gamma$ 衰变 $A,Z$ 守恒配平台、恒定总能 $\beta$ 与中微子/反中微子能量分配与速率对比工坊（顶栏实时按采样能谱发射快慢各异的 $\beta^\pm$ 与 $\bar{\nu}_e/\nu_e$、左图固定 `0–10 MeV` 连续对称分布与轴上双色互补分割条、右图 `#1–#7 + 当前` 等高堆叠柱齐平 $E_{\text{total}}$ 恒定顶线 + 速率指示）；4 组预设。
- **11.2 Fundamental Particles & Quarks（`#p2`）**：重子（$qqq$）/ 介子（$q\bar{q}$）点击拼装器（自动识别质子 $uud$、中子 $udd$、$\pi / K$ 并校验分数电荷之和）、$\beta^- / \beta^+$ 夸克味变动态演化（$d \leftrightarrow u$）、6 张可点击基本粒子与强子考纲图鉴；4 组预设 + `#bp2g` Ghost。

### 4.4 Mechanics & Materials（Topic 1–6 · 第一/二批本地完成 · 4 实操 + 2 蓝图）
- **2.1 Kinematics & Projectiles（`#k1` · 融入 Topic 1.4）**：三联固定坐标 $s\text{–}t$ / $v\text{–}t$（阴影面积 $= s$）/ $a\text{–}t$ 联动图、二维斜抛与直角分量构造框（智能上下翻侧 + 两轮 AABB 碰撞避让 + 整数原点角 + 定性空气阻力对比）、自由落体与竖直上抛频闪（锁定左/右矢量标签与最高点 $v=0,\ a=-g$）；4 组预设 + `#bk1g` Ghost。
- **3.1 Dynamics, Momentum & Terminal Velocity（`#k2`）**：50%+ 主舞台精密气垫导轨碰撞台（双红外光电门 + 倒角金属滑块 + 质心 `COM` + 可拖时间轴）、自动演进立式气动风洞（顶部整流格栅 + 底部旋转风机 + 绕流流线 + 多瓣降落伞 + 独立右侧受力天平）、双轨同步碰撞测试气囊（`0.28×` 自动慢镜 + 撞后峰值虚线残影同屏对比 + 固定 `0–450 N` 双脉冲）；4 组预设 + `#bk2g` Ghost。
- **4.1 Equilibrium, Moments & Couples（`#k3` · 融入 Topic 1.4）**：精密金属杠杆力矩平衡台（可拖施力点 + 斜拉垂直力臂 $d_\perp = d_2\sin\theta$ 直角标记 + 逆/顺力矩对称柱）、力偶转盘与偏心转轴不变性 3 步实时推导（证明 $\tau = Fd$ 与转轴偏移 $x$ 无关且 $\Sigma F = 0$）、三共面力悬绳空间图与右侧首尾相接矢量三角形（平衡闭合 vs 失衡合力缺口 $R \neq 0$）；4 组预设 + `#bk3g` Ghost。
- **4.3 Density, Hydrostatic Pressure & Upthrust（`#k4`）**：玻璃静水压强液槽（支持表压/总压与可拖探头）+ 固定 `0–5 m / 0–220 kPa` $p\text{–}h$ 线性斜率三角形（斜率 $= \rho g$）、上下表面压差推导浮力台（直接拖改浸没深度 $h_1$ 验证 $F_u = F_2 - F_1 = \rho gV$ 恒定不变）、浮沉条件与视重测力台（冰山漂浮浸没比 $\rho_{\text{obj}}/\rho_{\text{fluid}}$ 与弹簧秤视重 $T = W - F_u$）；4 组预设 + `#bk4g` Ghost。
- **待建考纲蓝图（`#k5`–`#k6`）**：`5.1` 功/机械能与功率 $P=Fv$、`6.1` 固体形变、胡克定律与杨氏模量 $E=\sigma/\varepsilon$（第三批全 AS 收官）。

---

## 5. 前端光学、流体物理、交互与性能工程架构（ES Modules 引擎与样式层）

1. **Snell 折射定律光学引擎（`buildSnellLensMap` + SVG `<feDisplacementMap>`）**
   - 启动阶段（<2ms）在离屏 Canvas 上按苹果超椭圆凸面剖面 $h(t) = (1 - (1-t)^4)^{1/4}$ 与折射率 $n_1 = 1.0 \to n_2 = 1.5$ 数学计算 2D 位移法线贴图（中心平坦零失真、外缘平滑弯折），编码至 `R/G` 通道生成 `#lg-lens-pill`（静态胶囊）、`#lg-lens-slide`（拖动三通道 R/G/B 物理色散放大镜）与 `#lg-lens-drop`（圆形水珠透镜）；
   - 自动检测引擎环境：Chromium/Blink 开启 `html.lg-refract` GPU 折射，Safari / Firefox 优雅回退至高饱和清透毛玻璃（`blur(22px) saturate(230%)`），全平台无破碎模糊。
2. **1:1 锁相一体化水珠弹簧引擎（`SEG_SPRINGS` + `LiquidDrops`）**
   - 所有分段栏（`#tabBar`、`.view-seg`、`.seg`、`.lang-switch`）共享统一欠阻尼简谐弹簧引擎（$k=460, d=7.8, \zeta \approx 0.18$）；激活文字与毛玻璃胶囊本体 1:1 同频锁相移动、旋转与压扁回弹，彻底消除双层割裂；
   - 悬停瞬间触发体积守恒反相震颤与内部涟漪（`.lg-wave-hover`），邻近未激活项触发主胶囊磁吸拉扯，按压激发双环扩散能量波（严格位于文字层下 `isolation: isolate; z-index: -1`），并支持所有分段栏与顶部 Tab 栏的**直接按住拖动滑动切换**；
   - 空闲按钮自动从 `ACTIVE_DROPS` 休眠，零常驻 CPU 占用，并完整兼容 `prefers-reduced-motion: reduce`。
3. **方案 C 极速 `140ms` 切页与零回流渲染管线**
   - 取消新旧双舞台交错叠层 `backdrop-filter` 移动与 `filter: blur()` 逐帧重绘，改为顶部胶囊纯 GPU `transform` 过冲滑行 + 下方舞台 `140ms` 淡入微升（`5px`）；
   - 切页瞬间冻结连续 `<canvas>` 帧重绘 `145ms`（首帧已就绪），配合 `requestIdleCallback` 后台空闲预热其余 6 个模块的高分屏画布缓冲，彻底消除切 Tab 掉帧。
4. **发丝滑块 Odometer、Hero 活公式、双语预设编排与读数联动扫光**
   - 3px 发丝滑块平时隐藏刻度与临界磁吸点，悬停/拖动浮现并在松手 400ms 后淡出；右侧数值与底部数字读数采用纯 GPU 单数字逐位滚动（`setOdoVal`），并联动底部瑞士仪表条受物理影响的读数项自左向右扫出 2px 强调色细线（松手 600ms 淡出）；
   - 公式区采用**瑞士学术极简分栏（无框纸面账本）**排版：主公式以左侧 `2px` 模块光谱竖标锚定并支持自适应紧凑/堆叠档位（`.eq-hero` / `.is-compact` / `.is-stacked`），经虚分隔线与下方 2 列对齐推论网格（`.eq-sub-grid`）及实时等宽数值栏（`.eq-result`）清晰解耦；可左右拖拽调参的变量（`.eq-var[data-scrub]`）以轻量主题色底纹 + 实线底边（分式分子内零底边防撞）区别于仅悬停高亮的因变量，悬停/拖动实时触发四向联动与画布卡尺高亮（`S.hlVar`）；
   - 全站 68 组全双语预设（每模块 4 组）采用与顶栏 `.seg` 同源的 **内凹轻槽（`var(--seg-well)`）+ 4 枚立面液态玻璃实体按键**（待机态即以清晰的「凹槽 + 抬起亮键」区别于平铺背景，搭配等宽 `01 — 04` 频道编号与微指示点；每键均绑定 `attachLiquidDrop` 完整水珠物理与光斑高光，选中态呈现清透液态玻璃高亮与光谱色点亮，兼顾未点击时的功能辨识度与交互灵动感）；点击后通过 `PRESET_ANIMS` 在主 rAF 内以 `40ms` 错峰临界阻尼滑向目标值（总时长 ≤450ms），手动改动任意参数立即中止编排并熄灭激活态；
   - 390px 移动端通过移除 `.module` 的 `contain: layout` 并启用紧凑可拖底部抽屉，使实验舞台常驻上方、单手调参实时可见。
   - 内置 Web Audio API 合成的零依赖触觉微音效（`SFX`，默认静音，可在顶栏一键开启）。
5. **多单元导航、visionOS 烟熏玻璃视图栏、四向联动与零 `shadowBlur` 渲染基建（`v6.0–v6.9`）**
   - **品牌胶囊单元切换器 + 四单元顶栏传送链（[nav-switcher.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/nav-switcher.js)）**：单行顶栏零增级，左上角 `#brandTrigger`（`⌘K` / `Ctrl+K`）原地展开高透毛玻璃 `#unitPopover`，顶栏两侧对称挂载学科主题色传送胶囊，实现 `Mechanics ↔ Waves ↔ Electricity ↔ Particles` 四单元直达互跳（`1366px` 下零横向滚动溢出）；
   - **visionOS 烟熏透明玻璃视图浮岛（[liquid-glass.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/liquid-glass.css)）**：画布底部视图条以微光状态点代替硬框数字，对 `.view-seg .seg-thumb` 显式关闭嵌套 `backdrop-filter` 并以深烟熏晶膜替代白光洗底，彻底杜绝 Safari 穿孔白块；
   - **四向联动、Ghost 对比与键盘操控**：悬停或拖动任意滑块同步点亮官方公式变量（`.eq-var.is-slider-linked`）、底部遥测格（`.hud-item.is-linked`）与画布卡尺；全站主要曲线/实验支持 Ghost 暖白虚线锁存对比及 `Space`（播放/暂停）、`R`（重置）快捷键；
   - **零 `shadowBlur` 纯矢量高帧率基建**：全部实操模块 Canvas 禁用 `ctx.shadowBlur`，统一通过 `strokeGlow` / `fillGlowDot`、`circuit-kit.js`（IEC 符号）、`graph-kit.js`（固定量程平滑曲线与斜率三角形）及 `mechanics-kit.js`（固定方位矢量标签 `labelPos` 与 `drawTagPill`）保证 60fps 清晰绘制。

---

## 6. 归档辅助原型说明（`legacy/app.py`）

`legacy/app.py`（原根目录 `app.py`，v6.0 归档至 `legacy/` 目录）与主平台保持 CIE 9702 符号体系完全一致：
- 侧边栏参数：$\lambda \in [400, 700]\text{ nm}$、$a \in [0.2, 5.0]\text{ mm}$、$D \in [0.5, 5.0]\text{ m}$；
- 指标输出：`Fringe width x = λD / a` 与 `5-fringe span (4x)`；
- 可视化：上方二维条纹采用当前波长单色光 RGB 渲染，并通过 `sharex=True` 与下方 $I = I_0\cos^2(\pi a y / \lambda D)$ 曲线垂直对齐。

---

## 7. 运行、部署、兼容性与质量验收记录

### 7.1 运行与在线分发方式
- **在线免安装访问（推荐 · 手机与桌面）**：直接打开 GitHub Pages 部署地址 <https://ziangqwq.github.io/double-slit/>（当前线上为 `v6.8` / Commit `32b860f`）。
- **本地运行主平台（原生 ES Modules 需经由 HTTP 提供，不可 `file://` 直接双击 `index.html`）**：
  - **macOS Finder 双击（推荐）**：双击根目录 [`Open_Physics_Studio.app`](./Open_Physics_Studio.app) — 静默拉起 `Cache-Control: no-store` 的本地 `ThreadingHTTPServer`（端口 `8097–8196` 自动复用），绕开 Terminal 与 Oh My Zsh 提示；
  - **macOS Terminal 备选**：双击 [`Open_Physics_Studio.command`](./Open_Physics_Studio.command)；
  - **跨平台命令行**：在项目目录运行 `python3 -m http.server 8097` 后访问 `http://127.0.0.1:8097`；
  - **一键全量自动化 QA**：运行 `node scripts/qa.mjs`（需本机安装 Node.js 与 Google Chrome）。
- **归档 Streamlit 辅助原型**：
  ```bash
  python3 -m venv .venv && source .venv/bin/activate
  pip install -r legacy/requirements.txt
  streamlit run legacy/app.py
  ```

### 7.2 浏览器兼容性矩阵

| 浏览器平台 | 四单元仿真与 50 子视图 | 水珠弹簧、编排与移动抽屉 | 液态玻璃材质与兼容加固 |
| :--- | :--- | :--- | :--- |
| **Chrome / Edge / Arc（桌面 & Android）** | 完整支持 | 完整支持 | 完整毛玻璃 + Snell 定律 SVG 边缘折射与拖动色散 |
| **Safari（macOS & iOS）** | 完整支持 | 完整支持 | 自动回退高饱和清晰毛玻璃；`.view-seg .seg-thumb` 禁用嵌套 `backdrop-filter` 根除白块；补齐标准 `mask` 配对与 `roundRect` Polyfill（兼容 Safari < 15.4） |
| **Firefox** | 完整支持 | 完整支持 | 自动回退高饱和清晰毛玻璃；补齐 `mask-composite` 配对与 `roundRect` Polyfill（兼容 Firefox < 112） |

### 7.3 全量质量与性能验收基线

#### 当前 `v6.10` 自动化回归基线（`node scripts/qa.mjs` 退出码 `0`）
- **静态与模块校验**：`56` 个 JS/MJS 文件语法校验与 `405` 条 ES Module 导入导出静态核验通过；`plutil -lint` 与启动脚本 `bash -n` 通过；`waves` / `electricity` / `particles` / `mechanics` 与 `mechanics-kit.js` 全链路零 `shadowBlur`。
- **Headless Chrome 桌面端（`1366×880`）**：
  - 全走查 `Waves (7.1–8.4)`、`Electricity (9.1–10.3)`、`Particles (11.1–11.2)`、`Mechanics (2.1–4.3)` 共 **19 个实操模块** 及 `#mechanics/5.1` 蓝图路由，全部满足 `docH === maxH === 880`、`kpCount === 0`、`.dyn-pill` `backdropFilter === 'none'`、四向联动、Ghost 虚线、`Space`/`R` 快捷键及零截断；
  - 四单元顶栏互跳（`Waves ↔ Mechanics ↔ Electricity ↔ Particles`）通过且 `noTabOverflow = noMechTabOverflow = noElecTabOverflow = true`；Safari 回归防线 `m1FirstPreset === 'Antiphase 180°'`、`m3ThumbBf === 'none'`、`m3ThumbAfterDisp === 'none'` 全部通过。
- **Headless Chrome 移动端（`390×844`）**：`mob`、`mobE1–mobE6`、`mobP1–mobP2`、`mobK1–mobK4` 全部 `overflow === 0`、`.sheet-detent-btn` 圆角胶囊渲染正常、动态底部安全留白在展开/收起两态下均零遮挡；全流程控制台报错与 HTTP ≥400 错误均为 **`0`**。

#### 历史 `v5.0` 专项性能、汉化与移动端工程基线（延续保留）
- **静态语法校验**：`python3 -m py_compile app.py` 与 `node --check`（提取 `index.html` 完整内联脚本）均 **Exit 0** 通过。
- **端到端浏览器全量回归（`1360×880` 桌面 + `390×844` 移动端）**：
  - 全 **7 大模块、20 个考纲子视图、28 组全双语预设**、亮/暗双主题、`EN / 中文` 双语切换全部自动化逐一点击验证通过，零横向溢出与重叠，全程 **控制台 0 报错**；
  - 视口锁高实测：全 7 模块桌面端左右两栏底部误差严格为 **`0 px`**（`docH === winH === 880 px`，零页面滚动条）；
  - 红线守卫校验：`.kp-box` / `.kp-trigger` 数量严格为 `0`；`.dyn-pill` `backdrop-filter === 'none'`；`.float-actions` 无外层椭圆背景（`rgba(0, 0, 0, 0)`），独立圆形水珠按钮清晰锐利；
  - 性能实测：连续 8 次快速切换全 7 Tab 平均 JS 开销 **`7.07 ms`**；8.3 双缝连续 30 步拖动 `λ`（`400 → 700 nm` 含 2D 干涉重绘 + rAF 节流实时变色）在 Headless 软件渲染下平均帧间隔 **`23.8 ms`**；
  - **中文专业化精修**：统一物理教材术语（7.1 行波强度统一为「波强 / 相对强度」以区分光学「光强」、7.3 多普勒「逼近→靠近」、7.4「自由空间→真空波长」「红外线/紫外线」、8.2 顶栏由「单缝衍射」校正为「波的衍射」以避免误指超纲单缝光学衍射），补全画布内全部英文残留图例与卡尺（CRO `格`、多普勒 `前方 λ / 后方 λ`、驻波图形法图例、双缝叠加图例、光栅 `sin θ–n 线性图（斜率 λ/d）`、`线/mm`、`nₘₐₓ` 等），并统一中英文排版标点与提示语；
  - **移动端专项隔离优化（`<= 640px`，桌面端零改动）**：
    1. **双行 Topic 分组顶栏 + 2D 液态玻璃胶囊**：移动端 `#tabBar` 自动分为 Topic 7（`7.1 / 7.3 / 7.5`）与 Topic 8（`8.1 / 8.2 / 8.3 / 8.4`）两行平铺，7 个实验入口无需横滑即可全览直达，`SEG_SPRINGS` 在 `<= 640px` 启用 X/Y 二维水珠弹簧跟踪；
    2. **舞台下置公式/预设区 + 紧凑滚动联动参数抽屉（含方案 A 拖拽指引）**：通过 `syncMobileDockDOM()` 将 `.eq-section` 与 `.preset-box` 响应式迁移至舞台正下方卡片 `.mobile-below-stage`（桌面端 `> 640px` 自动还原至右侧检查器），底部浮层简化为纯参数调节抽屉（`open` 展开调参不遮挡舞台与 HUD，`peek` 收起至底边仅留 52 px 手柄）；支持**下滑看公式自动收起、回顶自动重新展开**的页面滚动/触摸联动；抽屉内部在 `<= 640px` 采用紧凑间距（8.1 四模式栏收拢为单行，配合 `overflow <= 36 px` 尾部变量自动吸收），使 4 滑块视图亦可在 `390×844` 与 `390×760` 下零内滚完整展示全部变量；首次访问约 0.9 s 后触发轻量呼吸下探 `18 px` 弹跳教学（`localStorage` 仅一次），手柄横条在拖动/下探时自动拉宽并点亮模块强调色，支持**点按手柄栏任意区域切换展开/收起**；
    3. **矮画布、触控守卫与切页防抖**：常规画布高 `232 px`、7.5 模块自适应 `196 px`，叠加 `h < 320` / `!twoCol` 窄屏画布守卫消除文字重叠；`<= 640px` 下 `.module.active.is-entering` 改由子级舞台与下方卡片承担 `140 ms` 淡入微升（不在 `.module` 上创建 `transform` 包含块），配合切页首帧同步 `syncMobileSheetPosition(true)` 与双 rAF 过渡解锁，彻底消除切 Tab 瞬间底部参数抽屉从全屏闪跳回半屏的抖动。

---

## 8. v6.0 原生 ES Modules 模块化架构与多学科扩展演进

为支撑从单单元波动实验室扩展至完整的 **CIE AS Physics (9702, 2025–2027) Topics 1–11** 多学科交互平台（优先拓展 Topic 9–10 电学与直流电路），v6.0 在 `feat/modular-studio` 分支上将原 6,905 行单文件 `index.html` 无损重构为零构建、原生浏览器 ES Modules 架构：

### 8.1 模块化项目目录
完整模块化目录结构已统一收拢至第 2 章「目录结构与版本演进」（`54` 个 JS/MJS 文件 + `5` 个 CSS 模块 + `Open_Physics_Studio.app/.command` + `legacy/` 归档原型）。

### 8.2 轻量「品牌胶囊一体切换器（Brand Pill Popover）」、首访引导与零闪烁切页
- **零额外导航栏级数与 Apple `⌃⌄` 可交互指示**：保留单行胶囊顶栏视觉纯净度，左上角 `#brandTrigger` 采用轻量胶囊微底衬与 Apple HIG 上下双箭头 `⌃⌄`（快捷键 `⌘K` / `Ctrl+K`），点击原地弹出独立挂靠于 `<body>` 下的毛玻璃单元浮层（`#unitPopover`，避免嵌套 `backdrop-filter` 模糊失效）；
- **首访一次性指向浮泡（`#unitCoach`）**：首次加载约 `1.2s` 后于 `#brandTrigger` 正下方弹出轻量提示泡（`4.8s` 自动淡出），悬停或点击品牌胶囊即刻收起并写入 `localStorage`（`cie9702_unit_coach_seen`）；
- **机身锁死零白光闪烁切页（1A）**：取消 `.module` 整层透明度关键帧（防止浅色暖白背景瞬间穿透黑色舞台造成白光频闪），让 `.stage-chamber` 与 `.inspector` 全程保持 `opacity: 1`，仅令内部画布与控件执行 `210ms` `stageContentIn` 柔和入场；
- **无缝多单元切换**：支持在 **Waves (T7–8)**、**Electricity (T9–10)**、**Mechanics (T1–6)**、**Particles (T11)** 间即时切换，原地刷新中央 `#tabBar` 与 1:1 锁相液态玻璃胶囊（支持桌面端/移动端双行自动分组），同步更新 `#unit/code` Hash 路由（如 `#waves/8.3`、`#electricity/10.3`），切回 `Waves` 时完整保留 Canvas 与滑块状态。

### 8.3 macOS 本地双击启动（方案 1A）
由于浏览器同源策略禁止 `file://` 协议直接加载 ES Modules `import`，根目录同时提供原生应用 [`Open_Physics_Studio.app`](./Open_Physics_Studio.app)（推荐，静默绕开 Terminal / Oh My Zsh 更新询问，`LSUIElement` 无 Dock 驻留，并复用同工作区已运行服务）与 [`Open_Physics_Studio.command`](./Open_Physics_Studio.command)：自动分配 `8097–8196` 空闲本地端口、拉起 `python3 -m http.server` 并打开默认浏览器，无需任何构建工具，同时保持与 GitHub Pages 原生零构建静态部署 100% 兼容。

### 8.4 模块化重构与 v6.1 质量调优回归验收
- **静态校验**：`plutil -lint Open_Physics_Studio.app/Contents/Info.plist`、`bash -n Open_Physics_Studio.command`、`bash -n Open_Physics_Studio.app/Contents/MacOS/Open_Physics_Studio`、全 `src/**/*.js` `node --check` 与 ES Module 导出/导入一致性审计均 **0 报错**；
- **v6.1 专项调优与 Bug 清零**：
  - 高亮提亮 `#unitPopover`（浅/深色 `brightness(1.12/1.14)`、`94%/92%` 乳白/深灰高透玻璃、桌面宽 `338 px`），并补充打开时的方向键 `↑ / ↓` + `Enter` 选择与后台快捷键隔离；
  - 恢复 [src/ui/sliders.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/sliders.js) `--pct-f` / `.dragging` / `.t-detent-pip.hit` 原生水滴滑块轨道同步，并在 7.1 引入连续相位积分 `M.m1.phase`、`f1` 弹簧、纵波 218 微粒单次批处理与全模块局部 `upd(mod)`（消除切预设跳帧与双倍绘制）；
  - 修复 `8.1`/`8.4` 预设 `extra(S)` 状态传递、`#unit/code` 深度链接清理残留 `.module.active`、`#brandTrigger` `inset` 描边恢复 `docH === winH === 880 px` 零溢出、手机端 `Particles` 单行呈现与 `body.is-blueprint-unit` 底部留白精简，并对齐实心 `.dyn-pill.engaged/.pulse` 微动效；
- **v6.2 交互与工程底座升级**：
  - 修复 [src/ui/mobile-sheet.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/mobile-sheet.js) 底部抽屉把手 DOM 类名（`.sheet-pill` + `.sheet-hint` + `.sheet-detent-btn`），消除移动端原始系统按钮样式；
  - 落地移动端动态底部安全留白（方案 2A：`syncMobileSheetPosition` 按展开/收起态实时写入 `--mob-sheet-pad`，展开为 `sheetH + 18px`、收起为 `70px`，配合 [styles/mobile.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/mobile.css#L45) `.wrap` `padding-bottom` 并防误触收起 `420ms` 惯性锁，确保滑到底部时公式与快速预设 100% 不被抽屉遮挡）；
  - 打通**四向教学联动**（悬停/拖动滑块同步点亮 `.eq-var.is-slider-linked` 官方公式变量与 `.hud-item.is-linked` 遥测格），并新增 **Space** 播放/暂停与 **R** 重置快捷键；
  - 在 7.1（`#b1g`）、7.5（`#b3g`）、8.3（`#b6g`）上线 **Ghost 参考对比曲线**（锁定当前曲线为暖白虚线参考，调参即实时同屏对比）；
  - 新建 [src/ui/panel-builder.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/panel-builder.js) 与 [src/render/graph-kit.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/render/graph-kit.js) 供后续 9.1+ 电学/力学复用，并将 Waves Canvas 全部热路径 `shadowBlur` 替换为双层描边 `strokeGlow` / `fillGlowDot`（`src/labs/waves/` 零 `shadowBlur`）；
- **零依赖自动验收（[scripts/qa.mjs](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/scripts/qa.mjs)）**：`37` 个 JS/MJS 语法与 `187` 条 ES Module 导入导出静态校验、`plutil -lint` 与启动脚本 `bash -n` 全过；Headless Chrome 桌面端 `1366×880`（7 模块 × 14 模式 × 20 子视图 × 28 预设、`docH === winH === 880`、四向联动/Ghost 曲线/快捷键、`EN/中文`、明暗主题、4 单元及 `#electricity/10.3` / `#waves/8.3` 路由）与移动端 `390×844`（`overflow = 0`、`.sheet-detent-btn` 圆角胶囊及展开 `202px`/收起 `70px` 滚到底部零遮挡）全量通过，控制台 **0 报错 / 0 404**。

### 8.5 Topic 9.1 电流与漂移速度实验室（`#electricity/9.1`）上线
- **混合单元引擎兼容**：重构 [src/ui/dyn-pill.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/dyn-pill.js)、[src/ui/presets.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/presets.js)、[src/ui/nav-switcher.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/nav-switcher.js) 与 [src/ui/stage-shell.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/stage-shell.js)，消除跨学科 DOM ID 冲突并支持同一单元内已上线实验（`9.1`）与考纲蓝图页（`9.2–10.3`）无缝共存；
- **三大 CIE 9702 AS 视图 + 双载流子模式（[src/labs/electricity/](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/electricity/index.js)）**：
  - **微观漂移管（`I = Anvq`）**：实时区分自由电子 `−e`（逆习惯电流 $I$ 漂移）与正离子 `+e`（顺 $I$ 漂移），支持拖动管壁调面积 $A$、扫掠体积高亮 $\Delta V = A v \Delta t$ 与铜线 vs 半导体漂移速率对比；
  - **变截面串联（$A_1 \to A_2$）**：严格保持串联电流守恒 $I_1 = I_2$，展示截面减半/线径减半时窄段载流子间距拉大与速率倍增（$v_2 / v_1 = A_1 / A_2$）；
  - **电荷累加（$Q = It = Ne$）**：基于 [src/render/graph-kit.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/render/graph-kit.js) 绘制 $Q\text{–}t$ 曲线与斜率三角形（斜率 $= I$），联动底部量子化电荷包（$e = 1.60\times10^{-19}\text{ C}$）与 Ghost 参考对比；
- **扩展回归验收（`node scripts/qa.mjs` 退出码 `0`）**：`40` 个 JS/MJS 语法与 `222` 条 ES Module 导入/导出校验通过，Waves 与 Electricity 均保持 **0** `shadowBlur`；Chrome 桌面端 `1366×880` 完整走查 `#electricity/9.1`（`docH = maxH = 880`、四向联动、`#be1g` Ghost、Space/R、2 模式 × 3 视图 × 4 预设）与 `#electricity/10.3` 蓝图路由，移动端 `390×844` 下 `overflow = 0`、`.sheet-detent-btn` 与动态底部留白（`pad = 192px` ≥ 抽屉 `174px`）全过。

### 8.6 Topic 9.2 电势差与电功率实验室（`#electricity/9.2`）上线
- **IEC 标准电路基建扩展（[src/render/circuit-kit.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/render/circuit-kit.js)）**：新增 CIE 9702 规范的长细 `+` / 短粗 `−` 电源符号 `drawCellSymbol`、热功率微光矩形电阻 `drawResistorBox` 与圆表头 `drawMeterCircle`（严格不使用美式锯齿电阻）；
- **严格对标 9702 AS 9.2 考纲范围（[src/labs/electricity/power.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/electricity/power.js)）**：
  - **能量转换视图（$V = W / Q$）**：单位库仑电荷携带高度正比于 $V$ 的能量柱进入 $R_1$，经过纯阻负载后能量完全转化为热能（$W = VQ = VIt = Pt$），支持上下拖动画布调节电源电压；
  - **串并联功率分配（$P = I^2R$ vs $P = V^2/R$）**：交互切换「串联同电流 $I$（$P \propto R$，大电阻发热更剧）」与「并联同电压 $V$（$P \propto 1/R$，小电阻发热更剧）」，右侧实时对比 $P_1 / P_2 / P_{\text{tot}}$ 柱状图；
  - **功率平方曲线（`P–V` / `P–I`）**：基于 [graph-kit.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/render/graph-kit.js) 绘制固定量程（并联 `0–12 V / 0–150 W`、串联 `0–4.0 A / 0–80 W`，零坐标跳变）$P = V^2/R$ 与 $P = I^2R$ 抛物线对比、防重叠 $P_1/P_2$ 标记及 `#be2g` Ghost 虚线参考，并配齐 4 组一键预设；
- **开发缓存防抖修复**：`Open_Physics_Studio.app` 与 `Open_Physics_Studio.command` 改用 `Cache-Control: no-store` 的 `ThreadingHTTPServer`，杜绝浏览器混合加载旧缓存 ES Modules；
- **全回归验收（`node scripts/qa.mjs` 退出码 `0`）**：`41` 个 JS/MJS 语法、`235` 条 ES Module 导入导出、零 `shadowBlur` 全过；Chrome 桌面端 `1366×880` 完整走查 `#electricity/9.2`（`docH = maxH = 880`、四向联动、`#be2g` Ghost、Space/R、2 模式 × 3 视图 × 4 预设）与移动端 `390×844`（`overflow = 0`、展开 `pad = 237px` ≥ 抽屉 `219px` / 收起 `70px` 零遮挡）全量通过。

### 8.7 Topic 9.3 电阻、I–V 特性曲线、电阻率与 LDR/NTC 实验室（`#electricity/9.3`）上线
- **IEC 符号扩展（[src/render/circuit-kit.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/render/circuit-kit.js)）**：新增白炽灯泡 `drawFilamentLamp`（圆+交叉×+发热光晕）、二极管 `drawDiodeSymbol`、带圆框与入射光箭头的 `drawLDRSymbol` 以及斜杠曲棍球棒符号 `drawThermistorSymbol`；
- **三大固定量程 CIE 9702 AS 视图（[src/labs/electricity/resistance.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/electricity/resistance.js)）**：
  - **I–V 特性曲线仪（$V \in [-6, +6]\text{ V}$，$I \in [-2.0, +2.0]\text{ A}$）**：支持切换「恒温金属导体」「白炽灯丝（升温晶格离子振动加剧导致 $R = V/I$ 增大）」与「半导体二极管（约 `0.6 V` 正向开启、反向截止）」，绘制原点割线强调考纲重点 **$R = V / I$ 而非切线斜率倒数**，支持 `#be3g` Ghost 虚线叠对比；
  - **电阻率几何台（$R = \rho L / A$）**：实体金属丝长度随 $L$、半径随 $\sqrt{A}$ 缩放，联动 $L$ / $A$（与等效直径 $d$）卡尺及 Ghost 参考线框，支持直接拖动画布右端与管壁调节 $L$ 和 $A$；
  - **LDR 与 NTC 敏感元件（`0–10 kΩ` 固定纵轴）**：左右双图并列实时演示光照增强 $\Rightarrow R_{\text{LDR}}\downarrow$ 与温度升高 $\Rightarrow R_{\text{NTC}}\downarrow$，支持跨图拖拽与 Ghost 参考点对比；
- **全量回归验收（`node scripts/qa.mjs` 退出码 `0`）**：`42` 个 JS/MJS 语法与 `248` 条 ES Module 导入导出校验通过，零 `shadowBlur`；Chrome 桌面端 `1366×880` 完整走查 `#electricity/9.3`（`docH = maxH = 880`、四向联动、`#be3g` Ghost、3 模式 × 3 视图 × 4 预设）与 `#electricity/10.3` 蓝图路由，移动端 `390×844` 下 `overflow = 0`、展开 `pad = 235px` ≥ 抽屉 `217px` 与收起 `70px` 零遮挡全过。

### 8.8 Topic 10.1 实用电路、电动势与内阻实验室（`#electricity/10.1`）上线
- **IEC 符号完善（[src/render/circuit-kit.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/render/circuit-kit.js)）**：新增串联电池组 `drawBatterySymbol`、带斜向箭头的滑动变阻器 `drawVariableResistor` 与单刀开关 `drawSwitchSymbol`；
- **三大 CIE 9702 AS 视图（[src/labs/electricity/emf.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/electricity/emf.js)）**：
  - **内阻实验台（$E = V + Ir$）**：虚线框出「实际电源（$E$ 串联内阻 $r$）」，外接开关（支持一键切换闭合/断路 $I = 0 \Rightarrow V = E$）、滑动变阻器 $R$、电流表 `A` 与端电压表 `V`，右侧固定 `0–12 V` 堆叠柱实时拆分端电压 $V$ 与内阻分压 $Ir$，清晰标注 $E$（非电能→电能）与 $V$（电能→负载）概念区别；
  - **端电压 $V\text{–}I$ 直线（$V = E - Ir$）**：固定量程（`0–6 A / 0–12 V`），标注纵截距 $E$、斜率测量三角形（`-r`）、实时工作点 $(I, V)$ 与内阻分压 $Ir$ 卡尺，支持 `#be4g` Ghost 虚线对比不同内阻/电动势电源；
  - **CIE 9702 AS 电路符号全表**：同屏绘制全部 12 项考纲标准电路符号卡片，点击任意卡片于顶部胶囊实时显示名称与考点用途；
- **全回归验收（`node scripts/qa.mjs` 退出码 `0`）**：`43` 个 JS/MJS 语法与 `261` 条 ES Module 导入导出校验、零 `shadowBlur` 全过；Chrome 桌面端 `1366×880` 完整走查 `#electricity/10.1`（`docH = maxH = 880`、四向联动、`#be4g` Ghost、Space/R、2 模式 × 3 视图 × 4 预设）与 `#electricity/10.3` 蓝图，移动端 `390×844` 下 `overflow = 0`、展开 `pad = 237px` ≥ 抽屉 `219px` 与收起 `70px` 零遮挡全过。

### 8.9 Topic 10.2 基尔霍夫定律与双回路实验室（`#electricity/10.2`）上线与 `10.1` 斜率修复
- **斜率三角形防遮挡修复（[src/render/graph-kit.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/render/graph-kit.js) & [src/labs/electricity/emf.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/electricity/emf.js)）**：修复水平/垂直直角边标签文字压线与叠字问题（加厚深色衬底胶囊并将 `10.1` 实时斜率/截距摘要固定至画布右上角），彻底消除读数遮挡；
- **严格对标 9702 AS 10.2 考纲范围（[src/labs/electricity/kirchhoff.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/electricity/kirchhoff.js)）**：
  - **双回路精确求解器（`solveKirchhoff` + `loop` 视图）**：实时求解节点电压 $V_J$ 与三支路电流 $I_1, I_2, I_3$（满足 $I_1 + I_2 = I_3$ 电荷守恒与回路能量守恒 $\Sigma E = \Sigma IR$）；切换「两电源同向 / 右电源反向」或触发压迫倒灌（如 `12 V` vs `3 V` 导致 $I_2 < 0$）时，方向箭头与电流微粒**自动反转**；支持画布内直接上下拖动中支路负载 $R_3$（或通过公式变量拖拽联动）；
  - **串并联公式实时推导（`derive` 视图）**：同屏切换「串联公式推导（$I$ 相等 + $E = V_1 + V_2 \Rightarrow R_{\text{tot}} = R_1 + R_2$）」与「并联公式推导（$V$ 相等 + $I = I_1 + I_2 \Rightarrow 1/R_{\text{tot}} = 1/R_1 + 1/R_2$）」，右侧 3 步实时数值代入严格对齐 Paper 2 推导踩分点；
  - **回路电势阶梯图（`potential` 视图）**：固定 `0–12 V` 纵轴展示主回路 `B (0V) → +E₁ → J (V_J) → R₃ → 0V` 增益与压降台阶（$E_1 = I_1 R_1 + I_3 R_3$），支持 `#be5g` Ghost 虚线参考对比与 4 组一键预设；
- **全回归验收（`node scripts/qa.mjs` 退出码 `0`）**：`44` 个 JS/MJS 语法与 `274` 条 ES Module 导入导出校验、零 `shadowBlur` 全过；Chrome 桌面端 `1366×880` 完整走查 `#electricity/10.2`（`docH = maxH = 880`、四向联动、`#be5g` Ghost、Space/R、2 模式 × 3 视图 × 4 预设）与 `#electricity/10.3` 蓝图，移动端 `390×844` 下 `overflow = 0`、展开 `pad = 240px` ≥ 抽屉 `222px` 与收起 `70px` 零遮挡全过（控制台 0 报错 / 0 404）。

### 8.10 Topic 10.3 分压电路与电位计零偏法（`#electricity/10.3`）上线 · Topic 9–10 全部完结
- **严格对标 9702 AS 10.3 考纲范围（[src/labs/electricity/divider.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/electricity/divider.js)）**：
  - **分压原理电路（`divider` 视图）**：支持「定值 `R₁ / R₂` 分压（`a`）」与「均匀滑线连续分压 `0–100 cm`（`b`）」双模式切换，左侧实时展示串联回路与分压抽头电压表，右侧固定坐标轴绘制 `V_out–R₂` 或 `V_out–L` 直线曲线及 `#be6g` Ghost 虚线参照，支持直接在画布上拖动分压电阻或滑片 `J`；
  - **LDR 与 NTC 传感分压（`sensor` 视图）**：复用 `calcLDR` / `calcNTC` 阻值模型，点击电路图内双端交换胶囊 `e6CvSwapBot` / `e6CvSwapTop` 一键对调传感器上/下槽位，实时区分「受激发后 `V_out` 升高 vs 降低」并配合右侧固定 `0–12 V` 曲线及 `0.5 V_in` 中点阈值线；
  - **电位计与电流计零偏法（`null` 视图）**：`calcPotentiometer` 实时解算 $V_{AJ} = E_0 \cdot L / 100$ 与中心零位检流计指针偏转电流 $I_G$，当滑片 `J` 移至平衡点 $L_0$（$|L - L_0| \le 0.8\text{ cm}$ 且 $E_X \le E_0$）时触发 `SFX.detent()` 机械段落音并高亮翠绿 **NULL BALANCE（`I_G = 0`，不从待测电源取电流）**，当 $E_X > E_0$ 时给出越界警告；支持切换「比值法 $V_1/V_2 = L_1/L_2$」显示参考刻度 $L_1$，配齐 4 组一键预设；
- **全回归验收（`node scripts/qa.mjs` 退出码 `0`）**：`45` 个 JS/MJS 语法与 `287` 条 ES Module 导入导出校验、零 `shadowBlur` 全过；Chrome 桌面端 `1366×880` 完整走查 `Waves (7.1–8.4)` 全量、`Electricity (9.1–10.3)` 全 6 节（`elec103`：`docH = maxH = 880`、四向联动、`#be6g` Ghost、Space/R、2 模式 × 3 视图 × 4 预设）与 `#mechanics/2.1` 蓝图路由，移动端 `390×844` 下 `mobE6` 实测 `overflow = 0`、展开 `pad = 240px` ≥ 抽屉 `222px` 与收起 `70px` 零遮挡全过（控制台 0 报错 / 0 404）。

### 8.11 顶栏对称单元直达胶囊（#unitJumpBtn）与 visionOS 烟熏透明玻璃视图条（方案 A）
- **对称跨单元传送胶囊（[src/ui/nav-switcher.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/nav-switcher.js)、[src/main.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/main.js)、[styles/layout.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/layout.css#L92-L137)、[styles/mobile.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/mobile.css#L27-L44)）**：
  - 严格独立于 `#tabBar` 的 `.tab` 队列（零干扰 1:1 `#tabPill` 滑动引擎与数字/方向键导航），在 `Waves` 顶栏右侧呈现微橙 `#unitJumpBtn.is-elec`（`⚡ Electricity →` / `⚡ 电学 →`），并在 `Electricity` 顶栏左侧对称呈现微靛蓝 `#unitJumpBtn.is-waves`（`← Waves` / `← 波动`），保留 `LiquidDrops` 水滴弹跳与双语实时同步；移动端 `390px` 下自动折至两行 Tab 右下方，保证 `overflow = 0`；
- **舞台底部 visionOS 烟熏透明玻璃浮岛（[styles/layout.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/layout.css#L484-L600)、[styles/liquid-glass.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/liquid-glass.css#L341-L403)、[src/ui/stage-shell.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/stage-shell.js#L156-L166)）**：
  - 平衡通透感与可发现性：外槽采用烟熏通透玻璃（`rgba(255,255,255,.12) → .05` + `blur(24px) saturate(190%)` + 顶部弧面镜光边 `rgba(255,255,255,.42)`）；`.seg-thumb` 改回柔亮霜透晶块（顶部白光 `30%` + 底部微染主题色光晕 `26%` + 细亮折射边）；
  - 去掉硬框数字，改用 `.view-seg button::after`（`order: -1`，完整保留 `::before` 光泽雾层）在每个视图标签前呈现 `4.5 px` visionOS 状态微光点（当前激活项点亮为学科主题色微光，未选文字保持 `80%` 清透浅白）；切入带子视图的模块时，玻璃外框与激活晶块同步掠过一次柔和的 `850ms` 镜面扫光（`viewSegCue` + `viewThumbGlint`）；
- **全量回归验收（`node scripts/qa.mjs` 退出码 `0`）**：`45` 个 JS/MJS 语法与 `287` 条 ES Module 导入导出校验通过；桌面端 `1366×880` 实测 `Waves` 顶栏单行零裁切（`noTabOverflow: true`）、双向 `#unitJumpBtn` 互跳往返及全站 13 个实操模块全部保持 `docH = maxH = 880`、`#m3`/`#e6` 均渲染状态微光点；移动端 `390×844` 下 `mob`（`insH = 184`, `openPad = 202`, `hasJumpBtn = true`, `overflow = 0`）及 `mobE1–mobE6` 全量通过，控制台 0 报错 / 0 404。

### 8.12 Safari 实机排障与跨浏览器兼容性加固
- **Safari 嵌套 `backdrop-filter` 穿孔白块修复（[styles/liquid-glass.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/liquid-glass.css#L308-L410)）**：
  - 修复 Safari/WebKit 中 `.view-seg`（同时带有 `backdrop-filter` 与 `overflow-x: auto`）内部嵌套 `.seg-thumb` 二次 `backdrop-filter` 触发背景根错采样穿透黑舞台变白的问题：对 `.view-seg .seg-thumb`（含 `.is-sliding`）显式设置 `backdrop-filter: none !important`，禁用其 `::after` 遮罩层，并以深烟熏晶膜渐变替代过亮白光洗底，确保纯白选中文字在 Safari/Chrome/Firefox 均保持高对比度清晰可读；
  - 将全部 3 处仅写 `-webkit-mask` 却配标准 `mask-composite: exclude` 的棱边高光环补齐标准 `mask:` 前置配对，消除 Firefox 与新版 WebKit 边框遮罩失效隐患；
- **隐藏高危 Bug 修复：跨单元 Quick Presets ID 串台覆盖（[src/ui/presets.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/presets.js#L67)）**：
  - 修复 `getPresetBox(mod)` 在 `Electricity` 尚未挂载时因兜底逻辑 `$('pre' + 'e1'.slice(1))` 命中 `Waves` 的 `#pre1–#pre6`，导致首屏 7.1–8.3 预设卡片被覆盖为 `Copper Wire / Doped Silicon` 的串台问题；现严格限定在所属模块 DOM `$(mod)?.querySelector('.preset-box')` 内查找，桌面端与移动端抽屉均零串台；
- **旧版 Safari / Firefox 特性兜底（[src/core/dom.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/core/dom.js#L22-L35)、[styles/tokens.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/tokens.css#L33)、[styles/mobile.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/mobile.css#L19-L96)）**：
  - 补充支持数值与四角数组圆角的 `CanvasRenderingContext2D.prototype.roundRect` Polyfill（防 Safari < 15.4 / Firefox < 112 报错）；补齐 `100vh / 46vh` 与 `overflow-x: hidden` 回退及 `-webkit-mask-image` 顺序规范；
- **全回归验收（`node scripts/qa.mjs` 退出码 `0`）**：`45` 个 JS/MJS、`287` 条导入导出校验全过，新增 `m1FirstPreset === 'Antiphase 180°'` 与 `m3ThumbBf === 'none'` / `m3ThumbAfterDisp === 'none'` 防线全过，桌面 `1366×880` 与手机 `390×844` 零报错零溢出。

### 8.13 Topic 11 粒子与核物理（`#particles/11.1` – `11.2`）上线与三单元直达链路
- **严格对标 CIE 9702 AS Topic 11 考纲红线**：全程严禁引入任何 A2 / 拓展内容（无 $N=N_0 e^{-\lambda t}$、半衰期、质能方程 $E=\Delta m c^2$、奇异数、轻子数/重子数表或 $W^\pm$ 费曼图，严格遵守“夸克仅考核电荷属性”要求）；
- **11.1 原子核与放射衰变（[src/labs/particles/nuclei.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/particles/nuclei.js)）**：
  - **α 粒子金箔散射仪（`scatter`）**：精确解算库仑斥力双曲线轨道 $r(\phi)$ 与最近接近距离 $r_{\min}$，支持「平行 α 束散射」「单粒子偏转角（带 $b$ 卡尺）」「对比汤姆孙枣糕模型（虚线 $<1^\circ$ vs 真实 $>90^\circ$ 弹回）」，可直接上下拖动画布调节瞄准距 $b$；
  - **核素与衰变配平台（`decay`）**：切换 $\alpha / \beta^- / \beta^+$ 衰变实时展示母核/子核核子团簇、释放粒子动画与核子数 $A$ / 电荷数 $Z$ 守恒校验（明确标注 $\gamma$ 辐射不改变 $A$ 与 $Z$）；
  - **α 离散能谱 vs β 连续能谱（`spectrum`）**：固定 `0–10 MeV` 坐标轴，同屏对比 α 单一能峰与 β 连续能谱分布，可左右拖动蓝点观察 $E_\beta + E_\nu = E_{\max}$ 互补能量分摊（直接证明电子(反)中微子存在），支持 `#bp1g` Ghost 叠对比与 4 组一键预设；
- **11.2 基本粒子与夸克模型（[src/labs/particles/quarks.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/particles/quarks.js)）**：
  - **强子夸克拼装器（`builder`）**：切换重子（$qqq$）与介子（$q\bar{q}$），点击画布内任意夸克球循环切换 $u / d / s$（及反夸克），自动识别质子（$uud \Rightarrow +1e$）、中子（$udd \Rightarrow 0$）、$\pi$ 与 $K$ 介子并实时展示分数电荷叠加校验与 `#bp2g` Ghost 对比；
  - **$\beta^- / \beta^+$ 夸克味变视图（`beta`）**：动态演化 $d \to u + \beta^- + \bar{\nu}_e$ 与 $u \to d + \beta^+ + \nu_e$ 转化过程与电荷守恒条；
  - **基本粒子考纲图鉴（`table`）**：6 张可点击卡片总览六味夸克（含反夸克相反电荷）及轻子（$e^-, e^+, \nu_e, \bar{\nu}_e$，基本粒子）与强子分类，配齐 4 组预设与四向联动；
- **三单元顶栏直达链路串联（[src/ui/nav-switcher.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/nav-switcher.js#L266-L331) & [styles/layout.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/layout.css#L146-L163)）**：顶栏胶囊现支持 **`Waves ↔ Electricity ↔ Particles`** 三大已上线单元双向直达（含翡翠绿 `.unit-jump-pill.is-part`）；
- **全回归验收（`node scripts/qa.mjs` 退出码 `0`）**：`49` 个 JS/MJS 语法与 `330` 条 ES Module 导入导出校验通过，三大实操模块零 `shadowBlur`；Chrome 桌面端 `1366×880` 完整走查 `Waves (7.1–8.4)`、`Electricity (9.1–10.3)`、`Particles (11.1–11.2)`（`part111`/`part112`：`docH = maxH = 880`、四向联动、Ghost、`Space`/`R`）与三单元直达互跳（`noElecTabOverflow: true`），移动端 `390×844` 下 `mobP1`（`openPad = 192 ≥ 174`、`peekPad = 70`）与 `mobP2`（`openPad = 148 ≥ 130`、`peekPad = 70`）全部 `overflow = 0`、零报错。

### 8.14 Topic 2–3 运动学与动力学第一批（`#mechanics/2.1` – `3.1`）及四单元顶栏串联
- **严格对标 CIE 9702 AS Topic 1.4 & Topic 2–3 考纲**：将 Topic 1.4 正交矢量分解自然融入 `2.1` 斜抛运动（$u_x = u\cos\theta,\ u_y = u\sin\theta$）；全程不引入微积分符号 $\int$、二次阻力微分方程解析式或恢复系数 $e$，所有图像保持固定坐标轴以防滑块拖动跳变；
- **力学绘图基建（[src/render/mechanics-kit.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/render/mechanics-kit.js) & [src/render/graph-kit.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/render/graph-kit.js)）**：抽象纯矢量高帧率基元 `drawVectorArrow`（支持固定方位 `labelPos` 与 `bounds` 避让，不再随矢量反向翻转压线）、`drawTagPill`、`drawCartBlock`、`drawSpringCoil`、`drawPivot`、`drawAngleArc`（全链路零 `shadowBlur`），`drawCurve` 启用圆角路径连接与抗锯齿渲染；
- **2.1 运动学与抛体（[src/labs/mechanics/kinematics.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/mechanics/kinematics.js)）**：
  - **三联联动图像（`graphs`）**：同步绘制 $s\text{–}t$、$v\text{–}t$（含位移阴影面积填充与斜率切线指示）、$a\text{–}t$（加速/匀速两种模式 + `#bk1g` Ghost 叠对比），支持画布内左右拖拽游标时间（保持 `S.k1T` 在预设切换时稳定锁定）与防压线胶囊读数；
  - **斜抛运动（`projectile`）**：实时绘制真空抛物线、直角分解虚线构造框与整数化原点角度标注，采用上下自动翻转 + 两轮 AABB 碰撞分离布局 $v_x$、$v_y$、$v$ 矢量胶囊，并支持定性开启空气阻力轨迹对比；
  - **自由落体与竖直上抛（`drop`）**：等时频闪采样点阵、左/右方位锁定速度与重力标签及最高点状态注解（$v = 0,\ a = -g$），配齐 4 组一键预设；
- **3.1 动力学、动量与终极速度（[src/labs/mechanics/dynamics.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/mechanics/dynamics.js) & [src/render/mechanics-kit.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/render/mechanics-kit.js)）**：
  - **精密气垫导轨碰撞（`collision`）**：50%+ 主舞台比例、梯形铝型材导轨与毫米刻度、底部支架、16 气孔悬浮微粒与双侧红外光电门（滑块遮光片穿过实时激光闪光）；倒角金属质感气垫滑块配底部微光气垫与质心（`COM`）匀速菱形游标；三模式专属动画（弹性弹簧真实压缩蓄能 / 非弹性锁扣咬合与热声散逸微粒 / 爆炸反冲弹簧与冲击波），导轨下方内置可拖拽碰撞时间轴，配合紧凑双栏实时高亮动量与动能（含热耗散斜纹区）守恒仪；
  - **立式气动风洞与终端速度（`terminal`）**：播放态自动驱动时间 `0 → 16 s` 连续演进并与右侧 `dt = 0.02` RK4 丝滑 $v\text{–}t$ 曲线及滑块实时同步；风洞配备顶部整流格栅、底部旋转涡轮风机、16 条绕舱体与降落伞真实弯曲的气动流线、流线型气动测速舱、多瓣扇形充气降落伞以及独立右侧「受力天平」零重叠矢量槽（$W$ 与 $D$ 彻底告别与伞面重叠），右侧曲线叠加初始斜率 $g$ 虚线参照与实时切线加速度读数；
  - **双轨碰撞测试气囊与冲量（`impulse`）**：`Compare` 模式升级为上下双测试道（上道刚性壁硬碰撞 $\Delta t = 0.12\text{ s}$ 爆红过载 vs 下道柔性多瓣安全气囊鼓胀排气安全卸力），带车载实时过载指示条（G-Meter）的滑车严格贴轨运行（零穿边）；引入**撞击核心窗口 `0.28×` 自动慢镜（`0.3× SLOW-MO`）**、**撞后虚线峰值冲击力残影同屏锁定（`Peak Fₘₐₓ`）**、加长至 `115 px` 的醒目水平冲击力矢量与**上方舞台左右拖拽逐帧慢放 `t`**，与下方固定 `0–450 N` 双脉冲 $F\text{–}t$ 图像（带峰值标点、零平顶裁切）`1:1` 同步追踪，并全面接入 `EN / 中文` 双语画布标注；
- **混合态注册与四单元顶栏全链路（[src/labs/mechanics/index.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/mechanics/index.js) & [src/ui/nav-switcher.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/nav-switcher.js) & [styles/layout.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/layout.css)）**：Mechanics 单元设为 `live`（`2.1–3.1` 实操、`4.1–6.1` 蓝图共存）；在 Waves 顶栏左侧新增天蓝 `.unit-jump-pill.is-mech`（`← Mech`），实现 **`Mechanics ↔ Waves ↔ Electricity ↔ Particles`** 四大单元直达互跳，并微调顶栏胶囊与 Tab 间距以兼容 `1366px` 零横向滚动溢出；
- **全站公式区瑞士极简分栏视觉重构（[panel-builder.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/panel-builder.js)、[equations.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/equations.js)、[layout.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/layout.css)、[mobile.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/mobile.css) 及四单元 `controls.js`）**：
  - 修复 `panel-builder.js` 中 `.eq-box` / `.box-title` 与样式类名断联问题，统一全站 17 个实操实验室为 `.eq-math` / `.eq-kicker` / `.preset-kicker`；
  - 引入 `eqBlock` / `op` / `fn` 语义排版原语与 `.eq-nuclide` 核素上下叠排（修复 `11.1` 衰变式 `A/Z` 在 `sup/sub` 内被裁切问题），主公式采用左侧 `2px` 光谱色竖标与自适应字号（`1.54rem` / `.is-compact` `1.28rem` / `.is-stacked` 双行对齐），下方以虚线分隔 `2` 列对齐 `.eq-sub-grid` 推论网格（`.is-wide` 跨列、`.is-note` 注释降阶），彻底消除多公式粘连、折行错位与原始下划线（`V_out`/`R_LDR`/`E_max`/`p_tot` 等全面转为真上下标）；
  - 区分可拖拽符号（`.eq-var[data-scrub]` 轻量主题底纹 + 实线底边，分式分子内透明底边防与分数线打架）与纯悬停变量，桌面 `1366×880` 全部检查器维持 `scrollHeight === clientHeight === 778` 零内滚、移动端 `390×844` 零横向溢出。
- **全回归验收（`node scripts/qa.mjs` 退出码 `0`）**：`56` 个 JS/MJS 语法与 `405` 条 ES Module 导入导出校验通过，含 `mechanics` 与 `mechanics-kit.js` 在内零 `shadowBlur`；Chrome 桌面端 `1366×880` 下 `mech21` / `mech31` / `mech41` / `mech43`（`docH = maxH = 880`、四向联动、Ghost、`Space`/`R`）、`elecDeep`（`#mechanics/5.1` 蓝图路由）及四单元互跳（`noTabOverflow: true`、`noMechTabOverflow: true`、`noElecTabOverflow: true`）全部通过，移动端 `390×844` 下 `mobK1–mobK4` 全部 `overflow = 0`、动态抽屉零遮挡、零控制台或 HTTP 报错。

### 8.15 Topic 4.1–4.3 力矩平衡与流体静压强/浮力第二批（`#mechanics/4.1` – `4.3`）
- **4.1 力矩、力偶与三力闭合矢量三角形（[src/labs/mechanics/equilibrium.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/mechanics/equilibrium.js) · 融入 Topic 1.4）**：
  - **杠杆力矩平衡台（`beam`）**：可沿杠杆左右直接拖动施力点 $d_1, d_2$，支持垂直施力与斜向施力（实时绘制作用线与垂直力臂 $d_\perp = d_2\sin\theta$ 直角标记）、支点反力 $R$、平滑倾角弹簧与下方逆/顺时针力矩对称柱；
  - **力偶与转轴无关性证明（`couple`）**：机械轮盘受等大反向平行力偶 $\tau = Fd$ 匀速转动，一键切换「偏心转轴偏移 $x$」，右侧 3 步实时推导验证 $F(\frac{1}{2}d+x) + F(\frac{1}{2}d-x) = Fd$ 且合力 $\Sigma F = 0$；
  - **三共面力矢量三角形（`triangle`）**：左侧悬绳空间受力图（可直接拖动绳角 $\theta_1, \theta_2$）与右侧首尾相接矢量三角形（$W + T_1 + T_2 = 0$ 闭合 vs 失衡合力缺口 $R \neq 0$）实时双栏联动，支持 `#bk3g` Ghost 叠对比；
- **4.3 密度、流体压强与阿基米德浮力（[src/labs/mechanics/fluids.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/mechanics/fluids.js)）**：
  - **静水压强深度计（`hydro`）**：左侧玻璃液槽配流体密度配色、动态液面波纹与可上下拖拽各向同性探头，右侧固定 `0–5 m / 0–220 kPa` $p\text{–}h$ 线性图像配金色斜率三角形（斜率 $= \rho g$），支持表压 $\Delta p = \rho gh$ 与总压 $p_{\text{atm}} + \rho gh$ 切换及 `#bk4g` Ghost 对比；
  - **上下压差推导浮力（`upthrust`）**：直接上下拖动全浸柱体改变顶面深度 $h_1$，直观演示顶面压力 $F_1$、底面压力 $F_2$ 同步增长而净差值 $F_u = F_2 - F_1 = \rho gV$ 严格恒定（右侧 3 步实时推导卡片）；
  - **浮沉条件与视重（`float`）**：实时调节 $\rho_{\text{obj}}$ 与 $\rho_{\text{fluid}}$，漂浮时自动平衡于精确浸没比 $\rho_{\text{obj}}/\rho_{\text{fluid}}$（预设冰山 90% 浸没），下沉时支持切换弹簧秤测视重 $T = W - F_u$；
- **顺手修复**：在 [styles/controls.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/controls.css#L10) 补齐 `.seg.hidden { display: none; }`，使无模式切换的子视图（如 `4.3` 上下压差浮力、`2.1` 图像等）检查器顶栏更加简洁。

### 8.16 Topic 5.1–6.1 功与功率及固体形变第三批收官（`#mechanics/5.1` – `6.1` · AS 全考纲完结）
- **5.1 功、机械能与功率（[src/labs/mechanics/energy.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/mechanics/energy.js)）**：
  - **斜拉做功与效率（`work`）**：精密水平导轨滑块支持直接拖拽位移 $s$，实时分解有效分力 $F\cos\theta$ 与摩擦力 $f$；下方固定量程 $(F\cos\theta)\text{–}s$ 图表着色展示输入功面积与热损耗分块，并配右侧能量预算/效率柱及 `#bk5g` Ghost 参照矩形；
  - **曲面轨道机械能转换（`ramp`）**：滚动小球在 $0\text{–}10\text{ m}$ 光滑/含摩擦曲面轨道实时演化（支持画布拖拽定点），右侧四柱实时对比 $E_p$、$E_k$、热损耗 $Q$ 与总能 $E_0$ 守恒基准线，并与底部 Odometer 读数实时同步；
  - **恒功率牵引与极速（`power`）**：上方水平/爬坡路况电动试验车动态展示牵引力 $F = P/v$ 与阻力 $R(v)$ 矢量消长；下方固定 `0–40 m/s / 0–5000 N` 特性曲线绘制恒功率双曲线 $F = P/v$、等面积功率矩形与阻力线交点极速 $v_{\max}$（可拖图扫描速度）；
- **6.1 固体形变与杨氏模量（[src/labs/mechanics/materials.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/mechanics/materials.js)）**：
  - **胡克定律与串并联弹性势能（`hooke`）**：左侧垂直铁架台直观渲染单弹簧（$k$）、双弹簧并联（$2k$）与双弹簧串联（$\frac{1}{2}k$）线圈及可拖拽砝码；右侧固定 `0–25 cm / 0–40 N` $F\text{–}x$ 图像展示弹性势能三角阴影 $\frac{1}{2}Fx$、金色斜率三角形 $k_{\text{eff}}$ 与 `#bk6g` Ghost 对比；
  - **Searle 长金属丝杨氏模量台（`young`）**：内置钢（`200 GPa`）/铜（`120 GPa`）/铝（`70 GPa`）三档金属丝，配备 `100×` 游标放大镜实时追踪毫米级微小伸长 $x$，下方固定 `0–0.40% / 0–400 MPa` $\sigma\text{–}\varepsilon$ 图像叠加金色斜率三角形 $E = \Delta\sigma/\Delta\varepsilon$；
  - **三类材料应力–应变图谱（`curves`）**：同屏切换韧性金属（标注比例极限 $P$、$UTS$ 与平行弹性卸载留下的**永久塑性应变**）、脆性玻璃（线性直达骤断 $\times$ 与试样断裂动画）与高分子橡胶（非线性加载与无缝闭合的**滞回热损耗环**），右侧实时呈现拉伸试样颈缩/断裂/分子链舒展与形变状态卡；
- **全 AS 考纲收官与全回归验收（`node scripts/qa.mjs` 退出码 `0`）**：全站彻底清零待建蓝图，规模达 **`58` 个 JS/MJS 文件、`425` 条 ES Module 导入导出校验、21 个实操实验室、62 个考纲子视图、84 组双语预设**，全链路零 `shadowBlur`；桌面 `1366×880` 全部 21 节实验室（含 `mech51`/`mech61` 与 `#mechanics/6.1` 非蓝图深链）严格锁高 `docH === maxH === 880`，移动端 `390×844` 下 6 个力学 Tab 自动 `3 + 3` 双行均分、`mobK1–mobK6` 全部 `overflow === 0`、零报错。

### 8.17 移动端原生单屏工作台（App-Shell）重构与全机型/跨浏览器兼容（`v6.12`）
- **核心痛点根治（[index.html](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/index.html)、[src/ui/mobile-sheet.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/mobile-sheet.js)、[styles/mobile.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/mobile.css)）**：
  - **极简单行 App 顶栏 + 全考纲选课面板（Lab Picker Sheet）**：`<=640px` 收拢原 4 层导航为单行 `40–46px` 顶栏（`‹ [◉ 5.1 功与能量 ⌄] ›` + `EN/中` + `⋯` 外观/音效/专注模式设置菜单），点击胶囊弹出四单元 21 实验大卡片选课面板，单手 2 步直达任意实验；
  - **高净空沉浸画布 + 全 62 视图零截断短标签 + 专注模式（`⤢`）**：视图条上移至舞台顶缘并按双语映射精炼短签（`320px–440px` 全宽均分零截断）；标准机画布净高由 `232px` 提至 `287px`，开启 `⤢` 专注模式一键扩至 `651px`；`.dyn-pill` 保持纯实心无毛玻璃红线，在移动端仅于触发预设/Ghost 时以底缘轻提示浮现；下方 4 格 HUD 压缩为单行精密数字带；
  - **底部三段标签工作舱（`调参 | 公式 | 预设`）**：彻底淘汰悬浮抽屉压卡片，将控制区重构为固定底舱内部独立滚动（外层零整页滚动 + 画布 `touch-action: none` 彻底杜绝拖拽误滚）；「调参」页顶部常驻一行四向联动迷你主公式条（滑块拖动同步点亮对应变量）+ `40px` 拇指热区滑块；「公式」页呈现完整瑞士极简公式与不截断交互提示；「预设」页支持原地连续点选对比 4 组考试场景；
  - **桌面端零改动保障**：所有移动端容器在 `>640px` 下隐藏，`.mob-dock-body` 采用 `display: contents` 保持桌面 `.inspector` 原始 Flex 结构像素级 0 回归；
- **全机型与跨浏览器加固**：
  - 视口高度三层渐进回退（`100vh` → `visualViewport` 动态 `--app-vh` → `100dvh`）与 `viewport-fit=cover` + 四向 `env(safe-area-inset-*)` 安全区适配，全面兼容 iOS Safari 14+/18、Chrome、Firefox、Samsung Internet 与微信/WKWebView；
  - 禁用 `:has()` 依赖，保持 `.view-seg .seg-thumb` 与 `.mob-dock-tabs .seg-thumb` 均 `backdrop-filter: none` 杜绝 Safari 穿孔白块；
  - 针对超窄/小屏（`320×568`、`360×640`）、标准机（`390×844`）、大屏 Pro Max（`430×932`）及横屏手机（`max-height: 500px` 双栏分屏）专项调优，并在 [scripts/qa.mjs](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/scripts/qa.mjs) 新增多尺寸与 `stageRight <= winW + 1` 严格门禁（`58` 文件、`431` 导入校验、退出码 `0` 全绿）。

### 8.18 「Atelier · 精密工坊」Phase A：5 套大师级工坊材质与液态玻璃光场（`v7.1`）
- **5 套工坊材质皮肤系统（[src/core/state.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/core/state.js)、[src/core/theme.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/core/theme.js)、[src/render/palette.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/render/palette.js)、[styles/tokens.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/tokens.css)）**：
  - 在保持 `data-theme="light|dark"` 100% 向后兼容的前提下，引入 `data-skin` 持久化状态（`localStorage['cie9702_skin']`），提供 5 套风格鲜明且高对比度的精密材质：**Ceramic 温润陶纸**（浅）、**Obsidian 深邃黑曜**（暗）、**Braun / TE 工业钛灰**（阳极微孔灰板 + 国际信号橙 `#ea4b17`）、**Phosphor 示波荧绿**（P31 荧光绿 `#2ef295` + 深绿玻璃 CRT 微扫线暗房）与 **Blueprint 工程蓝图**（克莱因蓝双层建筑制图方格纸 + 象牙白/柠黄高亮）；
  - 全部 21 节实验画布通过 [src/render/palette.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/render/palette.js) 缓存键 `skin:mod` 自动同步网格、坐标轴、标尺与主色，同时保留物理光谱模块（`λ` 激光波长等）的真实色彩与全链路零 `shadowBlur` 红线；
  - 桌面端在 `#unitPopover`（`⌘K` 菜单）底部嵌入 5 色盘试色条（不占用顶栏宽度，保持 `1366px` 下 `#tabBar` 零溢出），移动端在 `#mobSettingsPop`（`⋯` 菜单）顶部提供单排 5 色盘即点即切；顶栏日/月按钮保持浅/深快捷互切；
- **陀螺仪与光标液态玻璃动态光场（[src/ui/liquid-optics.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/liquid-optics.js)、[styles/liquid-glass.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/liquid-glass.css)）**：
  - 新增按需 rAF 缓动引擎 `initGyroLightField()`（静止时自动停帧，零后台能耗，遵循 `prefers-reduced-motion` 与 `document.hidden` 挂起），桌面端响应全局 `pointermove`、移动端响应 `deviceorientation`（并在 iOS 13+ 首次点击菜单时温和请求权限）；
  - 实时驱动 CSS 变量 `--gx` / `--gy` / `--light-ang` 与 `--orb-x` / `--orb-y`，让 `.lg-surface::after`、`.tab-pill::after` / `.seg-thumb::after` 的液态玻璃折射斜棱与双层 `.ambient-orb` 背景光晕随视角产生细腻纯 GPU 视差；
- **验收**：[scripts/qa.mjs](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/scripts/qa.mjs) 新增桌面 5 皮肤切换 + 光场角度更新校验与移动端 5 皮肤零溢出校验，全量通过（`58` 文件、`432` 导入校验、退出码 `0`、`ok: true`），并通过 Headless Chrome 双端截图目视核验。

### 8.19 「Atelier · 精密工坊」Phase B：物理状态灵动岛、拟物微声效与移动端手势（`v7.2`）
- **物理状态灵动岛（[src/ui/dyn-pill.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/dyn-pill.js)、[src/ui/presets.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/presets.js)、[styles/layout.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/layout.css)）**：
  - 严守 `.dyn-pill` 纯实心无毛玻璃红线（`backdrop-filter: none !important`），新增自动物理临界态识别与显式 `triggerDynIsland()` API：全站 21 节实验达到同相/反相/共振/平衡/零偏/守恒/终端速度等稳态时自动亮起翡翠 `LOCK / 稳态` 徽标，达到消光/相消/屈服/断裂/短路/下沉等临界态时亮起橙色 `LIMIT / 临界` 徽标，触发一键预设与移动端专注模式时分别弹出 `PRESET / 预设` 与 `FOCUS / 专注` 弹性胶囊形变（`.is-island-morph`）；
- **拟物机械微声效与微震动（[src/core/audio.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/core/audio.js)）**：
  - 零音频文件全程序化 Web Audio 物理音效升级：`SFX.tick()` 加入 `6ms` 带通滤波瞬态噪声模拟游标机械棘齿、`SFX.detent()` 升级为低频金属机身共振 + 双谐波锁扣、`SFX.switchClick()` 模拟 Braun/Leica 两段拨动开关、`SFX.chime()` 为灵动岛关键物理状态提供柔润双音提示、`SFX.pluck()` 补充驻波弦二次泛音；支持 `SFX.haptic()` 在 Android 设备触发轻量触感微震动；
- **移动端原生手势与细微过渡动效（[src/ui/mobile-sheet.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/mobile-sheet.js)、[src/ui/liquid-pills.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/liquid-pills.js)、[styles/mobile.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/mobile.css)）**：
  - **双击画布**：免寻按钮一键进入/退出全净空专注大画布（自动过滤画布拖拽与按钮点击，并弹出 `FOCUS` 灵动岛提示）；
  - **底舱横向滑动**：在 `.mob-dock-body` 左右轻扫平滑切换 `调参 ↔ 公式 ↔ 预设`，严格屏蔽滑块（`input` / `.t-slider`）、分段胶囊（`.seg`）与可拖拽公式变量（`.eq-var[data-scrub]`），绝不劫持调参手势；
  - **GPU 微过渡**：切换全站 62 个子视图（`.canvas-wrap.is-view-pop`）与移动端底舱三标签（`.mob-dock-body.is-tab-pop`）均增加 `160ms` 轻量无重排淡入上浮动画（遵循 `prefers-reduced-motion`）；
  - **平板端（`641–1180px`）自适应 Tab 栏居中**：在 [src/ui/stage-shell.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/stage-shell.js) 新增 `centerActiveTabIfOverflow()` 自动检测 `#tabBar.scrollWidth > clientWidth + 2`：未溢出时（桌面端与 2-Tab 粒子单元）完全保持原状；溢出时自动平滑将当前激活 Tab 滚至可视区正中、按左右剩余滚动量动态添加渐隐边缘蒙版（`.has-fade-left / .has-fade-right`），并放行原生横滑与鼠标滚轮横滚；
- **验收**：[scripts/qa.mjs](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/scripts/qa.mjs) 新增灵动岛语义徽标 + 零毛玻璃门禁、平板 `758×770` 溢出居中/非溢出原状断言、双击画布进出专注模式与底舱横滑切页断言，全量通过（`58` 文件、`434` 导入校验、退出码 `0`、`ok: true`）。

### 8.20 精简舞台工具栏与移动端可拖切换栏（`v7.3`）
- **全站保持原生极简发丝滑块**：保留所有参数统一的 3px 发丝刻度滑块与磁吸卡点体验，视觉克制纯粹；
- **全站取消 Reference Trace 按钮**：清理四大单元共 17 枚 Reference Trace（`b*g / be*g / bp*g / bk*g`）浮动按钮，右上角舞台工具栏精简为 `播放/暂停 · 复位 · (专注)`，大幅降低画布视觉干扰；
- **移动端 `Controls | Formula | Presets` 底栏支持液态拖动切换**：在 [src/ui/mobile-sheet.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/mobile-sheet.js) 为 `.mob-dock-tabs` 绑定 `bindLiquidSlideBar()` 与 `attachLiquidDrop()`，配合 `touch-action: pan-y`，支持手指直接按住胶囊左右拖拽平滑切页（同时保持 `.seg-thumb` 零毛玻璃红线）；
- **验收**：[scripts/qa.mjs](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/scripts/qa.mjs) 新增全站零 Reference Trace 按钮门禁与移动端 `.mob-dock-tabs` 拖拽切页校验，全量通过（`58` 文件、`434` 导入校验、退出码 `0`、`ok: true`）。

### 8.21 「Atelier · 精密工坊」Phase D：灵动岛 v2 质感升级与老画布工业硬件统一（`v7.4`）
- **物理状态灵动岛 v2（[src/ui/dyn-pill.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/dyn-pill.js)、[styles/layout.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/layout.css)、[styles/mobile.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/mobile.css)）**：
  - 严守零毛玻璃实心红线（`backdrop-filter: none !important`），升级深邃哑光黑曜机身（`#0e1016` + 顶部金属高光边 + 立体悬浮投影）、声呐扩散脉冲信标（`.dyn-dot::after`）、稳态/预设态 3 柱微声波指示器（`.dyn-eq`）、定时事件底缘 Live Activity 倒计时细线（`.dyn-prog`）、文案切换微淡入（`.dyn-txt.is-swap`）与临界抖动反馈；
  - 同步修复 `641–980px` 平板端 `.dyn-slot` 绝对定位与章节副标题重叠问题，改为弹性流居中排版，彻底零重叠；
- **老画布工业级硬件视觉统一（零 `shadowBlur` · 严格 IEC 规范）**：
  - **电路组件库（[src/render/circuit-kit.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/render/circuit-kit.js)、[src/labs/electricity/kirchhoff.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/electricity/kirchhoff.js)）**：全站 IEC 矩形电阻升级为哑光陶瓷渐变本体 + 金属端帽倒角 + 顶部高光棱，接线点升级为带内孔高光的精密金属接线柱，电流/电压表升级为双圈金属仪表表盘；`10.2` 基尔霍夫底部守恒汇总条增加窄屏精简格式，移动端 `390px` 零截断；
  - **早期波动画布（[double-slit.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/waves/double-slit.js)、[stationary.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/waves/stationary.js)、[doppler.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/waves/doppler.js)、[progressive.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/waves/progressive.js)）**：`8.3` 升级氦氖激光器金属筒、拉丝钢双缝板、毫米刻度光具座导轨与滚花滑块；`8.1` 升级带底座法兰的振动桥柱、黄铜弦枕、滚花拖柄与玻璃共鸣管壁；`7.3` 升级声源发射舱与精密麦克风探头；`7.1` CRO 升级 Tektronix 风格嵌入式示波器金属外框、四角校准螺丝与 `CH1 / TB / TRIG AUTO` 状态抬头；
- **验收**：[scripts/qa.mjs](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/scripts/qa.mjs) 全绿通过（`58` 文件、`434` 导入校验、退出码 `0`、`ok: true`），并经桌面 `1366×880`、平板 `758×770` 与手机 `390×844` 实拍核验。

### 8.22 Topic 11.1 恒定总衰变能 $\beta$ 与(反)中微子共享能量及速率差异升级（`v7.5`）
- **三模式对称考纲重构（[src/labs/particles/config.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/particles/config.js)、[src/labs/particles/controls.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/particles/controls.js)）**：
  - 将 `11.1` 视图 3 顶部三模式升级为 `α vs β | β⁻ + ν̄ₑ | β⁺ + νₑ`，在展示 $\alpha$ 离散峰与 $\beta$ 连续能谱对比的同时，完整区分 $\beta^-$ 释放**反中微子 $\bar{\nu}_e$** 与 $\beta^+$ 释放**中微子 $\nu_e$**；同步切换活公式（$E_{\text{total}} = E_{\beta^\pm} + E_{\bar{\nu}/\nu}$）、底部 4 格 HUD（新增 `β 相对速率 Slow / Med / Fast`）及对应双语预设；
- **三联联动画布可视化（[src/labs/particles/nuclei.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/particles/nuclei.js) · 零 `shadowBlur`）**：
  1. **顶部实时 $\beta$ 速率发射道（`drawEmitterLane`）**：按 $\beta$ 连续能谱真实概率拒绝采样发射 $\beta^\pm$（飞行速度与尾迹长度随 $\sqrt{E_\beta}$ 明显快慢有别）与伴飞 $\bar{\nu}_e/\nu_e$，直观建立「$E_\beta$ 不同 ⇒ 粒子发射速率不同」物理图像；
  2. **左侧对称连续分布图（`drawSpectrumPlot` · 固定 `0–10 MeV`）**：同屏叠绘 $\beta$ 实线分布与中微子互补虚线分布 $N(E_{\text{total}}-E)$，横轴贴合双色互补分割条直观标定 $E_\beta + E_{\bar{\nu}/\nu} = E_{\text{total}}$，支持直接拖动探针；
  3. **右侧恒定总能等高堆叠柱（`drawStackedBarsPanel` · `#1–#7 + 当前`）**：每发衰变柱底段绘制 $E_\beta$（青/玫红）、顶段堆叠中微子分担的 $E_{\bar{\nu}}/E_\nu$（紫），全部柱顶严格齐平金色水平虚线 **$E_{\text{total}} = \text{const}$**，柱底附 1–3 级速率箭标（`› / ›› / ›››`）；移动端 `390×844` 自动切换单栏高净空布局且同样支持横向拖拽微调；
- **验收**：经 Desktop `1366×880` 三模式 + Mobile `390×844` Headless Chrome 实拍核验，同步校准曲线归一化峰值 `0.2862/0.315` 消除顶部削平，并运行 [scripts/qa.mjs](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/scripts/qa.mjs) 全绿通过（`58` 文件、`434` 导入校验、退出码 `0`、`ok: true`）。

### 8.23 Topic 8.1 定波长 $\lambda$ 可变管长共振管与 4.1 竖直力校准（`v7.5`）
- **第 4 子视图与模式架构（[src/labs/waves/{config,template,controls,stationary}.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/waves/stationary.js)、[src/ui/mobile-sheet.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/mobile-sheet.js)）**：
  - 在 `8.1` 底部视图条新增 `Fixed-λ Resonance`（`定 λ 共振管`，手机端短标签 `定λ共振`），完全保留原有 3 个固定谐波视图，并在首次切换时默认进入经典 `Closed Pipe`（亦支持切换 `Open Pipe` / `String` / `Microwaves` 对比 $\frac{(2k-1)\lambda}{4}$ 与 $\frac{k\lambda}{2}$）；
  - 参数区自动将 `Harmonic n` 切换为 `Fixed λ (20–80 cm)`，并将管长扩展为精细连续调节 `L (5–120 cm, step 0.5 cm)`，严格遵守 CIE 9702 AS 考纲**零管口末端修正 $e$**；
- **1:1 垂直对齐双区画布（零 `shadowBlur` · 固定坐标轴 · 动画净化）**：
  1. **上半区玻璃共振管**：全轨道固定 `0–120 cm` 比例尺（顶部配有 `Fixed λ (const)` 参考标尺，拖动活塞时波长像素尺度恒定不变）；改用直驱目标波长 `S.lam4` 消除拖动 `Fixed λ` 穿越中间假共振的“幽灵闪烁”，默认关闭 `Show 2 travelling waves`（手动开启时按 `Awave × 0.5` 等比缩放不反客为主），非共振态平滑过渡为低幅失配弱波，命中共振管长 $L_k$ 瞬间点亮驻波包络、`N / A` 标记、右侧响度柱满格、翡翠 `LOCK` 灵动岛与共振泛音；
  2. **下半区扫频探索共振曲线（振幅 $R$ vs 管长 $L$ · 固定 `0–120 cm` × `0–100%`）**：重置或更改 $\lambda$ 后不画 `±1 cm` 残留蓝柱（仅保留垂直对齐虚线与当前光标圆点），仅在实际拖动活塞或 `L` 扫过 $\ge 1.5\text{ cm}$ 区间时描出曲线并自动“钉出”发现的共振峰（$L_1, L_2, L_3 \dots$），集齐相邻两峰即弹出金色卡尺直观验证 Paper 3 核心实验结论 **$\Delta L = L_2 - L_1 = \lambda / 2$**；
  3. **灵动岛稳态精准判别**：非共振提示显式绑定中性状态 `{ tone: null, badge: '' }`，避免 `"resonance peaks"` 文案误触发 `LOCK` 徽标与声波条；
- **Topic 4.1 杠杆平衡竖直力修正（[src/labs/mechanics/equilibrium.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/mechanics/equilibrium.js)）**：
  - 修复 `4.1`（`Vertical (90°)` 模式）下右侧力 $F_2$ 随杠杆倾角 `tilt` 偏转的错误：竖直模式下 $F_2$ 与左侧 $F_1$ 一样保持严格竖直向下（`Math.PI / 2`）；而在 `Angled (F d sin θ)` 模式下保留 $\theta$ 相对杠杆的几何定义（$d_\perp = d_2 \sin\theta$）；
- **验收**：经 Desktop `1366×880`（未共振 / 调波长 `58 cm` 净化态 / 闭口管共振 / 开口管共振 / `4.1` 倾斜竖直力）与 Mobile `390×844` 实拍目视核验通过，[scripts/qa.mjs](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/scripts/qa.mjs) 新增桌面 `8.1` 定 $\lambda$ 共振管断言及 `320×568` 四视图零截断检验，全绿通过（`58` 文件、`434` 导入校验、退出码 `0`、`ok: true`）。

### 8.24 Topic 7.5 真 3D 可旋转偏振与 Topic 8.3 开口宽 `b` / 单缝对比 / 精简波前升级（`v7.6`）
- **7.5 可旋转真 3D 偏振光路（[src/labs/waves/polarisation.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/waves/polarisation.js)、[controls.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/waves/controls.js)）**：
  - 将固定伪斜视升级为带透视缩比的 `yaw + pitch` 3D 轨道相机（拖玻璃盘调 $\theta$、拖空白处自由旋转 3D 视角、双击/复位按钮回正）；
  - 在 `Polariser 0°` 左侧按深度排序渲染 **6 方位角（$0^\circ\text{--}150^\circ$）立体振动波面 + 端面星形截面 `✳`**，穿透 `Polariser 0°` 后被滤波为唯一竖直平面（$0^\circ$）线偏振光，严格不引入超纲 $I_0/2$ 定量公式；
- **8.3 开口宽 `b`、单缝衍射拓展对照与重构波前模型（[src/labs/waves/{config,template,controls,double-slit}.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/waves/double-slit.js)、[src/ui/mobile-sheet.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/mobile-sheet.js)）**：
  1. **光具座与 `b` 包络调制**：新增 `Double-Slit | Single-Slit` 切换与 `Slit width b (0.05–0.35 mm)` 滑块（同步支持画布直接拖拽缝口），双缝下保持 CIE 官方 $\lambda = ax/D$ 条纹间距并叠加 `b` 控制的虚线衍射包络，单缝下醒目对照中央主极大（$\approx 2\times$ 侧纹宽）；
  2. **P 点本质对比**：单缝模式下于视图 2 绘制来自同一单缝波前的 **5 列惠更斯子波相位错位叠加**，呼应教学对比图本质区别；
  3. **右半平面精简波前**：`Wavefronts` 视图改为左侧平面波入射金属双缝/单缝挡板 + 仅在右侧半平面清晰扩散约 7–10 个波长的波峰/波谷弧线，缝宽 `b` 直接控制衍射张角 $\pm\theta_{\text{spread}}$ 与重叠干涉区域，仅渲染主级次腹/节线（`|k| ≤ 2`）告别满屏杂线；
- **验收**：经 Desktop `1366×880`（`7.5` 默认与旋转视角、`8.3` 双缝/单缝光具座与波前模型）及 Mobile `390×844` 实拍目视核验，[scripts/qa.mjs](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/scripts/qa.mjs) 新增 `ds83` 与 `mobM6` 断言全绿通过（`58` 文件、`434` 导入校验、退出码 `0`、`ok: true`）。

### 8.25 品牌署名、CSP 内容安全策略与 MIT 开源协议（`v7.7`）
- **跨端 `Crafted by ziang & qwq` GitHub 署名微标（[src/ui/mobile-sheet.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/mobile-sheet.js)、[styles/layout.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/layout.css)、[styles/mobile.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/mobile.css)）**：
  - 桌面端与平板端置于右侧检查器 `.inspector` 最底角右下角（`11.5px` 等宽克制胶囊 + GitHub Mark SVG 图标，单行 `white-space: nowrap` 直达仓库 `https://github.com/ziangqwq/double-slit`）；
  - 移动端（`<=640px`）自动隐藏检查器底角署名，分别在 `⋯` 设置菜单（`#mobSettingsPop`）底栏与底部选课面板（`#mobLabPicker`）底缘展示同款居中/右对齐胶囊，兼顾极简净空与多端可达性；
- **浏览器内容安全策略（CSP）与 Referrer 加固（[index.html](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/index.html#L5-L7)）**：
  - 添加 `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'">` 与 `<meta name="referrer" content="strict-origin-when-cross-origin">`，全面封堵外域脚本注入与 `<object>` 插件风险，同时兼容液态玻璃 SVG 折射贴图的 Canvas PNG `data:` URI 与零内联 `<script>` 架构；
- **MIT 开源协议与主页同步（[LICENSE](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/LICENSE)、[README.md](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/README.md)）**：
  - 根目录新增标准 MIT `LICENSE`（`Copyright (c) 2026 ziang & qwq (ziangqwq)`），并在 [README.md](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/README.md) 顶部徽章栏与目录树同步标注；
- **全量回归验收**：[scripts/qa.mjs](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/scripts/qa.mjs) 全绿通过（`58` 个 JS/MJS 文件、`434` 条导入导出校验、退出码 `0`、`ok: true`），桌面端 `1366×880` 与移动端 `320–430px` 零 CSP/控制台报错、零溢出，并经双端实拍截图核验署名胶囊单行无换行与无遮挡。

### 8.26 Topic 7.5 精密 2.5D 光具座重构、第三片角度 $\theta_2$、4.3 密度渐变水色与全站灵动岛防截断审计（`v8.0`）
- **7.5 固定黄金 2.5D 光具座 + 端面矢量投影仪 + 可调第三片 $\theta_2$（[src/labs/waves/{polarisation,config,template,controls}.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/waves/polarisation.js)、[src/ui/mobile-sheet.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/ui/mobile-sheet.js)）**：
  - 废弃容易互相遮挡的 6 平面自由 3D 投影，重构为**左侧 65% 黄金 2.5D 拉丝铝光学导轨 + 右侧 35% 零畸变端面矢量投影仪**双联视图（移动端独立拆分为 `Opt. Bench | Vector | Malus` 三视图，零拥挤）；
  - 自然光区改为 3 个沿光轴推进的 **CT 截面振子切片**，偏振片采用后/前半环分层遮挡与 5 条疏朗栅丝，右端新增光电亮度观测圆屏实时反馈 $I/I_0$；
  - `3 Filters` 模式新增第三片偏振角 **$\theta_2$（`0°–180°`，默认 `90°`）** 滑块 `#s3b` 与活公式 $I = I_0\cos^2\theta_1\cos^2(\theta_2-\theta_1)$，支持直接在光具座第三片镜环或矢量表盘玫瑰红旋钮上拖拽调节；
- **4.3 流体密度连续渐变水色（[src/labs/mechanics/fluids.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/mechanics/fluids.js)）**：
  - 新增 `fluidRgbByDensity(rho)` 在 `600–2000 kg/m³` 区间按多段 RGB 锚点（淡琥珀 → 金油 → 天蓝水 → 深青盐水 → 钴蓝 → 靛蓝）平滑连续插值并同步调节液柱浓淡与右上角 $\rho$ 标签色，彻底消除原 `900 / 1150` 阶跃跳变；
- **全站 21 实验灵动岛防截断审计（[styles/layout.css](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/styles/layout.css)、四单元 `config.js`、[src/core/i18n.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/core/i18n.js)）**：
  - 将 `.dyn-slot` 最大宽度收紧至 `min(332px, 40%)` 彻底消除与左侧章节号碰撞，`.dyn-pill .dyn-txt` 行高提至 `1.45` 防止 $F_u$ 等下标底部被裁切，并逐一精简全站 4 大单元 21 节实验中英文提示与临界态文案；
- **验收**：运行 [scripts/qa.mjs](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/scripts/qa.mjs) 全绿通过（`58` 文件、`434` 导入校验、退出码 `0`、`ok: true`），并经 Headless Chrome 全站 472 态（`EN/中文` × 全模式/视图/预设）遍历校验灵动岛 `truncationCount === 0` 且 `collisionCount === 0`。

### 8.27 Topic 8.3 真实毫米比例尺、双缝真实光束叠加、四档可缩放长光屏与标准参数校准（`v8.1`）
- **真实毫米物理比例尺与双缝光束叠加引擎（[src/labs/waves/{double-slit,controls}.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/waves/double-slit.js)）**：
  - 彻底替换原有伪像素公式，通过 `screenYmmAt`、`evalDoubleSlitAt` 与 `evalSingleSlitAt` 将光具座光屏、竖直标尺（显式标注 `mm` 单位）、右半空间 2D 光扇、`I(y)` 曲线、探针 `P`（`y` 与 $\Delta r$）以及视图 2 `P` 点叠加统一至真实物理尺度 $\sin\theta = y / \sqrt{D^2 + y^2}$，使标尺读数、$x = \lambda D / a$ 与 $a/b$ 缺级现象达到像素级 1:1 吻合，且在双缝与单缝间切换时衍射包络无缝重合；
  - 2D 光扇改由 `S₁`、`S₂` 两缝口各自发散并按相干叠加公式 $0.25 I_1 + 0.25 I_2 + 0.5\sqrt{I_1 I_2}\cos(2\pi\Delta r/\lambda)$ 合成，消除光束穿透双缝中间实心金属挡板的假象；
  - 观察屏加宽至 `18 px`（移动端 `14 px`）并仅对视觉光屏条应用人眼感知伽马响应（$I^{0.45}$），清晰还原暗室激光实验中的中央主极大与 1/2 级衍射侧包明暗条纹（右侧 `I(y)` 曲线仍严格保持线性 `0–1` 定量坐标）；
  - 引入 5 点子像素过采样抗锯齿与超密条纹平滑过渡（消除摩尔纹），在双缝模式下通过 `clampDoubleSlitB` 保证 $b \le a - 0.05\text{ mm}$；收紧相长/相消判定阈值至 `±0.10 λ`；悬停公式 `x` 时按真实像素间距自动绘制 `x` 或 CIE Paper 3 `4x` 跨度卡尺；修复 Odometer `.textContent` 拼接数字串泄露至灵动岛的 Bug；
- **加长光屏与大号四档手动缩放（`±5 / ±15 / ±30 / ±60 mm`）**：
  - 默认光屏量程加长至 **`±30 mm`**（总长 `60 mm`），并在画布内配备大号高对比缩放胶囊 **`[ − | ±30 mm | + ]`**（桌面端 `158×32 px` 带 `Scale / 光屏刻度` 标签，移动端 `140×30 px` 置于左上角）与光屏区鼠标滚轮缩放（`b6r` 一键复位至 `±30 mm`）；拖动 `λ / a / b / D` 时严守固定坐标轴不跳变红线；
- **教学实验标准参数校准（[template.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/waves/template.js)、[config.js](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/src/labs/waves/config.js)）**：
  - 将 `#s6a` 调整为 **`0.20–2.00 mm`（步进 `0.05 mm`、默认 `0.50 mm`）**、`#s6b` 扩展为 **`0.04–0.30 mm`（默认 `0.08 mm`）**，完美贴合真实教学实验室双缝片参数，默认状态下 `x = 2.20 mm`、中央与一二级衍射包饱满铺满 `±30 mm` 光屏；
- **验收**：[scripts/qa.mjs](file:///Users/ziang/.gemini/antigravity/scratch/double-slit/scripts/qa.mjs) 新增 `8.3` 比例尺一致性（1 条纹宽 `x` 处实测 $\Delta r \approx 1.00\lambda$ / `Constructive`）、四档缩放切换、`noOdoLeak` 防回归与 `a ∈ [0.20, 2.00]` / `b ∈ [0.04, 0.30]` 断言，全绿通过（`58` 文件、`434` 导入校验、退出码 `0`、`ok: true`），并经桌面 `1366×880` 与手机 `390×844` 实拍目视核验零重叠。
