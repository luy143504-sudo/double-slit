# AS Physics Waves Lab（double-slit）项目白皮书

> **文档版本**：v1.1（已完成全部 9 项基线 Bug 修复）  
> **基准代码提交**：`9e80566` (`main` 分支) + 本地 Bug 修复工作区  
> **上游仓库**：<https://github.com/luy143504-sudo/double-slit>  
> **编写原则**：本文档记录仓库完整架构、物理模型、审计发现及已落地的修复状态，作为后续迭代开发与功能扩展的技术基线。

---

## 1. 项目概览与定位

**double-slit（AS Physics Waves Lab）** 是一个面向 **AS Level / 高中物理波动与光学** 教学场景的交互式物理实验可视化项目。项目的核心目标是将抽象的波动方程、干涉场、驻波包络、多普勒波前及偏振光强衰减转化为可实时调节参数、可直观观察现象的交互式数字实验室。

该项目当前在同一个代码仓库中并存**两条独立的技术实现轨道**：

1. **Python / Streamlit 科学计算原型（`app.py` + `requirements.txt`）**  
   聚焦于**杨氏双缝干涉（Young's Double-Slit Interference）**单模块，借助 `NumPy` 进行一维光强分布计算，使用 `Matplotlib` 绘制二维干涉条纹与光强曲线，并通过 `Streamlit` 提供侧边栏滑块与 LaTeX 公式联动展示。
2. **零依赖 HTML5 / Canvas 交互式 Web 实验室（`index.html`）**  
   单文件架构，内置暗黑玻璃拟态（Dark Glassmorphism）界面与完整的物理仿真引擎，将实验范围从双缝干涉扩展为覆盖 **AS 物理波动单元的 5 大核心实验模块**：
   - 横波传播与简谐振动（Transverse Wave）
   - 驻波与谐波模态（Stationary Wave）
   - 杨氏双缝干涉与二维干涉场（Double-Slit Interference）
   - 多普勒效应与激波锥（Doppler Effect）
   - 光的偏振与马吕斯定律（Polarisation & Malus's Law）

---

## 2. 项目目录结构与演进历史

### 2.1 目录结构

当前项目已完整封装于单一根目录 `double-slit/` 下，结构如下：

```text
double-slit/
├── .git/                  # 完整 Git 版本库（保留上游提交历史与远程跟踪）
├── app.py                 # 轨道 A：Streamlit 杨氏双缝干涉仿真应用（64 行）
├── requirements.txt       # 轨道 A：Python 依赖清单（streamlit, numpy, matplotlib）
├── index.html             # 轨道 B：HTML5/Canvas AS 物理波动实验室单文件应用（517 行）
└── PROJECT_WHITEPAPER.md  # 本项目白皮书（新增，未改动任何原有文件）
```

### 2.2 Git 演进脉络

通过提交历史可以清晰看到项目从“单一 Python 原型”向“多模块前端交互实验室”的演进过程：

| 提交哈希 | 提交说明 | 涉及文件 | 阶段特征 |
| :--- | :--- | :--- | :--- |
| `1167466` | Implement Young's Double-Slit Interference model | `app.py` | 初始版本：使用 Streamlit + Matplotlib 实现杨氏双缝干涉模型 |
| `9283d3e` | Add Streamlit, NumPy, and Matplotlib to requirements | `requirements.txt` | 补齐 Python 运行环境依赖声明 |
| `bdcc347` | Add initial HTML structure for Physics Lab mode 2 | `index.html` | 开启前端路线：构建多模块物理实验室初始 HTML 结构（498 行） |
| `c83b602` | Upgrade UI: dark mode, live readouts, real interference field | `index.html` | 视觉与功能升级：引入暗黑主题、实时读数卡片与二维干涉场计算 |
| `9e80566` | Refactor wave rendering and update wavelength display | `index.html` | 当前 `HEAD`：重构波动渲染逻辑并更新波长显示与交互细节（517 行） |

---

## 3. 系统架构与技术栈

### 3.1 架构总览

```mermaid
flowchart TD
    Repo["double-slit 仓库"]
    Repo --> TrackA["轨道 A: Python 科学计算原型"]
    Repo --> TrackB["轨道 B: HTML5 单文件 Web 实验室"]

    TrackA --> Req["requirements.txt\n(streamlit / numpy / matplotlib)"]
    TrackA --> AppPy["app.py\n杨氏双缝干涉模型"]
    AppPy --> A1["侧边栏参数控制 (λ, d, D)"]
    AppPy --> A2["光谱波长转 RGB (wl_to_rgb)"]
    AppPy --> A3["Matplotlib 双子图\n(灰度条纹 + 光强曲线)"]
    AppPy --> A4["LaTeX 公式实时渲染"]

    TrackB --> Index["index.html (517 行, 零外部依赖)"]
    Index --> UI["响应式暗黑 UI + 顶部 Tab 导航"]
    Index --> State["全局状态 S & 滑块/按钮/指针事件"]
    Index --> Loop["requestAnimationFrame 主渲染循环"]
    Loop --> M1["1. 横波 (c1)"]
    Loop --> M2["2. 驻波 (c2)"]
    Loop --> M3["3. 双缝干涉 (c3)"]
    Loop --> M4["4. 多普勒效应 (c4)"]
    Loop --> M5["5. 偏振 (c5)"]
```

### 3.2 技术栈对比

| 维度 | 轨道 A（`app.py`） | 轨道 B（`index.html`） |
| :--- | :--- | :--- |
| **运行环境** | Python 3 + Streamlit 服务 | 任意现代浏览器（纯客户端静态运行） |
| **外部依赖** | `streamlit`、`numpy`、`matplotlib` | 无（原生 HTML5 / CSS3 / ES6 / Canvas 2D） |
| **渲染方式** | 后端生成静态图像并回传（交互时重跑脚本） | 客户端 60 FPS `requestAnimationFrame` 实时重绘 |
| **覆盖主题** | 杨氏双缝干涉（1 个模块） | 横波、驻波、双缝干涉、多普勒、偏振（5 个模块） |
| **适用场景** | 课堂公式推导、静态高精度光强曲线展示 | 浏览器零门槛打开、动态物理过程实时演示 |

---

## 4. 核心功能模块与物理数学模型详解

### 4.1 轨道 B：`index.html` 五大物理实验模块

#### 模块 1：横波传播（Transverse Wave，`#m1` / `c1`）
- **核心物理模型**：
  $$y(x, t) = A \sin\left(2\pi\left(\frac{x}{\lambda} - f t\right)\right), \quad v = f\lambda, \quad T = \frac{1}{f}$$
- **交互参数**：
  - 振幅 $A \in [0.5, 4.0]\text{ cm}$（默认 `2.0`，支持滑块调节及点击画布调整）
  - 波长 $\lambda \in [2.0, 16.0]\text{ cm}$（默认 `8.0`，步长 `0.5`）
  - 频率 $f \in [0.2, 3.0]\text{ Hz}$（默认 `1.0`，步长 `0.1`）
- **实时读数**：波速 $v$（cm/s）、周期 $T$（s）、振幅 $A$（cm）及动态公式 $v = f\lambda$。
- **视觉呈现**：绘制蓝色行波曲线、紫色离散介质质点（演示质点仅做上下简谐振动 SHM 而波向右传播）以及底部绿色单波长 $\lambda$ 标尺。

#### 模块 2：驻波（Stationary Wave，`#m2` / `c2`）
- **核心物理模型**：
  $$y(x, t) = A \sin\left(\frac{\pi n x}{L}\right)\cos(2\pi t), \quad \lambda_n = \frac{2L}{n}$$
- **交互参数**：
  - 谐波次数 $n \in [1, 5]$（默认 `1`，整数步进）
  - 弦长 $L \in [20, 100]\text{ cm}$（默认 `50`，步长 `5`）
- **实时读数**：谐波波长 $\lambda_n$、相邻波节间距 $\lambda_n / 2$、波腹数量 $n$。
- **视觉呈现**：琥珀色虚线绘制上下包络线 $\pm A\sin(\pi n x/L)$，蓝色实线绘制瞬时波形，红色圆点标记波节（Nodes，共 $n+1$ 个），绿色圆点标记随时间振动的波腹（Anti-nodes，共 $n$ 个）。

#### 模块 3：杨氏双缝干涉（Double-Slit Interference，`#m3` / `c3`）
- **核心物理模型**：
  - 条纹间距：$\Delta y = \frac{\lambda D}{d}$
  - 相长干涉条件：程差 $\Delta r = n\lambda$；相消干涉条件：$\Delta r = \left(n + \frac{1}{2}\right)\lambda$
  - 二维干涉场光强：
    $$I(x, y) \propto \cos^2\left(\frac{\pi (r_2 - r_1)}{\lambda_{\text{px}}}\right)$$
    其中 $r_1, r_2$ 为像素点到两相干点光源 $S_1, S_2$ 的欧氏距离。
- **交互参数**：
  - 波长 $\lambda \in [380, 700]\text{ nm}$（默认 `550`，步长 `10`）
  - 双缝间距 $d \in [0.2, 3.0]\text{ mm}$（默认 `1.0`，步长 `0.1`）
  - 缝屏距离 $D \in [0.5, 5.0]\text{ m}$（默认 `2.0`，步长 `0.1`）
- **实时读数**：条纹间距 $\Delta y$、一级亮纹位置 $y_1$、二级亮纹位置 $y_2$、可见光颜色名称（Violet / Blue / Cyan / Green / Yellow / Orange / Red，且文本随波长动态着色）。
- **视觉呈现**：左侧绘制双缝挡板与相干点光源 $S_1, S_2$，右侧绘制观察屏，中间区域使用 `createImageData` 逐像素渲染带距离渐显的二维彩色干涉场，并叠加 7 组发散参考光线。

#### 模块 4：多普勒效应（Doppler Effect，`#m4` / `c4`）
- **核心物理模型**：
  $$f' = f \cdot \frac{v}{v \mp v_s}, \quad M = \frac{v_s}{v}$$
- **交互参数**：
  - 波源速度 $v_s \in [0, 8.0]$（默认 `3.0`，步长 `0.1`）
  - 波速 $v \in [2.0, 10.0]$（默认 `5.0`，步长 `0.1`）
- **实时读数**：马赫数（Mach number $= v_s/v$）、波源前方波长（Front $\lambda$）、波源后方波长（Back $\lambda$）。
- **视觉呈现**：红色波源周期性自左向右循环移动（`(S.t * S.s4 * sc) % w`），以固定频率发射向外扩散的蓝色圆形波前（透明度随半径衰减），右侧固定绿色观察者。当 $v_s \ge v$ 时可直观看到波前叠加形成马赫激波锥（Shock Cone）。

#### 模块 5：偏振与马吕斯定律（Polarisation，`#m5` / `c5`）
- **核心物理模型**：
  $$I = I_0 \cos^2\theta$$
- **交互参数**：
  - 检偏器夹角 $\theta \in [0^\circ, 180^\circ]$（默认 `0°`，步长 `1°`，支持滑块调节及点击画布调整）
- **实时读数**：相对光强 $I/I_0$、$\cos^2\theta$、透射百分比（Transmitted %）。
- **视觉呈现**：依次展示入射竖直偏振波 $\to$ 竖直起偏器（Polariser）$\to$ 中间波段 $\to$ 可旋转检偏器（Analyser）及角度弧线 $\to$ 透射波，左下角配有实时光强进度条。当 $\theta = 90^\circ$ 时正交消光，透射光强为 0。

---

### 4.2 轨道 A：`app.py` 杨氏双缝干涉模型

`app.py` 专注于杨氏双缝干涉的精确一维计算与学术风可视化：

- **输入参数（侧边栏）**：
  - $\lambda \in [380, 780]\text{ nm}$（默认 `550`，步长 `1`）
  - $d \in [0.1, 5.0]\text{ mm}$（默认 `1.0`，步长 `0.1`）
  - $D \in [0.5, 5.0]\text{ m}$（默认 `2.0`，步长 `0.1`）
- **核心计算**：
  - 在屏幕区间 $y \in [-20\text{ mm}, +20\text{ mm}]$ 内均匀采样 2000 个点，计算归一化光强 $I(y) = \cos^2\left(\frac{\pi d y}{\lambda D}\right)$。
  - 通过 `wl_to_rgb(wl)` 将可见光波长映射为 24-bit RGB 颜色（含 380–420 nm 与 700–780 nm 边缘衰减及 $\gamma = 0.8$ 伽马校正）。
- **输出视图**：
  - 上图（高度比 3）：屏幕二维干涉条纹带（`axes[0].imshow`）。
  - 下图（高度比 1）：带颜色填充的一维光强分布曲线（`axes[1].plot` + `fill_between`）。
  - 底部：动态代入当前参数的 LaTeX 公式 $\Delta y = \frac{\lambda D}{d}$ 与色块提示。

---

## 5. 前端 UI 规范、状态管理与渲染机制

### 5.1 视觉与样式系统（`index.html`）
- **配色体系**：基于 CSS Custom Properties 定义暗黑科技风主题：
  - 背景色：`--bg: #0b0e1a`、`--bg2: #111330`，搭配径向渐变光晕
  - 面板色：`--panel: #161a33`、`--panel2: #1c2142`、`--border: #2a3055`
  - 强调色：`--accent: #5b8cff`（主蓝）、`--accent2: #7c5cff`（次紫）、`--good: #38d39f`（物理标注绿）、`--warn: #ffb454`（公式/角度琥珀）
- **布局与响应式**：
  - 顶部 `.header` 采用 `position: sticky` + `backdrop-filter: blur(12px)` 毛玻璃效果。
  - 内容容器 `.wrap` 最大宽度 `1100px`，在 `@media(max-width:640px)` 下自动切换为移动端单列布局。
  - 所有数字读数使用 `font-variant-numeric: tabular-nums`，避免实时刷新时的数字抖动。

### 5.2 状态管理与生命周期
- **集中式状态对象 `S`**（`index.html:239-240`）：
  ```js
  const S = {
    t: 0, run: true,
    a1: 2, l1: 8, f1: 1,       // 模块 1：横波
    n2: 1, l2: 50,             // 模块 2：驻波
    l3: 550, d3: 1, D3: 2,     // 模块 3：双缝干涉
    s4: 3, v4: 5,              // 模块 4：多普勒
    a5: 0                      // 模块 5：偏振
  };
  ```
- **高分屏适配**：`fit(canvas)` 根据 `getBoundingClientRect()` 和 `window.devicePixelRatio` 重设画布像素尺寸，并通过 `ctx.setTransform(d, 0, 0, d, 0, 0)` 统一逻辑坐标系。
- **渲染主循环**：通过 `requestAnimationFrame(loop)` 每帧推进时间 `S.t`，调用 `drawAll()` 与 `upd()` 更新全部画布与 DOM 读数。

---

## 6. 本地运行与部署指南

### 6.1 运行轨道 B（HTML5 Web 实验室，推荐）
由于 `index.html` 为零依赖单文件应用，可任选以下方式启动：
- **方式一（直接打开）**：直接在浏览器中打开 `/Users/ziang/.gemini/antigravity/scratch/double-slit/index.html`。
- **方式二（本地静态服务器）**：
  ```bash
  cd /Users/ziang/.gemini/antigravity/scratch/double-slit
  python3 -m http.server 8000
  # 浏览器访问 http://localhost:8000
  ```

### 6.2 运行轨道 A（Python / Streamlit 原型）
```bash
cd /Users/ziang/.gemini/antigravity/scratch/double-slit
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
streamlit run app.py
```

---

## 7. 现状审计：已知问题修复记录（已全部完成）

以下 9 项在原始基线（`9e80566`）中审计发现的问题，**均已在当前本地工作区修复并通过语法检查与 5 模块浏览器实测验证**：

### 7.1 功能与渲染类 Bug（✅ 全部已修复）

1. **✅ 隐藏 Tab 画布初始化宽度为 0（`index.html`）**  
   已改为按需初始化与尺寸校验（`ensureCanvas(activeMod)`），切换 Tab 与窗口缩放时自动重算画布 DPR 尺寸，且主循环仅渲染当前激活模块。
2. **✅ 双缝干涉 RGB 字符串解析越界（`index.html`）**  
   已新增 `nmRGB(n)` 直接返回 `[R, G, B]` 数值数组，彻底消除字符串切片越界导致的偏色或 `NaN`。
3. **✅ 双缝干涉 `putImageData` 高分屏 DPR 错位及未联动 `d`/`D`（`index.html`）**  
   已改用离屏 Canvas 渲染 + 参数脏检查缓存（`d3Cache`），通过 `drawImage` 正确适配高分屏 DPR；同时将 `d` 映射到缝间距、`D` 映射到屏距，补全双缝中间挡板与观察屏实时彩色条纹带。
4. **✅ 全局时钟暂停/重置失效（`index.html`）**  
   已拆分为 5 个模块独立的 `{ run, t }` 状态并改用 `dt` 增量计时（上限钳制 `0.05s`），各模块暂停、恢复与重置互不干扰且时间不跳变。

### 7.2 性能与交互细节（✅ 全部已修复）

5. **✅ 全模块每帧重绘与高频像素计算开销（`index.html`）**  
   主循环改为仅重绘当前激活模块，双缝干涉场在参数不变时直接复用离屏缓存；DOM 读数仅在参数变化时更新。
6. **✅ 画布连续拖拽交互补全（`index.html`）**  
   模块 1（振幅）和模块 5（检偏角）已补全 `pointerdown` + `pointermove` + `pointerup` / `pointercancel` 与 `setPointerCapture`，并增加 `grab` / `grabbing` 手型反馈。

### 7.3 物理模型严谨性（✅ 全部已修复）

7. **✅ 多普勒暂停时波前冻结与相对波长读数修正（`index.html`）**  
   波前发射与扩张严格受 `M.m4.run` 与 `dt` 控制；读数统一为相对波长 `Front λ/λ₀`、`Back λ/λ₀`，超音速（$M \ge 1$）时前方显示 `Shock` 而非负值。
8. **✅ 偏振中间波段振幅修正（`index.html`）**  
   起偏器与检偏器之间保持满幅竖直偏振，仅在通过检偏器后按 $\cos\theta$ 衰减振幅并按 $\cos^2\theta$ 衰减光强。
9. **✅ 驻波右端边界对齐与 `app.py` 彩色条纹对齐（`index.html`, `app.py`）**  
   - 驻波严格绘制在 $[0, L]$ 区间内，并增加左右固定端立柱。
   - `app.py` 上方二维条纹图改为按当前波长单色光 RGB 渲染，并通过 `sharex=True` 与下方光强曲线垂直精确对齐。

---

## 8. 后续演进方向与扩展建议

基于当前良好的单文件原型与清晰的物理主题定位，后续开发可按三个阶段推进：

1. **第一阶段：基线修复与体验打磨（Stability & Accuracy）**  
   - 修复 Tab 切换 Canvas 尺寸初始化、双缝干涉 DPR 与 RGB 解析、以及独立的暂停/重置时间增量（`dt`）机制。
   - 让双缝干涉画布实时响应 `d`、`D`、`λ` 参数变化，并补齐真正的 `pointermove` 拖拽交互与偏振/多普勒物理细节修正。
2. **第二阶段：架构统一与工程化（Modularity）**  
   - 明确项目主技术栈（以 Web 端为主体，或将 `app.py` 定位为独立 Python 教学脚本），在需要持续扩展时将 `index.html` 拆分为模块化目录（如 `src/modules/`、`src/physics/`、`src/styles/`）并引入轻量构建或测试工具。
   - 优化渲染性能：仅渲染当前激活 Tab，对双缝干涉场实行参数脏检查（Dirty Flag）缓存。
3. **第三阶段：教学能力增强（Pedagogy & Features）**  
   - **双缝干涉增强**：增加屏幕光强分布曲线叠加（融合 `app.py` 优势）、单缝衍射包络调制、白光干涉光谱与光子逐个打点（量子双缝）模式。
   - **实验记录与导出**：支持参数预设（如红/绿/紫激光、常见实验题目预设）、实验数据表格记录及画布截图导出，便于学生完成 AS Physics 实验报告。
