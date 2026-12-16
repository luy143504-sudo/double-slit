import { MONO, TAU } from "../../core/dom.js";
import { APP, M, S, V } from "../../core/state.js";
import { T } from "../../core/i18n.js";
import { pal } from "../../render/palette.js";
import { drawGrid, drawHRuler, drawVRuler, drawCaliper, strokeGlow, fillGlowDot } from "../../render/instruments.js";
import { ensureCanvas } from "../../ui/stage-shell.js";
import { setDynPill } from "../../ui/dyn-pill.js";

let waves2=[], emitAcc2=0, srcX2=80, lastApp2=null;
export function d2(dt){
  const v=ensureCanvas('m2'); if(!v)return;
  const {ctx:c,w,h}=v; c.clearRect(0,0,w,h);
  const p=pal('m2'), hl=V('hl'), hv=S.hlVar;
  drawGrid(c,w,h,p,40);
  const obsX=S.m2Mode==='passby'?w*0.52:(S.m2Mode==='towards'?w-72:72);
  const fs=V('fs2'), vs=V('vs2'), vSnd=V('v2');
  const vVis=150, vsVis=vVis*(vs/vSnd), dir=S.m2Mode==='away'?-1:1;

  if(M.m2.run&&dt>0){
    srcX2+=dir*vsVis*dt;
    if(dir>0&&srcX2>w+24){srcX2=-24; waves2=[];}
    if(dir<0&&srcX2<-24){srcX2=w+24; waves2=[];}
    emitAcc2+=dt;
    while(emitAcc2>=0.22){emitAcc2-=0.22; waves2.push({x:srcX2,r:0});}
    waves2.forEach(wv=>{wv.r+=vVis*dt;});
    waves2=waves2.filter(wv=>wv.r<w*1.1);
  }

  const approaching=(dir>0&&srcX2<obsX)||(dir<0&&srcX2>obsX);
  if(APP.activeMod==='m2' && S.m2Mode==='passby' && approaching!==lastApp2 && M.m2.run){
    lastApp2=approaching;
    setDynPill('m2', approaching?T('m2App'):T('m2Rec'), true, true);
  }

  /* --- VIEW 2: FULL FREQUENCY ANALYSIS GRAPHS (fₒ–t STEP & NON-LINEAR fₒ–vₛ) --- */
  if(S.view2==='graph'){
    const fApp=fs*vSnd/(vSnd-vs), fRec=fs*vSnd/(vSnd+vs);
    // Fixed full-domain Y-axis (max fₒ = 1000 × 300 / (300−200) = 3000 Hz): zero rescaling jumps!
    const fMax=3000;
    const twoCol=w>560;
    const topY=twoCol?88:58, botY=twoCol?(h-36):(h-22);
    const yStep=twoCol?500:1000;
    const g1H=twoCol?(botY-topY):Math.round((botY-topY-28)*0.48);
    const g1={x:56, y:topY, w:twoCol?Math.round(w*0.44)-40:w-82, h:g1H};
    const g2=twoCol
      ? {x:g1.x+g1.w+66, y:topY, w:w-(g1.x+g1.w+90), h:botY-topY}
      : {x:56, y:topY+g1.h+28, w:w-82, h:botY-(topY+g1.h+28)};

    const mapF=(g,f)=>g.y+g.h-(Math.min(fMax,f)/fMax)*g.h;
    const lineCol=p.sec;

    // Graph A: fₒ vs Time (Step Graph)
    drawVRuler(c, g1.x, g1.y, g1.y+g1.h, 0, fMax, yStep, 2, p, true);
    c.strokeStyle=p.axis; c.beginPath(); c.moveTo(g1.x,g1.y+g1.h+0.5); c.lineTo(g1.x+g1.w,g1.y+g1.h+0.5); c.stroke();
    const yFs1=mapF(g1,fs), yApp1=mapF(g1,fApp), yRec1=mapF(g1,fRec), midG=g1.x+g1.w*0.5;
    c.strokeStyle=hv==='fs'?p.wave:p.axis; c.setLineDash([4,4]);
    c.beginPath(); c.moveTo(g1.x,yFs1); c.lineTo(g1.x+g1.w,yFs1); c.stroke(); c.setLineDash([]);
    c.fillStyle=p.label; c.font=`500 9.5px ${MONO}`; c.textAlign='right'; c.fillText(`fₛ=${Math.round(fs)} Hz`,g1.x+g1.w,yFs1-5);

    c.save();
    c.fillStyle=`rgba(${p.accRgb},.10)`;
    c.beginPath(); c.moveTo(g1.x,g1.y+g1.h);
    if(S.m2Mode==='passby'){c.lineTo(g1.x,yApp1); c.lineTo(midG-5,yApp1); c.lineTo(midG+5,yRec1); c.lineTo(g1.x+g1.w,yRec1);}
    else if(S.m2Mode==='towards'){c.lineTo(g1.x,yApp1); c.lineTo(g1.x+g1.w,yApp1);}
    else{c.lineTo(g1.x,yRec1); c.lineTo(g1.x+g1.w,yRec1);}
    c.lineTo(g1.x+g1.w,g1.y+g1.h); c.closePath(); c.fill();
    c.strokeStyle=lineCol; c.lineWidth=2.5; c.beginPath();
    if(S.m2Mode==='passby'){c.moveTo(g1.x,yApp1); c.lineTo(midG-5,yApp1); c.lineTo(midG+5,yRec1); c.lineTo(g1.x+g1.w,yRec1);}
    else if(S.m2Mode==='towards'){c.moveTo(g1.x,yApp1); c.lineTo(g1.x+g1.w,yApp1);}
    else{c.moveTo(g1.x,yRec1); c.lineTo(g1.x+g1.w,yRec1);}
    c.stroke(); c.restore();

    const curF=approaching?fApp:fRec;
    const dotX=S.m2Mode==='passby'?(g1.x+Math.max(0,Math.min(1,srcX2/w))*g1.w):(g1.x+g1.w*0.5);
    c.fillStyle=p.green; c.beginPath(); c.arc(dotX,mapF(g1,curF),5.5,0,TAU); c.fill();
    c.fillStyle=p.ink; c.font=`650 10.5px ${MONO}`; c.textAlign='left';
    c.fillText(T('m2CvGraph'),g1.x,g1.y-12);

    // Graph B: Non-linear fₒ vs vₛ
    drawVRuler(c, g2.x, g2.y, g2.y+g2.h, 0, fMax, yStep, 2, p, true);
    drawHRuler(c, g2.x, g2.x+g2.w, g2.y+g2.h, 0, 200, 50, 2, p, 'm/s', false);
    const yFs2=mapF(g2,fs);
    c.strokeStyle=p.axis; c.setLineDash([4,4]);
    c.beginPath(); c.moveTo(g2.x,yFs2); c.lineTo(g2.x+g2.w,yFs2); c.stroke(); c.setLineDash([]);

    // Approaching curve (non-linear steep rise in glowing Coral)
    c.beginPath();
    for(let s=0;s<=200;s+=4){
      const px=g2.x+(s/200)*g2.w, py=mapF(g2, fs*vSnd/(vSnd-s));
      s===0?c.moveTo(px,py):c.lineTo(px,py);
    }
    strokeGlow(c, 2.5, p.wave, 0.22, 2.5, p.waveGlow);
    // Receding curve (gentler non-linear drop in warm-white)
    c.strokeStyle=p.sec; c.lineWidth=2.1; c.setLineDash([6,4]); c.beginPath();
    for(let s=0;s<=200;s+=4){
      const px=g2.x+(s/200)*g2.w, py=mapF(g2, fs*vSnd/(vSnd+s));
      s===0?c.moveTo(px,py):c.lineTo(px,py);
    }
    c.stroke(); c.setLineDash([]);

    // Current vₛ markers
    const vx=g2.x+(vs/200)*g2.w;
    c.strokeStyle=p.axis; c.setLineDash([3,3]);
    c.beginPath(); c.moveTo(vx,g2.y); c.lineTo(vx,g2.y+g2.h); c.stroke(); c.setLineDash([]);
    c.fillStyle=p.wave; c.beginPath(); c.arc(vx,mapF(g2,fApp),5.5,0,TAU); c.fill();
    c.fillStyle=p.sec; c.beginPath(); c.arc(vx,mapF(g2,fRec),5,0,TAU); c.fill();

    c.fillStyle=p.ink; c.font=`650 10.5px ${MONO}`; c.textAlign='left';
    c.fillText(T('m2CvVs'),g2.x,g2.y-(twoCol?12:10));
    c.font=`500 9.5px ${MONO}`;
    if(twoCol){
      c.fillStyle=p.wave; c.fillText(APP.lang==='zh'?'— 靠近 (v − vₛ)':'— Towards (v−vₛ)', g2.x+10, g2.y+16);
      c.fillStyle=p.sec; c.fillText(APP.lang==='zh'?'-- 远离 (v + vₛ)':'-- Away (v+vₛ)', g2.x+10, g2.y+30);
    } else {
      c.textAlign='right';
      const twTxt=APP.lang==='zh'?'— 靠近':'— Towards', awTxt=APP.lang==='zh'?'-- 远离':'-- Away';
      c.fillStyle=p.sec; c.fillText(awTxt, g2.x+g2.w, g2.y-10);
      c.fillStyle=p.wave; c.fillText(twTxt, g2.x+g2.w-c.measureText(awTxt).width-10, g2.y-10);
    }
    return;
  }

  /* --- VIEW 1: FULL SPACIOUS WAVEFRONTS CHAMBER --- */
  const cy=h/2+14;
  c.save(); c.beginPath(); c.rect(0,50,w,h-56); c.clip();
  c.strokeStyle=p.axis; c.lineWidth=1;
  c.beginPath(); c.moveTo(20,cy+0.5); c.lineTo(w-20,cy+0.5); c.stroke();

  if(!p.light)c.globalCompositeOperation='lighter';
  waves2.forEach(wv=>{
    const alpha=Math.max(0,(p.light?0.62:0.82)*(1-wv.r/(w*0.85)));
    c.strokeStyle=`rgba(${p.accRgb},${alpha.toFixed(3)})`;
    c.lineWidth=(hv==='v'?2.4:1.85);
    c.beginPath(); c.arc(wv.x,cy,wv.r,0,TAU); c.stroke();
  });
  c.globalCompositeOperation='source-over';

  const trailG=c.createLinearGradient(srcX2-dir*62,cy,srcX2,cy);
  trailG.addColorStop(0,'rgba(225,29,72,0)'); trailG.addColorStop(1,'rgba(225,29,72,.52)');
  c.strokeStyle=trailG; c.lineWidth=4.2; c.beginPath(); c.moveTo(srcX2-dir*62,cy); c.lineTo(srcX2,cy); c.stroke();

  // Machined Acoustic Emitter Pod (Moving Source)
  c.save();
  c.translate(srcX2, cy);
  c.fillStyle='#1e293b'; c.strokeStyle=p.rose; c.lineWidth=1.8;
  c.beginPath(); c.arc(0,0,11.5,0,TAU); c.fill(); c.stroke();
  // Directional velocity chevron nose
  c.fillStyle=p.rose;
  c.beginPath(); c.moveTo(dir*15,0); c.lineTo(dir*9,-4.5); c.lineTo(dir*9,4.5); c.closePath(); c.fill();
  c.restore();
  fillGlowDot(c, srcX2, cy, 5.2, p.rose, 0.28, p.rose, 2.0);
  c.fillStyle='#fff'; c.beginPath(); c.arc(srcX2,cy,2.4,0,TAU); c.fill();
  c.fillStyle=p.ink; c.font=`650 10.5px ${MONO}`; c.textAlign='center';
  c.fillText(dir>0?T('m2CvSrcR'):T('m2CvSrcL'),srcX2,cy-18);

  // Compressed front λ vs stretched back λ brackets
  const lam0Vis=vVis*0.22, lamF=lam0Vis*(1-vs/vSnd), lamB=lam0Vis*(1+vs/vSnd);
  if(srcX2>80 && srcX2<w-80){
    drawCaliper(c, srcX2, cy+52, srcX2+dir*lamF, cy+52, APP.lang==='zh'?'前方 λ':'λ_front', p.rose, 0.85);
    drawCaliper(c, srcX2-dir*lamB, cy-52, srcX2, cy-52, APP.lang==='zh'?'后方 λ':'λ_back', p.wave, 0.85);
  }
  if(hv==='vs' && hl>0.03){
    drawCaliper(c, srcX2, cy+26, srcX2+dir*Math.max(32, vsVis*0.9), cy+26, `vₛ = ${Math.round(vs)} m/s`, p.rose, hl);
  }

  // Precision Lab Acoustic Microphone Probe (Stationary Observer)
  c.strokeStyle='rgba(52,211,153,.35)'; c.lineWidth=1.4;
  c.beginPath(); c.arc(obsX,cy,13.5,0,TAU); c.stroke();
  c.fillStyle='#10241c'; c.strokeStyle=p.green; c.lineWidth=1.8;
  c.beginPath(); c.arc(obsX,cy,9,0,TAU); c.fill(); c.stroke();
  fillGlowDot(c, obsX, cy, 4.5, p.green, 0.26, p.green, 1.8);
  c.fillStyle='#fff'; c.beginPath(); c.arc(obsX,cy,2.2,0,TAU); c.fill();
  c.fillStyle=p.green; c.fillText(T('m2CvObs'),obsX,cy+26);
  c.restore();
}

/* ---------- 3. 7.4-7.5 3D POLARISATION BENCH & MALUS DUAL CURVES ---------- */

export function resetDopplerState(mode) {
  waves2 = [];
  emitAcc2 = 0;
  srcX2 = (mode || S.m2Mode) === "away" ? 500 : 80;
  lastApp2 = null;
}
