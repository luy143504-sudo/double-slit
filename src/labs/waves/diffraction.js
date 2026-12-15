import { $, MONO } from "../../core/dom.js";
import { SFX } from "../../core/audio.js";
import { APP, M, S, V, canvases, hooks } from "../../core/state.js";
import { T } from "../../core/i18n.js";
import { pal } from "../../render/palette.js";
import { drawGrid, drawHRuler, drawCaliper } from "../../render/instruments.js";
import { ensureCanvas } from "../../ui/stage-shell.js";
import { paintSlider } from "../../ui/sliders.js";
import { setDynPill, refreshDynDefault } from "../../ui/dyn-pill.js";

let geom5={bx:200, cy:220, gapPx:78, pxPerCm:25};
export function d5(){
  const v=ensureCanvas('m5'); if(!v)return;
  const {ctx:c,w,h}=v; c.clearRect(0,0,w,h);
  const p=pal('m5'), hl=V('hl'), hv=S.hlVar;
  drawGrid(c,w,h,p,40);

  const t=M.m5.t, wGap=V('w5'), lam=V('l5');
  const bx=Math.round(w*0.30), pxPerCm=24, lamPx=lam*pxPerCm, phase=(t*1.2)%1;
  const waveCol=p.wave;

  const drawTank=(topY, botY, gapCm, lblTxt, showHandles=false)=>{
    const cy=(topY+botY)/2, th=botY-topY;
    const gapPx=Math.min(th-24, gapCm*pxPerCm);
    const ratio=gapCm/lam;
    const maxAngle=Math.min(Math.PI/2,Math.max(0.16,1.38/Math.pow(Math.max(0.5,ratio),0.85)));
    const flatHalf=Math.max(0,(gapPx/2)*Math.min(1,Math.max(0,(ratio-0.8)/3.0)));
    const maxR=w-bx+60;

    c.save(); c.beginPath(); c.rect(0,topY,w,th); c.clip();
    for(let x=phase*lamPx; x<bx-4; x+=lamPx){
      c.strokeStyle=`rgba(${p.accRgb},.16)`; c.lineWidth=7;
      c.beginPath(); c.moveTo(x,topY); c.lineTo(x,botY); c.stroke();
      c.strokeStyle=waveCol; c.lineWidth=2.2;
      c.beginPath(); c.moveTo(x,topY); c.lineTo(x,botY); c.stroke();
    }
    c.save(); c.beginPath(); c.rect(bx,topY,w-bx,th); c.clip();
    for(let r=phase*lamPx; r<maxR; r+=lamPx){
      const alpha=Math.max(0.14,1-r/(w*0.85));
      const drawW=(lw,col)=>{
        c.strokeStyle=col; c.lineWidth=lw; c.beginPath();
        if(flatHalf<2)c.arc(bx,cy,r,-maxAngle,maxAngle);
        else{
          const ty=cy-flatHalf, by=cy+flatHalf;
          c.arc(bx,ty,r,-maxAngle,0); c.lineTo(bx+r,by); c.arc(bx,by,r,0,maxAngle);
        }
        c.stroke();
      };
      drawW(7,`rgba(${p.accRgb},${(alpha*0.18).toFixed(3)})`);
      drawW(2.2,`rgba(${p.accRgb},${alpha.toFixed(3)})`);
    }
    c.restore();

    const barG=c.createLinearGradient(bx-5,0,bx+5,0);
    if(p.light){barG.addColorStop(0,'#cbd5e1'); barG.addColorStop(0.5,'#64748b'); barG.addColorStop(1,'#cbd5e1');}
    else{barG.addColorStop(0,'#1e293b'); barG.addColorStop(0.5,'#64748b'); barG.addColorStop(1,'#1e293b');}
    c.fillStyle=barG;
    c.beginPath(); c.roundRect(bx-5,topY,10,Math.max(0,cy-gapPx/2-topY),[2,2,5,5]); c.fill();
    c.beginPath(); c.roundRect(bx-5,cy+gapPx/2,10,Math.max(0,botY-(cy+gapPx/2)),[5,5,2,2]); c.fill();

    if(showHandles){
      c.fillStyle=(drag5||hv==='w')?p.amber:waveCol;
      c.beginPath(); c.roundRect(bx-7,cy-gapPx/2-6,14,6,3); c.fill();
      c.beginPath(); c.roundRect(bx-7,cy+gapPx/2,14,6,3); c.fill();
      drawCaliper(c, bx-18, cy-gapPx/2, bx-18, cy+gapPx/2, `w=${gapCm.toFixed(1)}`, p.amber, (drag5||hv==='w')?1:0.78);
    }
    if(lblTxt){
      c.fillStyle=p.ink; c.font=`650 10.5px ${MONO}`; c.textAlign='left';
      c.fillText(lblTxt, bx+14, topY+18);
    }
    c.restore();
    return {cy, gapPx};
  };

  /* --- VIEW 2: SIDE-BY-SIDE COMPARE (w ≈ λ vs w ≫ λ) --- */
  if(S.view5==='compare'){
    const topY=56, midY=Math.round((topY+h-24)/2);
    drawTank(topY, midY-4, lam, APP.lang==='zh'?`窄缝 w = λ (${lam.toFixed(1)} cm) · 显著衍射扩散`:`Narrow gap w = λ (${lam.toFixed(1)} cm) · Strong spreading`, false);
    c.strokeStyle=p.axis; c.lineWidth=1; c.beginPath(); c.moveTo(0,midY); c.lineTo(w,midY); c.stroke();
    drawTank(midY+4, h-24, Math.min(11, lam*3.8), APP.lang==='zh'?`宽缝 w ≈ 4λ · 近似直线传播（形成几何阴影）`:`Wide gap w ≈ 4λ · Mostly straight (shadow zone)`, false);
    return;
  }

  /* --- VIEW 3: OBSTACLE EDGE DIFFRACTION --- */
  if(S.view5==='edge'){
    const topY=58, botY=h-28, edgeY=Math.round((topY+botY)/2);
    c.save(); c.beginPath(); c.rect(0,topY,w,botY-topY); c.clip();
    // Geometric shadow tint behind barrier
    c.fillStyle=p.light?'rgba(29,29,31,.035)':'rgba(255,255,255,.025)';
    c.fillRect(bx, edgeY, w-bx, botY-edgeY);
    c.strokeStyle=p.axis; c.setLineDash([4,4]);
    c.beginPath(); c.moveTo(bx,edgeY); c.lineTo(w,edgeY); c.stroke(); c.setLineDash([]);

    // Incident plane waves
    for(let x=phase*lamPx; x<bx-4; x+=lamPx){
      c.strokeStyle=waveCol; c.lineWidth=2.3;
      c.beginPath(); c.moveTo(x,topY); c.lineTo(x,botY); c.stroke();
    }
    // Straight top continuation + circular diffraction curling into bottom shadow
    for(let r=phase*lamPx; r<w-bx+60; r+=lamPx){
      const a=Math.max(0.15, 1-r/(w*0.9));
      c.strokeStyle=`rgba(${p.accRgb},${a.toFixed(3)})`;
      c.lineWidth=2.3; c.beginPath();
      c.moveTo(bx+r, topY); c.lineTo(bx+r, edgeY);
      c.arc(bx, edgeY, r, 0, Math.min(Math.PI/2, 0.72 + lam*0.14));
      c.stroke();
    }
    // Obstacle barrier (bottom half)
    const barG=c.createLinearGradient(bx-6,0,bx+6,0);
    if(p.light){barG.addColorStop(0,'#cbd5e1'); barG.addColorStop(0.5,'#475569'); barG.addColorStop(1,'#cbd5e1');}
    else{barG.addColorStop(0,'#1e293b'); barG.addColorStop(0.5,'#64748b'); barG.addColorStop(1,'#1e293b');}
    c.fillStyle=barG; c.beginPath(); c.roundRect(bx-6,edgeY,12,botY-edgeY,[6,6,2,2]); c.fill();
    c.fillStyle=p.label; c.font=`600 10px ${MONO}`; c.textAlign='left';
    c.fillText(APP.lang==='zh'?'几何阴影区（波前向内绕射）':'Geometric shadow (waves bend in)', bx+18, botY-16);
    c.restore();
    drawHRuler(c, 16, 16+Math.round((w-32)/pxPerCm)*pxPerCm, h-24, 0, Math.round((w-32)/pxPerCm), 5, 5, p, 'cm', false);
    return;
  }

  /* --- VIEW 1: SINGLE GAP RIPPLE TANK --- */
  const totalCm=Math.round((w-32)/pxPerCm);
  drawHRuler(c, 16, 16+totalCm*pxPerCm, h-24, 0, totalCm, 5, 5, p, 'cm', false);
  const res=drawTank(58, h-30, wGap, '', true);
  geom5={bx, cy:res.cy, gapPx:res.gapPx, pxPerCm};
  if(hv==='lam' && hl>0.03){
    const lx0=Math.max(18, bx-lamPx*1.6), lx1=lx0+lamPx;
    drawCaliper(c, lx0, 86, lx1, 86, `λ = ${lam.toFixed(1)} cm`, p.green, hl);
  }
  c.fillStyle=p.green; c.font=`600 10px ${MONO}`; c.textAlign='left';
  c.fillText(`λ = ${lam.toFixed(1)} cm (${T('m5CvLam')})`,16,74);
}

/* ---------- 6. 8.3 INTERFERENCE (OPTICAL BENCH / SUPERPOSITION AT P / TWO-SOURCE WAVEFRONTS) ---------- */

let drag5=false;
export function bindDrag5() {
canvases.m5.addEventListener('pointerdown',e=>{
  if(S.view5!=='gap')return;
  const r=canvases.m5.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
  if(Math.abs(x-geom5.bx)<34){
    drag5=true; canvases.m5.setPointerCapture(e.pointerId); applyDrag5(y);
  }
});
canvases.m5.addEventListener('pointermove',e=>{
  if(S.view5!=='gap'){canvases.m5.style.cursor='default'; return;}
  const r=canvases.m5.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
  if(drag5){applyDrag5(y); return;}
  canvases.m5.style.cursor=Math.abs(x-geom5.bx)<34?'ns-resize':'default';
});
function applyDrag5(y){
  let rawW=Math.max(1,Math.min(12, Math.abs(y-geom5.cy)*2/geom5.pxPerCm));
  rawW=Math.round(rawW*2)/2;
  if(Math.abs(rawW-S.l5)<=0.35){
    if(S.w5!==S.l5)SFX.detent();
    rawW=Math.round(S.l5*2)/2;
  }
  if(rawW!==S.w5){
    S.w5=rawW; $('s5w').value=String(rawW); paintSlider($('s5w'));
    SFX.tick(820); hooks.upd?.('m5');
    if(Math.abs(rawW-S.l5)<0.26)setDynPill('m5', T('m5Snap'), true, true);
    else setDynPill('m5', `w = ${rawW.toFixed(1)} cm · w/λ = ${(rawW/S.l5).toFixed(2)}`, true);
  }
}
['pointerup','pointercancel'].forEach(ev=>canvases.m5.addEventListener(ev,()=>{
  if(drag5){drag5=false; refreshDynDefault('m5');}
}));
}
