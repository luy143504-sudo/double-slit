import { $, MONO, TAU } from "../../core/dom.js";
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
import { SFX } from "../../core/audio.js";
import { APP, M, S, SP, V, canvases, hooks } from "../../core/state.js";
import { I18N, T } from "../../core/i18n.js";
import { pal } from "../../render/palette.js";
import { drawGrid, drawHRuler, drawCaliper, strokeGlow } from "../../render/instruments.js";
import { ensureCanvas } from "../../ui/stage-shell.js";
import { paintSlider } from "../../ui/sliders.js";
import { setDynPill, refreshDynDefault, triggerDynIsland } from "../../ui/dyn-pill.js";

let geom4={pad:56, usableW:500, mid:215, A:84, topMid:140};

/* ---------- Fixed-λ Resonance Tube Physics & Sweep-Discovery State ---------- */
const RES_SLOTS = 241; // 0..120 cm at 0.5 cm steps
const resSweepMask = new Uint8Array(RES_SLOTS);
const resFoundKs = new Set();
let resSweptCount = 0;
let resLastL = null;
let resLastLockKey = '';

function resOrderLabel(k, isClosed) {
  if (isClosed) return k === 1 ? 'λ/4' : `${2 * k - 1}λ/4`;
  if (k === 1) return 'λ/2';
  return k % 2 === 0 ? (k === 2 ? 'λ' : `${k / 2}λ`) : `${k}λ/2`;
}

export function evalResonance(L, lam, mode) {
  const isClosed = mode === 'closed';
  const kFloat = isClosed ? (4 * L / lam + 1) / 2 : (2 * L / lam);
  const k = Math.max(1, Math.round(kFloat));
  const Lnear = isClosed ? (2 * k - 1) * lam / 4 : k * lam / 2;
  const delta = (L - Lnear) / (lam / 2);
  const R = 0.12 + 0.88 / (1 + Math.pow(9.5 * delta, 2));
  const tol = Math.max(0.75, Math.min(1.25, lam * 0.028));
  const isResonant = Math.abs(L - Lnear) <= tol;
  const peaks = [];
  for (let i = 1; i <= 12; i++) {
    const Li = isClosed ? (2 * i - 1) * lam / 4 : i * lam / 2;
    if (Li > 120.2) break;
    if (Li >= 4.8) peaks.push({ k: i, L: Li, term: resOrderLabel(i, isClosed) });
  }
  return {
    k,
    Lnear,
    term: resOrderLabel(k, isClosed),
    delta,
    R,
    isResonant,
    dL: lam / 2,
    peaks
  };
}

function recountResMask() {
  let cnt = 0;
  for (let i = 10; i < RES_SLOTS; i++) if (resSweepMask[i]) cnt++;
  resSweptCount = cnt;
}

export function resetResSweep(seedL = 18, lam = 40, mode = 'closed') {
  resSweepMask.fill(0);
  resFoundKs.clear();
  resSweptCount = 0;
  const Lclamped = clamp(seedL, 5, 120);
  resLastL = Lclamped;
  const res = evalResonance(Lclamped, lam, mode);
  resLastLockKey = res.isResonant ? `${mode}|${lam}|${res.k}` : '';
}

export function seedResSweepRange(a, b, lam, mode, endL = b) {
  resSweepMask.fill(0);
  resFoundKs.clear();
  resLastLockKey = '';
  const lo = clamp(Math.min(a, b), 5, 120);
  const hi = clamp(Math.max(a, b), 5, 120);
  const i0 = clamp(Math.round(lo * 2), 10, 240);
  const i1 = clamp(Math.round(hi * 2), 10, 240);
  for (let i = i0; i <= i1; i++) resSweepMask[i] = 1;
  recountResMask();
  const res = evalResonance(endL, lam, mode);
  res.peaks.forEach(pk => {
    if (pk.L >= lo - 0.6 && pk.L <= hi + 0.6) resFoundKs.add(pk.k);
  });
  resLastL = endL;
  if (res.isResonant) resLastLockKey = `${mode}|${lam}|${res.k}`;
}

export function recordResSweep(L, lam, mode, allowSpan = true, triggerEffect = true) {
  const Lclamped = clamp(L, 5, 120);
  const moved = allowSpan && resLastL !== null && Math.abs(Lclamped - resLastL) >= 0.4;
  if (moved) {
    const lo = Math.min(resLastL, Lclamped);
    const hi = Math.max(resLastL, Lclamped);
    const i0 = clamp(Math.round(lo * 2), 10, 240);
    const i1 = clamp(Math.round(hi * 2), 10, 240);
    for (let i = i0; i <= i1; i++) resSweepMask[i] = 1;
    recountResMask();

    const resSpan = evalResonance(Lclamped, lam, mode);
    resSpan.peaks.forEach(pk => {
      if (pk.L >= lo - 0.6 && pk.L <= hi + 0.6) resFoundKs.add(pk.k);
    });
  }

  const res = evalResonance(Lclamped, lam, mode);
  if (res.isResonant) {
    if (moved) resFoundKs.add(res.k);
    const key = `${mode}|${lam}|${res.k}`;
    if (triggerEffect && key !== resLastLockKey) {
      resLastLockKey = key;
      SFX.pluck(Math.min(5, res.k));
      const ordText = APP.lang === 'zh'
        ? `第 ${res.k} 共振 · L = ${res.Lnear.toFixed(1)} cm (${res.term})`
        : `${res.k === 1 ? '1st' : res.k === 2 ? '2nd' : res.k === 3 ? '3rd' : res.k + 'th'} Resonance · L = ${res.Lnear.toFixed(1)} cm (${res.term})`;
      triggerDynIsland('m4', {
        badge: APP.lang === 'zh' ? '稳态' : 'LOCK',
        text: ordText,
        tone: 'resonance',
        durationMs: 2200,
        sound: false
      });
    } else if (!triggerEffect) {
      resLastLockKey = key;
    }
  } else {
    resLastLockKey = '';
  }
  resLastL = Lclamped;
}

export function d4(){
  const v=ensureCanvas('m4'); if(!v)return;
  const {ctx:c,w,h}=v; c.clearRect(0,0,w,h);
  const p=pal('m4'), hl=V('hl'), hv=S.hlVar;
  drawGrid(c,w,h,p,40);

  const mode=S.m4Mode, nSmooth=V('n4'), nTarget=S.n4, Lsmooth=V('l4'), t=M.m4.t;

  /* --- VIEW 4: FIXED-λ VARIABLE-LENGTH RESONANCE TUBE --- */
  if(S.view4==='res'){
    const lamTarget=S.lam4, Ltarget=S.l4Res;
    const lamSmooth=Math.max(20, lamTarget), Lres=clamp(V('l4Res'), 5, 120);
    const resTarget=evalResonance(Ltarget, lamTarget, mode);
    const res=evalResonance(Lres, lamSmooth, mode);

    const compact=h<310 || w<480;
    const padL=compact?36:56, padR=compact?46:72;
    const trackW=Math.max(120, w-padL-padR);
    const pxPerCm=trackW/120;
    const topY=compact?56:68;
    const splitY=Math.round(h*(compact?0.55:0.55));
    const tubeMid=Math.round((topY+splitY-8)/2);
    const tubeHalfH=Math.min(compact?31:54, Math.max(22, Math.round((splitY-topY)*0.33)));
    const endX=padL+Lres*pxPerCm;

    const plotTop=splitY+(compact?30:35);
    const plotBot=h-(compact?22:28);
    const plotH=Math.max(40, plotBot-plotTop);

    geom4={view:'res', padL, padR, trackW, pxPerCm, topY, splitY, tubeMid, tubeHalfH, plotTop, plotBot, plotH, endX};

    // Subtle divider line between Resonance Tube & A-L Curve
    c.strokeStyle=p.axis; c.lineWidth=1;
    c.beginPath(); c.moveTo(0, splitY+0.5); c.lineTo(w, splitY+0.5); c.stroke();

    // Vertical dashed projection line from piston (endX) down to resonance curve
    c.strokeStyle=resTarget.isResonant?(p.light?'rgba(5,150,105,.38)':'rgba(52,211,153,.35)'):(p.light?'rgba(100,116,139,.25)':'rgba(148,163,184,.22)');
    c.lineWidth=1.2; c.setLineDash([4,4]);
    c.beginPath(); c.moveTo(endX, tubeMid+tubeHalfH); c.lineTo(endX, plotBot); c.stroke();
    c.setLineDash([]);

    // Fixed-λ Reference Yardstick (shows λ is CONSTANT even as L changes!)
    const lamPx=lamSmooth*pxPerCm;
    const refY=topY-4;
    c.strokeStyle=p.indigo; c.lineWidth=1.5;
    c.beginPath();
    c.moveTo(padL, refY); c.lineTo(padL+lamPx, refY);
    c.moveTo(padL, refY-3.5); c.lineTo(padL, refY+3.5);
    c.moveTo(padL+lamPx, refY-3.5); c.lineTo(padL+lamPx, refY+3.5);
    c.stroke();
    c.fillStyle=p.indigo; c.font=`650 ${compact?8.5:9.5}px ${MONO}`; c.textAlign='left';
    const lamTag=APP.lang==='zh'?`固定 λ = ${Math.round(lamSmooth)} cm (恒定)`:`Fixed λ = ${Math.round(lamSmooth)} cm (const)`;
    c.fillText(lamTag, padL+lamPx+7, refY+3);

    // Subtle full 0–120 cm guide rail outline
    c.strokeStyle=p.light?'rgba(148,163,184,.24)':'rgba(148,163,184,.16)'; c.lineWidth=1;
    c.setLineDash([3,4]);
    c.strokeRect(padL, tubeMid-tubeHalfH, trackW, tubeHalfH*2);
    c.setLineDash([]);

    // Active Resonance Tube Chamber [padL, endX]
    const resGlow=clamp((res.R-0.55)/0.45, 0, 1);
    const tubeFill=c.createLinearGradient(0, tubeMid-tubeHalfH, 0, tubeMid+tubeHalfH);
    if(mode==='string'){
      tubeFill.addColorStop(0,'rgba(148,163,184,.02)');
      tubeFill.addColorStop(0.5,`rgba(46,211,190,${0.03+0.07*resGlow})`);
      tubeFill.addColorStop(1,'rgba(148,163,184,.02)');
    } else {
      tubeFill.addColorStop(0, p.light?'rgba(15,23,42,.06)':'rgba(226,232,240,.10)');
      tubeFill.addColorStop(0.5, `rgba(52,211,153,${0.02+0.10*resGlow})`);
      tubeFill.addColorStop(1, p.light?'rgba(15,23,42,.06)':'rgba(226,232,240,.08)');
    }
    c.fillStyle=tubeFill;
    c.fillRect(padL, tubeMid-tubeHalfH, endX-padL, tubeHalfH*2);

    // Axis centerline inside active tube
    c.strokeStyle=p.axis; c.lineWidth=1;
    c.beginPath(); c.moveTo(padL, tubeMid+0.5); c.lineTo(endX, tubeMid+0.5); c.stroke();

    // Left Fixed Frequency Emitter / Boundary
    if(mode==='closed'||mode==='open'){
      // Vibrating acoustic emitter arcs to the left of open mouth (padL)
      const pulse=(t*1.6)%1;
      for(let a=0;a<2;a++){
        const pr=((pulse+a*0.5)%1);
        c.strokeStyle=p.light?`rgba(79,70,229,${(1-pr)*0.5})`:`rgba(96,165,250,${(1-pr)*0.55})`;
        c.lineWidth=1.5;
        c.beginPath();
        c.arc(padL-16, tubeMid, 5+pr*11, -0.75, 0.75);
        c.stroke();
      }
      // Small speaker / tuning fork head
      c.fillStyle=p.light?'#475569':'#94a3b8';
      c.beginPath(); c.roundRect(padL-24, tubeMid-8, 7, 16, 2.5); c.fill();
    } else if(mode==='string'){
      c.fillStyle='#334155';
      c.beginPath(); c.roundRect(padL-3.5, tubeMid-tubeHalfH-4, 7, tubeHalfH*2+8, 3); c.fill();
      c.fillStyle='#94a3b8'; c.beginPath(); c.arc(padL, tubeMid, 3.8, 0, TAU); c.fill();
    } else {
      c.fillStyle='#1e293b'; c.strokeStyle=p.indigo; c.lineWidth=1.4;
      c.beginPath(); c.roundRect(padL-26, tubeMid-16, 26, 32, 4); c.fill(); c.stroke();
      c.fillStyle=p.ink; c.font=`650 8.5px ${MONO}`; c.textAlign='center';
      c.fillText('Tx', padL-13, tubeMid+3);
    }

    // Active Tube Walls (not for bare string)
    if(mode==='closed'||mode==='open'){
      c.strokeStyle=resGlow>0.5?(p.light?'rgba(5,150,105,.65)':'rgba(52,211,153,.55)'):(p.light?'rgba(71,85,105,.55)':'rgba(203,213,225,.42)');
      c.lineWidth=2.5;
      c.beginPath();
      c.moveTo(padL, tubeMid-tubeHalfH); c.lineTo(endX, tubeMid-tubeHalfH);
      c.moveTo(padL, tubeMid+tubeHalfH); c.lineTo(endX, tubeMid+tubeHalfH);
      c.stroke();
    }

    // Wave Inside Tube [0, Lres] at FIXED wavelength lamSmooth!
    const kWave=TAU/lamSmooth;
    const Awave=tubeHalfH*0.74*res.R;
    const cosT=Math.cos(TAU*t);
    const waveSpatialCm=xCm=>{
      const d=Lres-xCm;
      return mode==='open'?Math.cos(kWave*d):Math.sin(kWave*d);
    };

    // Envelope & N/A markers only illuminate cleanly near true resonance (no phantom flash)
    const lockMix=clamp((Math.min(res.R, resTarget.R)-0.62)/0.34, 0, 1);
    if(lockMix>0.03){
      c.save(); c.globalAlpha=lockMix*0.42;
      c.fillStyle=p.light?'rgba(5,150,105,.18)':'rgba(52,211,153,.20)';
      c.beginPath();
      for(let px=0;px<=endX-padL;px+=2){
        const xCm=px/pxPerCm, env=Awave*Math.abs(waveSpatialCm(xCm));
        px===0?c.moveTo(padL+px, tubeMid-env):c.lineTo(padL+px, tubeMid-env);
      }
      for(let px=endX-padL;px>=0;px-=2){
        const xCm=px/pxPerCm, env=Awave*Math.abs(waveSpatialCm(xCm));
        c.lineTo(padL+px, tubeMid+env);
      }
      c.closePath(); c.fill();

      c.strokeStyle=p.green; c.lineWidth=1; c.setLineDash([3,4]);
      for(const sgn of [1,-1]){
        c.beginPath();
        for(let px=0;px<=endX-padL;px+=2){
          const xCm=px/pxPerCm, env=sgn*Awave*waveSpatialCm(xCm);
          px===0?c.moveTo(padL+px, tubeMid-env):c.lineTo(padL+px, tubeMid-env);
        }
        c.stroke();
      }
      c.setLineDash([]);
      c.restore();
    }

    // Optional 2 travelling waves at FIXED λ — scaled proportionally with resonance amplitude
    if(S.sup4){
      const compA=Awave*0.5;
      const drawCompRes=(dir, col)=>{
        c.strokeStyle=col; c.lineWidth=1.1; c.setLineDash([4,4]); c.beginPath();
        for(let px=0;px<=endX-padL;px+=2){
          const d=Lres-px/pxPerCm;
          const y=mode==='open'?compA*Math.cos(kWave*d - dir*TAU*t):compA*Math.sin(kWave*d - dir*TAU*t);
          px===0?c.moveTo(padL+px, tubeMid-y):c.lineTo(padL+px, tubeMid-y);
        }
        c.stroke();
      };
      drawCompRes(1, p.light?'rgba(5,150,105,.45)':'rgba(52,211,153,.38)');
      drawCompRes(-1, p.light?'rgba(225,29,72,.40)':'rgba(251,113,133,.36)');
      c.setLineDash([]);
    }

    // Main resultant wave inside [0, Lres]: pure resonant standing wave vs clean weak travelling wave
    const travMix=clamp((0.62-res.R)/0.48, 0, 1);
    const travA=tubeHalfH*0.16*travMix;
    c.beginPath();
    const spanPx=Math.max(6, Math.round(endX-padL));
    for(let px=0;px<=spanPx;px+=2){
      const xCm=px/pxPerCm;
      const d=Lres-xCm;
      const stand=Awave*waveSpatialCm(xCm)*cosT;
      const trav=mode==='open'?travA*Math.cos(kWave*d - TAU*t):travA*Math.sin(kWave*d - TAU*t);
      const y=stand*(1-travMix*0.45)+trav;
      px===0?c.moveTo(padL+px, tubeMid-y):c.lineTo(padL+px, tubeMid-y);
    }
    const waveCol=resTarget.isResonant?p.green:(resTarget.R>0.58?p.wave:(p.light?'#94a3b8':'#64748b'));
    if(!p.light && lockMix>0.2) strokeGlow(c, 3, waveCol, 0.22*lockMix, 2.6, p.green);
    else { c.strokeStyle=waveCol; c.lineWidth=lockMix>0.2?2.8:1.8; c.stroke(); }

    // Node (N) & Antinode (A) markers fade in crisply near true resonance
    if(lockMix>0.04){
      const nodesCm=[], antisCm=[];
      const halfL=lamSmooth/2;
      if(mode==='open'){
        for(let m=0;m<=12;m++){const aX=Lres-m*halfL; if(aX>=-0.6)antisCm.push(clamp(aX,0,Lres)); else break;}
        for(let m=0;m<=12;m++){const nX=Lres-(m+0.5)*halfL; if(nX>=-0.6)nodesCm.push(clamp(nX,0,Lres)); else break;}
      } else {
        for(let m=0;m<=12;m++){const nX=Lres-m*halfL; if(nX>=-0.6)nodesCm.push(clamp(nX,0,Lres)); else break;}
        for(let m=0;m<=12;m++){const aX=Lres-(m+0.5)*halfL; if(aX>=-0.6)antisCm.push(clamp(aX,0,Lres)); else break;}
      }
      c.save(); c.globalAlpha=lockMix;
      c.font=`700 ${compact?9:10}px ${MONO}`; c.textAlign='center';
      nodesCm.forEach(xc=>{
        const px=padL+xc*pxPerCm;
        c.fillStyle=p.rose; c.beginPath(); c.arc(px, tubeMid, 4.2, 0, TAU); c.fill();
        c.fillStyle='#fff'; c.beginPath(); c.arc(px, tubeMid, 1.5, 0, TAU); c.fill();
        c.fillStyle=p.rose; c.fillText('N', px, tubeMid+15);
      });
      antisCm.forEach(xc=>{
        const px=padL+xc*pxPerCm;
        const py=tubeMid-Awave*waveSpatialCm(xc)*cosT;
        c.fillStyle=p.green; c.beginPath(); c.arc(px, py, 4.2, 0, TAU); c.fill();
        c.fillStyle='#fff'; c.beginPath(); c.arc(px, py, 1.5, 0, TAU); c.fill();
        c.fillStyle=p.green; c.fillText('A', px, tubeMid-tubeHalfH-5);
      });
      c.restore();
    }

    // Right Draggable Boundary (Solid Piston / Open Telescopic Sleeve / Bridge / Reflector)
    const pistonActive=drag4Mode==='resL';
    if(mode==='closed'||mode==='microwave'){
      // Solid machined piston head inside tube + knurled pull rod
      c.fillStyle=pistonActive?p.indigo:(resTarget.isResonant?p.green:'#475569');
      c.beginPath(); c.roundRect(endX-5, tubeMid-tubeHalfH+2, 10, tubeHalfH*2-4, 3); c.fill();
      c.fillStyle='rgba(255,255,255,.32)';
      c.fillRect(endX-3.5, tubeMid-tubeHalfH+4, 1.5, tubeHalfH*2-8);
      // Horizontal drag handle rod to the right
      const rodW=Math.min(18, Math.max(8, padL+trackW-endX));
      if(rodW>5){
        c.fillStyle='#64748b';
        c.fillRect(endX+5, tubeMid-2.5, rodW, 5);
      }
    } else if(mode==='open'){
      // Open-end sliding collar ring (hollow in center so pipe stays open!)
      c.fillStyle=pistonActive?p.indigo:(resTarget.isResonant?p.green:'#64748b');
      c.beginPath(); c.roundRect(endX-4, tubeMid-tubeHalfH-5, 8, 12, 3); c.fill();
      c.beginPath(); c.roundRect(endX-4, tubeMid+tubeHalfH-7, 8, 12, 3); c.fill();
    } else {
      c.fillStyle=pistonActive?p.indigo:(resTarget.isResonant?p.green:'#475569');
      c.beginPath(); c.roundRect(endX-3.5, tubeMid-tubeHalfH-4, 7, tubeHalfH*2+8, 3); c.fill();
      c.fillStyle='#fbbf24'; c.beginPath(); c.arc(endX, tubeMid, 3.8, 0, TAU); c.fill();
    }

    // Live Loudness / Resonance Meter on far right
    const meterX=padL+trackW+(compact?12:18);
    const meterW=compact?12:15;
    const meterTop=tubeMid-tubeHalfH, meterH=tubeHalfH*2;
    c.fillStyle=p.light?'rgba(15,23,42,.08)':'rgba(255,255,255,.07)';
    c.beginPath(); c.roundRect(meterX, meterTop, meterW, meterH, 5); c.fill();
    const fillH=Math.max(4, meterH*res.R);
    const meterCol=res.R>=0.80?p.green:(res.R>=0.45?p.amber:(p.light?'#94a3b8':'#64748b'));
    c.fillStyle=meterCol;
    c.beginPath(); c.roundRect(meterX+2, meterTop+meterH-fillH+2, meterW-4, Math.max(2, fillH-4), 3); c.fill();
    c.font=`700 ${compact?8.5:9.5}px ${MONO}`; c.textAlign='center';
    c.fillStyle=meterCol;
    c.fillText(`${Math.round(res.R*100)}%`, meterX+meterW/2, meterTop-6);
    c.fillStyle=p.label; c.font=`600 ${compact?7.5:8.5}px ${MONO}`;
    c.fillText(APP.lang==='zh'?'响度':'AMP', meterX+meterW/2, meterTop+meterH+11);

    // Compact badge inside/near tube top-right showing L & status
    if(hl>0.03 && hv==='L'){
      drawCaliper(c, padL, tubeMid+tubeHalfH+8, endX, tubeMid+tubeHalfH+8, `L = ${Lres.toFixed(1)} cm`, p.indigo, hl);
    }

    /* --- BOTTOM ZONE: 1:1 ALIGNED SWEEP-DISCOVERY RESONANCE CURVE --- */
    drawHRuler(c, padL, padL+trackW, plotBot, 0, 120, 20, 4, p, 'cm', false);

    // Fixed 0–100% horizontal grid lines
    c.strokeStyle=p.light?'rgba(15,23,42,.07)':'rgba(255,255,255,.06)'; c.lineWidth=1;
    [0.25, 0.5, 0.75, 1.0].forEach(lvl=>{
      const gy=plotBot-lvl*plotH;
      c.beginPath(); c.moveTo(padL, gy+0.5); c.lineTo(padL+trackW, gy+0.5); c.stroke();
    });
    c.strokeStyle=p.axis; c.lineWidth=1;
    c.beginPath(); c.moveTo(padL, plotTop); c.lineTo(padL, plotBot); c.stroke();
    c.fillStyle=p.label; c.font=`600 ${compact?8:9}px ${MONO}`; c.textAlign='right';
    c.fillText('100%', padL-5, plotTop+4);
    c.fillText('0%', padL-5, plotBot+2);

    // Plot title cleanly separated above peak markers
    c.textAlign='left'; c.fillStyle=p.label; c.font=`650 ${compact?8.5:9.5}px ${MONO}`;
    c.fillText(APP.lang==='zh'?'扫频共振曲线 · 振幅 R vs 管长 L':'Resonance Sweep Curve · Amplitude vs L', padL+2, splitY+(compact?11:13));

    // Render swept segments from resSweepMask (require >= 1.5 cm real drag span to avoid stray stubs)
    let segStart=-1;
    const flushSegment=(sIdx, eIdx)=>{
      if(eIdx-sIdx<3)return;
      c.beginPath();
      for(let i=sIdx;i<=eIdx;i++){
        const lCm=i*0.5;
        const rVal=evalResonance(lCm, lamSmooth, mode).R;
        const px=padL+lCm*pxPerCm, py=plotBot-rVal*plotH;
        i===sIdx?c.moveTo(px, py):c.lineTo(px, py);
      }
      c.strokeStyle=p.light?'rgba(79,70,229,.88)':'rgba(96,165,250,.92)';
      c.lineWidth=2.3;
      c.stroke();
      if(eIdx>sIdx){
        c.lineTo(padL+(eIdx*0.5)*pxPerCm, plotBot);
        c.lineTo(padL+(sIdx*0.5)*pxPerCm, plotBot);
        c.closePath();
        c.fillStyle=p.light?'rgba(79,70,229,.10)':'rgba(96,165,250,.11)';
        c.fill();
      }
    };
    for(let i=10;i<RES_SLOTS;i++){
      if(resSweepMask[i]){
        if(segStart<0)segStart=i;
      } else if(segStart>=0){
        flushSegment(segStart, i-1);
        segStart=-1;
      }
    }
    if(segStart>=0)flushSegment(segStart, RES_SLOTS-1);

    // Discovered resonance pins (L₁, L₂, L₃...) + ΔL = λ/2 caliper!
    const foundList=res.peaks.filter(pk=>resFoundKs.has(pk.k));
    const tightX=lamSmooth*0.5*pxPerCm < (compact?44:62);
    foundList.forEach(pk=>{
      const px=padL+pk.L*pxPerCm;
      const py=plotBot-plotH;
      c.strokeStyle=p.light?'rgba(5,150,105,.38)':'rgba(52,211,153,.38)';
      c.lineWidth=1.2; c.setLineDash([3,3]);
      c.beginPath(); c.moveTo(px, py); c.lineTo(px, plotBot); c.stroke();
      c.setLineDash([]);
      c.fillStyle=p.green; c.beginPath(); c.arc(px, py, 4.2, 0, TAU); c.fill();
      c.fillStyle='#fff'; c.beginPath(); c.arc(px, py, 1.5, 0, TAU); c.fill();
      c.fillStyle=p.green; c.font=`700 ${compact?8.5:9.5}px ${MONO}`; c.textAlign='center';
      const lbl=tightX||compact?`L${pk.k}=${pk.L.toFixed(0)}`:`L${pk.k}=${pk.L.toFixed(0)} (${pk.term})`;
      c.fillText(lbl, px, py-6);
    });

    // Consecutive discovered peak spacing caliper ΔL = λ/2
    for(let i=0;i<foundList.length-1;i++){
      if(foundList[i+1].k===foundList[i].k+1){
        const x1=padL+foundList[i].L*pxPerCm;
        const x2=padL+foundList[i+1].L*pxPerCm;
        const calY=plotTop+Math.round(plotH*0.52);
        const dlText=`ΔL = λ/2 = ${(lamSmooth/2).toFixed(1)} cm`;
        drawCaliper(c, x1, calY, x2, calY, compact?`ΔL=${(lamSmooth/2).toFixed(0)}`:dlText, p.amber, 1);
        break;
      }
    }

    // Gentle prompt before user starts sweeping
    if(resSweptCount<18 && resFoundKs.size===0){
      c.fillStyle=p.label; c.font=`600 ${compact?9:10.5}px ${MONO}`; c.textAlign='center';
      const prompt=APP.lang==='zh'?'← 左右拖动活塞或长度 L 扫频，寻找共振峰 →':'← Sweep piston or L to discover stationary-wave peaks →';
      c.fillText(prompt, padL+trackW*0.54, plotTop+plotH*0.42);
    }

    // Live cursor dot on bottom curve (concentric alpha ring halo)
    const curPx=endX, curPy=plotBot-res.R*plotH;
    const curCol=resTarget.isResonant?p.green:(res.R>0.55?p.wave:p.amber);
    c.save(); c.globalAlpha=0.20; c.fillStyle=curCol; c.beginPath(); c.arc(curPx, curPy, 11, 0, TAU); c.fill(); c.restore();
    c.fillStyle=curCol; c.beginPath(); c.arc(curPx, curPy, 5.2, 0, TAU); c.fill();
    c.fillStyle='#fff'; c.beginPath(); c.arc(curPx, curPy, 2, 0, TAU); c.fill();
    return;
  }

  const spatial=(u,nVal)=>{
    if(mode==='string')return Math.sin(Math.PI*nVal*u);
    if(mode==='closed')return Math.sin(Math.PI*(2*nVal-1)*0.5*u);
    if(mode==='open')return Math.cos(Math.PI*nVal*u);
    return Math.sin(Math.PI*nVal*(1-u));
  };
  const kFactor=mode==='closed'?(2*nSmooth-1)*0.5*Math.PI:nSmooth*Math.PI;

  /* --- VIEW 2: OFFICIAL 8.1(3) GRAPHICAL METHOD (t = 0, T/4, T/2, 3T/4) --- */
  if(S.view4==='graph'){
    const padL=64, padR=24, uw=w-padL-padR;
    const topY=72, rowH=(h-topY-16)/4, Arow=Math.min(26, rowH*0.33);
    const times=[
      {lbl:'t = 0', ph:0},
      {lbl:'t = T/4', ph:0.25},
      {lbl:'t = T/2', ph:0.5},
      {lbl:'t = 3T/4', ph:0.75}
    ];
    // Vertical node guide lines spanning all 4 timestamps!
    const nodes=[];
    if(mode==='string'||mode==='microwave'){for(let i=0;i<=nTarget;i++)nodes.push(i/nTarget);}
    else if(mode==='closed'){const m=2*nTarget-1; for(let i=0;i<nTarget;i++)nodes.push((2*i)/m);}
    else{for(let i=0;i<nTarget;i++)nodes.push((i+0.5)/nTarget);}
    c.strokeStyle=p.light?'rgba(225,29,72,.20)':'rgba(251,113,133,.22)'; c.lineWidth=1; c.setLineDash([3,4]);
    nodes.forEach(u=>{
      const nx=padL+u*uw;
      c.beginPath(); c.moveTo(nx,topY); c.lineTo(nx,h-16); c.stroke();
    });
    c.setLineDash([]);

    times.forEach((tm,idx)=>{
      const ry=topY+rowH*(idx+0.5);
      c.strokeStyle=p.axis; c.lineWidth=1;
      c.beginPath(); c.moveTo(padL,ry+0.5); c.lineTo(padL+uw,ry+0.5); c.stroke();
      c.fillStyle=p.ink; c.font=`650 10px ${MONO}`; c.textAlign='right';
      c.fillText(tm.lbl, padL-10, ry+3.5);

      const drawComp=(dir,col)=>{
        c.strokeStyle=col; c.lineWidth=1.3; c.setLineDash([4,3]); c.beginPath();
        for(let px=0;px<=uw;px+=2){
          const u=px/uw;
          let y;
          if(mode==='open')y=(Arow/2)*Math.cos(kFactor*u - dir*TAU*tm.ph);
          else if(mode==='microwave')y=(Arow/2)*Math.sin(kFactor*(1-u) - dir*TAU*tm.ph);
          else y=(Arow/2)*Math.sin(kFactor*u - dir*TAU*tm.ph);
          px===0?c.moveTo(padL+px,ry-y):c.lineTo(padL+px,ry-y);
        }
        c.stroke();
      };
      drawComp(1, p.light?'rgba(5,150,105,.55)':'rgba(52,211,153,.50)');
      drawComp(-1, p.light?'rgba(225,29,72,.50)':'rgba(251,113,133,.48)');
      c.setLineDash([]);

      // Resultant vector sum
      const cosP=Math.cos(TAU*tm.ph);
      c.beginPath();
      for(let px=0;px<=uw;px+=2){
        const u=px/uw, y=Arow*spatial(u,nSmooth)*cosP;
        px===0?c.moveTo(padL+px,ry-y):c.lineTo(padL+px,ry-y);
      }
      if(!p.light) strokeGlow(c, 2.6, '#60a5fa', 0.20, 2.4, p.indigo);
      else { c.strokeStyle=p.indigo; c.lineWidth=2.6; c.stroke(); }

      nodes.forEach(u=>{
        c.fillStyle=p.rose; c.beginPath(); c.arc(padL+u*uw,ry,3.2,0,TAU); c.fill();
      });
    });

    c.font=`600 9.5px ${MONO}`; c.textAlign='left';
    c.fillStyle=p.green; c.fillText(APP.lang==='zh'?'-- 向右行波 →':'-- Wave →', padL, topY-8);
    c.fillStyle=p.rose; c.fillText(APP.lang==='zh'?'-- 向左行波 ←':'-- Wave ←', padL+(APP.lang==='zh'?96:84), topY-8);
    c.fillStyle=p.wave; c.fillText(APP.lang==='zh'?'— 合成驻波':'— Resultant', padL+(APP.lang==='zh'?192:168), topY-8);
    return;
  }

  /* --- VIEW 3: PHASE DIFFERENCE & y–t OF PROBES X AND Y --- */
  if(S.view4==='phase'){
    const pad=52, uw=w-pad*2;
    const topY=58, splitY=Math.round(h*0.54);
    const topMid=topY+(splitY-topY)/2, Atop=Math.min(58,(splitY-topY)*0.36);
    const xU=V('x4'), yU=V('y4');
    geom4={pad, usableW:uw, mid:topMid, A:Atop, splitY};

    c.strokeStyle=p.axis; c.lineWidth=1;
    c.beginPath();
    c.moveTo(pad,topMid+0.5); c.lineTo(pad+uw,topMid+0.5);
    c.moveTo(0,splitY+0.5); c.lineTo(w,splitY+0.5); c.stroke();

    // Envelope & live standing wave
    const cosT=Math.cos(TAU*t);
    c.strokeStyle=p.light?'rgba(79,70,229,.22)':'rgba(251,191,36,.18)'; c.setLineDash([3,4]);
    for(const sgn of [1,-1]){
      c.beginPath();
      for(let px=0;px<=uw;px+=2){
        const y=sgn*Atop*spatial(px/uw,nSmooth);
        px===0?c.moveTo(pad+px,topMid-y):c.lineTo(pad+px,topMid-y);
      }
      c.stroke();
    }
    c.setLineDash([]);
    c.strokeStyle=p.light?p.indigo:'#60a5fa'; c.lineWidth=2.6; c.beginPath();
    for(let px=0;px<=uw;px+=2){
      const y=Atop*spatial(px/uw,nSmooth)*cosT;
      px===0?c.moveTo(pad+px,topMid-y):c.lineTo(pad+px,topMid-y);
    }
    c.stroke();

    // Nodes on top wave
    const nodes=[];
    if(mode==='string'||mode==='microwave'){for(let i=0;i<=nTarget;i++)nodes.push(i/nTarget);}
    else if(mode==='closed'){const m=2*nTarget-1; for(let i=0;i<nTarget;i++)nodes.push((2*i)/m);}
    else{for(let i=0;i<nTarget;i++)nodes.push((i+0.5)/nTarget);}
    nodes.forEach(u=>{
      c.fillStyle=p.rose; c.beginPath(); c.arc(pad+u*uw,topMid,4,0,TAU); c.fill();
      c.font=`650 9.5px ${MONO}`; c.textAlign='center'; c.fillText('N',pad+u*uw,topMid+15);
    });

    // Draggable probes X (emerald) & Y (amber)
    const sxX=spatial(xU,nTarget), sxY=spatial(yU,nTarget);
    const drawXY=(u, sVal, col, lbl)=>{
      const px=pad+u*uw, py=topMid-Atop*sVal*cosT;
      c.save(); c.globalAlpha=0.16; c.fillStyle=col; c.beginPath(); c.arc(px,py,12,0,TAU); c.fill(); c.restore();
      c.fillStyle=col; c.beginPath(); c.arc(px,py,6,0,TAU); c.fill();
      c.fillStyle='#fff'; c.beginPath(); c.arc(px,py,2.3,0,TAU); c.fill();
      c.fillStyle=col; c.font=`700 10.5px ${MONO}`; c.textAlign='center'; c.fillText(lbl,px,py-12);
    };
    drawXY(xU, sxX, p.green, 'X');
    drawXY(yU, sxY, p.amber, 'Y');

    // Bottom y–t time graph comparing X & Y directly!
    const botY=h-26, botMid=splitY+(botY-splitY)/2+4, Abot=Math.min(50,(botY-splitY)*0.36);
    c.strokeStyle=p.axis; c.beginPath(); c.moveTo(pad,botMid+0.5); c.lineTo(pad+uw,botMid+0.5); c.stroke();
    drawHRuler(c, pad, pad+uw, botY, 0, 2, 0.5, 5, p, 'T', false);

    const drawYT=(sVal, col, dashed)=>{
      c.save(); c.strokeStyle=col; c.lineWidth=2.4; if(dashed)c.setLineDash([6,4]);
      c.beginPath();
      for(let px=0;px<=uw;px+=2){
        const tau=(px/uw)*2;
        const y=Abot*sVal*Math.cos(TAU*tau);
        px===0?c.moveTo(pad+px,botMid-y):c.lineTo(pad+px,botMid-y);
      }
      c.stroke(); c.setLineDash([]); c.restore();
    };
    drawYT(sxX, p.green, false);
    drawYT(sxY, p.amber, true);

    const tMod=t%2, curX=pad+(tMod/2)*uw;
    c.strokeStyle=p.axis; c.beginPath(); c.moveTo(curX,splitY+14); c.lineTo(curX,botY); c.stroke();
    c.fillStyle=p.green; c.beginPath(); c.arc(curX,botMid-Abot*sxX*Math.cos(TAU*tMod),4.8,0,TAU); c.fill();
    c.fillStyle=p.amber; c.beginPath(); c.arc(curX,botMid-Abot*sxY*Math.cos(TAU*tMod),4.8,0,TAU); c.fill();

    // Exact CIE Phase Relation Pill
    const prod=sxX*sxY;
    const phaseTxt=(Math.abs(sxX)<0.06||Math.abs(sxY)<0.06)
      ? (APP.lang==='zh'?'位于波节 N（振幅 = 0）':'At Node N (Amplitude = 0)')
      : prod>0
        ? (APP.lang==='zh'?'Δφ = 0° · 同相（同环或隔偶数波节）':'Δφ = 0° · In Phase (same loop)')
        : (APP.lang==='zh'?'Δφ = 180° (π) · 反相（隔奇数波节）':'Δφ = 180° (π) · Antiphase (across node)');
    c.font=`650 10.5px ${MONO}`; c.textAlign='left';
    c.fillStyle=prod>=0?p.green:p.rose;
    c.fillText(phaseTxt, pad, splitY+18);
    c.textAlign='right';
    c.fillStyle=p.green; c.fillText(`— X (|A|=${Math.abs(sxX).toFixed(2)})`, w-pad-118, splitY+18);
    c.fillStyle=p.amber; c.fillText(`-- Y (|A|=${Math.abs(sxY).toFixed(2)})`, w-pad, splitY+18);
    return;
  }

  /* --- VIEW 1: LIVE APPARATUS (String / Closed / Open / Microwaves) --- */
  const mid=h/2+4, pad=56, maxUsable=Math.max(120,w-pad*2);
  const usableW=maxUsable*(0.46 + 0.54*((Lsmooth-20)/100));
  const A=82*(1+V('pluck4')*0.26);
  geom4={pad, usableW, mid, A:82};

  c.strokeStyle=p.axis; c.lineWidth=1;
  c.beginPath(); c.moveTo(pad,mid+0.5); c.lineTo(pad+usableW,mid+0.5); c.stroke();
  drawHRuler(c, pad, pad+usableW, h-26, 0, Math.round(Lsmooth), Math.max(10,Math.round(Lsmooth/4/5)*5), 4, p, 'cm', false);

  c.strokeStyle=p.wall; c.lineWidth=2.4;
  if(mode==='string'){
    // Machined Vibration Bridge Posts & Brass Anchor Pins
    [pad, pad+usableW].forEach((bx, idx) => {
      const postG=c.createLinearGradient(bx-4,0,bx+4,0);
      postG.addColorStop(0,'#475569'); postG.addColorStop(0.5,'#1e293b'); postG.addColorStop(1,'#334155');
      c.fillStyle=postG;
      c.beginPath(); c.roundRect(bx-3.5,mid-98,7,196,3); c.fill();
      c.fillStyle='rgba(255,255,255,.16)';
      c.fillRect(bx-2.5,mid-96,1.2,192);
      // Base foot flange
      c.fillStyle='#334155';
      c.beginPath(); c.roundRect(bx-10,mid+96,20,6,2); c.fill();
      // Left driver pin / right brass bridge saddle
      c.fillStyle=idx===0 ? '#94a3b8' : '#fbbf24';
      c.beginPath(); c.arc(bx,mid,4.2,0,TAU); c.fill();
    });
  } else if(mode==='closed'||mode==='open'){
    const tubeG=c.createLinearGradient(0,mid-96,0,mid+96);
    tubeG.addColorStop(0,'rgba(226,232,240,.08)');
    tubeG.addColorStop(0.18,'rgba(226,232,240,.02)');
    tubeG.addColorStop(0.85,'rgba(226,232,240,.02)');
    tubeG.addColorStop(1,'rgba(226,232,240,.07)');
    c.fillStyle=tubeG;
    c.fillRect(pad,mid-96,usableW,192);
    c.strokeStyle='rgba(203,213,225,.42)'; c.lineWidth=2.6;
    c.beginPath();
    c.moveTo(pad,mid-96); c.lineTo(pad+usableW,mid-96);
    c.moveTo(pad,mid+96); c.lineTo(pad+usableW,mid+96);
    c.stroke();
    if(mode==='closed'){
      c.fillStyle='#334155';
      c.fillRect(pad-6,mid-97,8,194);
      c.fillStyle='rgba(255,255,255,.18)';
      c.fillRect(pad-5,mid-95,1.5,190);
    }
  } else {
    const txG=c.createLinearGradient(pad-34,mid-24,pad-34,mid+24);
    txG.addColorStop(0,'#334155'); txG.addColorStop(1,'#0f172a');
    c.fillStyle=txG;
    c.strokeStyle=p.indigo; c.lineWidth=1.5;
    c.beginPath(); c.roundRect(pad-34,mid-24,34,48,6); c.fill(); c.stroke();
    c.fillStyle='#475569'; c.fillRect(pad+usableW,mid-96,8,192);
    c.fillStyle='rgba(255,255,255,.22)'; c.fillRect(pad+usableW+1,mid-94,1.5,188);
    c.font=`650 10.5px ${MONO}`; c.textAlign='center';
    c.fillStyle=p.ink; c.fillText('Tx',pad-17,mid+4);
    c.fillStyle=p.label; c.fillText(T('m4CvPlate'),pad+usableW-12,mid-104);
  }

  // Knurled Machined Draggable Boundary Handle (Drag L)
  c.fillStyle=drag4Mode==='L'?p.indigo:'#64748b';
  c.beginPath(); c.roundRect(pad+usableW-4,mid-20,8,40,4); c.fill();
  c.fillStyle='rgba(255,255,255,.45)';
  for(let gy=-8; gy<=8; gy+=5){ c.fillRect(pad+usableW-2,mid+gy,4,1.2); }

  c.fillStyle=p.light?'rgba(79,70,229,.06)':'rgba(129,140,248,.07)';
  c.beginPath();
  for(let px=0;px<=usableW;px+=2){
    const u=px/usableW, env=A*Math.abs(spatial(u,nSmooth));
    px===0?c.moveTo(pad+px,mid-env):c.lineTo(pad+px,mid-env);
  }
  for(let px=usableW;px>=0;px-=2){
    const u=px/usableW, env=A*Math.abs(spatial(u,nSmooth));
    c.lineTo(pad+px,mid+env);
  }
  c.closePath(); c.fill();

  if(S.sup4){
    const drawComp=(dir,col)=>{
      c.strokeStyle=col; c.lineWidth=1.2; c.setLineDash([4,4]); c.beginPath();
      for(let px=0;px<=usableW;px+=2){
        const u=px/usableW;
        let y;
        if(mode==='open')y=(A/2)*Math.cos(kFactor*u - dir*TAU*t);
        else if(mode==='microwave')y=(A/2)*Math.sin(kFactor*(1-u) - dir*TAU*t);
        else y=(A/2)*Math.sin(kFactor*u - dir*TAU*t);
        px?c.lineTo(pad+px,mid-y):c.moveTo(pad+px,mid-y);
      }
      c.stroke();
    };
    drawComp(1, p.light?'rgba(5,150,105,.38)':'rgba(52,211,153,.32)');
    drawComp(-1, p.light?'rgba(225,29,72,.35)':'rgba(251,113,133,.32)');
    c.setLineDash([]);
  }

  c.strokeStyle=p.light?'rgba(79,70,229,.22)':'rgba(251,191,36,.18)';
  c.lineWidth=1; c.setLineDash([3,4]);
  for(const sgn of [1,-1]){
    c.beginPath();
    for(let px=0;px<=usableW;px+=2){
      const u=px/usableW, env=sgn*A*spatial(u,nSmooth);
      px?c.lineTo(pad+px,mid-env):c.moveTo(pad+px,mid-env);
    }
    c.stroke();
  }
  c.setLineDash([]);

  const cosT=Math.cos(TAU*t);
  c.beginPath();
  for(let px=0;px<=usableW;px+=2){
    const u=px/usableW, y=A*spatial(u,nSmooth)*cosT;
    px?c.lineTo(pad+px,mid-y):c.moveTo(pad+px,mid-y);
  }
  if(!p.light) strokeGlow(c, 3, p.wave, 0.22, 2.6, p.waveGlow);
  else { c.strokeStyle=p.wave; c.lineWidth=3; c.stroke(); }

  const settleAlpha=Math.max(0, 1 - Math.abs(nSmooth-nTarget)*2.2);
  if(settleAlpha>0.02){
    const nodes=[], antis=[];
    if(mode==='string'||mode==='microwave'){
      for(let i=0;i<=nTarget;i++)nodes.push(i/nTarget);
      for(let i=0;i<nTarget;i++)antis.push((i+0.5)/nTarget);
    } else if(mode==='closed'){
      const m=2*nTarget-1;
      for(let i=0;i<nTarget;i++)nodes.push((2*i)/m);
      for(let i=0;i<nTarget;i++)antis.push((2*i+1)/m);
    } else {
      for(let i=0;i<nTarget;i++)nodes.push((i+0.5)/nTarget);
      for(let i=0;i<=nTarget;i++)antis.push(i/nTarget);
    }
    c.save(); c.globalAlpha=settleAlpha;
    c.font=`700 10.5px ${MONO}`; c.textAlign='center';
    nodes.forEach(u=>{
      const x=pad+u*usableW;
      c.fillStyle=p.rose; c.beginPath(); c.arc(x,mid,4.8,0,TAU); c.fill();
      c.fillStyle='#fff'; c.beginPath(); c.arc(x,mid,1.8,0,TAU); c.fill();
      c.fillStyle=p.rose; c.fillText('N',x,mid+18);
    });
    antis.forEach(u=>{
      const x=pad+u*usableW, y=A*spatial(u,nTarget)*cosT;
      c.fillStyle=p.green; c.beginPath(); c.arc(x,mid-y,4.8,0,TAU); c.fill();
      c.fillStyle='#fff'; c.beginPath(); c.arc(x,mid-y,1.8,0,TAU); c.fill();
      c.fillStyle=p.green; c.fillText('A',x,mid-100);
    });
    c.restore();
  }

  if((hv==='L'||drag4Mode==='L') && (hl>0.03||drag4Mode==='L')){
    drawCaliper(c, pad, mid+108, pad+usableW, mid+108, `L = ${Math.round(Lsmooth)} cm`, p.indigo, drag4Mode==='L'?1:hl);
  }
  c.textAlign='left'; c.fillStyle=p.label; c.font=`600 10.5px ${MONO}`;
  c.fillText(`${I18N[APP.lang].m4CvModes[mode]} · n=${nTarget}`,20,76);
}

/* ---------- 5. 8.2 DIFFRACTION (SINGLE GAP / COMPARE w≈λ vs w≫λ / OBSTACLE EDGE) ---------- */

let drag4Mode=null;
export function bindDrag4() {
canvases.m4.addEventListener('pointerdown',e=>{
  if(S.view4==='graph')return;
  const r=canvases.m4.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
  if(S.view4==='res'){
    if(x>=geom4.padL-12 && x<=geom4.padL+geom4.trackW+16){
      drag4Mode='resL'; canvases.m4.setPointerCapture(e.pointerId);
      applyDrag4Res(x);
    }
    return;
  }
  if(S.view4==='phase'){
    const pxX=geom4.pad+S.x4*geom4.usableW, pxY=geom4.pad+S.y4*geom4.usableW;
    drag4Mode=Math.abs(x-pxX)<=Math.abs(x-pxY)?'X':'Y';
    canvases.m4.setPointerCapture(e.pointerId);
    applyDrag4XY(x); return;
  }
  const endX=geom4.pad+geom4.usableW;
  if(Math.abs(x-endX)<22){
    drag4Mode='L'; canvases.m4.setPointerCapture(e.pointerId);
    applyDrag4L(x, r.width);
  } else {
    SP.pluck4.x=1.0; SP.pluck4.v=2.2;
    SFX.pluck(S.n4);
    setDynPill('m4', APP.lang==='zh'?`${S.m4Mode==='string'?'拨弦共振':'激发共振'} · n = ${S.n4}`:`Resonance plucked · Harmonic n = ${S.n4}`, true, true, 1600);
  }
});
canvases.m4.addEventListener('pointermove',e=>{
  if(S.view4==='graph'){canvases.m4.style.cursor='default'; return;}
  const r=canvases.m4.getBoundingClientRect(), x=e.clientX-r.left;
  if(drag4Mode==='resL'){applyDrag4Res(x); return;}
  if(drag4Mode==='X'||drag4Mode==='Y'){applyDrag4XY(x); return;}
  if(drag4Mode==='L'){applyDrag4L(x, r.width); return;}
  if(S.view4==='res'){
    const inRail=x>=geom4.padL-12 && x<=geom4.padL+geom4.trackW+16;
    canvases.m4.style.cursor=inRail?'ew-resize':'default';
    return;
  }
  if(S.view4==='phase'){canvases.m4.style.cursor='ew-resize'; return;}
  const endX=geom4.pad+geom4.usableW;
  canvases.m4.style.cursor=Math.abs(x-endX)<22?'ew-resize':'pointer';
});
function applyDrag4Res(x){
  const Lraw=((x-geom4.padL)/(geom4.pxPerCm||4));
  const Lval=Math.round(clamp(Lraw, 5, 120)*2)/2;
  if(Lval!==S.l4Res){
    S.l4Res=Lval;
    if($('s4lres')){$('s4lres').value=String(Lval); paintSlider($('s4lres'));}
    recordResSweep(Lval, S.lam4, S.m4Mode, true, true);
    hooks.clearPresetActive?.('m4');
    hooks.upd?.('m4');
    refreshDynDefault('m4');
    SFX.tick(700+Lval*2.5);
  }
}
function applyDrag4XY(x){
  const u=Math.max(0.03,Math.min(0.97,(x-geom4.pad)/(geom4.usableW||400)));
  if(drag4Mode==='X')S.x4=u; else S.y4=u;
  SFX.tick(820);
}
function applyDrag4L(x, width){
  const maxUsable=Math.max(120,width-geom4.pad*2);
  const ratio=(x-geom4.pad)/maxUsable;
  const norm=Math.max(0,Math.min(1,(ratio-0.46)/0.54));
  const Lval=Math.round((20+norm*100)/5)*5;
  if(Lval!==S.l4){
    S.l4=Lval; $('s4l').value=String(Lval); paintSlider($('s4l'));
    SFX.tick(740+Lval*2); hooks.upd?.('m4'); setDynPill('m4',`L = ${Lval} cm`, true);
  }
}
['pointerup','pointercancel'].forEach(ev=>canvases.m4.addEventListener(ev,()=>{
  if(drag4Mode){drag4Mode=null; refreshDynDefault('m4');}
}));
}
