# CIE AS Physics (9702) Waves & Superposition Lab 项目白皮书

> **文档版本**：v3.0（Studio 左右分栏 + 亮/暗双主题 + 3D 透视偏振 + 光学暗箱发光渲染）  
> **适用考纲**：Cambridge International AS & A Level Physics (9702) 2025–2027 Syllabus — Topic 7 (Waves) & Topic 8 (Superposition)  
> **上游仓库**：<https://github.com/luy143504-sudo/double-slit>  
> **文档说明**：本文档与当前本地最新代码完全同步，涵盖系统架构、CIE 9702 逐节考纲映射、7 大交互物理模块数学模型、Studio 视觉渲染与双主题双语设计及验收记录。

---

## 1. 项目概览与定位

**CIE AS Physics (9702) Waves & Superposition Lab（double-slit）** 是一个严格对标 **剑桥国际 AS 物理（9702）Topic 7 & Topic 8 考纲** 的交互式数字物理实验室。项目将波动与叠加单元的全部 9 个考纲小节转化为实时可交互的客户端仿真实验，帮助学生直观掌握公式推导、图象判读、实验测量与常见考场易错点。

仓库当前维持**双轨统一规范架构**：
1. **主平台 — 零依赖 HTML5 / Canvas 交互实验室（`index.html`）**：单文件运行，暗黑玻璃拟态 UI，完整覆盖 **7.1–7.5 & 8.1–8.4 全部 9 个考纲小节**（集成于 7 个核心 Tab 与多子实验模式）。
2. **辅助原型 — Python / Streamlit 双缝干涉脚本（`app.py` + `requirements.txt`）**：聚焦 8.3 杨氏双缝干涉的 `NumPy` + `Matplotlib` 科学计算与高分辨率单色光条纹绘图，已统一同步为 CIE 9702 官方公式符号 $\lambda = \frac{ax}{D}$。

---

## 2. 项目目录结构与版本演进

```text
double-slit/
├── .git/                  # 完整 Git 版本库（保留上游提交历史）
├── index.html             # 主平台：CIE 9702 7 大物理模块单文件 Web 实验室
├── app.py                 # 辅助原型：Streamlit 杨氏双缝干涉模型（CIE 9702 符号规范）
├── requirements.txt       # Python 依赖（streamlit, numpy, matplotlib）
└── PROJECT_WHITEPAPER.md  # 本项目白皮书（v2.0）
```

**演进里程碑**：
- **v0.x（上游 `1167466`–`9e80566`）**：由单一 Streamlit 双缝干涉脚本演进为包含 5 个基础物理模块的 HTML5 单文件原型。
- **v1.1（本地基线修复）**：修复原始仓库全部 9 项渲染、高分屏 DPR、状态时钟与物理模型 Bug。
- **v2.0（CIE 9702 全考纲重构）**：严格对标 2025–2027 考纲，剔除超纲项、统一 CIE 官方公式符号（如 $\lambda = ax/D$ 区分于 $d\sin\theta = n\lambda$），扩展为覆盖 Topic 7 & Topic 8 全部 9 个小节的 7 大交互实验模块。
- **v2.1（UI 视觉分层 + 中英文双语）**：精简模块灰体副标题与冗余提示，新增顶部菜单栏 `EN / 中文` 实时双语切换与可折叠考纲抽屉。
- **v3.0（当前版本，Studio 视觉质变重构）**：
  - **去盒子感 Studio 左右分栏**：桌面端将全页边框面由 9 个压减为 2 个——左侧 68% 纯黑光学暗箱大舞台（顶部整合播放控制、底边无缝嵌入半透明遥测 HUD），右侧 32% 静谧出版物风参数检查器（模式切换 + 滑块 + 暖金公式块 + 折叠考纲要点）。
  - **亮/暗双主题切换**：默认采用清爽高雅的 **Light Studio（科研白工作台 + 深邃光学暗箱明暗反差）**，顶部 `☀️ / 🌙` 一键切换至 **Dark Studio** 并持久化。
  - **3D 透视偏振与光学暗箱发光渲染**：7.5 偏振升级为三维等轴测投影（立体玻璃滤光片 + 旋转 3D 电场波带 + 3 片串联空间偏转与环形角度刻度）；双缝与光栅引入激光器、毫米刻度屏、`lighter` 光学发光、悬浮探测胶囊与 `5°/15°` 精密量角器刻度弧；CRO 引入 CRT 绿色荧光余晖与微刻度。
  - **全模块临界阻尼 Spring 物理缓动与精密坐标层级**：内置 `stepSpring` 临界阻尼弹簧引擎覆盖 7 大模块全部参数（波幅、波长、3D 检偏角、2/3 滤光片过渡、驻波谐波连续形变、双缝 60 FPS 自适应分辨率插值与光栅级次边界渐隐渐显）；画布文字 100% 统一为高清晰等宽数字字体，辅以 cm / s / Hz / mm / 度数精密参考刻度，非关键辅助线严格控制在 8%–12% 透明度以突出 100% 饱和度主角波形与光斑。
  - **Apple Keynote 电影感 Tab 切换编排（风格 A）**：顶部导航栏采用临界阻尼 Spring 驱动的液态磁吸指示条与流体底衬（带速度微拉伸与中英文宽幅自适应）；切页支持方向感知叠层景深柔焦退场、Canvas 首帧预绘防闪黑、左右栏视差错峰落位、Tab 3 电磁波谱平滑高度过渡、快速连点无残留打断，以及键盘 `← / →` 和 `1–7` 快捷键切换（完整适配 `prefers-reduced-motion`）。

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
    Repo["double-slit 仓库 (CIE 9702 v2.0)"]
    Repo --> Web["主平台: index.html (零依赖 HTML5/Canvas)"]
    Repo --> Py["辅助原型: app.py + requirements.txt (Streamlit)"]

    Web --> Nav["顶部 7 模块考纲导航 + 响应式暗黑玻璃 UI"]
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

### 6.2 v3.0 验收结果
- **静态语法校验**：`python3 -m py_compile app.py` 与 `node --check`（提取 `index.html` 全部脚本）均 0 报错通过。
- **浏览器端到端验收**：在默认 Light Studio 与切换 Dark Studio、以及 `EN` / `中文` 双语下，全部 7 个模块（重点含 3D 偏振 2/3 滤光片、发光双缝探针、白光发光光栅、CRT 荧光 CRO 与水波槽）渲染锐利流畅、零重叠、控制台 0 报错。

---

## 7. 后续演进路线（方向 2–4）

完成方向 1（CIE 9702 全考纲物理模块覆盖）及 v2.1（UI 审美升级与中英双语切换）后，后续可按以下方向继续深化：
1. **方向 2 — 考场得分工具**：为每个模块嵌入 Mark Scheme 逐字采分点卡片、单位换算陷阱检查器以及 Paper 1 / Paper 2 画布联动微测验。
2. **方向 3 — 工程化模块化**：将单文件拆分为 `src/physics/`（含公式单元测试）+ `src/modules/` 模块化源码与单文件打包构建。
3. **方向 4 — 教学分发与 Paper 3 实验闭环**：支持 URL 参数直达特定真题参数预设，并在双缝、驻波、光栅模块加入虚拟标尺测量、多组数据表格记录与线性拟合导出（CSV / PNG）。
