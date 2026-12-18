/* ==========================================================================
   Waves Unit (CIE 9702 Topic 7 & 8) DOM Template
   ========================================================================== */

export const WAVES_HTML = `
<!-- ============ 1. 7.1-7.2 PROGRESSIVE WAVES & CRO ============ -->
<section class="module active" id="m1">
  <div class="studio-grid">
    <div class="stage-chamber is-darkroom" id="ch1">
      <div class="stage-overlay-top">
        <div class="stage-chapter" data-ch="m1"><div class="ch-num"><em class="ch-maj">7</em><span class="ch-dot">.</span><span class="ch-min">1</span></div><div class="ch-meta"><span class="ch-title">Progressive Waves</span><span class="ch-sub">Waves, Intensity &amp; CRO</span></div></div>
        <div class="dyn-slot"><div class="dyn-pill" id="dp1"><span class="dyn-dot"></span><span class="dyn-txt">Drag wave or probe Q</span></div></div>
        <div class="float-actions">
          <button class="act primary" id="b1p" aria-label="Play or Pause"></button>
          <button class="act" id="b1r" aria-label="Reset"></button>
        </div>
      </div>
      <div class="canvas-wrap"><canvas id="c1" height="430"></canvas></div>
      <div class="view-bar" id="v1WaveBar">
        <div class="view-seg" id="v1Modes">
          <span class="seg-thumb" aria-hidden="true"></span>
          <button class="active" data-view="yx" data-i18n="v1Yx">y–x Wave (Distance)</button>
          <button data-view="yt" data-i18n="v1Yt">y–t Time (P &amp; Q)</button>
          <button data-view="int" data-i18n="v1Int">I = P/A Intensity</button>
        </div>
      </div>
      <div class="view-bar hidden" id="v1CroBar">
        <div class="view-seg" id="v1CroModes">
          <span class="seg-thumb" aria-hidden="true"></span>
          <button class="active" data-view="live" data-i18n="v1CroLive">Live Trace</button>
          <button data-view="cal" data-i18n="v1CroCal">Grid Calipers (T &amp; V₀)</button>
        </div>
      </div>
      <div class="hud-strip">
        <div class="hud-item lead"><div class="hud-label" id="l1r1">Wave speed v</div><b id="r1v">8.0 cm/s</b></div>
        <div class="hud-item"><div class="hud-label" id="l1r2">Period T</div><b id="r1t">1.00 s</b></div>
        <div class="hud-item"><div class="hud-label" id="l1r3">Intensity I/I₀</div><b id="r1i">1.00×</b></div>
        <div class="hud-item"><div class="hud-label" id="l1r4">Phase diff Δφ</div><b id="r1ph">180° (1.00π)</b></div>
      </div>
    </div>

    <aside class="inspector">
      <div class="seg" id="m1Modes">
        <span class="seg-thumb" aria-hidden="true"></span>
        <button class="active" data-mode="transverse" data-i18n="m1BtnT">Transverse</button>
        <button data-mode="longitudinal" data-i18n="m1BtnL">Longitudinal</button>
        <button data-mode="cro" data-i18n="m1BtnC">CRO</button>
      </div>
      <div class="controls">
        <div class="ctrl m1-wave" data-detents="1,2,3,4">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m1LblA">Amplitude A</span><span class="ctrl-val" id="v1a">2.0 cm</span></div>
          <div class="t-track"><input type="range" id="s1a" min="0.5" max="4" step="0.1" value="2"></div>
        </div>
        <div class="ctrl m1-wave" data-detents="4,8,12,16">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m1LblL">Wavelength λ</span><span class="ctrl-val" id="v1l">8.0 cm</span></div>
          <div class="t-track"><input type="range" id="s1l" min="2" max="16" step="0.5" value="8"></div>
        </div>
        <div class="ctrl m1-freq" data-detents="0.5,1,2,3">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m1LblF">Frequency f</span><span class="ctrl-val" id="v1f">1.0 Hz</span></div>
          <div class="t-track"><input type="range" id="s1f" min="0.2" max="3" step="0.1" value="1"></div>
        </div>
        <div class="ctrl m1-wave" data-detents="2,4,8,12,16">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m1LblDx">Probe Δx</span><span class="ctrl-val" id="v1dx">4.0 cm</span></div>
          <div class="t-track"><input type="range" id="s1dx" min="0" max="16" step="0.5" value="4"></div>
        </div>
        <div class="ctrl m1-int hidden" data-detents="50,100,150">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m1LblP">Source power P</span><span class="ctrl-val" id="v1P">100 W</span></div>
          <div class="t-track"><input type="range" id="s1P" min="10" max="200" step="10" value="100"></div>
        </div>
        <div class="ctrl m1-int hidden" data-detents="1,2,3,4">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m1LblR">Distance r</span><span class="ctrl-val" id="v1r">2.0 m</span></div>
          <div class="t-track"><input type="range" id="s1r" min="0.5" max="5" step="0.1" value="2"></div>
        </div>
        <div class="ctrl m1-cro hidden" data-detents="2,4,6,8">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m1LblV0">Peak V₀</span><span class="ctrl-val" id="v1v0">4.0 V</span></div>
          <div class="t-track"><input type="range" id="s1v0" min="1" max="10" step="0.5" value="4"></div>
        </div>
        <div class="ctrl m1-cro hidden" data-detents="1,2,5">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m1LblTb">Time-base</span><span class="ctrl-val" id="v1tb">2.0 ms/div</span></div>
          <div class="t-track"><input type="range" id="s1tb" min="0.5" max="5" step="0.5" value="2"></div>
        </div>
        <div class="ctrl m1-cro hidden" data-detents="1,2,4">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m1LblYg">Y-gain</span><span class="ctrl-val" id="v1yg">2.0 V/div</span></div>
          <div class="t-track"><input type="range" id="s1yg" min="0.5" max="5" step="0.5" value="2"></div>
        </div>
      </div>

      <div class="eq-section">
        <div class="eq-head">
          <span class="eq-kicker" data-i18n="formulaTag">Official Equation</span>
          <span class="eq-hint" data-i18n="eqHint">Hover or drag symbols</span>
        </div>
        <div class="eq-math" id="f1math"></div>
        <div class="eq-result" id="f1res"></div>
      </div>

      <div class="preset-box" id="pre1">
        <div class="preset-head"><span class="preset-kicker" data-i18n="presetTag">Quick Presets</span></div>
        <div class="preset-grid"></div>
      </div>
    </aside>
  </div>
</section>

<!-- ============ 2. 7.3 DOPPLER EFFECT (SOUND) ============ -->
<section class="module" id="m2">
  <div class="studio-grid">
    <div class="stage-chamber is-darkroom" id="ch2">
      <div class="stage-overlay-top">
        <div class="stage-chapter" data-ch="m2"><div class="ch-num"><em class="ch-maj">7</em><span class="ch-dot">.</span><span class="ch-min">3</span></div><div class="ch-meta"><span class="ch-title">Doppler Effect</span><span class="ch-sub">Moving Sound Source</span></div></div>
        <div class="dyn-slot"><div class="dyn-pill" id="dp2"><span class="dyn-dot"></span><span class="dyn-txt">Moving source · Stationary observer</span></div></div>
        <div class="float-actions">
          <button class="act primary" id="b2p" aria-label="Play or Pause"></button>
          <button class="act" id="b2r" aria-label="Reset"></button>
        </div>
      </div>
      <div class="canvas-wrap"><canvas id="c2" height="430"></canvas></div>
      <div class="view-bar">
        <div class="view-seg" id="v2Modes">
          <span class="seg-thumb" aria-hidden="true"></span>
          <button class="active" data-view="wave" data-i18n="v2Wave">Wavefronts</button>
          <button data-view="graph" data-i18n="v2Graph">Graphs (fₒ–t &amp; fₒ–vₛ)</button>
        </div>
      </div>
      <div class="hud-strip">
        <div class="hud-item lead"><div class="hud-label" data-i18n="m2RoFa">Approaching fₒ</div><b id="r2fa">607.1 Hz</b></div>
        <div class="hud-item"><div class="hud-label" data-i18n="m2RoFr">Receding fₒ</div><b id="r2fr">425.0 Hz</b></div>
        <div class="hud-item"><div class="hud-label" data-i18n="m2RoLf">Front λ / λ₀</div><b id="r2lf">0.82</b></div>
        <div class="hud-item"><div class="hud-label" data-i18n="m2RoLb">Back λ / λ₀</div><b id="r2lb">1.18</b></div>
      </div>
    </div>

    <aside class="inspector">
      <div class="seg" id="m2Modes">
        <span class="seg-thumb" aria-hidden="true"></span>
        <button class="active" data-mode="passby" data-i18n="m2BtnP">Pass-by</button>
        <button data-mode="towards" data-i18n="m2BtnT">Towards</button>
        <button data-mode="away" data-i18n="m2BtnA">Away</button>
      </div>
      <div class="controls">
        <div class="ctrl" data-detents="400,500,800">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m2LblFs">Source fₛ</span><span class="ctrl-val" id="v2fs">500 Hz</span></div>
          <div class="t-track"><input type="range" id="s2fs" min="200" max="1000" step="20" value="500"></div>
        </div>
        <div class="ctrl" data-detents="0,60,120,170">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m2LblVs">Source speed vₛ</span><span class="ctrl-val" id="v2vs">60 m/s</span></div>
          <div class="t-track"><input type="range" id="s2vs" min="0" max="200" step="5" value="60"></div>
        </div>
        <div class="ctrl" data-detents="330,340">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m2LblV">Sound speed v</span><span class="ctrl-val" id="v2v">340 m/s</span></div>
          <div class="t-track"><input type="range" id="s2v" min="300" max="360" step="5" value="340"></div>
        </div>
      </div>
      <div class="eq-section">
        <div class="eq-head">
          <span class="eq-kicker" data-i18n="formulaTag">Official Equation</span>
          <span class="eq-hint" data-i18n="eqHint">Hover or drag symbols</span>
        </div>
        <div class="eq-math" id="f2math"></div>
        <div class="eq-result" id="f2res"></div>
      </div>
      <div class="preset-box" id="pre2">
        <div class="preset-head"><span class="preset-kicker" data-i18n="presetTag">Quick Presets</span></div>
        <div class="preset-grid"></div>
      </div>
    </aside>
  </div>
</section>

<!-- ============ 3. 7.4-7.5 EM SPECTRUM & 3D POLARISATION ============ -->
<section class="module" id="m3">
  <div class="em-ribbon">
    <div class="em-bar" id="emBar"></div>
    <div class="em-info" id="emInfo"></div>
  </div>
  <div class="studio-grid">
    <div class="stage-chamber is-darkroom" id="ch3">
      <div class="stage-overlay-top">
        <div class="stage-chapter" data-ch="m3"><div class="ch-num"><em class="ch-maj">7</em><span class="ch-dot">.</span><span class="ch-min">5</span></div><div class="ch-meta"><span class="ch-title">EM &amp; Polarisation</span><span class="ch-sub">Spectrum &amp; Malus's Law</span></div></div>
        <div class="dyn-slot"><div class="dyn-pill" id="dp3"><span class="dyn-dot"></span><span class="dyn-txt">Drag analyser ring or dial for θ</span></div></div>
        <div class="float-actions">
          <button class="act primary" id="b3p" aria-label="Play or Pause"></button>
          <button class="act" id="b3r" aria-label="Reset"></button>
        </div>
      </div>
      <div class="canvas-wrap"><canvas id="c3" height="404"></canvas></div>
      <div class="view-bar">
        <div class="view-seg" id="v3Modes">
          <span class="seg-thumb" aria-hidden="true"></span>
          <button class="active" data-view="bench" data-i18n="v3Bench">Optical Bench</button>
          <button data-view="scope" data-i18n="v3Scope">Vector Scope</button>
          <button data-view="curve" data-i18n="v3Curve">Malus Graphs (I &amp; A)</button>
        </div>
      </div>
      <div class="hud-strip">
        <div class="hud-item lead"><div class="hud-label" data-i18n="m3RoI">Intensity I / I₀</div><b id="r3i">0.671</b></div>
        <div class="hud-item"><div class="hud-label" data-i18n="m3RoA">Amplitude A / A₀</div><b id="r3amp">0.819</b></div>
        <div class="hud-item"><div class="hud-label" data-i18n="m3RoT">Transmitted</div><b id="r3t">67%</b></div>
        <div class="hud-item"><div class="hud-label" data-i18n="m3RoW">Wave type</div><b id="r3w">Transverse</b></div>
      </div>
    </div>

    <aside class="inspector">
      <div class="seg" id="m3Modes">
        <span class="seg-thumb" aria-hidden="true"></span>
        <button class="active" data-mode="two" data-i18n="m3Btn2">2 Filters</button>
        <button data-mode="three" data-i18n="m3Btn3">3 Filters (0°→θ→90°)</button>
      </div>
      <div class="controls">
        <div class="ctrl" data-detents="0,45,90,135,180">
          <div class="ctrl-head"><span class="ctrl-name" id="l3aText">Analyser angle θ</span><span class="ctrl-val" id="v3a">35°</span></div>
          <div class="t-track"><input type="range" id="s3a" min="0" max="180" step="1" value="35"></div>
        </div>
        <div class="ctrl hidden" id="c3bCtrl" data-detents="0,45,90,135,180">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m3LblB3">3rd filter θ₂</span><span class="ctrl-val" id="v3b">90°</span></div>
          <div class="t-track"><input type="range" id="s3b" min="0" max="180" step="1" value="90"></div>
        </div>
      </div>
      <div class="eq-section">
        <div class="eq-head">
          <span class="eq-kicker" data-i18n="formulaTag">Official Equation</span>
          <span class="eq-hint" data-i18n="eqHint">Hover or drag symbols</span>
        </div>
        <div class="eq-math" id="f3math"></div>
        <div class="eq-result" id="f3res"></div>
      </div>
      <div class="preset-box" id="pre3">
        <div class="preset-head"><span class="preset-kicker" data-i18n="presetTag">Quick Presets</span></div>
        <div class="preset-grid"></div>
      </div>
    </aside>
  </div>
</section>

<!-- ============ 4. 8.1 STATIONARY WAVES ============ -->
<section class="module" id="m4">
  <div class="studio-grid">
    <div class="stage-chamber is-darkroom" id="ch4">
      <div class="stage-overlay-top">
        <div class="stage-chapter" data-ch="m4"><div class="ch-num"><em class="ch-maj">8</em><span class="ch-dot">.</span><span class="ch-min">1</span></div><div class="ch-meta"><span class="ch-title">Stationary Waves</span><span class="ch-sub">Nodes, Antinodes &amp; Harmonics</span></div></div>
        <div class="dyn-slot"><div class="dyn-pill" id="dp4"><span class="dyn-dot"></span><span class="dyn-txt">Click wave to pluck · Drag end wall</span></div></div>
        <div class="float-actions">
          <button class="act primary" id="b4p" aria-label="Play or Pause"></button>
          <button class="act" id="b4r" aria-label="Reset"></button>
        </div>
      </div>
      <div class="canvas-wrap"><canvas id="c4" height="430"></canvas></div>
      <div class="view-bar">
        <div class="view-seg" id="v4Modes">
          <span class="seg-thumb" aria-hidden="true"></span>
          <button class="active" data-view="live" data-i18n="v4Live">Apparatus</button>
          <button data-view="graph" data-i18n="v4Graph">Graphical (0–3T/4)</button>
          <button data-view="phase" data-i18n="v4Phase">Phase &amp; y–t</button>
          <button data-view="res" data-i18n="v4Res">Fixed-λ Resonance</button>
        </div>
      </div>
      <div class="hud-strip">
        <div class="hud-item lead"><div class="hud-label" id="l4r1" data-i18n="m4RoL">Wavelength λ</div><b id="r4l">120.0 cm</b></div>
        <div class="hud-item"><div class="hud-label" id="l4r2" data-i18n="m4RoNs">Node spacing (λ/2)</div><b id="r4ns">60.0 cm</b></div>
        <div class="hud-item"><div class="hud-label" id="l4r3" data-i18n="m4RoNd">Nodes (N)</div><b id="r4nd">2</b></div>
        <div class="hud-item"><div class="hud-label" id="l4r4" data-i18n="m4RoAn">Antinodes (A)</div><b id="r4an">1</b></div>
      </div>
    </div>

    <aside class="inspector">
      <div class="seg wrap-4" id="m4Modes">
        <span class="seg-thumb" aria-hidden="true"></span>
        <button class="active" data-mode="string" data-i18n="m4BtnS">String</button>
        <button data-mode="closed" data-i18n="m4BtnC">Closed Pipe</button>
        <button data-mode="open" data-i18n="m4BtnO">Open Pipe</button>
        <button data-mode="microwave" data-i18n="m4BtnM">Microwaves</button>
      </div>
      <label class="switch-row">
        <span data-i18n="m4Chk">Show 2 travelling waves</span>
        <span class="ios-switch"><input type="checkbox" id="chk4sup" checked><span class="ios-track"></span><span class="ios-knob"></span></span>
      </label>
      <div class="controls">
        <div class="ctrl m4-harm" data-detents="1,2,3,4,5">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m4LblN">Harmonic n</span><span class="ctrl-val" id="v4n">1</span></div>
          <div class="t-track"><input type="range" id="s4n" min="1" max="5" step="1" value="1"></div>
        </div>
        <div class="ctrl m4-harm" data-detents="40,60,80,100">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m4LblL">Length L</span><span class="ctrl-val" id="v4l">60 cm</span></div>
          <div class="t-track"><input type="range" id="s4l" min="20" max="120" step="5" value="60"></div>
        </div>
        <div class="ctrl m4-res hidden" data-detents="20,40,60,80">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m4LblLam">Fixed λ</span><span class="ctrl-val" id="v4lam">40 cm</span></div>
          <div class="t-track"><input type="range" id="s4lam" min="20" max="80" step="2" value="40"></div>
        </div>
        <div class="ctrl m4-res hidden">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m4LblLRes">Tube length L</span><span class="ctrl-val" id="v4lres">18.0 cm</span></div>
          <div class="t-track"><input type="range" id="s4lres" min="5" max="120" step="0.5" value="18"></div>
        </div>
      </div>
      <div class="eq-section">
        <div class="eq-head">
          <span class="eq-kicker" data-i18n="formulaTag">Official Equation</span>
          <span class="eq-hint" data-i18n="eqHint">Hover or drag symbols</span>
        </div>
        <div class="eq-math" id="f4math"></div>
        <div class="eq-result" id="f4res"></div>
      </div>
      <div class="preset-box" id="pre4">
        <div class="preset-head"><span class="preset-kicker" data-i18n="presetTag">Quick Presets</span></div>
        <div class="preset-grid"></div>
      </div>
    </aside>
  </div>
</section>

<!-- ============ 5. 8.2 DIFFRACTION (RIPPLE TANK) ============ -->
<section class="module" id="m5">
  <div class="studio-grid">
    <div class="stage-chamber is-darkroom" id="ch5">
      <div class="stage-overlay-top">
        <div class="stage-chapter" data-ch="m5"><div class="ch-num"><em class="ch-maj">8</em><span class="ch-dot">.</span><span class="ch-min">2</span></div><div class="ch-meta"><span class="ch-title">Diffraction</span><span class="ch-sub">Ripple Tank &amp; Edge Spreading</span></div></div>
        <div class="dyn-slot"><div class="dyn-pill" id="dp5"><span class="dyn-dot"></span><span class="dyn-txt">Drag barrier jaws to resize gap w</span></div></div>
        <div class="float-actions">
          <button class="act primary" id="b5p" aria-label="Play or Pause"></button>
          <button class="act" id="b5r" aria-label="Reset"></button>
        </div>
      </div>
      <div class="canvas-wrap"><canvas id="c5" height="430"></canvas></div>
      <div class="view-bar">
        <div class="view-seg" id="v5Modes">
          <span class="seg-thumb" aria-hidden="true"></span>
          <button class="active" data-view="gap" data-i18n="v5Gap">Single Gap</button>
          <button data-view="compare" data-i18n="v5Comp">w≈λ vs w≫λ</button>
          <button data-view="edge" data-i18n="v5Edge">Obstacle Edge</button>
        </div>
      </div>
      <div class="hud-strip cols-3">
        <div class="hud-item lead"><div class="hud-label" data-i18n="m5RoR">Ratio w / λ</div><b id="r5r">1.00</b></div>
        <div class="hud-item"><div class="hud-label" data-i18n="m5RoD">Diffraction</div><b id="r5d">Maximum</b></div>
        <div class="hud-item"><div class="hud-label" data-i18n="m5RoV">Speed &amp; λ</div><b id="r5v">Unchanged</b></div>
      </div>
    </div>

    <aside class="inspector">
      <div class="controls">
        <div class="ctrl" id="ctrl5w" data-detents="3">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m5LblW">Gap width w</span><span class="ctrl-val" id="v5w">3.0 cm</span></div>
          <div class="t-track"><input type="range" id="s5w" min="1" max="12" step="0.5" value="3"></div>
        </div>
        <div class="ctrl" data-detents="2,3,4,5">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m5LblL">Wavelength λ</span><span class="ctrl-val" id="v5l">3.0 cm</span></div>
          <div class="t-track"><input type="range" id="s5l" min="1" max="6" step="0.2" value="3"></div>
        </div>
      </div>
      <div class="eq-section">
        <div class="eq-head">
          <span class="eq-kicker" data-i18n="formulaTag">Condition</span>
          <span class="eq-hint" data-i18n="eqHint">Hover or drag symbols</span>
        </div>
        <div class="eq-math" id="f5math"></div>
        <div class="eq-result" id="f5res"></div>
      </div>
      <div class="preset-box" id="pre5">
        <div class="preset-head"><span class="preset-kicker" data-i18n="presetTag">Quick Presets</span></div>
        <div class="preset-grid"></div>
      </div>
    </aside>
  </div>
</section>

<!-- ============ 6. 8.3 TWO-SOURCE INTERFERENCE (DOUBLE-SLIT) ============ -->
<section class="module" id="m6">
  <div class="studio-grid">
    <div class="stage-chamber is-darkroom" id="ch6">
      <div class="stage-overlay-top">
        <div class="stage-chapter" data-ch="m6"><div class="ch-num"><em class="ch-maj">8</em><span class="ch-dot">.</span><span class="ch-min">3</span></div><div class="ch-meta"><span class="ch-title">Young's Double-Slit</span><span class="ch-sub">Two-Source Interference</span></div></div>
        <div class="dyn-slot"><div class="dyn-pill" id="dp6"><span class="dyn-dot"></span><span class="dyn-txt">Drag slits a, screen D, or inspect P</span></div></div>
        <div class="float-actions">
          <button class="act" id="b6r" aria-label="Reset probe"></button>
        </div>
      </div>
      <div class="canvas-wrap"><canvas id="c6" height="430"></canvas></div>
      <div class="view-bar">
        <div class="view-seg" id="v6Modes">
          <span class="seg-thumb" aria-hidden="true"></span>
          <button class="active" data-view="bench" data-i18n="v6Bench">Optical Bench</button>
          <button data-view="super" data-i18n="v6Super">Superposition at P (y–t)</button>
          <button data-view="ripple" data-i18n="v6Ripple">Wavefronts</button>
        </div>
      </div>
      <div class="hud-strip">
        <div class="hud-item lead"><div class="hud-label" id="l6r1" data-i18n="m6RoX">Fringe width x</div><b id="r6x">2.20 mm</b></div>
        <div class="hud-item"><div class="hud-label" id="l6r2" data-i18n="m6RoS">5-fringe span (4x)</div><b id="r6s">8.80 mm</b></div>
        <div class="hud-item"><div class="hud-label" id="l6r3" data-i18n="m6RoDr">Path diff Δr</div><b id="r6dr">0.00 λ</b></div>
        <div class="hud-item"><div class="hud-label" id="l6r4" data-i18n="m6RoSt">Interference</div><b id="r6st">Constructive</b></div>
      </div>
    </div>

    <aside class="inspector">
      <div class="seg" id="m6Modes">
        <span class="seg-thumb" aria-hidden="true"></span>
        <button class="active" data-mode="double" data-i18n="m6BtnD">Double-Slit</button>
        <button data-mode="single" data-i18n="m6BtnS">Single-Slit</button>
      </div>
      <div class="controls">
        <div class="ctrl is-spectrum" data-detents="450,530,590,650">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m6LblL">Wavelength λ</span><span class="ctrl-val" id="v6l">550 nm</span></div>
          <div class="t-track"><input type="range" id="s6l" min="400" max="700" step="10" value="550"></div>
        </div>
        <div class="ctrl m6-dbl" data-detents="0.3,0.5,1,1.5,2">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m6LblA">Slit separation a</span><span class="ctrl-val" id="v6a">0.50 mm</span></div>
          <div class="t-track"><input type="range" id="s6a" min="0.2" max="2" step="0.05" value="0.5"></div>
        </div>
        <div class="ctrl m6-b" data-detents="0.05,0.08,0.15,0.25">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m6LblB">Slit width b</span><span class="ctrl-val" id="v6b">0.08 mm</span></div>
          <div class="t-track"><input type="range" id="s6b" min="0.04" max="0.3" step="0.01" value="0.08"></div>
        </div>
        <div class="ctrl m6-bench" data-detents="1,2,3,4">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m6LblD">Screen distance D</span><span class="ctrl-val" id="v6D">2.0 m</span></div>
          <div class="t-track"><input type="range" id="s6D" min="0.5" max="5" step="0.1" value="2"></div>
        </div>
        <label class="switch-row m6-super hidden">
          <span data-i18n="m6Coh">Coherent sources</span>
          <span class="ios-switch"><input type="checkbox" id="chk6coh" checked><span class="ios-track"></span><span class="ios-knob"></span></span>
        </label>
        <div class="ctrl m6-super hidden" data-detents="0.5,1">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m6AmpR">Amplitude ratio A₂/A₁</span><span class="ctrl-val" id="v6ar">1.00</span></div>
          <div class="t-track"><input type="range" id="s6ar" min="0.2" max="1" step="0.05" value="1"></div>
        </div>
      </div>
      <div class="eq-section">
        <div class="eq-head">
          <span class="eq-kicker" data-i18n="formulaTag">Official Equation</span>
          <span class="eq-hint" data-i18n="eqHint">Hover or drag symbols</span>
        </div>
        <div class="eq-math" id="f6math"></div>
        <div class="eq-result" id="f6res"></div>
      </div>
      <div class="preset-box" id="pre6">
        <div class="preset-head"><span class="preset-kicker" data-i18n="presetTag">Quick Presets</span></div>
        <div class="preset-grid"></div>
      </div>
    </aside>
  </div>
</section>

<!-- ============ 7. 8.4 DIFFRACTION GRATING ============ -->
<section class="module" id="m7">
  <div class="studio-grid">
    <div class="stage-chamber is-darkroom" id="ch7">
      <div class="stage-overlay-top">
        <div class="stage-chapter" data-ch="m7"><div class="ch-num"><em class="ch-maj">8</em><span class="ch-dot">.</span><span class="ch-min">4</span></div><div class="ch-meta"><span class="ch-title">Diffraction Grating</span><span class="ch-sub">Multiple-Slit Spectra</span></div></div>
        <div class="dyn-slot"><div class="dyn-pill" id="dp7"><span class="dyn-dot"></span><span class="dyn-txt">Hover rays to inspect orders</span></div></div>
        <div class="overlay-spacer"></div>
      </div>
      <div class="canvas-wrap"><canvas id="c7" height="430"></canvas></div>
      <div class="view-bar">
        <div class="view-seg" id="v7Modes">
          <span class="seg-thumb" aria-hidden="true"></span>
          <button class="active" data-view="angle" data-i18n="v7Angle">Angular Protractor</button>
          <button data-view="screen" data-i18n="v7Screen">Flat Screen Lab (2y, D)</button>
        </div>
      </div>
      <div class="hud-strip">
        <div class="hud-item lead"><div class="hud-label" id="l7r1" data-i18n="m7RoD">Slit spacing d</div><b id="r7d">2.00 μm</b></div>
        <div class="hud-item"><div class="hud-label" id="l7r2" data-i18n="m7RoT1">1st order θ₁</div><b id="r7t1">16.0°</b></div>
        <div class="hud-item"><div class="hud-label" id="l7r3" data-i18n="m7RoNm">Max order n_max</div><b id="r7nm">3</b></div>
        <div class="hud-item"><div class="hud-label" id="l7r4" data-i18n="m7RoTot">Total maxima</div><b id="r7tot">7</b></div>
      </div>
    </div>

    <aside class="inspector">
      <div class="seg" id="m7Modes">
        <span class="seg-thumb" aria-hidden="true"></span>
        <button class="active" data-mode="mono" data-i18n="m7BtnM">Monochromatic</button>
        <button data-mode="white" data-i18n="m7BtnW">White Light</button>
      </div>
      <div class="controls">
        <div class="ctrl" data-detents="300,500,600,1000">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m7LblN">Grating lines N</span><span class="ctrl-val" id="v7N">500 /mm</span></div>
          <div class="t-track"><input type="range" id="s7N" min="100" max="1000" step="50" value="500"></div>
        </div>
        <div class="ctrl is-spectrum" id="c7wlCtrl" data-detents="450,530,590,650">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m7LblL">Wavelength λ</span><span class="ctrl-val" id="v7l">550 nm</span></div>
          <div class="t-track"><input type="range" id="s7l" min="400" max="700" step="10" value="550"></div>
        </div>
        <div class="ctrl m7-scr hidden" data-detents="1,1.5,2">
          <div class="ctrl-head"><span class="ctrl-name" data-i18n="m7LblD">Screen distance D</span><span class="ctrl-val" id="v7D">1.50 m</span></div>
          <div class="t-track"><input type="range" id="s7D" min="0.5" max="3" step="0.1" value="1.5"></div>
        </div>
      </div>
      <div class="eq-section">
        <div class="eq-head">
          <span class="eq-kicker" data-i18n="formulaTag">Official Equation</span>
          <span class="eq-hint" data-i18n="eqHint">Hover or drag symbols</span>
        </div>
        <div class="eq-math" id="f7math"></div>
        <div class="eq-result" id="f7res"></div>
      </div>
      <div class="preset-box" id="pre7">
        <div class="preset-head"><span class="preset-kicker" data-i18n="presetTag">Quick Presets</span></div>
        <div class="preset-grid"></div>
      </div>
    </aside>
  </div>
</section>
`;
