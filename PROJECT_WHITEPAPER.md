# CIE AS Physics (9702) Waves & Superposition Lab 项目白皮书

> **文档版本**：v4.4（方案 C 140ms 零卡顿极速切页 + 高饱满毛玻璃折射 + 高回弹水珠果冻晃动引擎 + 17 个 CIE 9702 考纲子视图）  
> **适用考纲**：Cambridge International AS & A Level Physics (9702) 2025–2027 Syllabus — Topic 7 (Waves) & Topic 8 (Superposition)  
> **上游仓库**：<https://github.com/luy143504-sudo/double-slit>  
> **文档说明**：本文档与当前本地最新代码完全同步，涵盖系统架构、CIE 9702 逐节考纲映射、7 大模块 17 个子视图数学模型、Apple Liquid Glass 水珠流体物理按钮引擎及验收记录。

---

## 1. 项目概览与定位

**CIE AS Physics (9702) Waves & Superposition Lab（double-slit）** 是一个严格对标 **剑桥国际 AS 物理（9702）Topic 7 & Topic 8 考纲** 的交互式数字物理实验室。项目将波动与叠加单元的全部 9 个考纲小节转化为实时可交互的客户端仿真实验，帮助学生直观掌握公式推导、图象判读、实验测量与常见考场易错点。

仓库当前维持**双轨统一规范架构**：
1. **主平台 — 零依赖 HTML5 / Canvas 交互实验室（`index.html`）**：单文件运行，采用 Apple Liquid Glass 液态玻璃 × 陶瓷浅色/光学暗房自适应 UI，完整覆盖 **7.1–7.5 & 8.1–8.4 全部 9 个考纲小节**（集成于 7 个核心 Tab 与多子实验模式）。
2. **辅助原型 — Python / Streamlit 双缝干涉脚本（`app.py` + `requirements.txt`）**：聚焦 8.3 杨氏双缝干涉的 `NumPy` + `Matplotlib` 科学计算与高分辨率单色光条纹绘图，已统一同步为 CIE 9702 官方公式符号 $\lambda = \frac{ax}{D}$。

---

## 2. 项目目录结构与版本演进

```text
double-slit/
├── .git/                  # 完整 Git 版本库（保留上游提交历史）
├── index.html             # 主平台：CIE 9702 7 大物理模块单文件 Web 实验室
├── app.py                 # 辅助原型：Streamlit 杨氏双缝干涉模型（CIE 9702 符号规范）
├── requirements.txt       # Python 依赖（streamlit, numpy, matplotlib）
└── PROJECT_WHITEPAPER.md  # 本项目白皮书（v4.4）
```

**演进里程碑**：
- **v0.x（上游 `1167466`–`9e80566`）**：由单一 Streamlit 双缝干涉脚本演进为包含 5 个基础物理模块的 HTML5 单文件原型。
- **v1.1（本地基线修复）**：修复原始仓库全部 9 项渲染、高分屏 DPR、状态时钟与物理模型 Bug。
- **v2.0（CIE 9702 全考纲重构）**：严格对标 2025–2027 考纲，剔除超纲项、统一 CIE 官方公式符号（如 $\lambda = ax/D$ 区分于 $d\sin\theta = n\lambda$），扩展为覆盖 Topic 7 & Topic 8 全部 9 个小节的 7 大交互实验模块。
- **v2.1（UI 视觉分层 + 中英文双语）**：精简模块灰体副标题与冗余提示，新增顶部菜单栏 `EN / 中文` 实时双语切换与可折叠考纲抽屉。
- **v3.0（Studio 视觉质变重构）**：确立 Studio 左右分栏、亮/暗双主题、3D 透视偏振、临界阻尼 Spring 参数缓动、精密坐标标尺层级与 Apple Keynote 风格 A 切页动效。
- **v4.0（去 AI 化 × Apple Liquid Glass × 灵动交互重塑）**：
  - **Apple Liquid Glass 材质与物理自驱动色彩**：移除蓝紫渐变滑块、霓虹 HUD 彩点、黄色竖条公式盒与重复标题栏；所有悬浮栏与面板升级为真实折射液态玻璃材质（`blur(28px) saturate(190%)` + 顶部镜面高光边 + 随鼠标移动的折射高光 + 随当前物理波长/波段实时流动的环境光场 `--phys-rgb`）。
  - **陶瓷浅色图纸 / 光学暗房自适应舞台**：亮色模式下，力学波动实验呈现陶瓷浅色精密图纸画布，CRO、3D 偏振、双缝与光栅采用精密光学暗房；顶部收拢为单行悬浮液态玻璃 Dock。
  - **活公式（Live Interactive Equation）、刻度磁吸滑块、灵动状态胶囊与全画布直接操纵**，并内置可选零依赖 Web Audio 物理微音效。
- **v4.1（CIE 9702 全考纲 17 子视图矩阵）**：
  - **画布底部悬浮液态玻璃视图切换舱（`.view-seg`）**：在每个实验舞台下方新增弹簧滑块子视图切换胶囊，单图独享 100% 宽阔画布，右侧参数与活公式随视图自动切换：
    - **Tab 1（7.1–7.2）**：`y–x 空间波形`（纵波模式同步对齐质点密疏与 $y\text{–}x$ 曲线，直标负斜率过零密部 C 与正斜率过零疏部 R）、`y–t 时间振动`（双质点 P & Q 同步曲线 + $T$ 与 $\Delta t$ 卡尺）、`I = P/A 光强扩散`（点源球面扩散 $I = P/4\pi r^2$、可拖球壳 $r$ 与 $1/r^2$ / $1/r$ 衰减曲线）；CRO 支持 `实时扫描` 与 `格数测量卡尺`。
    - **Tab 2（7.3）**：全幅 `声波波前`（附前后波长压缩/拉伸卡尺）与双栏 `频率图像`（经过观察者 $f_o\text{–}t$ 阶跃图 + $f_o\text{–}v_s$ 非线性曲线）。
    - **Tab 3（7.4–7.5）**：全幅无遮挡 `3D 偏振光路`（新增检偏片 $A_\parallel = A_0\cos\theta$ 与 $A_\perp$ 矢量分解）与 `马吕斯双曲线`（同屏对比 $I/I_0=\cos^2\theta$ 与 $A/A_0=|\cos\theta|$，支持图上直拖 $\theta$）。
    - **Tab 4（8.1）**：`实验装置`、`图形法 (0–3T/4)`（大纲 8.1(3) 四时刻两列行波矢量叠加证明）与 `X/Y 相位与 y–t`（双探针验证同环 $0^\circ$ 同相、跨节 $180^\circ$ 反相）。
    - **Tab 5（8.2）**：`单缝水波槽`、`$w\approx\lambda$ vs $w\gg\lambda$ 同屏对照` 与 `障碍物边缘绕射`。
    - **Tab 6（8.3）**：`双缝光路`、`P 点双波叠加 (y–t)`（含相干/非相干开关与振幅比 $A_2/A_1$ 条件演示）与 `双波源圆形波前`（覆盖水波/声波/微波干涉腹线与节线）。
    - **Tab 7（8.4）**：`量角器角度` 与 `平屏测波长实验 (2y, D)`（大纲 8.4(2) 平屏非均匀光斑、点击测对称 $2y$ 卡尺、$\tan\theta=y/D$ 推导及 $\sin\theta\text{–}n$ 线性拟合小窗）。
- **v4.2（全站水珠流体按钮与直接拖动滑动切换引擎）**：
  - 构建欠阻尼水珠弹簧引擎（`LiquidDrops`）、接触点三层内部能量波纹（核心闪光 + 折射光环 + 液态能量扫光）以及全站分段栏/顶部 Tab 栏的**直接按住拖动滑动切换（Direct Drag-to-Slide Morphing）**；滑块手柄与 iOS 开关同步升级为清透液态玻璃透镜。
- **v4.3（Apple iOS 26 Snell 定律真折射光学引擎 + GPU 瓶颈清除）**：
  - 按 Snell 折射定律（$n_1=1.0 \to n_2=1.5$）与苹果超椭圆凸面剖面 $h(t)=(1-(1-t)^4)^{1/4}$ 生成 2D 光学位移贴图并接入 SVG `<feDisplacementMap>`，清除切页 `filter: blur()`、`height` 过渡、背景 `blur(92px)` 与全局 `:root` 样式重算瓶颈。
- **v4.4（当前版本，方案 C 极速 140ms 苹果原生切页 + 增强毛玻璃质感 + 剧烈水珠果冻回弹）**：
  - **方案 C 零卡顿切页架构**：彻底取消新旧两套完整舞台同时带 `backdrop-filter` 交错滑屏的 GPU 重压，改为「**顶部毛玻璃胶囊水滴过冲滑行 + 下方舞台 140ms 极轻淡入微升（5px）**」；切页期间短暂冻结 `<canvas>` 逐帧重绘 145ms、后台空闲预热其余 6 个模块画布尺寸，并将 `#tabPill` 与 `.seg-thumb` 升级为 100% 纯 GPU `transform` 位移与弹性缩放（零逐帧 `width` 排版重算）。
  - **更饱满的毛玻璃与折射质感**：提升面板（`blur(34px) saturate(220%)`）与悬浮胶囊/滑块（`url(#lg-lens-pill) blur(9–12px) saturate(225%)`）的毛玻璃雾度与晶体厚边层次，拖动滑块时依然呈现高清晰 R/G/B 物理色散放大透镜。
  - **高回弹水珠果冻晃动引擎**：将按钮与滑块胶囊弹簧阻尼比调至高弹性欠阻尼区间（$\zeta \approx 0.24$，$k=420, d=10.0$），新增**偏心旋转摇晃自由度（`--drot`）**与**双层同心扩散能量波纹（`.lg-wave-ring` + `.lg-wave-ring2`）**；悬停、按压压扁、松手弹起与胶囊落地均有明显 2–3 拍果冻晃动与过冲回弹，且能量波严格隔离于文字层下方。

---

## 3. CIE 9702 考纲全景映射与架构总览

### 3.1 考纲覆盖对照表（100% 覆盖 Topic 7 & Topic 8）

| 考纲编号 | 考纲小节 | 对应 Lab 模块 | 核心仿真能力与官方公式 |
| :--- | :--- | :--- | :--- |
| **7.1** | Progressive waves | **Tab 1 (`#m1`)** | $v = f\lambda$、$T=1/f$、$I \propto A^2$、$y\text{-}x$ 与 $y\text{-}t$ 双图、相位差 $\Delta\phi$、**虚拟 CRO 示波器（time-base & y-gain）** |
| **7.2** | Transverse & longitudinal | **Tab 1 (`#m1`)** | 横波 / 纵波一键切换，直观标注密部（C）与疏部（R） |
| **7.3** | Doppler effect (sound) | **Tab 2 (`#m2`)** | 运动声源 + 静止观察者：$f_o = f_s\frac{v}{v \pm v_s}$、逼近/经过/远离模式与 **$f_o(t)$ 阶跃频率图** |
| **7.4** | Electromagnetic spectrum | **Tab 3 (`#m3`)** | 7 波段交互式电磁波谱条（Radio $\to$ $\gamma$-ray）、自由空间波长数量级、可见光 **$400\text{--}700\text{ nm}$**、$c = 3.0\times 10^8\text{ m s}^{-1}$ |
| **7.5** | Polarisation | **Tab 3 (`#m3`)** | 马吕斯定律 $I = I_0\cos^2\theta$（2 片滤光片 & **3 片串联 $0^\circ \to \theta \to 90^\circ$**）、实时 $\cos^2\theta$ 曲线、仅横波可偏振 |
| **8.1** | Stationary waves | **Tab 4 (`#m4`)** | **两列反向行波叠加分解图（graphical method）**、绷紧弦 / 闭口管 / 开口管 / 微波反射板 4 种实验装置 |
| **8.2** | Diffraction | **Tab 5 (`#m5`)** | 水波槽（Ripple tank）单缝衍射：调节缝宽 $w$ 与波长 $\lambda$，定性对比 $w \approx \lambda$ 与 $w \gg \lambda$ |
| **8.3** | Interference | **Tab 6 (`#m6`)** | 相干性、杨氏双缝 **$\lambda = \frac{ax}{D}$**、二维彩色干涉场 + 右侧一维光强曲线 + **悬停/点击程差与相位差探针** + 5 条纹跨度 $4x$ |
| **8.4** | The diffraction grating | **Tab 7 (`#m7`)** | **$d\sin\theta = n\lambda$**、$N$（lines/mm）转 $d=1/N$、最大级数 $n_{\max} = \lfloor d/\lambda \rfloor$、单色光与**白光连续光谱** |

### 3.2 系统架构图

```mermaid
flowchart TD
    Repo["double-slit 仓库 (CIE 9702 v4.0)"]
    Repo --> Web["主平台: index.html (零依赖 HTML5/Canvas)"]
    Repo --> Py["辅助原型: app.py + requirements.txt (Streamlit)"]

    Web --> Nav["单行悬浮液态玻璃 Dock + 亮/暗主题 + EN/中文 + 微音效"]
    Web --> Engine["按需 DPR 画布管理 (ensureCanvas) + 独立模块时钟 M[mod]"]
    Engine --> T1["7.1–7.2 Progressive & CRO\n(Transverse / Longitudinal / CRO)"]
    Engine --> T2["7.3 Doppler (Sound)\n(Wavefronts + f_o Step Graph)"]
    Engine --> T3["7.4–7.5 EM & Polarisation\n(EM Bar + 2/3-Filter Malus + Curve)"]
    Engine --> T4["8.1 Stationary Waves\n(String / Closed / Open / Microwave)"]
    Engine --> T5["8.2 Diffraction\n(Ripple Tank Aperture w/λ)"]
    Engine --> T6["8.3 Double-Slit (λ=ax/D)\n(Cached 2D Field + I(y) + Probe P)"]
    Engine --> T7["8.4 Diffraction Grating\n(Mono & White Light Spectrum)"]

    Py --> St["Streamlit 8.3 双缝干涉\n(λ=ax/D, RGB 条纹 + 精确对齐光强曲线)"]
```

---

## 4. 七大物理实验模块详解（`index.html`）

### 模块 1：7.1–7.2 Progressive Waves, Intensity & CRO（`#m1` / `c1`）
- **三种模式**：`Transverse`（横波）、`Longitudinal`（纵波：质点水平振动并标注密部 `C` 与疏部 `R`）、`CRO Oscilloscope`（绿色荧光网格虚拟示波器）。
- **核心公式与功能**：
  - $v = f\lambda$，$T = 1/f$，相对光强 $I/I_0 = (A/A_0)^2$（直示 $I \propto A^2$）。
  - $y\text{-}x$ 主图与底部质点 `P` 的 $y\text{-}t$ 位移-时间图联动；可调探针间距 $\Delta x$ 实时计算 `P`、`Q` 两点相位差 $\Delta\phi = \frac{\Delta x}{\lambda} \times 360^\circ$（同步输出弧度 $\pi$ 倍数）。
  - CRO 模式支持独立调节峰值电压 $V_0$、信号频率 $f$、`Time-base`（ms/div）与 `Y-gain`（V/div），实时计算单周期占格数与峰值占格数。
  - 支持在画布上连续拖拽调节振幅 $A$。

### 模块 2：7.3 Doppler Effect for Sound Waves（`#m2` / `c2`）
- **三种模式**：`Pass-by Observer`（经过静止观察者）、`Moving Towards`（逼近）、`Moving Away`（远离）。
- **核心公式与功能**：
  - 严格采用 CIE 公式 $f_o = f_s \frac{v}{v \pm v_s}$（默认 $f_s = 500\text{ Hz}$，$v_s = 60\text{ m/s}$，$v = 340\text{ m/s}$）。
  - 上半区展示压缩/拉伸的圆形声波波前；下半区实时绘制观察者接收频率 $f_o(t)$ 的**阶跃折线图**（经过观察者瞬间由 $f_{\text{approach}}$ 陡降至 $f_{\text{recede}}$，配 $f_s$ 虚线参考）。

### 模块 3：7.4 EM Spectrum & 7.5 Polarisation（`#m3` / `c3`）
- **7.4 电磁波谱**：顶部 7 波段交互卡片，点击任意波段查看自由空间波长范围、频率数量级、真空光速 $c = 3.0\times 10^8\text{ m s}^{-1}$ 及典型应用（高亮可见光 $400\text{--}700\text{ nm}$）。
- **7.5 偏振与马吕斯定律**：
  - 支持 `2 Filters (Malus)`（$I/I_0 = \cos^2\theta$）与 `3 Filters (0° → θ → 90°)`（$I/I_0 = \cos^2\theta\cdot\sin^2\theta$，验证经典 3 偏振片消光恢复现象，如 $\theta = 45^\circ$ 时透射 25%）。
  - 右侧同步绘制光强随角度变化曲线与当前状态圆点，画布支持连续拖拽旋转检偏角。

### 模块 4：8.1 Stationary Waves（`#m4` / `c4`）
- **四种官方实验装置**：
  - `Stretched String`（两端固定弦：$L = n\lambda/2$）
  - `Closed Pipe`（一端闭口一端开口气柱，仅奇次谐波：$L = (2n-1)\lambda/4$，闭口端为波节 N、开口端为波腹 A）
  - `Open Pipe`（两端开口气柱：$L = n\lambda/2$，两端均为波腹 A）
  - `Microwaves`（微波发射器 + 金属反射板，反射面为波节 N）
- **叠加分解视图**：勾选 `Show 2 travelling waves` 可同时显示绿/红两列同频同幅反向行波，直观演示驻波由叠加原理形成的图形法（Graphical method）。

### 模块 5：8.2 Diffraction — Ripple Tank（`#m5` / `c5`）
- **核心仿真**：模拟水波槽中平面波通过宽度为 $w$ 的狭缝发生衍射，动态展示比值 $w/\lambda$ 对波前弯曲程度与几何阴影区的影响（$w \approx \lambda$ 时衍射最明显，$w \gg \lambda$ 时近似直线传播，且波速与波长保持不变）。

### 模块 6：8.3 Two-Source Interference — Young's Double-Slit（`#m6` / `c6`）
- **CIE 官方符号**：统一采用 $\lambda = \frac{ax}{D}$（$a$ 为缝距，$x$ 为条纹间距，$D$ 为缝屏距），波长限定在 CIE 可见光范围 $400\text{--}700\text{ nm}$。
- **核心可视化与探针**：
  - 离屏 Canvas + 脏检查缓存渲染高分屏 DPR 安全的二维彩色干涉场，实时联动 $a, D, \lambda$；
  - 右侧叠加实时一维光强分布曲线 $I(y)$，读数新增 Paper 3 实验常用指标 `5-fringe span (4x)`；
  - **交互式探针 P**：鼠标悬停或点击观察屏任意位置，实时绘制 $S_1P, S_2P$ 光线并输出当前点波程差 $\Delta r$（以 $\lambda$ 计）、相位差及相长/相消干涉状态。

### 模块 7：8.4 The Diffraction Grating（`#m7` / `c7`）
- **两种模式**：`Monochromatic`（单色激光）与 `White Light Spectrum`（白光光谱）。
- **核心公式与功能**：
  - 支持调节光栅密度 $N \in [100, 1000]\text{ lines/mm}$，自动换算 $d = \frac{1}{N \times 10^3}\text{ m}$；
  - 基于 $d\sin\theta = n\lambda$ 实时绘制各衍射级次光线与角度 $\theta_n$，自动计算最大可见级数 $n_{\max} = \lfloor d/\lambda \rfloor$ 与总亮纹条数 $2n_{\max} + 1$；
  - 白光模式下中央 $n=0$ 为白光，高阶呈现紫内（400 nm）红外（700 nm）连续光谱与级数重叠。

---

## 5. 辅助原型说明（`app.py`）

`app.py` 已与主平台同步统一为 CIE 9702 符号体系：
- 侧边栏参数：$\lambda \in [400, 700]\text{ nm}$、$a \in [0.2, 5.0]\text{ mm}$、$D \in [0.5, 5.0]\text{ m}$；
- 指标输出：`Fringe width x = λD / a` 与 `5-fringe span (4x)`；
- 可视化：上方二维条纹采用当前波长单色光 RGB 渲染，并通过 `sharex=True` 与下方 $I = I_0\cos^2(\pi a y / \lambda D)$ 曲线垂直对齐。

---

## 6. 本地运行与质量验证记录

### 6.1 运行方式
- **Web 主平台**：直接用浏览器打开 `index.html`，或在项目根目录运行 `python3 -m http.server 8000` 后访问 `http://localhost:8000`。
- **Streamlit 脚本**：
  ```bash
  python3 -m venv .venv && source .venv/bin/activate
  pip install -r requirements.txt
  streamlit run app.py
  ```

### 6.2 v4.4 验收结果
- **静态语法校验**：`python3 -m py_compile app.py` 与 `node --check`（提取 `index.html` 全部脚本）均 0 报错通过。
- **浏览器端到端验收**：在 `1360×880` 桌面端验证：
  - 连续快速切换全部 7 个 Tab（`m1 → m7 → m1`，间隔 ~220ms），始终 `activeCount === 1`、`exitingCount === 0`、`.is-entering` 准时清空，`#tabPill` 纯 `transform` 精准落位；
  - 实测偏心悬停旋转倾斜（`--drot`）、按压剧烈水珠压扁（`--dsx ≈ 1.21, --dsy ≈ 0.72`）、双环接触点能量波（`.lg-wave-ring` + `.lg-wave-ring2` 位于文字下方清晰不遮字）、松手果冻回弹及 `#v1Modes` / `#tabBar` 拖动滑动切换全部通过，控制台 **0 报错**。

---

## 7. 后续演进路线（方向 2–4）

完成方向 1（CIE 9702 全考纲物理模块覆盖）及 v2.1（UI 审美升级与中英双语切换）后，后续可按以下方向继续深化：
1. **方向 2 — 考场得分工具**：为每个模块嵌入 Mark Scheme 逐字采分点卡片、单位换算陷阱检查器以及 Paper 1 / Paper 2 画布联动微测验。
2. **方向 3 — 工程化模块化**：将单文件拆分为 `src/physics/`（含公式单元测试）+ `src/modules/` 模块化源码与单文件打包构建。
3. **方向 4 — 教学分发与 Paper 3 实验闭环**：支持 URL 参数直达特定真题参数预设，并在双缝、驻波、光栅模块加入虚拟标尺测量、多组数据表格记录与线性拟合导出（CSV / PNG）。
