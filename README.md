<div align="center">

# CIE AS Physics (9702) Interactive Studio

**Zero-Build Interactive Digital Physics Lab for Cambridge International AS Physics (9702, 2025–2027) — Topics 1–11**  
*剑桥国际 AS 物理（9702 · 2025–2027 考纲）全学科交互式数字物理工作室（波动 · 电学 · 粒子物理 · 力学）*

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-0071e3?style=for-the-badge&logo=githubpages&logoColor=white)](https://ziangqwq.github.io/double-slit/)
[![Syllabus](https://img.shields.io/badge/CIE_9702-2025--2027_Topics_1--11-10b981?style=for-the-badge)](./PROJECT_WHITEPAPER.md)
[![Architecture](https://img.shields.io/badge/Architecture-Native_ES_Modules-6366f1?style=for-the-badge&logo=javascript&logoColor=white)](./index.html)
[![Bilingual](https://img.shields.io/badge/Language-EN_%7C_%E4%B8%AD%E6%96%87-f59e0b?style=for-the-badge)](https://ziangqwq.github.io/double-slit/)
[![License: MIT](https://img.shields.io/badge/License-MIT-94a3b8?style=for-the-badge)](./LICENSE)

**[🚀 Open Live Studio / 在线直接体验](https://ziangqwq.github.io/double-slit/)** · **[📘 Full Technical Whitepaper / 完整技术白皮书](./PROJECT_WHITEPAPER.md)**

</div>

---

## ✨ Highlights / 核心亮点

- **Strict CIE AS Physics (9702, 2025–2027) Alignment** — **21 live interactive labs, 63 syllabus sub-views, and 84 bilingual choreographed exam presets** covering **100% of AS Topics 1–11 across all 4 units (zero blueprints remaining)**, with official IEC/9702 notation (e.g., $\lambda = ax/D$ strictly distinguished from $d\sin\theta = n\lambda$, machined rectangular IEC resistors, zero out-of-syllabus A2 clutter).
- **5 Master Studio Skins & Dynamic Glass Light Field (`v7.4`)** — Switch instantaneously between **Ceramic Paper** (light), **Obsidian** (dark), **Braun / TE** (matte titanium + signal orange), **Phosphor CRT** (P31 oscilloscope green + subtle CRT scanlines), and **Blueprint** (Klein cyanotype drafting grid) via the `⌘K` popover footer or mobile `⋯` menu, paired with a cursor & gyroscope specular light field across Liquid Glass surfaces and ambient orbs.
- **Physics Dynamic Island & Foley Mechanical Audio (`v7.4`)** — Solid instrument-black top-center Dynamic Island (zero `backdrop-filter`) automatically morphs with sonar pulse beacons, live 3-bar harmonic indicators, countdown hairlines, and `LOCK / LIMIT / PRESET / FOCUS` badges; optional procedural Web Audio delivers mechanical ticks, brass detents, Leica-style toggle clicks, harmonic chimes, and Android micro-haptics.
- **Seamless Cross-Device Navigation & Direct Manipulation** — Switch units via `⌘K` or topbar portal pills (`Mechanics ↔ Waves ↔ Electricity ↔ Particles`), enjoy automatic tablet (`641–1180px`) active-tab centering with edge fades when tabs overflow, 4-way linkage (sliders ↔ serif Hero equation ↔ telemetry HUD ↔ canvas), and direct canvas dragging across all 21 labs.
- **Prism × Apple iOS 26 Liquid Glass & Native Mobile App-Shell** — Machined optical & circuit hardware across all 21 darkroom canvases (zero `shadowBlur`), Snell's Law SVG refraction, 1:1 phase-locked glass pills, visionOS smoked-crystal view dock (hardened against Safari whiteout), desktop `1366×880` viewport lock, and a zero-page-scroll mobile App-Shell (`320px–440px` portrait + landscape split, Lab Picker sheet, draggable 3-tab `Controls | Formula | Presets` dock, double-tap canvas focus, horizontal dock swipe, and live mini-equation linkage).
- **Zero-Build ES Modules + Automated CDP QA** — Native browser ES Modules (`58` JS/MJS files) with a silent macOS Finder double-click launcher (`Open_Physics_Studio.app`), an archived Streamlit companion (`legacy/app.py`), and a zero-dependency Chrome CDP regression suite (`node scripts/qa.mjs`).

---

## 📚 Syllabus Coverage / 四单元考纲全景

### 1. Waves & Superposition (`#waves` · Topic 7–8 · 7 Live Labs · 22 Views · 28 Presets · Complete)

| Syllabus | Topic | Sub-Views | Official Formula & Key Concepts |
| :--- | :--- | :--- | :--- |
| **7.1–7.2** | **Progressive Waves, Intensity & CRO** | `y–x Wave` (incl. aligned longitudinal C/R) · `y–t Time (P & Q)` · `I = P/A Intensity` · CRO `Live Trace` & `Grid Calipers` | $v = f\lambda$, $T = 1/f$, $I = \frac{P}{4\pi r^2} \propto A^2$, $\Delta\phi = \frac{2\pi\Delta x}{\lambda}$, CRO time-base & y-gain |
| **7.3** | **Doppler Effect (Sound)** | `Wavefronts` · `Graphs (fₒ–t & fₒ–vₛ)` | Moving sound source & stationary observer: $f_o = f_s \frac{v}{v \pm v_s}$ |
| **7.4–7.5** | **EM Spectrum & Polarisation** | 7-Band EM Ribbon · `Optical Bench` (2.5D Rail) · `Vector Scope` · `Malus Graphs (I & A)` | $400\text{--}700\text{ nm}$, $c = 3.0\times 10^8\text{ m s}^{-1}$, CT-slice unpolarised $\rightarrow$ linear, 2- & adjustable 3-filter ($\theta_1, \theta_2$) Malus's Law $I = I_0\cos^2\theta$ |
| **8.1** | **Stationary Waves** | `Apparatus` (String / Closed / Open / Microwaves) · `Graphical (0–3T/4)` · `Phase & y–t` · `Fixed-λ Resonance` | Counter-propagating superposition proof, node spacing $\lambda/2$, $0^\circ$ vs $180^\circ$ phase, fixed-$\lambda$ variable-$L$ resonance tube sweep ($\Delta L = \lambda/2$, no end correction) |
| **8.2** | **Diffraction** | `Single Gap` · `w≈λ vs w≫λ` · `Obstacle Edge` | Qualitative gap & edge spreading; wave speed, $f$, and $\lambda$ unchanged |
| **8.3** | **Two-Source Interference** | `Optical Bench` (Double vs Single-Slit) · `Superposition at P` · `Wavefronts` | Coherence, $\Delta r = n\lambda$ / $(n+\frac{1}{2})\lambda$, $\lambda = \frac{ax}{D}$, slit width $b$ envelope & diffraction spread, extension single-slit max ($2\times$ side width) |
| **8.4** | **Diffraction Grating** | `Angular Protractor` · `Flat Screen Lab (2y, D)` | $d = \frac{1}{N\times 10^3}$, $d\sin\theta = n\lambda$, $n_{\max} = \lfloor d/\lambda \rfloor$, flat-screen $\tan\theta = y/D$, white-light spectra |

### 2. Electricity & D.C. Circuits (`#electricity` · Topic 9–10 · 6 Live Labs · 18 Views · 24 Presets · Complete)

| Syllabus | Topic | Sub-Views | Official Formula & Key Concepts |
| :--- | :--- | :--- | :--- |
| **9.1** | **Current & Drift Velocity** | `Microscopic Drift` · `Series Area Change` · `Q = It = Ne` | $Q = It$, charge quantisation $Ne$, $I = Anvq$, $v_2/v_1 = A_1/A_2$ |
| **9.2** | **p.d. & Electrical Power** | `Energy V = W/Q` · `Series vs Parallel Power` · `P–V / P–I Curve` | $V = W/Q$, $P = VI = I^2R = V^2/R$, series $P \propto R$ vs parallel $P \propto 1/R$ |
| **9.3** | **Resistance, I–V, ρ & Sensors** | `I–V Curves` · `Resistivity R = ρL/A` · `LDR & NTC` | Ohmic / filament lamp / diode, $R = V/I$ (not $1/\text{gradient}$), $R = \rho L/A$, LDR & NTC negative response |
| **10.1** | **Practical Circuits, e.m.f. & r** | `e.m.f. & r Bench` · `V–I Line (V = E − Ir)` · `12 IEC Symbols` | $E = V + Ir$, open-circuit $V = E$, y-intercept $E$ & gradient $-r$, 12 CIE IEC symbols |
| **10.2** | **Kirchhoff's Laws** | `2-Loop Solver` · `Series / Parallel Proof` · `Potential Ladder` | $\Sigma I_{\text{in}} = \Sigma I_{\text{out}}$ (charge), $\Sigma E = \Sigma IR$ (energy), series & parallel resistor derivations |
| **10.3** | **Potential Dividers & Null Method** | `Divider & Slide-Wire` · `LDR / NTC Divider` · `Potentiometer Null` | $V_{\text{out}} = \frac{R_2}{R_1+R_2}V_{\text{in}}$, sensor slot swap, galvanometer null balance ($I_G = 0$), $V_1/V_2 = L_1/L_2$ |

### 3. Particle Physics (`#particles` · Topic 11 · 2 Live Labs · 6 Views · 8 Presets · Complete)

| Syllabus | Topic | Sub-Views | Official Formula & Key Concepts |
| :--- | :--- | :--- | :--- |
| **11.1** | **Atoms, Nuclei & Radiation** | `α Gold-Foil Scattering` · `Decay Balancer` · `α vs β / β⁻+ν̄ₑ / β⁺+νₑ` | Coulomb large-angle deflection vs plum-pudding, $\alpha/\beta^-/\beta^+/\gamma$ ($A, Z$ conservation), constant-total $E_\beta + E_{\bar{\nu}/\nu}$ energy sharing & β speed variation |
| **11.2** | **Fundamental Particles & Quarks** | `Hadron Quark Builder` · `β Flavour Change` · `Particle Table` | 6 quark flavours & antiquark charges, proton $uud$ / neutron $udd$ / mesons $q\bar{q}$, $d \leftrightarrow u$ β decay, fundamental leptons |

### 4. Mechanics & Materials (`#mechanics` · Topic 1–6 · 6 Live Labs · 18 Views · 24 Presets · Complete)

| Syllabus | Topic | Sub-Views | Official Formula & Key Concepts |
| :--- | :--- | :--- | :--- |
| **1.4 + 2.1** | **Kinematics & Projectiles** | `s–t / v–t / a–t Linked` · `2D Projectile (Vectors)` · `Free Fall & Vertical Throw` | SUVAT, $v\text{–}t$ shaded area $= s$, orthogonal resolution $u_x = u\cos\theta,\ u_y = u\sin\theta$, qualitative air drag, apex $v = 0,\ a = -g$ |
| **3.1–3.3** | **Dynamics, Momentum & Drag** | `1D Air-Track Collisions` · `Drag & Terminal Velocity` · `F = Δp / Δt Cushioning` | Momentum conservation $p = mv$, elastic $u_1 - u_2 = v_2 - v_1$, photogates, wind-tunnel RK4 terminal velocity & parachute, dual-lane `0.3×` slow-mo airbag $F = \Delta p/\Delta t$ |
| **1.4 + 4.1–4.2** | **Equilibrium, Moments & Couples** | `Beam & Moments` · `Torque of Couple` · `3-Force Triangle` | $M = Fd\sin\theta$, $\Sigma M_{\text{acw}} = \Sigma M_{\text{cw}}$, pivot-invariant couple $\tau = Fd$ ($\Sigma F = 0$), closed 3-force head-to-tail vector triangle |
| **4.3** | **Density, Pressure & Upthrust** | `Hydrostatic p = ρgh` · `Pressure-Diff Upthrust` · `Float, Sink & Apparent W` | $\rho = m/V$, $\Delta p = \rho gh$ ($p\text{–}h$ slope $= \rho g$), depth-invariant upthrust $F_u = (p_2 - p_1)A = \rho gV$, floating fraction $\rho_{\text{obj}}/\rho_{\text{fluid}}$ & apparent weight |
| **5.1–5.2** | **Work, Energy & Power** | `Work W = Fs cos θ` · `Ramp Energy Bars` · `Motive Power P = Fv` | $W = Fs\cos\theta$, efficiency $\eta$, $\Delta E_p = mgh \leftrightarrow E_k = \frac{1}{2}mv^2$ conservation bars, constant-power hyperbola $F = P/v$ & top speed $v_{\max}$ |
| **6.1–6.2** | **Deformation of Solids** | `Hooke's Law & ½Fx` · `Wire Young Modulus` · `Stress–Strain Library` | $F = kx$ (single / parallel $2k$ / series $\frac{1}{2}k$), strain energy $\frac{1}{2}Fx$, $E = \sigma/\varepsilon = FL/(Ax)$ with `100×` vernier loupe, ductile plastic set / brittle fracture / rubber hysteresis |

---

## 🖱️ Interactive Gestures & Shortcuts / 灵动交互与快捷键

- **Drag directly on Canvas**:
  - **Waves**: Drag wave amplitude $A$, probe `Q` ($\Delta x$), spherical shell ($r$), 3D glass analyser ($\theta$), stationary wave length $L$ / probes `X, Y` (click to pluck), ripple-tank jaws ($w$), double-slit $a/D$/probe `P`, or grating flat-screen spots ($2y_n$).
  - **Electricity**: Drag drift tube cross-section $A$, voltage/energy column, resistivity wire $L$ & $A$, LDR/NTC light/temp points, 2-loop load $R_3$, or potentiometer jockey `J` (with tactile null-balance detent).
  - **Particles**: Drag α-scattering impact parameter $b$, scrub $E_\beta + E_\nu = E_{\max}$ on the β spectrum, or click quark spheres to cycle $u/d/s$ flavours.
  - **Mechanics**: Drag launch origin vector $(u, \theta)$ or time cursor on $s\text{–}t$/$v\text{–}t$/$a\text{–}t$ and terminal velocity plots, or scrub impact duration $\Delta t$ on the impulse graph.
- **Scrub Live Equations & Switch Studio Skins**: Hover any equation symbol to illuminate its caliper & linked slider, click-drag left/right to scrub live, and audition 5 Studio Skins (`Ceramic`, `Obsidian`, `Braun / TE`, `Phosphor CRT`, `Blueprint`) from the `⌘K` popover footer or mobile `⋯` menu.
- **Slide Glass Pills & Mobile Gestures**: Press and drag horizontally across the top Tab dock, bottom View dock, Mode controls, `EN | 中文` switch, or mobile `Controls | Formula | Presets` dock; double-tap the mobile canvas to toggle Canvas Focus mode, or swipe horizontally inside the dock body.
- **Keyboard Shortcuts**:
  - `⌘K` / `Ctrl+K` — Open/close AS Physics Unit Switcher Popover (`↑ / ↓` + `Enter`)
  - `1`–`7` or `←` / `→` — Jump between modules in the current unit
  - `Space` — Play / Pause active simulation
  - `R` — Reset active module to defaults

---

## 🚀 Quick Start & Verification / 快速运行与验收

### 1. Online (Recommended — Mobile & Desktop)
Open directly in any modern browser with zero installation:
> **https://ziangqwq.github.io/double-slit/**

### 2. Run Locally (macOS One-Click Launcher or HTTP Server)
> **Note**: Because the modular ES Module architecture uses native browser `import/export`, modern browsers block opening `index.html` over `file://`. Use the included launcher on macOS or any local static HTTP server:

- **macOS Finder Double-Click (Recommended)**: Double-click [`Open_Physics_Studio.app`](./Open_Physics_Studio.app) — native silent macOS launcher (bypasses Terminal & Oh My Zsh prompts), starts or reuses a local `no-store` HTTP server (`8097+`), and opens the studio in your default browser.
- **macOS `.command` Alternative**: Double-click [`Open_Physics_Studio.command`](./Open_Physics_Studio.command) if you prefer running the server inside Terminal.
- **Terminal / Cross-Platform**:
```bash
git clone https://github.com/ziangqwq/double-slit.git
cd double-slit
python3 -m http.server 8097
# Open http://127.0.0.1:8097
```

### 3. Run Zero-Dependency Full QA Suite (Static + Headless Chrome 1366px & 390px)
```bash
node scripts/qa.mjs
```
Validates syntax & ES Module exports/imports across all `58` JS/MJS files (`434` checks), zero `shadowBlur` in live renderers, desktop `1366×880` viewport lock (`docH = maxH = 880`), 5 Studio Skins + Dynamic Island + Light Field, tablet `758×770` adaptive tab centering, 4-unit topbar portal chain, and multi-device mobile App-Shell compliance (`320×568`, `360×640`, `390×844`, `430×932` with `overflow = 0`, `vOverflow = 0`, zero view-bar clipping, Lab Picker, draggable 3-tab dock, double-tap Canvas Focus, and swipe gestures).

### 4. Legacy Python/Streamlit Double-Slit Prototype
```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r legacy/requirements.txt
streamlit run legacy/app.py
```

---

## 🗂️ Repository Structure / 项目结构

```text
double-slit/
├── index.html                   # Slim HTML entry shell, Brand Pill Popover & Snell SVG filters
├── Open_Physics_Studio.app/     # Native macOS Finder double-click launcher (silent, no-store HTTP)
├── Open_Physics_Studio.command  # Terminal-based macOS double-click launcher alternative
├── assets/                      # Site favicon & static icons (tall-nut.png / tall-nut.ico)
├── styles/                      # Modular CSS (tokens, liquid-glass, layout, controls, mobile)
├── src/
│   ├── main.js                  # App bootstrap, 4-unit registration & 60fps render loop
│   ├── core/                    # Shared state, springs, i18n, Web Audio, theme & unit registry
│   ├── ui/                      # Liquid Glass optics/pills, sliders, equations, presets, nav switcher, mobile sheet, panel builder
│   ├── render/                  # Canvas palette, instruments, IEC circuit-kit, graph-kit & mechanics-kit (zero shadowBlur)
│   └── labs/
│       ├── waves/               # Topic 7 & 8 (7 live labs · 22 views · 28 presets · complete)
│       ├── electricity/         # Topic 9 & 10 (6 live labs · 18 views · 24 presets · complete)
│       ├── particles/           # Topic 11 (2 live labs · 6 views · 8 presets · complete)
│       └── mechanics/           # Topic 1–6 (6 live labs · 18 views · 24 presets · complete)
├── scripts/
│   └── qa.mjs                   # Zero-dependency static + Headless Chrome CDP full regression suite
├── legacy/                      # Archived Streamlit companion (app.py & requirements.txt)
├── LICENSE                      # MIT License
├── README.md                    # Project overview, syllabus matrix & quick start
└── PROJECT_WHITEPAPER.md        # Full technical whitepaper (v8.0 architecture, physics & QA logs)
```

---

## 📖 Documentation

For the full version history (`v0.x–v7.6`), syllabus guardrails across all 4 units, mathematical models, 5 Studio Skins, Liquid Glass & Dynamic Island v2 architecture, Safari compatibility fixes, and end-to-end QA logs, see **[PROJECT_WHITEPAPER.md](./PROJECT_WHITEPAPER.md)**.
