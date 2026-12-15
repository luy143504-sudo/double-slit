<div align="center">

# CIE AS Physics (9702) Waves Studio

**Interactive Digital Physics Lab for Cambridge International AS Physics — Topic 7 (Waves) & Topic 8 (Superposition)**  
*剑桥国际 AS 物理（9702 · 2025–2027 考纲）波动与叠加交互式数字实验室*

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-0071e3?style=for-the-badge&logo=githubpages&logoColor=white)](https://ziangqwq.github.io/double-slit/)
[![Syllabus](https://img.shields.io/badge/CIE_9702-2025--2027_Syllabus-10b981?style=for-the-badge)](./PROJECT_WHITEPAPER.md)
[![Zero Build](https://img.shields.io/badge/Architecture-Native_ES_Modules-6366f1?style=for-the-badge&logo=javascript&logoColor=white)](./index.html)
[![Bilingual](https://img.shields.io/badge/Language-EN_%7C_%E4%B8%AD%E6%96%87-f59e0b?style=for-the-badge)](https://ziangqwq.github.io/double-slit/)

**[🚀 Open Live Studio / 在线直接体验](https://ziangqwq.github.io/double-slit/)** · **[📘 Full Technical Whitepaper / 项目技术白皮书](./PROJECT_WHITEPAPER.md)**

</div>

---

## ✨ Highlights / 核心亮点

- **100% Aligned to CIE AS Physics (9702, 2025–2027)** — Covers all **9 syllabus subsections (7.1–7.5 & 8.1–8.4)** across **7 interactive modules**, **20 dedicated syllabus sub-views (incl. CRO)**, and **28 bilingual choreographed exam presets** with official notation (strictly distinguishing $\lambda = ax/D$ from $d\sin\theta = n\lambda$, with zero out-of-syllabus clutter).
- **Direct Physical Manipulation** — Drag wave amplitudes & probes directly on the canvas, rotate the 3D polariser glass disc, pluck stationary waves to hear harmonic resonance, resize ripple-tank apertures with magnetic $w=\lambda$ snap, or click grating spots on a flat screen to measure $2y$.
- **Editorial Hero Equations & Swiss Telemetry** — Serif Hero formulas without cluttered boxes; hover any symbol to highlight its caliper on canvas or scrub horizontally to adjust parameters, while 3px hairline sliders with GPU odometer digits sweep-highlight linked readouts in the embedded instrument tray.
- **v5.0 Prism × Apple iOS 26 Liquid Glass** — Three material tiers (Liquid Glass touchable controls, warm ceramic dot-grid paper, unified instrument-black stage with per-module spectral accents & live $\lambda$ tinting), Snell's Law SVG refraction (`<feDisplacementMap>`), 1:1 phase-locked bouncy glass pills, `140ms` pure-GPU viewport-locked tab transitions, morphing brand waveforms, and optional Web Audio micro-SFX.
- **Zero-Install Single File + Native Mobile Bottom Sheet** — Runs directly in any modern browser from a single `index.html` with a 3-detent draggable bottom sheet on 390px mobile (keeping the live stage pinned above while tuning sliders), plus a synchronized Python/Streamlit double-slit companion (`app.py`).

---

## 📚 Syllabus Coverage / 考纲模块全景

| Syllabus | Topic | Sub-Views (20 Total) | Official Formula & Key Concepts |
| :--- | :--- | :--- | :--- |
| **7.1–7.2** | **Progressive Waves, Intensity & CRO** | `y–x Wave` (incl. aligned longitudinal C/R) · `y–t Time (P & Q)` · `I = P/A Intensity` · CRO `Live Trace` & `Grid Calipers` | $v = f\lambda$, $T = 1/f$, $I = \frac{P}{4\pi r^2}$, $I \propto A^2$, $\Delta\phi = \frac{2\pi\Delta x}{\lambda}$, CRO time-base & y-gain |
| **7.3** | **Doppler Effect (Sound)** | `Wavefronts` · `Graphs (fₒ–t & fₒ–vₛ)` | Moving sound source & stationary observer: $f_o = f_s \frac{v}{v \pm v_s}$, pass-by step & non-linear $f_o(v_s)$ |
| **7.4–7.5** | **EM Spectrum & Polarisation** | 7-Band EM Ribbon · `3D Optical Bench` · `Malus Graphs (I & A)` | $400\text{--}700\text{ nm}$ visible, $c = 3.0\times 10^8\text{ m s}^{-1}$, $I = I_0\cos^2\theta$ vs $A = A_0\lvert\cos\theta\rvert$, 2- & 3-filter systems |
| **8.1** | **Stationary Waves** | `Apparatus` (String / Closed / Open / Microwaves) · `Graphical (0–3T/4)` · `Phase & y–t (X, Y)` | Counter-propagating superposition proof, node spacing $\lambda/2$, $0^\circ$ in-phase vs $180^\circ$ antiphase across nodes |
| **8.2** | **Diffraction** | `Single Gap` · `w≈λ vs w≫λ` · `Obstacle Edge` | Qualitative gap & edge spreading ($w \approx \lambda$ vs $w \gg \lambda$); speed, $f$, and $\lambda$ unchanged |
| **8.3** | **Two-Source Interference** | `Optical Bench` · `Superposition at P (y–t)` · `Two-Source Wavefronts` | Coherence & amplitude conditions, $\Delta r = n\lambda$ / $(n+\frac{1}{2})\lambda$, Young's double-slit $\lambda = \frac{ax}{D}$, 5-fringe span $4x$ |
| **8.4** | **Diffraction Grating** | `Angular Protractor` · `Flat Screen Lab (2y, D)` | $d = \frac{1}{N\times 10^3}$, $d\sin\theta = n\lambda$, $n_{\max} = \lfloor d/\lambda \rfloor$, flat-screen $\tan\theta = y/D$, white-light spectra |

---

## 🖱️ Interactive Gestures / 灵动交互速查

- **Drag directly on Canvas**:
  - **Tab 1**: Drag vertically on wave for amplitude $A$, drag probe `Q` horizontally for $\Delta x$, or drag the spherical shell for distance $r$.
  - **Tab 3**: Drag the 3D glass analyser disc (or scrub along the Malus curve) to rotate $\theta$ with magnetic $0^\circ/45^\circ/90^\circ/135^\circ/180^\circ$ detents.
  - **Tab 4**: Click the wave to pluck harmonic resonance, drag the right boundary wall to resize $L$, or drag probes `X` & `Y` in Phase view.
  - **Tab 5**: Drag the ripple-tank barrier jaws up/down to resize gap $w$ (snaps cleanly at $w = \lambda$).
  - **Tab 6**: Drag slits ($a$), drag screen ($D$), or hover anywhere along the screen to inspect path difference $\Delta r$ at probe `P`.
  - **Tab 7**: Hover any diffracted ray in Protractor view, or click spots in Flat Screen Lab to measure symmetric $2y_n$.
- **Scrub Live Equations**: Hover a variable to light up its caliper on canvas; click-and-drag left/right on the symbol to adjust it live.
- **Slide Glass Pills**: Press and drag horizontally across the top Tab dock, bottom View dock, Mode controls, or `EN | 中文` switch.
- **Keyboard Shortcuts**: Press `1`–`7` or `←` / `→` to jump between modules instantly.

---

## 🚀 Quick Start / 快速运行

### 1. Online (Recommended — Mobile & Desktop)
Open directly in any browser with zero installation:
> **https://ziangqwq.github.io/double-slit/**

### 2. Run Locally (macOS One-Click Launcher or HTTP Server)
> **Note**: Because the modular ES Module architecture uses native browser `import/export`, modern browsers block opening `index.html` directly over `file://`. Use the included launcher on macOS or start a local static server:

- **macOS Finder Double-Click (Recommended)**: Double-click [`Open_Physics_Studio.app`](./Open_Physics_Studio.app) — native silent macOS launcher (bypasses Terminal & Oh My Zsh prompts cleanly), starts or reuses a local HTTP server (`8097+`), and opens the studio in your default browser.
- **macOS `.command` Alternative**: Double-click [`Open_Physics_Studio.command`](./Open_Physics_Studio.command) if you prefer running the server inside Terminal.
- **Terminal / Cross-Platform**:
```bash
git clone https://github.com/ziangqwq/double-slit.git
cd double-slit
python3 -m http.server 8097
# Open http://127.0.0.1:8097
```

### 3. Legacy Python/Streamlit Double-Slit Prototype
```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r legacy/requirements.txt
streamlit run legacy/app.py
```

---

## 🗂️ Repository Structure / 项目结构

```text
double-slit/
├── index.html                   # Slim HTML entry shell & Brand Pill Popover unit switcher
├── Open_Physics_Studio.app/     # Native macOS Finder double-click launcher (silent, zero Terminal)
├── Open_Physics_Studio.command  # Terminal-based macOS double-click launcher alternative
├── styles/                      # Modular CSS (tokens, liquid-glass, layout, controls, mobile)
├── src/
│   ├── main.js                  # App bootstrap, unit registration & 60fps render loop
│   ├── core/                    # Shared state, springs, i18n, Web Audio, theme & unit registry
│   ├── ui/                      # Liquid Glass optics/pills, sliders, equations, presets, nav switcher
│   ├── render/                  # Canvas palette, rulers/calipers & CIE circuit drawing kit
│   └── labs/
│       ├── waves/               # Topic 7 & 8 (7 live labs, 20 sub-views, 28 presets)
│       ├── electricity/         # Topic 9 & 10 (6 CIE 9702 AS syllabus blueprints — next up)
│       ├── mechanics/           # Topic 1–6 (6 AS syllabus blueprints)
│       └── particles/           # Topic 11 (2 AS syllabus blueprints)
├── legacy/                      # Archived Streamlit companion (app.py & requirements.txt)
├── README.md                    # Project overview & quick start
└── PROJECT_WHITEPAPER.md        # Full technical whitepaper (architecture, physics & QA)
```

---

## 📖 Documentation

For the full version history, mathematical models, syllabus guardrails, Liquid Glass optical pipeline, browser compatibility matrix, and QA verification logs, see **[PROJECT_WHITEPAPER.md](./PROJECT_WHITEPAPER.md)**.
