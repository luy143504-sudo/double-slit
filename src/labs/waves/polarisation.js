import { $, MONO, TAU } from "../../core/dom.js";
import { SFX } from "../../core/audio.js";
import { APP, M, S, V, canvases, hooks } from "../../core/state.js";
import { T } from "../../core/i18n.js";
import { syncPhysicsAccent } from "../../core/theme.js";
import { pal } from "../../render/palette.js";
import { drawGrid, drawHRuler, drawVRuler, strokeGlow, fillGlowDot } from "../../render/instruments.js";
import { ensureCanvas } from "../../ui/stage-shell.js";
import { attachLiquidDrop } from "../../ui/liquid-optics.js";
import { paintSlider } from "../../ui/sliders.js";
import { refreshDynDefault } from "../../ui/dyn-pill.js";
import { EM_BANDS } from "./config.js";

export function buildEMBar(){
  const bar=$('emBar'); if(!bar)return;
  if(bar.children.length!==EM_BANDS.length){
    bar.innerHTML='';
    EM_BANDS.forEach((b,idx)=>{
      const div=document.createElement('div');
      div.className='em-band'+(idx===S.emIdx?' active':'');
      div.style.setProperty('--band-col',b.col);
      div.innerHTML=`<div class="name">${APP.lang==='zh'?b.zh:b.en}</div><div class="wl">${b.wl}</div><span class="em-accent" aria-hidden="true"></span>`;
      div.onclick=()=>{
        S.emIdx=idx; S.emCustom=true; SFX.tick(740+idx*70); buildEMBar(); syncPhysicsAccent();
      };
      attachLiquidDrop(div,{pull:2.2, tilt:2.2, hoverScale:1.05, squashX:1.085, squashY:0.86, rim:true, k:420, d:9.8, kick:1.1});
      bar.appendChild(div);
    });
  } else {
    Array.from(bar.children).forEach((div,idx)=>{
      div.classList.toggle('active', idx===S.emIdx);
      const nmEl=div.querySelector('.name');
      if(nmEl)nmEl.textContent=APP.lang==='zh'?EM_BANDS[idx].zh:EM_BANDS[idx].en;
    });
  }
  const cur=EM_BANDS[S.emIdx];
  const nm=APP.lang==='zh'?`${cur.zh} (${cur.en})`:cur.en;
  const use=APP.lang==='zh'?cur.useZh:cur.useEn;
  $('emInfo').innerHTML=`<span><b>${nm}</b> · ${T('emPrefix')}: <b>${cur.wl}</b></span><span>${T('emAll')} · ${use}</span>`;
}

let geom3={ gx:64, gw:500, a1X:320, a1Y:215, a1R:56, a2X:420, a2Y:215, a2R:56, hasScope:false, scX:0, scY:0, scR:70, scK1X:0, scK1Y:0, scK2X:0, scK2Y:0 };
let drag3Mode=null;

function drawRightAngleMark(c, vx, vy, ax, ay, bx, by, size=7){
  const la=Math.hypot(ax,ay), lb=Math.hypot(bx,by);
  if(la<1||lb<1)return;
  const uaX=ax/la, uaY=ay/la, ubX=bx/lb, ubY=by/lb;
  c.beginPath();
  c.moveTo(vx+uaX*size, vy+uaY*size);
  c.lineTo(vx+(uaX+ubX)*size, vy+(uaY+ubY)*size);
  c.lineTo(vx+ubX*size, vy+ubY*size);
  c.stroke();
}

function drawVectorScope(c, cx, cy, R, th, thDeg, th2, th2Deg, t, mix3, p, hv, activeDrag, isFull){
  c.save();
  const isHot=hv==='theta'||activeDrag==='scope'||activeDrag==='theta';
  const isHot2=hv==='theta2'||activeDrag==='scope2'||activeDrag==='theta2';

  // Dial glass face + concentric amplitude rings
  const faceG=c.createRadialGradient(cx-R*0.2, cy-R*0.25, R*0.1, cx, cy, R);
  faceG.addColorStop(0,'rgba(255,255,255,0.06)');
  faceG.addColorStop(0.65,'rgba(15,23,42,0.42)');
  faceG.addColorStop(1,'rgba(8,12,24,0.65)');
  c.fillStyle=faceG;
  c.beginPath(); c.arc(cx,cy,R,0,TAU); c.fill();

  c.strokeStyle='rgba(203,213,225,0.12)'; c.lineWidth=1;
  c.beginPath(); c.arc(cx,cy,R*0.5,0,TAU); c.stroke();
  c.beginPath(); c.arc(cx,cy,R*0.80,0,TAU); c.stroke();

  // Vernier degree ticks (0° top, 90° right, 180° bottom)
  c.strokeStyle=isHot?'rgba(251,191,36,0.48)':'rgba(203,213,225,0.22)';
  c.lineWidth=1;
  c.beginPath();
  for(let deg=0; deg<360; deg+=15){
    const rad=deg*Math.PI/180, s=Math.sin(rad), cs=-Math.cos(rad);
    const rIn=(deg%45===0)?R+1:R+3, rOut=(deg%45===0)?R+8:R+5.5;
    c.moveTo(cx+s*rIn, cy+cs*rIn);
    c.lineTo(cx+s*rOut, cy+cs*rOut);
  }
  c.stroke();

  c.fillStyle='rgba(148,163,184,0.70)'; c.font=`500 9.5px ${MONO}`; c.textAlign='center';
  c.fillText('0°', cx, cy-R-11);
  c.textAlign='left';
  c.fillText('90°', cx+R+11, cy+3);

  // Outer metallic bezel
  c.strokeStyle=isHot?'rgba(251,191,36,0.75)':'rgba(203,213,225,0.26)';
  c.lineWidth=isHot?2.2:1.5;
  c.beginPath(); c.arc(cx,cy,R,0,TAU); c.stroke();

  // Angle sector arc from 0° to θ
  const ux=Math.sin(th), uy=-Math.cos(th);
  if(thDeg>1){
    const aStart=-Math.PI/2, aEnd=-Math.PI/2+th;
    c.fillStyle=isHot?'rgba(251,191,36,0.16)':'rgba(251,191,36,0.08)';
    c.beginPath(); c.moveTo(cx,cy); c.arc(cx,cy,R*0.36,aStart,aEnd,false); c.closePath(); c.fill();
    c.strokeStyle='rgba(251,191,36,0.72)'; c.lineWidth=1.5;
    c.beginPath(); c.arc(cx,cy,R*0.36,aStart,aEnd,false); c.stroke();
  }

  // Pass-axis dual hairline rail for Analyser θ
  const px=-uy, py=ux;
  c.strokeStyle='rgba(251,191,36,0.24)'; c.lineWidth=1;
  [-4.5, 4.5].forEach(off=>{
    c.beginPath();
    c.moveTo(cx+px*off-ux*(R*0.92), cy+py*off-uy*(R*0.92));
    c.lineTo(cx+px*off+ux*(R*0.92), cy+py*off+uy*(R*0.92));
    c.stroke();
  });
  c.beginPath();
  c.moveTo(cx-ux*(R*0.92), cy-uy*(R*0.92));
  c.lineTo(cx+ux*(R*0.92), cy+uy*(R*0.92));
  strokeGlow(c, isHot?2.3:1.8, 'rgba(251,191,36,0.88)', isHot?0.24:0.14, 2.2);

  // Optional 3rd filter pass-axis rail at angle θ₂
  const ux2=Math.sin(th2), uy2=-Math.cos(th2);
  if(mix3>0.02){
    c.strokeStyle=`rgba(251,113,133,${((isHot2?0.78:0.46)*mix3).toFixed(3)})`;
    c.lineWidth=isHot2?1.8:1.25; c.setLineDash([4,4]);
    c.beginPath();
    c.moveTo(cx-ux2*R*0.92, cy-uy2*R*0.92);
    c.lineTo(cx+ux2*R*0.92, cy+uy2*R*0.92);
    c.stroke();
    c.setLineDash([]);
  }

  // Static amplitude envelope decomposition (readable even when paused)
  const A=R*0.78, cos1=Math.cos(th), sin1=Math.sin(th);
  const tipX=cx, tipY=cy-A;
  const projX=cx+ux*(A*cos1), projY=cy+uy*(A*cos1);

  // Incident A₀ envelope (cyan vertical dashed)
  c.strokeStyle='rgba(56,189,248,0.58)'; c.lineWidth=1.8; c.setLineDash([4,3]);
  c.beginPath(); c.moveTo(cx,cy); c.lineTo(tipX,tipY); c.stroke();
  c.setLineDash([]);

  // Blocked perpendicular component A⊥ (coral dashed) + 90° square
  if(Math.abs(sin1)>0.06 && Math.abs(cos1)>0.06){
    c.strokeStyle='rgba(251,113,133,0.72)'; c.lineWidth=1.5; c.setLineDash([3,3]);
    c.beginPath(); c.moveTo(tipX,tipY); c.lineTo(projX,projY); c.stroke();
    c.setLineDash([]);
    c.strokeStyle='rgba(251,113,133,0.65)'; c.lineWidth=1.2;
    drawRightAngleMark(c, projX, projY, cx-projX, cy-projY, tipX-projX, tipY-projY, 6);
  } else if(Math.abs(cos1)<=0.06){
    c.strokeStyle='rgba(251,113,133,0.72)'; c.lineWidth=1.5; c.setLineDash([3,3]);
    c.beginPath(); c.moveTo(tipX,tipY); c.lineTo(cx,cy); c.stroke();
    c.setLineDash([]);
  }

  // Transmitted parallel component A∥ = A₀ cos θ (solid amber)
  if(Math.abs(cos1)>0.04){
    c.beginPath(); c.moveTo(cx,cy); c.lineTo(projX,projY);
    strokeGlow(c, 2.6, '#fbbf24', 0.22, 2.2);
  }

  // 3-filter cascade onto θ₂ axis -> emerald A₂ = A₀ cos θ₁ cos(θ₂ - θ₁)
  const diffCos=Math.cos(th2-th);
  if(mix3>0.02 && Math.abs(cos1*diffCos)>0.04){
    const a2Proj=A*cos1*diffCos;
    const p2X=cx+ux2*a2Proj, p2Y=cy+uy2*a2Proj;
    c.strokeStyle=`rgba(251,113,133,${(0.58*mix3).toFixed(3)})`;
    c.lineWidth=1.3; c.setLineDash([3,3]);
    c.beginPath(); c.moveTo(projX,projY); c.lineTo(p2X,p2Y); c.stroke();
    c.setLineDash([]);
    if(Math.abs(Math.sin(th2-th))>0.08){
      c.strokeStyle=`rgba(52,211,153,${(0.60*mix3).toFixed(3)})`; c.lineWidth=1.1;
      drawRightAngleMark(c, p2X, p2Y, cx-p2X, cy-p2Y, projX-p2X, projY-p2Y, 5.5);
    }
    c.beginPath(); c.moveTo(cx,cy); c.lineTo(p2X,p2Y);
    strokeGlow(c, 2.5, `rgba(52,211,153,${mix3.toFixed(3)})`, 0.20*mix3, 2.2);
  }

  // Live oscillating harmonic beads
  const osc=Math.sin(TAU*(-t*1.15));
  const liveInY=cy-osc*A;
  const liveParX=cx+ux*(osc*A*cos1), liveParY=cy+uy*(osc*A*cos1);
  c.strokeStyle='rgba(251,113,133,0.34)'; c.lineWidth=1; c.setLineDash([2,3]);
  c.beginPath(); c.moveTo(cx,liveInY); c.lineTo(liveParX,liveParY); c.stroke();
  c.setLineDash([]);
  fillGlowDot(c, cx, liveInY, 4.2, '#38bdf8', 0.25, '#e0f2fe', 1.8);
  fillGlowDot(c, liveParX, liveParY, 4.5, '#fbbf24', 0.26, '#fef3c7', 1.8);
  if(mix3>0.02){
    const live2=osc*A*cos1*diffCos;
    const liveOutX=cx+ux2*live2, liveOutY=cy+uy2*live2;
    c.strokeStyle=`rgba(52,211,153,${(0.32*mix3).toFixed(3)})`; c.lineWidth=1; c.setLineDash([2,3]);
    c.beginPath(); c.moveTo(liveParX,liveParY); c.lineTo(liveOutX,liveOutY); c.stroke();
    c.setLineDash([]);
    fillGlowDot(c, liveOutX, liveOutY, 4.4, '#34d399', 0.24*mix3, '#d1fae5', 1.8);
  }

  // Perimeter knurled drag knob on θ₁ axis
  const knobX=cx+ux*(R+2), knobY=cy+uy*(R+2);
  geom3.scK1X=knobX; geom3.scK1Y=knobY;
  fillGlowDot(c, knobX, knobY, 5.5, '#fff', 0.25, '#fbbf24', 2.0);
  c.strokeStyle='#fbbf24'; c.lineWidth=1.8; c.beginPath(); c.arc(knobX,knobY,5.5,0,TAU); c.stroke();

  // Perimeter rose drag knob on θ₂ axis (3-filter mode)
  if(mix3>0.02){
    const k2X=cx+ux2*(R+2), k2Y=cy+uy2*(R+2);
    geom3.scK2X=k2X; geom3.scK2Y=k2Y;
    c.save(); c.globalAlpha=mix3;
    fillGlowDot(c, k2X, k2Y, 5.0, '#fff', 0.22, '#fb7185', 2.0);
    c.strokeStyle='#fb7185'; c.lineWidth=1.8; c.beginPath(); c.arc(k2X,k2Y,5.0,0,TAU); c.stroke();
    c.restore();
  }

  // Angle badge near bottom-left of dial
  c.font=`600 10.5px ${MONO}`; c.textAlign='left';
  if(mix3>0.5){
    c.fillStyle='#fbbf24'; c.fillText(`θ₁=${Math.round(thDeg)}°`, cx-R-6, cy+R+14);
    c.textAlign='right';
    c.fillStyle='#fb7185'; c.fillText(`θ₂=${Math.round(th2Deg)}°`, cx+R+6, cy+R+14);
  } else {
    c.fillStyle='#fbbf24'; c.fillText(`θ = ${Math.round(thDeg)}°`, cx-R-6, cy+R+14);
  }

  // Below-dial dual comparison bars: A/A₀ vs I/I₀
  const aRel=mix3<0.02?Math.abs(cos1):Math.abs(cos1*diffCos);
  const iRel=aRel*aRel;
  const barW=Math.min(Math.round(R*2.05), isFull?220:154);
  const barX=cx-barW*0.5, barY1=cy+R+26, barY2=cy+R+44;
  const drawBar=(yPos, lbl, val, colHex)=>{
    c.font=`600 9.5px ${MONO}`; c.textAlign='left';
    c.fillStyle='rgba(203,213,225,0.72)'; c.fillText(lbl, barX, yPos);
    c.textAlign='right'; c.fillStyle=colHex; c.fillText(val.toFixed(2), barX+barW, yPos);
    const trY=yPos+4, trH=4.5;
    c.fillStyle='rgba(148,163,184,0.16)';
    c.beginPath(); c.roundRect(barX, trY, barW, trH, 2.5); c.fill();
    if(val>0.005){
      c.fillStyle=colHex;
      c.beginPath(); c.roundRect(barX, trY, Math.max(4, barW*val), trH, 2.5); c.fill();
    }
  };
  drawBar(barY1, 'A / A₀', aRel, '#38bdf8');
  drawBar(barY2, 'I / I₀', iRel, mix3>0.5?'#34d399':'#fbbf24');

  c.restore();
}

export function d3(){
  const v=ensureCanvas('m3'); if(!v)return;
  const {ctx:c,w,h}=v; c.clearRect(0,0,w,h);
  const p=pal('m3'), hl=V('hl'), hv=S.hlVar;
  drawGrid(c,w,h,p,40);

  const t=M.m3.t, thDeg=V('a3'), th=thDeg*Math.PI/180;
  const th2Deg=V('a32'), th2=th2Deg*Math.PI/180;
  const mix3=Math.max(0,Math.min(1,V('m3Three')));

  /* --- VIEW 3: MALUS CURVES (INTENSITY I/I₀ vs AMPLITUDE A/A₀) --- */
  if(S.view3==='curve'){
    const gx=58, gy=68, gw=w-gx-28, gh=h-gy-34;
    geom3={ ...geom3, gx, gw, hasScope:false };
    drawVRuler(c, gx, gy, gy+gh, 0, 1, 0.25, 2, p, true);
    drawHRuler(c, gx, gx+gw, gy+gh, 0, 180, 45, 3, p, '°', false);

    c.strokeStyle='rgba(203,213,225,.09)'; c.setLineDash([3,4]);
    [45,90,135].forEach(deg=>{
      const x=gx+(deg/180)*gw;
      c.beginPath(); c.moveTo(x,gy); c.lineTo(x,gy+gh); c.stroke();
    });
    c.setLineDash([]);

    // Amplitude curve A/A₀
    c.save(); c.setLineDash([6,4]); c.beginPath();
    for(let deg=0;deg<=180;deg+=2){
      const rad=deg*Math.PI/180;
      const aTwo=Math.abs(Math.cos(rad)), aThree=Math.abs(Math.cos(rad)*Math.cos(th2-rad));
      const val=aTwo*(1-mix3)+aThree*mix3;
      const px=gx+(deg/180)*gw, py=gy+gh-val*gh;
      deg===0?c.moveTo(px,py):c.lineTo(px,py);
    }
    strokeGlow(c, 2.0, p.sec, 0.16, 2.2, 'rgba(242,230,208,.45)');
    c.setLineDash([]); c.restore();

    if(S.ghost.m3){
      const g3=S.ghost.m3, gMix=g3.m3Mode==='three'?1:0;
      const gTh2=(g3.a32??90)*Math.PI/180;
      c.save(); c.strokeStyle='rgba(242,230,208,.45)'; c.lineWidth=1.8; c.setLineDash([4,4]); c.beginPath();
      for(let deg=0;deg<=180;deg+=2){
        const rad=deg*Math.PI/180;
        const vTwo=Math.pow(Math.cos(rad),2), vThree=Math.pow(Math.cos(rad)*Math.cos(gTh2-rad),2);
        const val=vTwo*(1-gMix)+vThree*gMix;
        const px=gx+(deg/180)*gw, py=gy+gh-val*gh;
        deg===0?c.moveTo(px,py):c.lineTo(px,py);
      }
      c.stroke(); c.setLineDash([]);
      const gxP=gx+(g3.a3/180)*gw, gRad=g3.a3*Math.PI/180;
      const gVal=Math.pow(Math.cos(gRad),2)*(1-gMix)+Math.pow(Math.cos(gRad)*Math.cos(gTh2-gRad),2)*gMix;
      c.fillStyle='rgba(242,230,208,.75)'; c.beginPath(); c.arc(gxP, gy+gh-gVal*gh, 4, 0, TAU); c.fill();
      c.restore();
    }

    const ig=c.createLinearGradient(0,gy,0,gy+gh);
    ig.addColorStop(0,`rgba(${p.accRgb},.24)`); ig.addColorStop(1,`rgba(${p.accRgb},.01)`);
    c.fillStyle=ig; c.beginPath(); c.moveTo(gx,gy+gh);
    for(let deg=0;deg<=180;deg+=2){
      const rad=deg*Math.PI/180;
      const vTwo=Math.pow(Math.cos(rad),2), vThree=Math.pow(Math.cos(rad)*Math.cos(th2-rad),2);
      const val=vTwo*(1-mix3)+vThree*mix3;
      c.lineTo(gx+(deg/180)*gw, gy+gh-val*gh);
    }
    c.lineTo(gx+gw,gy+gh); c.closePath(); c.fill();

    c.beginPath();
    for(let deg=0;deg<=180;deg+=2){
      const rad=deg*Math.PI/180;
      const vTwo=Math.pow(Math.cos(rad),2), vThree=Math.pow(Math.cos(rad)*Math.cos(th2-rad),2);
      const val=vTwo*(1-mix3)+vThree*mix3;
      const px=gx+(deg/180)*gw, py=gy+gh-val*gh;
      deg===0?c.moveTo(px,py):c.lineTo(px,py);
    }
    strokeGlow(c, 2.6, p.wave, 0.22, 2.5, p.waveGlow);

    const cx=gx+(thDeg/180)*gw;
    const Icur=Math.pow(Math.cos(th),2)*(1-mix3)+Math.pow(Math.cos(th)*Math.cos(th2-th),2)*mix3;
    const Acur=Math.abs(Math.cos(th))*(1-mix3)+Math.abs(Math.cos(th)*Math.cos(th2-th))*mix3;
    c.strokeStyle='rgba(251,191,36,.65)'; c.lineWidth=1.4;
    c.beginPath(); c.moveTo(cx,gy); c.lineTo(cx,gy+gh); c.stroke();
    c.fillStyle=p.sec; c.beginPath(); c.arc(cx,gy+gh-Acur*gh,5.2,0,TAU); c.fill();
    c.fillStyle=p.wave; c.beginPath(); c.arc(cx,gy+gh-Icur*gh,6,0,TAU); c.fill();
    c.fillStyle='#fff'; c.beginPath(); c.arc(cx,gy+gh-Icur*gh,2.3,0,TAU); c.fill();

    c.font=`600 10.5px ${MONO}`; c.textAlign='right';
    c.fillStyle=p.wave; c.fillText(mix3>0.5?'— I/I₀ = cos²θ₁·cos²(θ₂−θ₁)':'— I/I₀ = cos²θ', gx+gw-6, gy+14);
    c.fillStyle=p.sec; c.fillText(mix3>0.5?'-- A/A₀ = |cosθ₁·cos(θ₂−θ₁)|':'-- A/A₀ = |cosθ|', gx+gw-6, gy+30);
    return;
  }

  /* --- VIEW 2: FULL-STAGE HEAD-ON VECTOR PROJECTION SCOPE --- */
  if(S.view3==='scope'){
    const isMobH=h<300;
    const scR=Math.round(isMobH ? Math.min(w*0.21, h*0.21, 52) : Math.min(w*0.24, h*0.28, 96));
    const scX=Math.round(w*0.50), scY=Math.round(h*(isMobH?0.41:0.47));
    geom3={ ...geom3, hasScope:true, scX, scY, scR };

    if(!isMobH){
      c.fillStyle='rgba(148,163,184,0.72)'; c.font=`600 10px ${MONO}`; c.textAlign='center';
      c.fillText(APP.lang==='zh'?'沿光束正视 · 矢量正交分解':'HEAD-ON · VECTOR PROJECTION', scX, Math.max(54, scY-scR-24));
    }

    drawVectorScope(c, scX, scY, scR, th, thDeg, th2, th2Deg, t, mix3, p, hv, drag3Mode, true);

    // Left legend
    const lx=isMobH?12:20, ly=h-(isMobH?42:46);
    c.font=`500 ${isMobH?8.5:9.5}px ${MONO}`; c.textAlign='left';
    c.fillStyle='rgba(56,189,248,0.88)'; c.fillText('-- A₀ (0°)', lx, ly);
    c.fillStyle='rgba(251,191,36,0.92)'; c.fillText(mix3>0.5?'— A₁ = A₀ cos θ₁':'— A∥ = A₀ cos θ', lx, ly+(isMobH?13:15));
    c.fillStyle='rgba(251,113,133,0.85)'; c.fillText(APP.lang==='zh'?'-- A⊥ 被吸收':'-- A⊥ blocked', lx, ly+(isMobH?26:30));

    // Right brightness aperture preview
    const cos1=Math.cos(th), iOut=mix3<0.02?cos1*cos1:Math.pow(cos1*Math.cos(th2-th),2);
    const apX=w-34, apY=h-32, apR=15;
    c.fillStyle='rgba(10,14,24,0.85)';
    c.beginPath(); c.arc(apX,apY,apR,0,TAU); c.fill();
    if(iOut>0.01){
      const spCol=mix3>0.5?'52,211,153':'251,191,36';
      const sg=c.createRadialGradient(apX,apY,1,apX,apY,apR);
      sg.addColorStop(0,`rgba(255,255,255,${(0.9*iOut).toFixed(3)})`);
      sg.addColorStop(0.55,`rgba(${spCol},${(0.75*iOut).toFixed(3)})`);
      sg.addColorStop(1,`rgba(${spCol},0)`);
      c.fillStyle=sg; c.beginPath(); c.arc(apX,apY,apR,0,TAU); c.fill();
    }
    c.strokeStyle='rgba(203,213,225,0.35)'; c.lineWidth=1.4;
    c.beginPath(); c.arc(apX,apY,apR,0,TAU); c.stroke();
    c.fillStyle='rgba(148,163,184,0.68)'; c.font=`600 9px ${MONO}`; c.textAlign='right';
    c.fillText(`${Math.round(iOut*100)}%`, apX-apR-7, apY+3);
    return;
  }

  /* --- VIEW 1: FIXED GOLDEN 2.5D OPTICAL RAIL + LIVE VECTOR SCOPE --- */
  const hasScope=w>=560;
  const benchW=hasScope?Math.round(w*0.65):w;
  const R=Math.round(hasScope?Math.min(58, Math.max(38, h*0.14)):Math.min(50, Math.max(30, h*0.165)));
  const axisY=Math.round(h*(hasScope?0.50:0.49));
  const railX0=hasScope?32:24;
  const railX1=benchW-(hasScope?36:28);
  const railLen=Math.max(180, railX1-railX0);
  const railTopY=axisY+R+(hasScope?18:13);

  const proj=(z,x,y)=>({
    X: railX0 + z*railLen + x*0.44,
    Y: axisY - y*0.94 + x*0.25
  });

  // Right-side Vector Scope panel on desktop/tablet
  if(hasScope){
    const scW=w-benchW;
    c.strokeStyle='rgba(203,213,225,0.12)'; c.lineWidth=1;
    c.beginPath(); c.moveTo(benchW, 48); c.lineTo(benchW, h-16); c.stroke();

    const scR=Math.round(Math.min(scW*0.30, h*0.20, 68));
    const scX=benchW+Math.round(scW*0.50);
    const scY=Math.round(h*0.46);
    geom3={ ...geom3, hasScope:true, scX, scY, scR };

    c.fillStyle='rgba(148,163,184,0.72)'; c.font=`600 9.5px ${MONO}`; c.textAlign='center';
    c.fillText(APP.lang==='zh'?'沿光束正视 · 矢量投影':'HEAD-ON · ALONG BEAM', scX, Math.max(60, scY-scR-24));
    drawVectorScope(c, scX, scY, scR, th, thDeg, th2, th2Deg, t, mix3, p, hv, drag3Mode, false);
  } else {
    geom3={ ...geom3, hasScope:false };
  }

  // Precision Brushed-Aluminum Optical Rail
  const railG=c.createLinearGradient(0, railTopY, 0, railTopY+11);
  railG.addColorStop(0,'#334155');
  railG.addColorStop(0.5,'#1e293b');
  railG.addColorStop(1,'#0f172a');
  c.fillStyle=railG;
  c.beginPath(); c.roundRect(railX0-12, railTopY, railLen+24, 11, 3); c.fill();
  c.strokeStyle='rgba(255,255,255,0.18)'; c.lineWidth=1;
  c.beginPath(); c.moveTo(railX0-10, railTopY+0.5); c.lineTo(railX1+10, railTopY+0.5); c.stroke();
  c.strokeStyle='rgba(203,213,225,0.22)'; c.lineWidth=1;
  c.beginPath();
  for(let rx=railX0; rx<=railX1; rx+=14){
    c.moveTo(rx, railTopY+1); c.lineTo(rx, railTopY+4.5);
  }
  c.stroke();

  // Optical axis centerline
  const axStart=proj(0.03,0,0), axEnd=proj(0.96,0,0);
  c.strokeStyle='rgba(203,213,225,0.14)'; c.lineWidth=1; c.setLineDash([4,5]);
  c.beginPath(); c.moveTo(axStart.X,axStart.Y); c.lineTo(axEnd.X,axEnd.Y); c.stroke();
  c.setLineDash([]);

  const zSrc=0.04, zP1=0.30, zA1=0.61-mix3*0.06, zA2=0.79, zDet=0.95;
  const A0=Math.round(R*0.72);
  const cos1=Math.cos(th), I1=cos1*cos1;
  const amp2=cos1*Math.cos(th2-th), I2=amp2*amp2;
  const iOut=mix3<0.02?I1:I2;

  // 1. Light Source Barrel (z = zSrc)
  {
    const sPt=proj(zSrc,0,0);
    c.fillStyle='#1e293b';
    c.fillRect(sPt.X-3, sPt.Y+10, 6, Math.max(4, railTopY-(sPt.Y+10)));
    const lampG=c.createLinearGradient(sPt.X-18, sPt.Y-11, sPt.X-18, sPt.Y+11);
    lampG.addColorStop(0,'#475569'); lampG.addColorStop(0.5,'#1e293b'); lampG.addColorStop(1,'#0f172a');
    c.fillStyle=lampG;
    c.beginPath(); c.roundRect(sPt.X-22, sPt.Y-11, 24, 22, 4); c.fill();
    c.strokeStyle='rgba(255,255,255,0.22)'; c.lineWidth=1; c.stroke();
    fillGlowDot(c, sPt.X+2, sPt.Y, 4.2, '#e0f2fe', 0.28, '#38bdf8', 2.0);
  }

  // 2. Unpolarised Beam: Clean Beam Sheath + 3 Travelling CT-Slice Oscillators
  {
    const bA=proj(zSrc+0.02,0,0), bB=proj(zP1,0,0);
    const beamG=c.createLinearGradient(0, axisY-A0*0.8, 0, axisY+A0*0.8);
    beamG.addColorStop(0,'rgba(167,139,250,0)');
    beamG.addColorStop(0.5,'rgba(167,139,250,0.12)');
    beamG.addColorStop(1,'rgba(167,139,250,0)');
    c.fillStyle=beamG;
    c.fillRect(bA.X, axisY-A0*0.75, bB.X-bA.X, A0*1.5);

    const sliceR=Math.round(R*0.64);
    for(let k=0;k<3;k++){
      const prog=(t*0.36 + k/3)%1;
      const zs=zSrc+0.05 + prog*(zP1-zSrc-0.09);
      const fade=Math.sin(prog*Math.PI);
      c.save(); c.globalAlpha=0.35+0.60*fade;
      c.strokeStyle='rgba(196,181,253,0.34)'; c.lineWidth=1.1;
      c.beginPath();
      for(let i=0;i<=28;i++){
        const a=(i/28)*TAU, pt=proj(zs, sliceR*Math.sin(a), sliceR*Math.cos(a));
        i===0?c.moveTo(pt.X,pt.Y):c.lineTo(pt.X,pt.Y);
      }
      c.stroke();
      for(let d=0;d<6;d++){
        const ang=(d*Math.PI)/6;
        const pulse=0.52+0.48*Math.abs(Math.sin(TAU*(zs*3.5 - t*1.35) + d*0.52));
        const len=sliceR*0.92*pulse;
        const dx=Math.sin(ang), dy=Math.cos(ang);
        const p1=proj(zs,-dx*len,-dy*len), p2=proj(zs,dx*len,dy*len);
        c.strokeStyle=d===0?'rgba(56,189,248,0.92)':'rgba(192,132,252,0.78)';
        c.lineWidth=d===0?1.9:1.35;
        c.beginPath(); c.moveTo(p1.X,p1.Y); c.lineTo(p2.X,p2.Y); c.stroke();
      }
      c.restore();
    }
    c.fillStyle='rgba(196,181,253,0.76)'; c.font=`600 9.5px ${MONO}`; c.textAlign='center';
    c.fillText(APP.lang==='zh'?'自然光 (多方向)':'Unpolarised', (bA.X+bB.X)*0.5, axisY-R-6);
  }

  // Filter Split-Layer Occlusion Helpers
  const drawFilterBack=(zPos, ang, rimCol, alpha, showScale, highlight)=>{
    if(alpha<0.02)return;
    c.save(); c.globalAlpha=alpha;
    const postTop=proj(zPos,0,-R);
    c.fillStyle='#1e293b';
    c.fillRect(postTop.X-2.5, postTop.Y, 5, Math.max(4, railTopY-postTop.Y));

    // Glass ellipse fill
    c.beginPath();
    for(let i=0;i<=40;i++){
      const a=(i/40)*TAU, pt=proj(zPos, R*Math.sin(a), R*Math.cos(a));
      i===0?c.moveTo(pt.X,pt.Y):c.lineTo(pt.X,pt.Y);
    }
    c.closePath();
    const gTop=proj(zPos,-R*0.5,R*0.8), gBot=proj(zPos,R*0.5,-R*0.8);
    const gg=c.createLinearGradient(gTop.X,gTop.Y,gBot.X,gBot.Y);
    gg.addColorStop(0,'rgba(255,255,255,0.16)');
    gg.addColorStop(0.5,'rgba(15,23,42,0.38)');
    gg.addColorStop(1,'rgba(255,255,255,0.08)');
    c.fillStyle=gg; c.fill();
    c.fillStyle=rimCol.replace('1)', highlight?'0.14)':'0.06)'); c.fill();

    // 5 sparse fine slit wires
    const dx=Math.sin(ang), dy=Math.cos(ang), px=Math.cos(ang), py=-Math.sin(ang);
    c.strokeStyle=rimCol.replace('1)','0.24)'); c.lineWidth=1;
    const step=Math.round(R*0.34);
    for(let off=-step*2; off<=step*2; off+=step){
      const ch=Math.sqrt(Math.max(0,R*R-off*off));
      const a=proj(zPos, px*off-dx*ch, py*off-dy*ch), b=proj(zPos, px*off+dx*ch, py*off+dy*ch);
      c.beginPath(); c.moveTo(a.X,a.Y); c.lineTo(b.X,b.Y); c.stroke();
    }
    const axA=proj(zPos,-dx*(R-5),-dy*(R-5)), axB=proj(zPos,dx*(R-5),dy*(R-5));
    c.beginPath(); c.moveTo(axA.X,axA.Y); c.lineTo(axB.X,axB.Y);
    strokeGlow(c, highlight?2.4:1.9, rimCol, 0.16, 2.2);

    // Back rim arc (x <= 0 => α in [π, 2π])
    c.beginPath();
    for(let i=20;i<=40;i++){
      const a=(i/40)*TAU, pt=proj(zPos, R*Math.sin(a), R*Math.cos(a));
      i===20?c.moveTo(pt.X,pt.Y):c.lineTo(pt.X,pt.Y);
    }
    c.strokeStyle=rimCol; c.lineWidth=highlight?2.6:2.0; c.stroke();
    c.restore();
  };

  const drawFilterFront=(zPos, ang, rimCol, label, alpha, showScale, highlight, recordGeom)=>{
    if(alpha<0.02)return;
    c.save(); c.globalAlpha=alpha;
    if(showScale){
      c.strokeStyle=highlight?'rgba(251,191,36,0.52)':'rgba(203,213,225,0.22)'; c.lineWidth=1;
      c.beginPath();
      for(let deg=0;deg<360;deg+=30){
        const rad=deg*Math.PI/180, rIn=R+2, rOut=(deg%90===0)?R+8:R+5;
        const a=proj(zPos, rIn*Math.sin(rad), rIn*Math.cos(rad));
        const b=proj(zPos, rOut*Math.sin(rad), rOut*Math.cos(rad));
        c.moveTo(a.X,a.Y); c.lineTo(b.X,b.Y);
      }
      c.stroke();
    }
    // Front rim arc (x >= 0 => α in [0, π])
    c.beginPath();
    for(let i=0;i<=20;i++){
      const a=(i/40)*TAU, pt=proj(zPos, R*Math.sin(a), R*Math.cos(a));
      i===0?c.moveTo(pt.X,pt.Y):c.lineTo(pt.X,pt.Y);
    }
    c.strokeStyle='rgba(255,255,255,0.34)'; c.lineWidth=3.2; c.stroke();
    c.strokeStyle=rimCol; c.lineWidth=highlight?2.8:2.1; c.stroke();

    if(showScale){
      const dx=Math.sin(ang), dy=Math.cos(ang);
      const knob=proj(zPos, dx*(R+2), dy*(R+2));
      fillGlowDot(c, knob.X, knob.Y, 5.0, '#fff', 0.24, rimCol, 2.0);
      c.strokeStyle=rimCol; c.lineWidth=1.8; c.beginPath(); c.arc(knob.X,knob.Y,5.0,0,TAU); c.stroke();
      if(recordGeom==='a1'){
        const o=proj(zPos,0,0);
        geom3.a1X=o.X; geom3.a1Y=o.Y; geom3.a1R=R;
      } else if(recordGeom==='a2'){
        const o=proj(zPos,0,0);
        geom3.a2X=o.X; geom3.a2Y=o.Y; geom3.a2R=R;
      }
    }
    const lblPt=proj(zPos,0,0);
    c.fillStyle=rimCol; c.font=`600 9.5px ${MONO}`; c.textAlign='center';
    c.fillText(label, lblPt.X, railTopY+24);
    c.restore();
  };

  const drawWaveSegment=(zA, zB, ang, ampPx, rgbStr, alphaScale)=>{
    const dx=Math.sin(ang), dy=Math.cos(ang), steps=68;
    if(Math.abs(ampPx)<1.5 || alphaScale<0.04){
      const p0=proj(zA,0,0), p1=proj(zB,0,0);
      c.strokeStyle=`rgba(${rgbStr},0.22)`; c.lineWidth=1.1; c.setLineDash([4,4]);
      c.beginPath(); c.moveTo(p0.X,p0.Y); c.lineTo(p1.X,p1.Y); c.stroke();
      c.setLineDash([]);
      return;
    }
    c.save();
    c.beginPath();
    const p0=proj(zA,0,0); c.moveTo(p0.X,p0.Y);
    for(let i=0;i<=steps;i++){
      const z=zA+(i/steps)*(zB-zA);
      const val=ampPx*Math.sin(TAU*(z*4.8-t*1.5));
      const pt=proj(z, dx*val, dy*val);
      c.lineTo(pt.X,pt.Y);
    }
    const p1=proj(zB,0,0); c.lineTo(p1.X,p1.Y); c.closePath();
    c.fillStyle=`rgba(${rgbStr},${(0.16*alphaScale).toFixed(3)})`; c.fill();

    // Sleek E-field arrows
    c.strokeStyle=`rgba(${rgbStr},${(0.42*alphaScale).toFixed(3)})`; c.lineWidth=1.1;
    for(let i=5;i<steps;i+=8){
      const z=zA+(i/steps)*(zB-zA);
      const val=ampPx*Math.sin(TAU*(z*4.8-t*1.5));
      if(Math.abs(val)<4)continue;
      const base=proj(z,0,0), tip=proj(z,dx*val,dy*val);
      c.beginPath(); c.moveTo(base.X,base.Y); c.lineTo(tip.X,tip.Y); c.stroke();
    }

    c.beginPath();
    for(let i=0;i<=steps;i++){
      const z=zA+(i/steps)*(zB-zA);
      const val=ampPx*Math.sin(TAU*(z*4.8-t*1.5));
      const pt=proj(z, dx*val, dy*val);
      i===0?c.moveTo(pt.X,pt.Y):c.lineTo(pt.X,pt.Y);
    }
    strokeGlow(c, 2.5, `rgba(${rgbStr},${Math.max(0.16,alphaScale).toFixed(3)})`, 0.20*alphaScale, 2.2, `rgba(${rgbStr},0.94)`);
    c.restore();
  };

  // 3. Polariser 0° + Plane-Polarised Beam
  drawFilterBack(zP1, 0, 'rgba(52,211,153,1)', 1, false, false);
  drawWaveSegment(zP1, zA1, 0, A0, '56,189,248', 1.0);
  drawFilterFront(zP1, 0, 'rgba(52,211,153,1)', (!hasScope&&mix3>0.3)?'P₁ 0°':T('m3CvP1'), 1, false, false, false);
  {
    const mid=proj((zP1+zA1)*0.5,0,0);
    c.fillStyle='rgba(56,189,248,0.82)'; c.font=`600 9.5px ${MONO}`; c.textAlign='center';
    c.fillText(APP.lang==='zh'?'线偏振光 (0°)':'Plane-polarised', mid.X, axisY-R-6);
  }

  // 4. Analyser θ₁ & Optional 3rd Filter θ₂ + Outgoing Wave(s)
  const a1Hot=hv==='theta'||drag3Mode==='theta'||drag3Mode==='scope';
  const a2Hot=hv==='theta2'||drag3Mode==='theta2'||drag3Mode==='scope2';
  const a1Lbl=(!hasScope&&mix3>0.3)?`θ₁ ${Math.round(thDeg)}°`:`${(APP.lang==='zh'&&mix3>0.5)?'中间片':T('m3CvA1')} ${Math.round(thDeg)}°`;
  const a2Lbl=(!hasScope)?`θ₂ ${Math.round(th2Deg)}°`:`${T('m3CvA2')} ${Math.round(th2Deg)}°`;
  drawFilterBack(zA1, th, 'rgba(251,191,36,1)', 1, true, a1Hot);

  if(mix3<0.02){
    drawWaveSegment(zA1, zDet, th, A0*cos1, '251,191,36', 0.20+0.80*I1);
  } else {
    drawWaveSegment(zA1, zA2, th, A0*cos1, '251,191,36', 0.20+0.80*I1);
    if(mix3<0.98) drawWaveSegment(zA2, zDet, th, A0*cos1, '251,191,36', (1-mix3)*(0.20+0.80*I1));
    drawFilterBack(zA2, th2, 'rgba(251,113,133,1)', mix3, true, a2Hot);
    drawWaveSegment(zA2, zDet, th2, A0*amp2, '52,211,153', mix3*(0.20+0.80*I2));
    drawFilterFront(zA2, th2, 'rgba(251,113,133,1)', a2Lbl, mix3, true, a2Hot, 'a2');
  }
  drawFilterFront(zA1, th, 'rgba(251,191,36,1)', a1Lbl, 1, true, a1Hot, 'a1');

  // 5. Right-End Photometer Viewing Screen
  {
    const dR=Math.round(R*0.64), dPost=proj(zDet,0,-dR);
    c.fillStyle='#1e293b';
    c.fillRect(dPost.X-2.5, dPost.Y, 5, Math.max(4, railTopY-dPost.Y));

    c.beginPath();
    for(let i=0;i<=36;i++){
      const a=(i/36)*TAU, pt=proj(zDet, dR*Math.sin(a), dR*Math.cos(a));
      i===0?c.moveTo(pt.X,pt.Y):c.lineTo(pt.X,pt.Y);
    }
    c.closePath();
    c.fillStyle='#090d16'; c.fill();
    c.strokeStyle='rgba(203,213,225,0.45)'; c.lineWidth=2.2; c.stroke();

    const dCtr=proj(zDet,0,0);
    if(iOut>0.01){
      const spRgb=mix3>0.5?'52,211,153':'251,191,36';
      const sg=c.createRadialGradient(dCtr.X, dCtr.Y, 1, dCtr.X, dCtr.Y, dR*0.85);
      sg.addColorStop(0,`rgba(255,255,255,${(0.92*iOut).toFixed(3)})`);
      sg.addColorStop(0.45,`rgba(${spRgb},${(0.82*iOut).toFixed(3)})`);
      sg.addColorStop(1,`rgba(${spRgb},0)`);
      c.save(); c.clip();
      c.fillStyle=sg; c.fillRect(dCtr.X-dR, dCtr.Y-dR, dR*2, dR*2);
      c.restore();
    }
    c.fillStyle='rgba(203,213,225,0.72)'; c.font=`600 9px ${MONO}`; c.textAlign='center';
    c.fillText(`${Math.round(iOut*100)}%`, dCtr.X, railTopY+24);
  }
}

export function bindDrag3() {
  canvases.m3.style.cursor='grab';

  function setAng3(e, mode){
    const r=canvases.m3.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
    const isSecond=mode==='theta2'||mode==='scope2';
    let deg;
    if(S.view3==='curve'){
      deg=Math.round(Math.max(0,Math.min(180,((x-geom3.gx)/(geom3.gw||400))*180)));
    } else {
      const cx=(mode==='scope'||mode==='scope2')?geom3.scX:(isSecond?geom3.a2X:geom3.a1X);
      const cy=(mode==='scope'||mode==='scope2')?geom3.scY:(isSecond?geom3.a2Y:geom3.a1Y);
      let th=Math.atan2(y-cy, x-cx)*180/Math.PI+90;
      if(th<0)th+=180;
      if(th>180)th-=180;
      deg=Math.round(Math.max(0,Math.min(180,th)));
    }
    const curKey=isSecond?'a32':'a3';
    const slId=isSecond?'s3b':'s3a';
    for(const d of [0,45,90,135,180]){
      if(Math.abs(deg-d)<=3){
        if(S[curKey]!==d)SFX.detent();
        deg=d; break;
      }
    }
    if(deg!==S[curKey]){
      S[curKey]=deg; $(slId).value=String(deg); paintSlider($(slId));
      hooks.upd?.('m3'); refreshDynDefault('m3');
    }
  }

  canvases.m3.addEventListener('pointerdown',e=>{
    const r=canvases.m3.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
    if(S.view3==='curve'){
      drag3Mode='curve'; canvases.m3.style.cursor='ew-resize';
      canvases.m3.setPointerCapture(e.pointerId); setAng3(e,'curve'); return;
    }
    if(S.view3==='scope' || (geom3.hasScope && Math.hypot(x-geom3.scX, y-geom3.scY)<=geom3.scR+24)){
      const d1=Math.hypot(x-geom3.scK1X, y-geom3.scK1Y), d2=Math.hypot(x-geom3.scK2X, y-geom3.scK2Y);
      drag3Mode=(S.m3Mode==='three' && d2<=26 && d2<d1)?'scope2':'scope';
      canvases.m3.style.cursor='grabbing';
      canvases.m3.setPointerCapture(e.pointerId); setAng3(e,drag3Mode); return;
    }
    if(S.m3Mode==='three'){
      const d1=Math.hypot(x-geom3.a1X, y-geom3.a1Y), d2=Math.hypot(x-geom3.a2X, y-geom3.a2Y);
      drag3Mode=d2<d1?'theta2':'theta';
    } else {
      drag3Mode='theta';
    }
    canvases.m3.style.cursor='grabbing';
    canvases.m3.setPointerCapture(e.pointerId); setAng3(e,drag3Mode);
  });

  canvases.m3.addEventListener('pointermove',e=>{
    if(drag3Mode){ setAng3(e, drag3Mode); return; }
    if(S.view3==='curve'){ canvases.m3.style.cursor='ew-resize'; return; }
    canvases.m3.style.cursor='grab';
  });

  ['pointerup','pointercancel'].forEach(ev=>canvases.m3.addEventListener(ev,()=>{
    drag3Mode=null; canvases.m3.style.cursor=S.view3==='curve'?'ew-resize':'grab';
  }));
}

hooks.buildEMBar = buildEMBar;
