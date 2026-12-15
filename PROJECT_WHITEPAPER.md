# CIE AS Physics (9702) Waves & Superposition Studio 项目白皮书

> **文档版本**：v5.0（Prism · 棱镜）  
> **适用考纲**：Cambridge International AS & A Level Physics (9702) 2025–2027 Syllabus — Topic 7 (Waves) & Topic 8 (Superposition)  
> **在线体验（GitHub Pages）**：<https://ziangqwq.github.io/double-slit/>  
> **上游仓库**：<https://github.com/luy143504-sudo/double-slit>  
> **文档定位**：本文档与当前代码库（v5.0）保持 100% 同步，系统阐述项目定位、CIE 9702 考纲边界与全景映射、7 大模块 20 个考纲子视图与 28 组双语预设的物理数学模型、「Prism · 棱镜」三层材质与三档动效体系、Apple iOS 26 液态玻璃光学与水珠弹簧引擎架构、双轨运行部署及端到端质量与帧率验收记录。

---

## 1. 项目概览与定位

**CIE AS Physics (9702) Waves & Superposition Studio（double-slit）** 是一个严格对标 **剑桥国际 AS 物理（9702）2025–2027 考纲 Topic 7 & Topic 8** 的零依赖交互式数字物理实验室。项目将波动与叠加单元的全部 **9 个考纲小节（7.1–7.5 & 8.1–8.4）** 转化为实时可操控的客户端可视化实验，帮助学生与教师直观打通「物理图景—图象判读—官方公式—Paper 3 测量误差」完整链路。

仓库采用**双轨统一规范架构**：
1. **主平台 — 单文件零依赖 Web 物理工作室（`index.html`）**：无需构建工具、无需后端、离线双击或通过 GitHub Pages 即可在桌面与移动端（390px+）流畅运行；内置 **7 大实验模块、20 个考纲子视图（含 CRO 2 视图）、28 组全双语一键经典预设**、实时 `EN / 中文` 双语切换、暖陶瓷纸面 / 暗色墨黑双主题配统一仪器黑舞台、390px 三档可拖底部抽屉，以及 Apple iOS 26 液态玻璃光学与水珠弹性交互引擎。
2. **辅助原型 — Python / Streamlit 双缝干涉计算脚本（`app.py` + `requirements.txt`）**：基于 `NumPy` 与 `Matplotlib` 提供 8.3 杨氏双缝干涉的高分辨率单色光条纹与 $I(y)$ 精确对齐曲线，公式符号已与主平台完全统一为 CIE 9702 官方标准 $\lambda = \frac{ax}{D}$。

---

## 2. 目录结构与版本演进

```text
double-slit/
├── .git/                  # 完整 Git 版本库（保留上游提交历史与独立 PR 分支）
├── README.md              # GitHub 项目主页说明（快速上手、在线预览、考纲与架构概览）
├── index.html             # 主平台：零依赖单文件 CIE 9702 交互式波动物理工作室（v5.0 Prism）
├── app.py                 # 辅助原型：Streamlit 杨氏双缝干涉计算脚本（CIE 9702 符号规范）
├── requirements.txt       # Python 依赖（streamlit, numpy, matplotlib）
└── PROJECT_WHITEPAPER.md  # 本项目技术白皮书（v5.0）
```

### 演进里程碑
- **v0.x（上游 `1167466`–`9e80566`）**：由单一 Streamlit 双缝干涉脚本演进为包含 5 个基础物理模块的 HTML5 单文件原型。
- **v1.1（基线 Bug 修复）**：修复原始仓库全部 9 项高分屏 DPR 模糊、渲染错位、状态时钟与物理模型缺陷，并建立初版项目白皮书。
- **v2.0（CIE 9702 全考纲重构 · PR #1）**：严格对齐 2025–2027 考纲，剔除超纲项、统一官方公式符号（$\lambda = ax/D$ 严格区分于 $d\sin\theta = n\lambda$），扩展为覆盖 Topic 7 & 8 全部 9 个小节的 7 大模块。
- **v2.1（信息降噪与双语切换 · PR #2）**：精简界面冗余文字与灰体说明，上线顶部 `EN / 中文` 实时双语切换。
- **v3.0（Studio 视觉与动效重构 · PR #3）**：确立左右分栏大画布 Studio 布局、亮/暗双主题、3D 透视偏振、临界阻尼 Spring 参数缓动与精密等宽坐标标尺层级。
- **v4.0（去 AI 化 × Apple Liquid Glass 重塑）**：剔除渐变滑块、霓虹彩点、黄色公式盒等刻板模板元素；引入陶瓷浅色图纸 / 光学暗房自适应舞台、活公式悬停高亮与拖拽调参、磁吸刻度滑块、画布直接操纵及可选 Web Audio 物理微音效。
- **v4.1（CIE 9702 17 子视图矩阵）**：在全部 7 个模块画布底部新增悬浮视图切换胶囊，严格按考纲增补纵波对齐 $y\text{–}x$（C/R 过零点）、双质点 $y\text{–}t$、球面光强 $I = P/4\pi r^2$、CRO 格数卡尺、多普勒双图、马吕斯 $I\&A$ 曲线、驻波图形法（$0\text{–}3T/4$）与 $X/Y$ 相位、单缝对照与边缘绕射、双缝 $P$ 点叠加与双源圆形波前、光栅平屏测 $2y$ 实验。
- **v4.2–v4.5（iOS 26 液态玻璃光学引擎 × 方案 C 140ms 切页 × 1:1 锁相水珠按钮）**：
  - 引入基于 **Snell 折射定律（$n_1=1.0\to n_2=1.5$）** 的 SVG `<feDisplacementMap>` 凸面边缘折射与拖动色散透镜；
  - 根除切页模糊/回流瓶颈，落地**方案 C 极速 `140ms` 苹果原生切页**（纯 GPU `transform` 胶囊滑行 + 切页 `145ms` 暂歇画布重绘 + 空闲帧预热）；
  - 重构 `#tabPill` 与 `.seg-thumb` 为 **1:1 锁相一体化毛玻璃液滴引擎（`SEG_SPRINGS` + `LiquidDrops`）**，消除上下分层感，支持悬停瞬间体积守恒反相震颤（$\zeta \approx 0.18$）、邻近项磁吸拉扯、双环接触点能量波及全条栏直接按住滑动切换。
- **v4.6（精简界面 + 实心状态胶囊 + 28 组一键经典预设）**：
  - 移除全部 `9702 Exam Key Point` 折叠抽屉，消除侧栏文字负担；
  - 将画布顶部状态提示胶囊（`.dyn-pill`）去毛玻璃化，改为纯净高对比实心表面；
  - 为全部 7 个 Tab 接入共计 **28 组 CIE 9702 一键经典预设**，点击即可联动切换模式、视图、滑块、开关与公式读数。
- **v5.0（当前版本 · 「Prism · 棱镜」整体视觉与交互升级）**：
  - **三层材质 × 三档动效**：确立 Glass（仅可触摸控件）/ Paper（暖陶瓷 `#F4F2EE`/`#FBFAF7` 点阵与暗色 `#0A0B0F`/`#121419`，去除侧栏嵌套卡片）/ Ink（纯排版）三层材质，以及 `droplet`（水珠 ζ≈0.18）/ `settle`（临界阻尼 ~260ms）/ `swift`（140ms 纯 GPU）三档动效体系；
  - **光谱身份与统一仪器黑舞台**：全 7 模块统一仪器黑舞台（`#0D0F14`/`#07080B`）与 `CANVAS_THEME` 光谱辉光调色板，赋予每小节独立物理强调色（7.1 钴蓝、7.3 珊瑚、7.5 紫晶、8.1 青绿、8.2 水蓝、CRO 荧光绿、8.3/8.4 随波长 `λ` rAF 节流实时变色），配合双层 140ms 纯 `opacity` 光晕交叉淡入；
  - **视口锁高与编辑部排版**：桌面端主网格视口锁高（左右两栏底部 `0 px` 严格齐平、切页零回流）；顶栏保留 7.5 与 8.1 间 4px 分组微隔点与随模块变形的品牌波形图标；舞台左上角植入 New York 衬线章节巨号（纯单语匹配当前 `EN / 中文` 环境、切页方向性滚动）、右上角升级为独立圆形液态玻璃播放/重置水珠按钮（去除笨重外椭圆）、底部嵌入去硬竖线瑞士精密仪表条（保留严谨物理符号大小写 + 拖动滑块联动扫光高亮）；
  - **手册侧栏与移动端底部抽屉**：3px 发丝滑块（悬停/拖动浮现刻度，松手 400ms 淡出）+ 无底盒大数字纯 GPU 逐位滚动（Odometer）、40px 级别衬线 Hero 杂志公式（去蓝框，保留悬停卡尺与拖拽调参）、去卡片化 28 组全双语预设 + `40ms` 错峰平滑滑动编排（≤450ms）；390px 移动端侧栏升级为三档可拖底部抽屉（`peek / half / full`），舞台常驻上方、调参全程可见。

---

## 3. CIE 9702 考纲全景映射与边界规范

### 3.1 考纲覆盖对照表（100% 覆盖 Topic 7 & Topic 8）

| 考纲编号 | 考纲小节 | 对应 Tab | 核心子视图（共 20 个，含 CRO 2 视图） | 核心官方公式与考点 |
| :--- | :--- | :--- | :--- | :--- |
| **7.1** | Progressive waves | **Tab 1 (`#m1`)** | `y–x Wave`、`y–t Time (P & Q)`、`I = P/A Intensity`、CRO `Live Trace` / `Grid Calipers` | $v = f\lambda$、$T = 1/f$、$\Delta\phi = \frac{2\pi\Delta x}{\lambda} = \frac{2\pi\Delta t}{T}$、$I = \frac{P}{A} = \frac{P}{4\pi r^2}$、$I \propto A^2$、CRO $T = N_x \cdot \text{TB}$ / $V_0 = N_y \cdot \text{YG}$ |
| **7.2** | Transverse & longitudinal | **Tab 1 (`#m1`)** | Transverse / Longitudinal（纵波同步对齐 $y\text{–}x$ 曲线） | 横波与纵波振动方向对比；纵波位移–距离图中**负斜率过零 = 密部 C**、**正斜率过零 = 疏部 R** |
| **7.3** | Doppler effect (sound) | **Tab 2 (`#m2`)** | `Wavefronts`、`Graphs (fₒ–t & fₒ–vₛ)` | **运动声源 + 静止观察者**：$f_o = f_s \frac{v}{v \pm v_s}$；经过瞬间阶跃陡降与 $f_o(v_s)$ 非线性曲线 |
| **7.4** | Electromagnetic spectrum | **Tab 3 (`#m3`)** | 顶部 7 波段交互波谱条（Radio $\to$ $\gamma$-ray） | 自由空间波长数量级、可见光 **$400\text{--}700\text{ nm}$**、真空光速 $c = 3.0 \times 10^8\text{ m s}^{-1}$、横波本质 |
| **7.5** | Polarisation | **Tab 3 (`#m3`)** | `3D Optical Bench`、`Malus Graphs (I & A)` | 马吕斯定律 $I = I_0\cos^2\theta$（2 片与 3 片串联 $I_0\cos^2\theta\sin^2\theta$）、振幅 $A = A_0\lvert\cos\theta\rvert$ 与矢量分解、仅横波可偏振 |
| **8.1** | Stationary waves | **Tab 4 (`#m4`)** | `Apparatus`、`Graphical (0–3T/4)`、`Phase & y–t (X, Y)` | 两列反向行波叠加图形法；弦 / 闭口管 / 开口管 / 微波反射板（$L = n\frac{\lambda}{2}$ 或 $(2n-1)\frac{\lambda}{4}$）；同环同相 $0^\circ$ / 跨节反相 $180^\circ$ |
| **8.2** | Diffraction | **Tab 5 (`#m5`)** | `Single Gap`、`w≈λ vs w≫λ`、`Obstacle Edge` | 狭缝宽度与波长比 $w/\lambda$ 定性衍射程度、障碍物边缘绕射、衍射中波速 $v$ / 频率 $f$ / 波长 $\lambda$ 均不变 |
| **8.3** | Interference | **Tab 6 (`#m6`)** | `Optical Bench`、`Superposition at P (y–t)`、`Two-Source Wavefronts` | 相干性（恒定相位差）与振幅比条件、相长 $\Delta r = n\lambda$ / 相消 $\Delta r = (n+\frac{1}{2})\lambda$、杨氏双缝 $\lambda = \frac{ax}{D}$、5 条纹跨度 $4x$ |
| **8.4** | The diffraction grating | **Tab 7 (`#m7`)** | `Angular Protractor`、`Flat Screen Lab (2y, D)` | $d = \frac{1}{N\times 10^3}$、$d\sin\theta = n\lambda$、$n_{\max} = \lfloor d/\lambda \rfloor$、总亮纹 $2n_{\max}+1$、平屏测量对称 $2y$ 与 $\tan\theta = y/D$、白光级数重叠 |

### 3.2 严格超纲排除边界（Syllabus Guardrails）
为确保完全贴合 CIE AS 9702 而不引入误导性公式，以下内容被**明确排除**：
- 移动观察者多普勒公式及相对论红移（A2 天文部分）；
- 非偏振光通过第一片偏振片光强减半 $I_0/2$ 的定量计算；
- 气柱管口末端修正（end correction）与弦波波速公式 $v = \sqrt{T/\mu}$；
- 单缝衍射定量光强公式 $\text{sinc}^2$ 与 $\sin\theta = \lambda/b$；
- 分光计机械游标读数结构细节。

### 3.3 系统总体架构图

```mermaid
flowchart TD
    Repo["double-slit 仓库 (CIE 9702 v5.0 Prism)"]
    Repo --> Web["主平台: index.html (单文件零依赖 Web Studio)"]
    Repo --> Py["辅助原型: app.py + requirements.txt (Streamlit)"]
    Repo --> Docs["文档: README.md + PROJECT_WHITEPAPER.md"]
    Repo --> Pages["在线预览: ziangqwq.github.io/double-slit/"]

    Web --> UI["交互与光学层 (Prism 三层材质 × 三档动效)"]
    UI --> Optics["Snell 定律 SVG 折射 + 统一仪器黑舞台 + 光谱交叉淡入"]
    UI --> Spring["1:1 锁相水珠引擎 (droplet) + 临界阻尼编排 (settle) + 390px 底部抽屉"]
    UI --> Switch["方案 C 140ms 纯 GPU 切页 + 视口锁高零回流 + 空闲帧预热"]
    UI --> UX["发丝滑块 Odometer + Hero 活公式 + 28 组双语编排预设 + 读数联动扫光"]

    Web --> Sim["物理仿真核心 (60fps + CANVAS_THEME 统一调色板 + DPR 适配)"]
    Sim --> T1["Tab 1: 7.1–7.2 Progressive & CRO (5 视图 · 4 预设)"]
    Sim --> T2["Tab 2: 7.3 Doppler Sound (2 视图 · 4 预设)"]
    Sim --> T3["Tab 3: 7.4–7.5 EM & 3D Polarisation (2 视图 · 4 预设)"]
    Sim --> T4["Tab 4: 8.1 Stationary Waves (3 视图 · 4 预设)"]
    Sim --> T5["Tab 5: 8.2 Diffraction Ripple Tank (3 视图 · 4 预设)"]
    Sim --> T6["Tab 6: 8.3 Two-Source Double-Slit (3 视图 · 4 预设)"]
    Sim --> T7["Tab 7: 8.4 Diffraction Grating (2 视图 · 4 预设)"]

    Py --> St["Streamlit 8.3 双缝干涉 (λ=ax/D, RGB 条纹 + 光强对齐曲线)"]
```

---

## 4. 七大物理实验模块详解（20 子视图 + 28 组全双语预设）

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
  1. `3D Optical Bench`：3D 透视液态玻璃偏振片与检偏片，支持**画布直接拖拽旋转检偏角 $\theta$**（带 $0^\circ/45^\circ/90^\circ/135^\circ/180^\circ$ 磁吸），并在检偏片上实时分解透射振幅 $A_\parallel = A_0\cos\theta$ 与阻挡分量 $A_\perp$。
  2. `Malus Graphs (I & A)`：同屏对比光强曲线 $I/I_0 = \cos^2\theta$ 与振幅曲线 $A/A_0 = |\cos\theta|$，支持沿曲线直接横向拖改 $\theta$。
- **4 组一键预设**：`Malus 45° (50%)`、`Crossed 90° (0%)`、`3-Filter 45° Peak`、`I vs A Curve`。

### 模块 4：8.1 Stationary Waves（`#m4` / `c4`）
- **4 种官方实验装置（2×2 分段网格）**：`String`（N—N）、`Closed Pipe`（N—A，仅奇次谐波）、`Open Pipe`（A—A）、`Microwaves`（发射器 + 金属反射板），配 `Show 2 travelling waves` 独立 iOS 玻璃开关。
- **3 个子视图**：
  1. `Apparatus`：实时驻波与两列反向行波叠加动画，支持**点击波形拨弦共振（含音效）**以及**直接拖动右端边界改变长度 $L$**。
  2. `Graphical (0–3T/4)`：严格呈现考纲 8.1(3) 在 $t = 0, T/4, T/2, 3T/4$ 四个时刻的两列反向行波与合波叠加四行对照图，附波节辅助虚线。
  3. `Phase & y–t (X, Y)`：驻波上内置可**直接拖拽的双探针 `X`、`Y`**，下方同步绘制两者 $y\text{–}t$ 时间曲线，直观验证同波腹环内同相（$0^\circ$）、跨波节反相（$180^\circ$）。
- **4 组一键预设**：`String n = 3`、`Closed Pipe f₁`、`Open Pipe Phase`、`Microwave Nodes`。

### 模块 5：8.2 Diffraction — Ripple Tank（`#m5` / `c5`）
- **3 个子视图**：
  1. `Single Gap`：水波槽单缝衍射，支持**直接上下拖动挡板缝口调整 $w$**（带 $w = \lambda$ 临界磁吸），实时指示比值 $w/\lambda$ 与波速/波长不变性。
  2. `w≈λ vs w≫λ`：上下双水波槽同波长同波速实时对照，直观区分强扩散与近似直线几何阴影。
  3. `Obstacle Edge`：平面波绕过锐利障碍物边缘进入几何阴影区的绕射波前，波长与波速保持不变。
- **4 组一键预设**：`Max Spread w=λ`、`Narrow w < λ`、`Compare w≈λ/w≫λ`、`Obstacle Edge`。

### 模块 6：8.3 Two-Source Interference — Young's Double-Slit（`#m6` / `c6`）
- **官方符号与光学暗房**：严格遵循 $\lambda = \frac{ax}{D}$（$\lambda \in [400, 700]\text{ nm}$），读数栏提供 Paper 3 常用 `5-fringe span (4x)`。
- **3 个子视图**：
  1. `Optical Bench`：离屏脏检查缓存渲染 2D 彩色干涉场 + 右侧一维光强曲线 $I(y)$；支持在画布上**直接拖动双缝间距 $a$、观察屏距离 $D$ 或悬停探测屏上任意点 `P`** 查看波程差 $\Delta r$ 与相长/相消状态。
  2. `Superposition at P (y–t)`：实时演示到达 `P` 点的两列波 $y_1, y_2$ 及其矢量合波 $y_1 + y_2$；自动展开**相干波源开关（关闭后模拟随机相位漂移导致条纹消失）**与**振幅比 $A_2/A_1$ 滑块**。
  3. `Two-Source Wavefronts`：双相干点波源圆形波前干涉（覆盖水波/声波/微波场景），精确描绘腹线（$n\lambda$）与节线（$(n+\frac{1}{2})\lambda$）双曲线族。
- **4 组一键预设**：`He-Ne Red 630nm`、`Green 530nm Lab`、`Incoherent Test`、`2-Source Ripple`。

### 模块 7：8.4 The Diffraction Grating（`#m7` / `c7`）
- **模式与 2 个子视图（光学暗房）**：支持 `Monochromatic`（单色激光）与 `White Light`（白光连续光谱）：
  1. `Angular Protractor`：量角器光路视图，支持**悬停任意衍射光线高亮检验级数 $n$ 与 $\theta_n$**，自动计算 $d = 1/(N\times 10^3)$、$n_{\max} = \lfloor d/\lambda \rfloor$ 与总亮纹数 $2n_{\max}+1$。
  2. `Flat Screen Lab (2y, D)`：严格还原考纲 8.4(2) 平屏测波长实验，支持调节光栅屏距 $D$，直观呈现平屏上外疏内密的非均匀光斑（$y = D\tan\theta$），**点击任意级光斑测量对称跨度 $2y_n$** 并实时联动 $\tan\theta = y/D \to \lambda$ 推导与 $\sin\theta\text{–}n$ 线性拟合小窗。
- **4 组一键预设**：`300 /mm · Red`、`600 /mm · 2y Lab`、`White Spectrum`、`1000 /mm · Blue`。

---

## 5. 前端光学、流体物理与性能工程架构（`index.html`）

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
   - 公式区采用衬线 Hero 主行 + 次公式行排版，变量去蓝框为虚线下划线，悬停展开实线并触发画布卡尺高亮（`S.hlVar`），左右拖拽可实时调参（`data-scrub`）；
   - 28 组全双语预设采用与顶栏 `.seg` 同源的 **内凹轻槽（`var(--seg-well)`）+ 4 枚立面液态玻璃实体按键**（待机态即以清晰的「凹槽 + 抬起亮键」区别于平铺背景，搭配等宽 `01 — 04` 频道编号与微指示点；每键均绑定 `attachLiquidDrop` 完整水珠物理与光斑高光，选中态呈现清透液态玻璃高亮与光谱色点亮，兼顾未点击时的功能辨识度与交互灵动感）；点击后通过 `PRESET_ANIMS` 在主 rAF 内以 `40ms` 错峰临界阻尼滑向目标值（总时长 ≤450ms），手动改动任意参数立即中止编排并熄灭激活态；
   - 390px 移动端通过移除 `.module` 的 `contain: layout` 并启用三档可拖底部抽屉（`peek / half / full`），使实验舞台常驻上方、单手调参实时可见。
   - 内置 Web Audio API 合成的零依赖触觉微音效（`SFX`，默认静音，可在顶栏一键开启）。

---

## 6. 辅助原型说明（`app.py`）

`app.py` 与主平台保持 CIE 9702 符号体系完全一致：
- 侧边栏参数：$\lambda \in [400, 700]\text{ nm}$、$a \in [0.2, 5.0]\text{ mm}$、$D \in [0.5, 5.0]\text{ m}$；
- 指标输出：`Fringe width x = λD / a` 与 `5-fringe span (4x)`；
- 可视化：上方二维条纹采用当前波长单色光 RGB 渲染，并通过 `sharex=True` 与下方 $I = I_0\cos^2(\pi a y / \lambda D)$ 曲线垂直对齐。

---

## 7. 运行、部署与质量验收记录

### 7.1 运行与在线分发方式
- **在线免安装访问（支持手机与桌面）**：直接打开 GitHub Pages 部署地址 <https://ziangqwq.github.io/double-slit/>。
- **本地 Web 主平台**：浏览器直接双击打开 `index.html`，或在项目目录运行 `python3 -m http.server 8000` 后访问 `http://localhost:8000`。
- **本地 Streamlit 辅助原型**：
  ```bash
  python3 -m venv .venv && source .venv/bin/activate
  pip install -r requirements.txt
  streamlit run app.py
  ```

### 7.2 浏览器兼容性矩阵

| 浏览器平台 | 物理仿真与 20 子视图 | 水珠弹簧、编排与移动抽屉 | 液态玻璃材质渲染 |
| :--- | :--- | :--- | :--- |
| **Chrome / Edge / Arc（桌面 & Android）** | 完整支持 | 完整支持 | 完整毛玻璃 + Snell 定律 SVG 边缘折射与拖动色散 |
| **Safari（macOS & iOS）** | 完整支持 | 完整支持 | 自动优雅回退为高饱和清晰毛玻璃（无模糊断裂） |
| **Firefox** | 完整支持 | 完整支持 | 自动优雅回退为高饱和清晰毛玻璃 |

### 7.3 v5.0 质量与性能验收结果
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
```text
double-slit/
├── index.html                    # 精简应用外壳：顶栏品牌切换器、舞台容器与 Snell SVG 滤镜
├── Open_Physics_Studio.app/      # macOS 原生静默启动器（绕开 Terminal/Oh My Zsh，复用本地服务）
├── Open_Physics_Studio.command   # Terminal 版 macOS 双击启动器（自动选取空闲本地端口并打开浏览器）
├── styles/                       # 样式按职责拆分
│   ├── tokens.css                # 设计令牌、亮/暗主题变量、双层环境色光晕
│   ├── liquid-glass.css          # 水珠(.lg-drop)、锁相胶囊(.tab-pill/.seg-thumb)与折射材质
│   ├── layout.css                # 顶栏/PopOver/Coach/蓝图舞台/检查器/Hero 公式与 01–04 预设底座
│   ├── controls.css              # 3px 发丝刻度滑块、磁吸停顿、纯 GPU Odometer 滚轮
│   └── mobile.css                # <=640px 响应式双行分组与紧凑抽屉隔离样式
├── src/
│   ├── main.js                   # ES Modules 入口：单元注册、双语同步与 60fps 主循环
│   ├── core/                     # 无循环依赖核心层：dom / audio / registry / state / i18n / theme
│   ├── ui/                       # 通用交互引擎：liquid-optics / liquid-pills / sliders / equations /
│   │                             #   presets / odometer / dyn-pill / stage-shell / mobile-sheet / nav-switcher / panel-builder
│   ├── render/                   # Canvas 绘图原语：palette / instruments / circuit-kit / graph-kit（绘图与发光基建）
│   └── labs/                     # 按 CIE 9702 AS 单元拆分的实验模块
│       ├── waves/                # Topic 7 & 8（7 大实验、20 子视图、28 预设完整无损迁移）
│       ├── electricity/          # Topic 9 & 10（9.1–10.3 全 6 节已上线 · 完结）
│       │   ├── config.js / controls.js / current.js / power.js / resistance.js / emf.js / kirchhoff.js / divider.js / index.js
│       ├── mechanics/            # Topic 1–6（2.1–6.1 共 6 组实验蓝图已注册）
│       └── particles/            # Topic 11（11.1–11.2 全 2 节已上线 · 完结）
│           ├── config.js / controls.js / nuclei.js / quarks.js / index.js
├── scripts/                      # 零依赖自动化验收：qa.mjs（静态检查 + Headless Chrome 1366/390px 全回归）
└── legacy/                       # 归档 Streamlit 早期双缝原型 (app.py / requirements.txt)
```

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
