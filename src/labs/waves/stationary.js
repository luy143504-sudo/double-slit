import { $, MONO, TAU } from "../../core/dom.js";
import { SFX } from "../../core/audio.js";
import { APP, M, S, SP, V, canvases, hooks } from "../../core/state.js";
import { I18N, T } from "../../core/i18n.js";
import { pal } from "../../render/palette.js";
import { drawGrid, drawHRuler, drawCaliper, strokeGlow } from "../../render/instruments.js";
import { ensureCanvas } from "../../ui/stage-shell.js";
import { paintSlider } from "../../ui/sliders.js";
import { setDynPill, refreshDynDefault } from "../../ui/dyn-pill.js";

let geom4={pad:56, usableW:500, mid:215, A:84, topMid:140};
export function d4(){
  const v=ensureCanvas('m4'); if(!v)return;
  const {ctx:c,w,h}=v; c.clearRect(0,0,w,h);
  const p=pal('m4'), hl=V('hl'), hv=S.hlVar;
  drawGrid(c,w,h,p,40);

  const mode=S.m4Mode, nSmooth=V('n4'), nTarget=S.n4, Lsmooth=V('l4'), t=M.m4.t;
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
  if(drag4Mode==='X'||drag4Mode==='Y'){applyDrag4XY(x); return;}
  if(drag4Mode==='L'){applyDrag4L(x, r.width); return;}
  if(S.view4==='phase'){canvases.m4.style.cursor='ew-resize'; return;}
  const endX=geom4.pad+geom4.usableW;
  canvases.m4.style.cursor=Math.abs(x-endX)<22?'ew-resize':'pointer';
});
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
