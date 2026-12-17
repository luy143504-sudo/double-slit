import { $, MONO, TAU } from "../../core/dom.js";
import { SFX } from "../../core/audio.js";
import { APP, M, S, V, canvases, hooks } from "../../core/state.js";
import { T } from "../../core/i18n.js";
import { nmRGB } from "../../core/theme.js";
import { pal } from "../../render/palette.js";
import { drawGrid, drawHRuler, drawVRuler, drawCaliper, strokeGlow, fillGlowDot } from "../../render/instruments.js";
import { ensureCanvas } from "../../ui/stage-shell.js";
import { paintSlider } from "../../ui/sliders.js";
import { setDynPill, refreshDynDefault } from "../../ui/dyn-pill.js";

export const d6Cache={key:'',canvas:document.createElement('canvas')};
export let d6Geom={sx:92,ex:440,sy:242,gap:30,bPx:8,lamPx:18,minEx:220,maxEx:520,topY:72,botY:404,h:430};
const sinc2 = u => Math.abs(u) < 1e-4 ? 1 : Math.pow(Math.sin(u) / u, 2);
export function evalSingleSlitAt(py, bVal, lVal, sx, ex, sy) {
  const dx = Math.max(20, ex - sx);
  const dy = py - sy;
  const sinTh = dy / Math.hypot(dx, dy);
  const ratio = (bVal / 0.15) * (550 / Math.max(400, lVal)) * 2.55 * sinTh;
  return { ratio, inten: sinc2(Math.PI * ratio) };
}
export function d6(){
  const v=ensureCanvas('m6'); if(!v)return;
  const {ctx:c,w,h}=v; c.clearRect(0,0,w,h);
  const p=pal('m6'), hl=V('hl'), hv=S.hlVar;
  const isSng = S.m6Mode === 'single';
  const aVal=V('a6'), bVal=V('b6'), DVal=V('D6'), lVal=V('l6'), pYNorm=V('probeY6'), ar=V('ar6');
  const [R,G,B]=nmRGB(lVal), col=`rgb(${R},${G},${B})`;
  const topY=72, botY=h-26, sy=(topY+botY)/2;
  const sx=Math.max(72, Math.min(92, Math.round(w*0.20)));
  const plotW=Math.min(170,Math.round(w*0.21));
  const fieldRightMax=w-plotW-36;
  const gap=16+(aVal/3.0)*60;
  const bPx=Math.max(3, Math.min(26, bVal * 62));
  const minEx=Math.min(fieldRightMax-20,sx+100);
  const ex=Math.round(minEx+((DVal-0.5)/4.5)*Math.max(20,fieldRightMax-minEx));
  const fieldW=Math.max(1,ex-sx), fieldH=botY-topY;
  const lamPx=(lVal/550)*18;
  d6Geom={sx,ex,sy,gap,bPx,lamPx,minEx,maxEx:fieldRightMax,topY,botY,h};

  const dblEnv = py => {
    const sinTh = (py - sy) / Math.hypot(Math.max(20, ex - sx), py - sy);
    const beta = Math.PI * (bVal / 0.15) * (550 / Math.max(400, lVal)) * 1.05 * sinTh;
    return sinc2(beta);
  };

  /* --- VIEW 2: SUPERPOSITION AT PROBE P (DOUBLE: y₁+y₂ | SINGLE: HUYGENS WAVELETS) --- */
  if(S.view6==='super'){
    drawGrid(c,w,h,p,40);
    const probePy=topY+pYNorm*fieldH;
    const padL=52, padR=24, uw=w-padL-padR;
    const mid1=topY+(botY-topY)*0.27, mid2=topY+(botY-topY)*0.72;
    const tShift=M.m6.t*0.7;

    c.strokeStyle=p.axis; c.lineWidth=1;
    c.beginPath();
    c.moveTo(padL,mid1); c.lineTo(w-padR,mid1);
    c.moveTo(padL,mid2); c.lineTo(w-padR,mid2); c.stroke();
    drawHRuler(c, padL, w-padR, botY, 0, 3, 1, 4, p, 'T', false);

    const drawY=(midY, fn, strokeCol, lw, dash=false, glow=false)=>{
      c.save();
      if(dash)c.setLineDash([5,4]);
      c.beginPath();
      for(let px=0;px<=uw;px+=2){
        const tau=(px/uw)*3;
        const y=fn(tau);
        px===0?c.moveTo(padL+px,midY-y):c.lineTo(padL+px,midY-y);
      }
      if(glow) strokeGlow(c, lw, strokeCol, 0.22, 2.5);
      else { c.strokeStyle=strokeCol; c.lineWidth=lw; c.stroke(); }
      c.setLineDash([]); c.restore();
    };

    if(isSng){
      const { ratio, inten } = evalSingleSlitAt(probePy, bVal, lVal, sx, ex, sy);
      const dPhiStep = (TAU * ratio) / 5;
      const wCols = ['#38bdf8', '#818cf8', '#a78bfa', '#f472b6', '#fbbf24'];
      const Aw = 18;
      for(let k=0;k<5;k++){
        const ph = (k - 2) * dPhiStep;
        drawY(mid1, tau => Aw * Math.sin(TAU*(tau-tShift) - ph), wCols[k], 1.5, k%2===1, false);
      }
      drawY(mid2, tau => {
        let sum = 0;
        for(let k=0;k<5;k++) sum += 10 * Math.sin(TAU*(tau-tShift) - (k-2)*dPhiStep);
        return sum;
      }, col, 3.0, false, true);

      c.font=`600 10px ${MONO}`; c.textAlign='left';
      c.fillStyle='#a78bfa';
      c.fillText(APP.lang==='zh'
        ?'同一单缝波前拆分为 5 列子波（各自相移 Δφ）'
        :'5 Huygens wavelets from across single slit width b', padL+4, topY+4);
      c.fillStyle=col;
      c.fillText(APP.lang==='zh'
        ?`子波合成 y = Σyᵢ · I / I₀ = ${(inten*100).toFixed(0)}%（y/y₁ = ${ratio.toFixed(2)}）`
        :`Resultant y = Σyᵢ · I / I₀ = ${(inten*100).toFixed(0)}% (y/y₁ = ${ratio.toFixed(2)})`, padL+4, mid2-66);
      return;
    }

    const drLam=Math.abs(Math.hypot(ex-sx,probePy-(sy+gap/2))-Math.hypot(ex-sx,probePy-(sy-gap/2)))/lamPx;
    const phaseDrift=S.coh6?0:(Math.sin(M.m6.t*2.7)*2.4 + Math.cos(M.m6.t*4.3)*1.9);
    const dPhi=TAU*drLam + phaseDrift;
    const A1=38, A2=A1*ar;

    drawY(mid1, tau=>A1*Math.sin(TAU*(tau-tShift)), '#38bdf8', 2.1, false, false);
    drawY(mid1, tau=>A2*Math.sin(TAU*(tau-tShift)-dPhi), '#fbbf24', 2.1, true, false);
    if(S.ghost.m6){
      const g6=S.ghost.m6;
      const gGap=16+(g6.a6/3.0)*60, gLamPx=(g6.l6/550)*18;
      const gEx=Math.round(minEx+((g6.D6-0.5)/4.5)*Math.max(20,fieldRightMax-minEx));
      const gProbeY=topY+g6.probeY6*fieldH;
      const gDr=Math.abs(Math.hypot(gEx-sx,gProbeY-(sy+gGap/2))-Math.hypot(gEx-sx,gProbeY-(sy-gGap/2)))/gLamPx;
      const gPhi=TAU*gDr+phaseDrift;
      drawY(mid2, tau=>A1*Math.sin(TAU*(tau-tShift)) + (A1*g6.ar6)*Math.sin(TAU*(tau-tShift)-gPhi), 'rgba(242,230,208,.48)', 1.9, true, false);
    }
    // Vector sum resultant y₁ + y₂
    drawY(mid2, tau=>A1*Math.sin(TAU*(tau-tShift)) + A2*Math.sin(TAU*(tau-tShift)-dPhi), col, 3.0, false, true);

    c.font=`600 10px ${MONO}`; c.textAlign='left';
    c.fillStyle='#38bdf8'; c.fillText(APP.lang==='zh'?'— y₁（来自 S₁）':'— y₁ (from S₁)', padL+4, topY+4);
    c.fillStyle='#fbbf24'; c.fillText(APP.lang==='zh'?`-- y₂（来自 S₂，A₂/A₁=${ar.toFixed(2)}）`:`-- y₂ (from S₂, A₂/A₁=${ar.toFixed(2)})`, padL+(APP.lang==='zh'?124:118), topY+4);
    c.fillStyle=col;
    const resAmp=Math.sqrt(1+ar*ar+2*ar*Math.cos(dPhi));
    c.fillText(APP.lang==='zh'
      ?`合成波 y = y₁ + y₂ · 合振幅 = ${resAmp.toFixed(2)} A₁（${S.coh6?'相干叠加':'相位随机漂移'}）`
      :`Resultant y = y₁ + y₂ · A_res = ${resAmp.toFixed(2)} A₁ (${S.coh6?'Coherent':'Incoherent drift!'})`,
      padL+4, mid2-66);
    return;
  }

  /* --- VIEW 3: CLEAN RIGHT-HALF WAVEFRONTS WITH BARRIER & SLIT WIDTH b DIFFRACTION FAN --- */
  if(S.view6==='ripple'){
    drawGrid(c,w,h,p,40);
    const slitX=Math.round(w*0.23);
    const sSep=48+(aVal/3.0)*76;
    const s1y=sy-sSep/2, s2y=sy+sSep/2;
    const lamW=Math.round((lVal/550)*44);
    const phase=(M.m6.t*1.05)%1;
    // Narrower slit width b -> wider diffraction spreading angle!
    const spreadAng=(Math.PI/180)*Math.max(24, Math.min(86, 98 - bVal*215));
    const maxR=w-slitX+60;

    c.save(); c.beginPath(); c.rect(0, 56, w, h-64); c.clip();

    // Left-hand incident plane wavefronts moving rightward towards barrier
    for(let px=phase*lamW; px<slitX-3; px+=lamW){
      c.strokeStyle=`rgba(${R},${G},${B},0.48)`; c.lineWidth=2.0;
      c.beginPath(); c.moveTo(px, 60); c.lineTo(px, h-10); c.stroke();
      const tx=px-lamW*0.5;
      if(tx>4){
        c.strokeStyle=`rgba(${R},${G},${B},0.16)`; c.lineWidth=1; c.setLineDash([4,4]);
        c.beginPath(); c.moveTo(tx, 60); c.lineTo(tx, h-10); c.stroke();
        c.setLineDash([]);
      }
    }

    // Right-hand side ONLY: expanding circular wavefront arcs within diffraction fan [-spreadAng, +spreadAng]
    c.save();
    c.beginPath(); c.rect(slitX, 56, w-slitX, h-64); c.clip();
    c.globalCompositeOperation='lighter';
    const sources = isSng ? [sy] : [s1y, s2y];
    for(let r=phase*lamW; r<maxR; r+=lamW){
      const a=Math.max(0.10, 0.62*(1-r/maxR));
      c.strokeStyle=`rgba(${R},${G},${B},${a.toFixed(3)})`; c.lineWidth=2.0;
      sources.forEach(cy => {
        c.beginPath(); c.arc(slitX, cy, r, -spreadAng, spreadAng); c.stroke();
      });
      const rTrough=r-lamW*0.5;
      if(rTrough>4){
        c.strokeStyle=`rgba(${R},${G},${B},${(a*0.32).toFixed(3)})`; c.lineWidth=1.0; c.setLineDash([3,4]);
        sources.forEach(cy => {
          c.beginPath(); c.arc(slitX, cy, rTrough, -spreadAng, spreadAng); c.stroke();
        });
        c.setLineDash([]);
      }
    }
    c.globalCompositeOperation='source-over';

    // Double-slit overlap interference loci (clean few orders |k|<=2 ONLY inside both fans' overlap!)
    if(!isSng){
      const maxK=Math.min(2, Math.floor(sSep/lamW));
      const inBothFans=(px, py)=>{
        const dx=px-slitX; if(dx<4)return false;
        return Math.abs(Math.atan2(py-s1y, dx))<=spreadAng && Math.abs(Math.atan2(py-s2y, dx))<=spreadAng;
      };
      for(let k=-maxK;k<=maxK;k++){
        const drawHyper=(m, strokeCol, dashed)=>{
          const dr=m*lamW; if(Math.abs(dr)>=sSep*0.95)return;
          const aH=Math.abs(dr)/2, cH=sSep/2, bH=Math.sqrt(Math.max(1,cH*cH-aH*aH));
          c.strokeStyle=strokeCol; c.lineWidth=dashed?1.3:1.8; if(dashed)c.setLineDash([4,4]);
          c.beginPath();
          let started=false;
          for(let dx=0;dx<=w-slitX;dx+=5){
            const px=slitX+dx, py=sy+(dr>=0?1:-1)*aH*Math.sqrt(1+(dx*dx)/(bH*bH));
            if(inBothFans(px, py)){
              if(!started){ c.moveTo(px, py); started=true; } else c.lineTo(px, py);
            } else if(started){
              c.stroke(); c.beginPath(); started=false;
            }
          }
          if(started)c.stroke();
          c.setLineDash([]);
        };
        drawHyper(k, 'rgba(52,211,153,.70)', false);
        if(Math.abs(k+0.5)<=maxK+0.6) drawHyper(k+0.5, 'rgba(251,113,133,.55)', true);
      }
    }
    c.restore();

    // Brushed-steel barrier with realistic slit opening(s) b
    const bTop=62, bBot=h-12;
    const platG=c.createLinearGradient(slitX-5,0,slitX+5,0);
    platG.addColorStop(0,'#64748b'); platG.addColorStop(0.5,'#334155'); platG.addColorStop(1,'#1e293b');
    c.fillStyle=platG;
    if(isSng){
      const oh=Math.max(4, Math.min(34, bVal*82));
      c.fillRect(slitX-4.5, bTop, 9, Math.max(0, sy-oh-bTop));
      c.fillRect(slitX-4.5, sy+oh, 9, Math.max(0, bBot-(sy+oh)));
      fillGlowDot(c, slitX, sy, 5, col, 0.24, col, 2.0);
    } else {
      const oh=Math.min(sSep*0.34, Math.max(3, bVal*32));
      c.fillRect(slitX-4.5, bTop, 9, Math.max(0, s1y-oh-bTop));
      c.fillRect(slitX-4.5, s1y+oh, 9, Math.max(0, (s2y-oh)-(s1y+oh)));
      c.fillRect(slitX-4.5, s2y+oh, 9, Math.max(0, bBot-(s2y+oh)));
      [s1y, s2y].forEach((yy,i)=>{
        fillGlowDot(c, slitX, yy, 5, col, 0.24, col, 2.0);
        c.fillStyle='#f8fafc'; c.font=`700 10px ${MONO}`; c.textAlign='right';
        c.fillText(i?'S₂':'S₁', slitX-10, yy+3.5);
      });
    }

    // Compact legend top-right
    c.font=`600 9.5px ${MONO}`; c.textAlign='right';
    const fanDeg=Math.round((spreadAng*180)/Math.PI);
    c.fillStyle=col;
    c.fillText(APP.lang==='zh'?`开口 b=${bVal.toFixed(2)} mm · 衍射角 ±${fanDeg}°`:`Slit b=${bVal.toFixed(2)} mm · Spread ±${fanDeg}°`, w-16, 72);
    if(!isSng){
      c.fillStyle='#34d399'; c.fillText(APP.lang==='zh'?'— 腹线（相长 Δr = nλ）':'— Antinodal (Δr = nλ)', w-16, 88);
      c.fillStyle='#fb7185'; c.fillText(APP.lang==='zh'?'-- 节线（相消 Δr = (n+½)λ）':'-- Nodal (Δr = (n+½)λ)', w-16, 104);
    }
    c.restore();
    return;
  }

  /* --- VIEW 1: OPTICAL BENCH (DOUBLE-SLIT VS SINGLE-SLIT MACHINED HARDWARE) --- */
  const moving=(Math.abs(S.a6-aVal)>0.004||Math.abs(S.b6-bVal)>0.002||Math.abs(S.D6-DVal)>0.004||Math.abs(S.l6-lVal)>0.4);
  const lzGrad=c.createLinearGradient(10,sy-17,10,sy+17);
  lzGrad.addColorStop(0,'#2d3748'); lzGrad.addColorStop(0.35,'#1e2636'); lzGrad.addColorStop(1,'#0f1420');
  c.fillStyle=lzGrad; c.strokeStyle=hv==='lam'?col:'rgba(203,213,225,.28)'; c.lineWidth=hv==='lam'?2:1.2;
  c.beginPath(); c.roundRect(10,sy-16,38,32,7); c.fill(); c.stroke();
  c.fillStyle='rgba(255,255,255,.10)'; c.fillRect(14,sy-13,30,1.5);
  c.fillStyle='#334155'; c.fillRect(48,sy-6,5,12);
  c.fillStyle=col; c.fillRect(52,sy-3.5,2.5,7);
  c.fillStyle='rgba(226,232,240,.88)'; c.font=`650 9px ${MONO}`; c.textAlign='center';
  c.fillText(T('m6CvLaser'),29,sy+3.5);
  const beamG=c.createLinearGradient(54,sy,sx,sy);
  beamG.addColorStop(0,`rgba(${R},${G},${B},.66)`);
  beamG.addColorStop(1,`rgba(${R},${G},${B},.18)`);
  c.fillStyle=beamG;
  c.beginPath(); c.moveTo(54,sy-4.5); c.lineTo(sx,sy-(isSng?bPx+8:gap/2+12)); c.lineTo(sx,sy+(isSng?bPx+8:gap/2+12)); c.lineTo(54,sy+4.5); c.closePath(); c.fill();

  const scale=moving?0.5:1;
  const cw=Math.max(1,Math.round(fieldW*scale)), ch=Math.max(1,Math.round(fieldH*scale));
  const cacheKey=`${S.m6Mode}|${cw}|${ch}|${Math.round(lVal)}|${aVal.toFixed(2)}|${bVal.toFixed(2)}|${DVal.toFixed(2)}`;
  if(d6Cache.key!==cacheKey){
    d6Cache.key=cacheKey;
    d6Cache.canvas.width=cw; d6Cache.canvas.height=ch;
    const oc=d6Cache.canvas.getContext('2d');
    const img=oc.createImageData(cw,ch), data=img.data;
    const s1y=(sy-topY-gap/2)*scale, s2y=(sy-topY+gap/2)*scale, syS=(sy-topY)*scale;
    const lamS=lamPx*scale, fadeS=54*scale;
    for(let py=0;py<ch;py++){
      const dy1=py-s1y, dy2=py-s2y, d1sq=dy1*dy1, d2sq=dy2*dy2;
      const pyFull=topY + py/scale;
      const envDbl=isSng?1:dblEnv(pyFull);
      const sngI=isSng?evalSingleSlitAt(pyFull, bVal, lVal, sx, ex, sy).inten:1;
      for(let px=0;px<cw;px++){
        const dxsq=px*px;
        let inten;
        if(isSng){
          const coneAng=Math.abs(Math.atan2(py-syS, Math.max(4, px)));
          const spreadLim=Math.max(0.28, 0.95-bVal*1.2);
          const angularRoll=coneAng>spreadLim?Math.max(0.18, 1-(coneAng-spreadLim)*1.8):1;
          inten=sngI*angularRoll;
        } else {
          const r1=Math.sqrt(dxsq+d1sq), r2=Math.sqrt(dxsq+d2sq);
          inten=Math.pow(Math.cos(Math.PI*(r2-r1)/lamS),2) * envDbl;
        }
        const fade=Math.min(1,px/fadeS);
        const idx=(py*cw+px)*4;
        data[idx]=R; data[idx+1]=G; data[idx+2]=B;
        data[idx+3]=Math.round(inten*fade*225);
      }
    }
    oc.putImageData(img,0,0);
  }
  c.save(); c.globalCompositeOperation='lighter';
  c.drawImage(d6Cache.canvas,sx,topY,fieldW,fieldH);
  c.restore();

  // Machined optical bench rail
  c.fillStyle='rgba(148,163,184,.12)';
  c.fillRect(14,botY+7,Math.max(40,ex-14+14),4);
  c.strokeStyle='rgba(203,213,225,.18)'; c.lineWidth=1;
  c.beginPath(); c.moveTo(14,botY+7.5); c.lineTo(ex+14,botY+7.5); c.stroke();
  for(let rx=sx; rx<=ex; rx+=14){
    c.beginPath(); c.moveTo(rx,botY+7); c.lineTo(rx,botY+11); c.stroke();
  }
  c.strokeStyle='rgba(203,213,225,.09)'; c.lineWidth=1;
  c.beginPath(); c.moveTo(sx,sy+0.5); c.lineTo(ex,sy+0.5); c.stroke();

  // Brushed Steel Slit Plate (Single-Slit OR Double-Slit with opening b)
  const plateGrad=c.createLinearGradient(sx-4,0,sx+4,0);
  plateGrad.addColorStop(0,'#475569'); plateGrad.addColorStop(0.5,'#263244'); plateGrad.addColorStop(1,'#1e293b');
  c.fillStyle=plateGrad;
  if(isSng){
    c.fillRect(sx-4,topY,8,Math.max(0,sy-bPx-topY));
    c.fillRect(sx-4,sy+bPx,8,Math.max(0,botY-(sy+bPx)));
    c.fillStyle='rgba(255,255,255,.16)';
    c.fillRect(sx-3.5,topY,1.2,Math.max(0,sy-bPx-topY));
    c.fillRect(sx-3.5,sy+bPx,1.2,Math.max(0,botY-(sy+bPx)));
    fillGlowDot(c, sx, sy-bPx, drag6Mode==='b'?4.8:3.2, '#fbbf24', 0.24, '#fbbf24', 1.6);
    fillGlowDot(c, sx, sy+bPx, drag6Mode==='b'?4.8:3.2, '#fbbf24', 0.24, '#fbbf24', 1.6);
  } else {
    const slitHalf=Math.min(gap*0.34, Math.max(2, bVal*26));
    c.fillRect(sx-4,topY,8,Math.max(0,sy-gap/2-slitHalf-topY));
    if(gap>slitHalf*2)c.fillRect(sx-4,sy-gap/2+slitHalf,8,gap-slitHalf*2);
    c.fillRect(sx-4,sy+gap/2+slitHalf,8,Math.max(0,botY-(sy+gap/2+slitHalf)));
    c.fillStyle='rgba(255,255,255,.16)';
    c.fillRect(sx-3.5,topY,1.2,Math.max(0,sy-gap/2-slitHalf-topY));
    c.fillRect(sx-3.5,sy+gap/2+slitHalf,1.2,Math.max(0,botY-(sy+gap/2+slitHalf)));
    fillGlowDot(c, sx, sy-gap/2, drag6Mode==='a'?5.5:4, col, 0.24, col, 2.1);
    fillGlowDot(c, sx, sy+gap/2, drag6Mode==='a'?5.5:4, col, 0.24, col, 2.1);
  }
  c.fillStyle='#475569';
  c.beginPath(); c.roundRect(sx-8,botY+2,16,8,3); c.fill();

  // Observation Screen Intensity Function
  const screenIntenAt = py => {
    if(isSng) return evalSingleSlitAt(py, bVal, lVal, sx, ex, sy).inten;
    const r1=Math.hypot(ex-sx,py-(sy-gap/2)), r2=Math.hypot(ex-sx,py-(sy+gap/2));
    return Math.pow(Math.cos(Math.PI*(r2-r1)/lamPx),2) * dblEnv(py);
  };

  c.fillStyle='#0c1322'; c.fillRect(ex-2,topY,14,fieldH);
  c.strokeStyle='rgba(203,213,225,.20)'; c.lineWidth=1;
  c.strokeRect(ex-2,topY,14,fieldH);
  for(let py=topY;py<botY;py++){
    const inten=screenIntenAt(py);
    c.fillStyle=`rgba(${R},${G},${B},${inten.toFixed(3)})`;
    c.fillRect(ex,py,10,1.5);
  }
  c.fillStyle=drag6Mode==='D'?'#fbbf24':'#64748b';
  c.beginPath(); c.roundRect(ex-7,botY+3,24,11,4); c.fill();
  c.fillStyle='rgba(255,255,255,.35)';
  c.fillRect(ex-1,botY+5.5,1.5,6); c.fillRect(ex+3,botY+5.5,1.5,6); c.fillRect(ex+7,botY+5.5,1.5,6);

  drawVRuler(c, ex+14, topY, botY, -20, 20, 10, 5, p, false);

  const ix0=ex+44, iw=w-ix0-16;
  if(iw>44){
    c.strokeStyle='rgba(203,213,225,.10)'; c.lineWidth=1;
    c.beginPath(); c.moveTo(ix0+0.5,topY); c.lineTo(ix0+0.5,botY); c.stroke();
    drawHRuler(c, ix0, ix0+iw, botY, 0, 1, 0.5, 2, p, '', false);

    const ig=c.createLinearGradient(ix0,0,ix0+iw,0);
    ig.addColorStop(0,`rgba(${R},${G},${B},.04)`);
    ig.addColorStop(1,`rgba(${R},${G},${B},.36)`);
    c.fillStyle=ig; c.beginPath(); c.moveTo(ix0,topY);
    for(let py=topY;py<=botY;py+=2){
      c.lineTo(ix0+screenIntenAt(py)*iw, py);
    }
    c.lineTo(ix0,botY); c.closePath(); c.fill();

    // Dashed Single-Slit Diffraction Envelope in Double-Slit mode!
    if(!isSng){
      c.save(); c.strokeStyle='rgba(251,191,36,.42)'; c.lineWidth=1.2; c.setLineDash([4,4]);
      c.beginPath();
      for(let py=topY;py<=botY;py+=2){
        const px=ix0+dblEnv(py)*iw;
        py===topY?c.moveTo(px,py):c.lineTo(px,py);
      }
      c.stroke(); c.setLineDash([]); c.restore();
    }

    if(S.ghost.m6 && !isSng){
      const g6=S.ghost.m6;
      const gGap=16+(g6.a6/3.0)*60, gLamPx=(g6.l6/550)*18;
      const gEx=Math.round(minEx+((g6.D6-0.5)/4.5)*Math.max(20,fieldRightMax-minEx));
      c.save(); c.strokeStyle='rgba(242,230,208,.50)'; c.lineWidth=1.8; c.setLineDash([4,4]); c.beginPath();
      for(let py=topY;py<=botY;py+=2){
        const r1=Math.hypot(gEx-sx,py-(sy-gGap/2)), r2=Math.hypot(gEx-sx,py-(sy+gGap/2));
        const inten=Math.pow(Math.cos(Math.PI*(r2-r1)/gLamPx),2);
        const px=ix0+inten*iw;
        py===topY?c.moveTo(px,py):c.lineTo(px,py);
      }
      c.stroke(); c.setLineDash([]); c.restore();
    }

    c.beginPath();
    for(let py=topY;py<=botY;py+=2){
      const px=ix0+screenIntenAt(py)*iw;
      py===topY?c.moveTo(px,py):c.lineTo(px,py);
    }
    strokeGlow(c, 2.3, col, 0.22, 2.5);
    c.fillStyle='rgba(148,163,184,.65)'; c.font=`600 10px ${MONO}`; c.textAlign='center';
    c.fillText(isSng?(APP.lang==='zh'?'单缝衍射 I':'Single-Slit I'):T('m6CvInt'), ix0+iw/2, topY-10);
    if(isSng){
      c.fillStyle=col; c.font=`650 8.8px ${MONO}`; c.textAlign='right';
      c.fillText(APP.lang==='zh'?'中央亮纹 ≈ 2× 侧纹':'Central ≈ 2× side', ix0+iw-4, topY+10);
    }
  }

  const probePy=Math.max(topY,Math.min(botY,topY+pYNorm*fieldH));
  c.strokeStyle='rgba(255,255,255,.26)'; c.lineWidth=1; c.setLineDash([4,4]);
  c.beginPath();
  if(isSng){
    c.moveTo(sx,sy-bPx); c.lineTo(ex,probePy);
    c.moveTo(sx,sy+bPx); c.lineTo(ex,probePy);
  } else {
    c.moveTo(sx,sy-gap/2); c.lineTo(ex,probePy);
    c.moveTo(sx,sy+gap/2); c.lineTo(ex,probePy);
  }
  c.stroke(); c.setLineDash([]);
  fillGlowDot(c, ex+5, probePy, 4.6, '#fff', 0.26, '#fbbf24', 2.1);

  let pillTxt;
  if(isSng){
    const { ratio, inten } = evalSingleSlitAt(probePy, bVal, lVal, sx, ex, sy);
    pillTxt = `P · y=${ratio.toFixed(2)}y₁ · I=${Math.round(inten*100)}%`;
  } else {
    const drLam=Math.abs(Math.hypot(ex-sx,probePy-(sy+gap/2))-Math.hypot(ex-sx,probePy-(sy-gap/2)))/lamPx;
    pillTxt=`P · Δr=${drLam.toFixed(2)}λ`;
  }
  c.font=`600 10px ${MONO}`;
  const pw=c.measureText(pillTxt).width+14;
  const pillX=Math.max(sx+12, ex-pw-12), pillY=Math.max(topY+2,Math.min(botY-24,probePy-11));
  c.fillStyle='rgba(10,14,24,.84)'; c.strokeStyle='rgba(255,255,255,.20)'; c.lineWidth=1;
  c.beginPath(); c.roundRect(pillX,pillY,pw,22,8); c.fill(); c.stroke();
  c.fillStyle='#f8fafc'; c.textAlign='left'; c.fillText(pillTxt,pillX+7,pillY+14.5);

  if(!isSng && (hv==='a'||drag6Mode==='a') && (hl>0.03||drag6Mode==='a')){
    drawCaliper(c, sx-26, sy-gap/2, sx-26, sy+gap/2, `a=${aVal.toFixed(1)}mm`, '#fbbf24', drag6Mode==='a'?1:hl);
  }
  if((hv==='b'||drag6Mode==='b') && (hl>0.03||drag6Mode==='b')){
    const bSpan = isSng ? bPx : Math.min(gap*0.34, Math.max(2, bVal*26));
    const bCy = isSng ? sy : sy - gap/2;
    drawCaliper(c, sx+16, bCy-bSpan, sx+16, bCy+bSpan, `b=${bVal.toFixed(2)}mm`, '#34d399', drag6Mode==='b'?1:hl);
  }
  if((hv==='D'||drag6Mode==='D') && (hl>0.03||drag6Mode==='D')){
    drawCaliper(c, sx, botY-16, ex, botY-16, `D = ${DVal.toFixed(1)} m`, '#38bdf8', drag6Mode==='D'?1:hl);
  }
  if(!isSng && hv==='x' && hl>0.03){
    const fringePx=Math.max(12, Math.min(80, (lamPx*(ex-sx))/Math.max(12,gap)));
    drawCaliper(c, ex-18, sy, ex-18, sy-fringePx, `x=${(lVal*1e-9*DVal/(aVal*1e-3)*1000).toFixed(2)}mm`, col, hl);
  }

  c.fillStyle='rgba(203,213,225,.75)'; c.font=`600 10px ${MONO}`; c.textAlign='center';
  if(isSng){
    c.fillText('b', sx-14, sy+3.5);
  } else {
    c.fillText('S₁',sx-14,sy-gap/2+3.5); c.fillText('S₂',sx-14,sy+gap/2+3.5);
  }
  c.fillText(T('m6CvScr'),ex+5,topY-10);
}

/* ---------- 7. 8.4 DIFFRACTION GRATING (ANGULAR PROTRACTOR / FLAT SCREEN LAB 2y & D) ---------- */

let drag6Mode=null, lastFringeState6='';
export function bindDrag6() {
canvases.m6.addEventListener('pointerdown',e=>{
  if(S.view6!=='bench')return;
  const r=canvases.m6.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
  if(Math.abs(x-d6Geom.sx)<24){
    drag6Mode=S.m6Mode==='single'?'b':'a'; canvases.m6.setPointerCapture(e.pointerId); applyDrag6(x,y,r);
  } else if(Math.abs(x-d6Geom.ex)<24 && y>r.height-42){
    drag6Mode='D'; canvases.m6.setPointerCapture(e.pointerId); applyDrag6(x,y,r);
  } else {
    drag6Mode='probe'; applyDrag6(x,y,r);
  }
});
canvases.m6.addEventListener('pointermove',e=>{
  if(APP.activeMod!=='m6'||S.view6!=='bench'){canvases.m6.style.cursor='default'; return;}
  const r=canvases.m6.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
  if(drag6Mode){applyDrag6(x,y,r); return;}
  if(Math.abs(x-d6Geom.sx)<24){canvases.m6.style.cursor='ns-resize'; return;}
  if(Math.abs(x-d6Geom.ex)<24 && y>r.height-42){canvases.m6.style.cursor='ew-resize'; return;}
  canvases.m6.style.cursor='crosshair';
  S.probeY6=Math.max(0,Math.min(1,(y-d6Geom.topY)/(d6Geom.botY-d6Geom.topY||1)));
  hooks.upd?.('m6');
  const st=$('r6st').textContent;
  if(S.m6Mode==='double' && st!==lastFringeState6 && (st===T('m6StC')||st===T('m6StD'))){
    lastFringeState6=st;
    setDynPill('m6', `${st} · Δr = ${$('r6dr').textContent.split(' ')[0]} λ`, true);
  }
});
function applyDrag6(x,y,r){
  if(drag6Mode==='b'){
    const halfB=Math.abs(y-d6Geom.sy);
    const bVal=Math.round(Math.max(0.05,Math.min(0.35,halfB/62))*100)/100;
    if(bVal!==S.b6){
      S.b6=bVal; $('s6b').value=bVal.toFixed(2); paintSlider($('s6b'));
      SFX.tick(880); hooks.upd?.('m6');
      setDynPill('m6',`b = ${bVal.toFixed(2)} mm · Central max = ${$('r6x').textContent}`, true);
    }
  } else if(drag6Mode==='a'){
    const halfGap=Math.abs(y-d6Geom.sy);
    const aVal=Math.round(Math.max(0.2,Math.min(3.0,((halfGap*2-16)/60)*3.0))*10)/10;
    if(aVal!==S.a6){
      S.a6=aVal; $('s6a').value=aVal.toFixed(1); paintSlider($('s6a'));
      SFX.tick(880); hooks.upd?.('m6'); setDynPill('m6',`a = ${aVal.toFixed(1)} mm · x = ${$('r6x').textContent}`, true);
    }
  } else if(drag6Mode==='D'){
    const span=Math.max(20,d6Geom.maxEx-d6Geom.minEx);
    const norm=Math.max(0,Math.min(1,(x-d6Geom.minEx)/span));
    const DVal=Math.round((0.5+norm*4.5)*10)/10;
    if(DVal!==S.D6){
      S.D6=DVal; $('s6D').value=DVal.toFixed(1); paintSlider($('s6D'));
      SFX.tick(820); hooks.upd?.('m6'); setDynPill('m6',`D = ${DVal.toFixed(1)} m · x = ${$('r6x').textContent}`, true);
    }
  } else {
    S.probeY6=Math.max(0,Math.min(1,(y-d6Geom.topY)/(d6Geom.botY-d6Geom.topY||1)));
    hooks.upd?.('m6');
  }
}
['pointerup','pointercancel'].forEach(ev=>canvases.m6.addEventListener(ev,()=>{
  if(drag6Mode){drag6Mode=null; refreshDynDefault('m6');}
}));
}
