import streamlit as st
import numpy as np
import matplotlib.pyplot as plt

st.set_page_config(page_title="CIE AS Physics (9702) — Young's Double-Slit", layout="wide")
st.title("🔬 CIE AS Physics (9702) — 8.3 Young's Double-Slit Interference")

st.sidebar.header("Parameters (CIE 9702 Notation)")
wavelength = st.sidebar.slider("Wavelength λ (nm)", 400, 700, 550, 1)
a = st.sidebar.slider("Slit separation a (mm)", 0.2, 5.0, 1.0, 0.1)
D = st.sidebar.slider("Screen distance D (m)", 0.5, 5.0, 2.0, 0.1)

lam = wavelength * 1e-9
a_m = a * 1e-3
fringe_width = lam * D / a_m

st.sidebar.metric("Fringe width x = λD / a", f"{fringe_width*1e3:.3f} mm")
st.sidebar.metric("5-fringe span (4x)", f"{4*fringe_width*1e3:.3f} mm")

def wl_to_rgb(wl):
    if wl < 440:
        r, g, b = -(wl - 440) / (440 - 380), 0, 1
    elif wl < 490:
        r, g, b = 0, (wl - 440) / (490 - 440), 1
    elif wl < 510:
        r, g, b = 0, 1, -(wl - 510) / (510 - 490)
    elif wl < 580:
        r, g, b = (wl - 510) / (580 - 510), 1, 0
    elif wl < 645:
        r, g, b = 1, -(wl - 645) / (645 - 580), 0
    else:
        r, g, b = 1, 0, 0
    factor = 0.8 if 380 <= wl < 420 else 1.0 if 420 <= wl <= 700 else 0.8 if 700 < wl <= 780 else 0
    return (
        int(255 * max(0.0, min(1.0, r * factor)) ** 0.8),
        int(255 * max(0.0, min(1.0, g * factor)) ** 0.8),
        int(255 * max(0.0, min(1.0, b * factor)) ** 0.8),
    )

color = wl_to_rgb(wavelength)
hex_color = '#%02x%02x%02x' % color

y = np.linspace(-0.02, 0.02, 2000)
I = np.cos(np.pi * a_m * y / (lam * D)) ** 2

rgb_norm = np.array(color, dtype=float) / 255.0
pattern_rgb = I[np.newaxis, :, np.newaxis] * rgb_norm[np.newaxis, np.newaxis, :]

fig, axes = plt.subplots(2, 1, figsize=(10, 7), sharex=True, gridspec_kw={'height_ratios': [3, 1]})

axes[0].imshow(pattern_rgb, aspect='auto', extent=[-20, 20, 0, 1])
axes[0].set_title("Interference Pattern on Screen")
axes[0].set_yticks([])
axes[0].set_xlim(-20, 20)

axes[1].plot(y * 1000, I, color=hex_color, linewidth=1.5)
axes[1].fill_between(y * 1000, 0, I, color=hex_color, alpha=0.4)
axes[1].set_xlabel("Position on screen (mm)")
axes[1].set_ylabel("Intensity")
axes[1].set_title("Intensity Distribution  I = I₀ cos²(πay/λD)")
axes[1].set_xlim(-20, 20)
axes[1].grid(True, alpha=0.3)

st.pyplot(fig)

st.markdown(f"""
### CIE 9702 Key Formula (8.3 Interference)
$$\\lambda = \\frac{{ax}}{{D}} \\implies x = \\frac{{\\lambda D}}{{a}} = \\frac{{{wavelength} \\times 10^{{-9}} \\times {D}}}{{{a} \\times 10^{{-3}}}} = {fringe_width * 1e3:.3f} \\text{{ mm}}$$
- **λ** (wavelength) = {wavelength} nm (color: <span style="color:{hex_color}">■</span>)
- **a** (slit separation) = {a} mm
- **D** (slit-to-screen distance) = {D} m
""", unsafe_allow_html=True)
