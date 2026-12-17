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


let geom3={gx:64, gw:500, a1X:420, a1Y:215, a1R:74};
const cam3={yaw:0.42, pitch:0.25, targetYaw:0.42, targetPitch:0.25};
export function resetCam3(){
  cam3.targetYaw=0.42; cam3.targetPitch=0.25;
}
export function d3(){
  const v=ensureCanvas('m3'); if(!v)return;
  const {ctx:c,w,h}=v; c.clearRect(0,0,w,h);
  const p=pal('m3'), hl=V('hl'), hv=S.hlVar;
  drawGrid(c,w,h,p,40);

  const t=M.m3.t, thDeg=V('a3'), th=thDeg*Math.PI/180;
  const mix3=Math.max(0,Math.min(1,V('m3Three')));

  /* --- VIEW 2: FULL MALUS CURVES (INTENSITY I/I₀ vs AMPLITUDE A/A₀) --- */
  if(S.view3==='curve'){
    const gx=58, gy=68, gw=w-gx-28, gh=h-gy-34;
    geom3={gx, gw};
    drawVRuler(c, gx, gy, gy+gh, 0, 1, 0.25, 2, p, true);
    drawHRuler(c, gx, gx+gw, gy+gh, 0, 180, 45, 3, p, '°', false);

    // Subtle 45° / 90° / 135° vertical reference lines
    c.strokeStyle='rgba(203,213,225,.09)'; c.setLineDash([3,4]);
    [45,90,135].forEach(deg=>{
      const x=gx+(deg/180)*gw;
      c.beginPath(); c.moveTo(x,gy); c.lineTo(x,gy+gh); c.stroke();
    });
    c.setLineDash([]);

    // Amplitude curve A/A₀ (dashed warm-white)
    c.save();
    c.setLineDash([6,4]); c.beginPath();
    for(let deg=0;deg<=180;deg+=2){
      const rad=deg*Math.PI/180;
      const aTwo=Math.abs(Math.cos(rad)), aThree=Math.abs(Math.cos(rad)*Math.sin(rad));
      const val=aTwo*(1-mix3)+aThree*mix3;
      const px=gx+(deg/180)*gw, py=gy+gh-val*gh;
      deg===0?c.moveTo(px,py):c.lineTo(px,py);
    }
    strokeGlow(c, 2.0, p.sec, 0.16, 2.2, 'rgba(242,230,208,.45)');
    c.setLineDash([]); c.restore();

    // Ghost reference I/I₀ curve if pinned
    if(S.ghost.m3){
      const g3=S.ghost.m3;
      const gMix=g3.m3Mode==='three'?1:0;
      c.save(); c.strokeStyle='rgba(242,230,208,.45)'; c.lineWidth=1.8; c.setLineDash([4,4]); c.beginPath();
      for(let deg=0;deg<=180;deg+=2){
        const rad=deg*Math.PI/180;
        const vTwo=Math.pow(Math.cos(rad),2), vThree=Math.pow(Math.cos(rad)*Math.sin(rad),2);
        const val=vTwo*(1-gMix)+vThree*gMix;
        const px=gx+(deg/180)*gw, py=gy+gh-val*gh;
        deg===0?c.moveTo(px,py):c.lineTo(px,py);
      }
      c.stroke(); c.setLineDash([]);
      const gxP=gx+(g3.a3/180)*gw, gRad=g3.a3*Math.PI/180;
      const gVal=Math.pow(Math.cos(gRad),2)*(1-gMix)+Math.pow(Math.cos(gRad)*Math.sin(gRad),2)*gMix;
      c.fillStyle='rgba(242,230,208,.75)'; c.beginPath(); c.arc(gxP, gy+gh-gVal*gh, 4, 0, TAU); c.fill();
      c.restore();
    }

    // Intensity curve I/I₀ (filled + glowing spectral accent)
    const ig=c.createLinearGradient(0,gy,0,gy+gh);
    ig.addColorStop(0,`rgba(${p.accRgb},.24)`); ig.addColorStop(1,`rgba(${p.accRgb},.01)`);
    c.fillStyle=ig; c.beginPath(); c.moveTo(gx,gy+gh);
    for(let deg=0;deg<=180;deg+=2){
      const rad=deg*Math.PI/180;
      const vTwo=Math.pow(Math.cos(rad),2), vThree=Math.pow(Math.cos(rad)*Math.sin(rad),2);
      const val=vTwo*(1-mix3)+vThree*mix3;
      c.lineTo(gx+(deg/180)*gw, gy+gh-val*gh);
    }
    c.lineTo(gx+gw,gy+gh); c.closePath(); c.fill();

    c.beginPath();
    for(let deg=0;deg<=180;deg+=2){
      const rad=deg*Math.PI/180;
      const vTwo=Math.pow(Math.cos(rad),2), vThree=Math.pow(Math.cos(rad)*Math.sin(rad),2);
      const val=vTwo*(1-mix3)+vThree*mix3;
      const px=gx+(deg/180)*gw, py=gy+gh-val*gh;
      deg===0?c.moveTo(px,py):c.lineTo(px,py);
    }
    strokeGlow(c, 2.6, p.wave, 0.22, 2.5, p.waveGlow);

    // Interactive vertical angle cursor
    const cx=gx+(thDeg/180)*gw;
    const Icur=Math.pow(Math.cos(th),2)*(1-mix3)+Math.pow(Math.cos(th)*Math.sin(th),2)*mix3;
    const Acur=Math.abs(Math.cos(th))*(1-mix3)+Math.abs(Math.cos(th)*Math.sin(th))*mix3;
    c.strokeStyle='rgba(251,191,36,.65)'; c.lineWidth=1.4;
    c.beginPath(); c.moveTo(cx,gy); c.lineTo(cx,gy+gh); c.stroke();

    c.fillStyle=p.sec; c.beginPath(); c.arc(cx,gy+gh-Acur*gh,5.2,0,TAU); c.fill();
    c.fillStyle=p.wave; c.beginPath(); c.arc(cx,gy+gh-Icur*gh,6,0,TAU); c.fill();
    c.fillStyle='#fff'; c.beginPath(); c.arc(cx,gy+gh-Icur*gh,2.3,0,TAU); c.fill();

    // Legend
    c.font=`600 10.5px ${MONO}`; c.textAlign='right';
    c.fillStyle=p.wave; c.fillText(mix3>0.5?'— I/I₀ = cos²θ·sin²θ':'— I/I₀ = cos²θ', gx+gw-6, gy+14);
    c.fillStyle=p.sec; c.fillText(mix3>0.5?'-- A/A₀ = |cosθ·sinθ|':'-- A/A₀ = |cosθ|', gx+gw-6, gy+30);
    return;
  }

  /* --- VIEW 1: TRUE 3D ORBIT OPTICAL BENCH + MULTI-PLANE UNPOLARISED LIGHT --- */
  cam3.yaw+=(cam3.targetYaw-cam3.yaw)*0.18;
  cam3.pitch+=(cam3.targetPitch-cam3.pitch)*0.18;
  const cosY=Math.cos(cam3.yaw), sinY=Math.sin(cam3.yaw);
  const cosP=Math.cos(cam3.pitch), sinP=Math.sin(cam3.pitch);
  const cx3=w*0.50, cy3=h*(h<260?0.55:0.53);
  const benchLen=Math.min(w*0.80, 620);
  const proj=(z,x,y)=>{
    const wx=(z-0.48)*benchLen, wy=y, wz=x;
    const rx=wx*cosY + wz*sinY;
    const rz1=-wx*sinY + wz*cosY;
    const ry=wy*cosP - rz1*sinP;
    const depth=wy*sinP + rz1*cosP;
    const persp=1100/Math.max(460, 1100-depth);
    return { X: cx3+rx*persp, Y: cy3-ry*persp, depth, persp };
  };

  const pStart=proj(-0.04,0,0), pEnd=proj(1.04,0,0);
  c.strokeStyle='rgba(203,213,225,.14)'; c.lineWidth=1.1;
  c.beginPath(); c.moveTo(pStart.X,pStart.Y); c.lineTo(pEnd.X,pEnd.Y);
  for(let z=0;z<=1.001;z+=0.05){
    const a=proj(z,0,-4), b=proj(z,0,4);
    c.moveTo(a.X,a.Y); c.lineTo(b.X,b.Y);
  }
  c.stroke();

  const s3=h<250?Math.max(0.68,h/265):1;
  function drawGlassFilter(zPos, ang, rimCol, label, alpha=1, showScale=false, highlight=false){
    if(alpha<0.02)return;
    c.save(); c.globalAlpha=alpha;
    const R=Math.round(74*s3), segs=48;
    const makeRing=()=>{
      c.beginPath();
      for(let i=0;i<=segs;i++){
        const a=(i/segs)*TAU;
        const pt=proj(zPos, R*Math.sin(a), R*Math.cos(a));
        i===0?c.moveTo(pt.X,pt.Y):c.lineTo(pt.X,pt.Y);
      }
      c.closePath();
    };
    makeRing();
    const topPt=proj(zPos,-R*0.6,R*0.8), botPt=proj(zPos,R*0.6,-R*0.8);
    const glassG=c.createLinearGradient(topPt.X,topPt.Y,botPt.X,botPt.Y);
    glassG.addColorStop(0,'rgba(255,255,255,.20)');
    glassG.addColorStop(0.35,'rgba(16,24,42,.42)');
    glassG.addColorStop(0.75,'rgba(10,16,30,.52)');
    glassG.addColorStop(1,'rgba(255,255,255,.10)');
    c.fillStyle=glassG; c.fill();
    c.fillStyle=rimCol.replace('1)', highlight?'0.16)':'0.07)'); c.fill();

    if(showScale){
      c.strokeStyle=highlight?'rgba(251,191,36,.42)':'rgba(203,213,225,.20)'; c.lineWidth=1;
      c.beginPath();
      for(let deg=0;deg<360;deg+=15){
        const rad=deg*Math.PI/180;
        const rIn=(deg%45===0)?R+1:R+3, rOut=(deg%45===0)?R+9:R+6;
        const a=proj(zPos, rIn*Math.sin(rad), rIn*Math.cos(rad));
        const b=proj(zPos, rOut*Math.sin(rad), rOut*Math.cos(rad));
        c.moveTo(a.X,a.Y); c.lineTo(b.X,b.Y);
      }
      c.stroke();
      c.fillStyle='rgba(148,163,184,.62)'; c.font=`500 9.5px ${MONO}`; c.textAlign='center';
      [0,90].forEach(deg=>{
        const rad=deg*Math.PI/180;
        const rLbl=deg===90?R+22:R+16;
        const pt=proj(zPos,rLbl*Math.sin(rad),rLbl*Math.cos(rad));
        c.fillText(`${deg}°`,pt.X,pt.Y+3);
      });
    }

    const dx=Math.sin(ang), dy=Math.cos(ang), px=Math.cos(ang), py=-Math.sin(ang);
    c.strokeStyle=rimCol.replace('1)','0.22)'); c.lineWidth=1;
    const maxOff=Math.round(56*s3), offStep=Math.max(10,Math.round(14*s3));
    for(let off=-maxOff; off<=maxOff; off+=offStep){
      const chord=Math.sqrt(Math.max(0,R*R-off*off));
      const a=proj(zPos, px*off - dx*chord, py*off - dy*chord);
      const b=proj(zPos, px*off + dx*chord, py*off + dy*chord);
      c.beginPath(); c.moveTo(a.X,a.Y); c.lineTo(b.X,b.Y); c.stroke();
    }

    const axA=proj(zPos,-dx*(R-6),-dy*(R-6)), axB=proj(zPos,dx*(R-6),dy*(R-6));
    c.beginPath(); c.moveTo(axA.X,axA.Y); c.lineTo(axB.X,axB.Y);
    strokeGlow(c, highlight?2.9:2.3, rimCol, highlight?0.28:0.18, 2.5);

    makeRing();
    c.strokeStyle='rgba(255,255,255,.35)'; c.lineWidth=3.6; c.stroke();
    c.strokeStyle=rimCol; c.lineWidth=highlight?2.8:2.1; c.stroke();

    if(showScale){
      const vLen=Math.round(54*s3), o=proj(zPos,0,0), vInc=proj(zPos,0,vLen);
      const vPar=proj(zPos, dx*vLen*Math.cos(ang), dy*vLen*Math.cos(ang));
      c.strokeStyle='rgba(56,189,248,.65)'; c.lineWidth=1.8; c.setLineDash([3,3]);
      c.beginPath(); c.moveTo(o.X,o.Y); c.lineTo(vInc.X,vInc.Y); c.stroke();
      c.strokeStyle='rgba(251,113,133,.72)';
      c.beginPath(); c.moveTo(vPar.X,vPar.Y); c.lineTo(vInc.X,vInc.Y); c.stroke();
      c.setLineDash([]);
      c.strokeStyle='#fbbf24'; c.lineWidth=2.6;
      c.beginPath(); c.moveTo(o.X,o.Y); c.lineTo(vPar.X,vPar.Y); c.stroke();

      const knob=proj(zPos, dx*(R+2), dy*(R+2));
      fillGlowDot(c, knob.X, knob.Y, 5.5, '#fff', 0.24, rimCol, 2.0);
      c.strokeStyle=rimCol; c.lineWidth=2; c.beginPath(); c.arc(knob.X,knob.Y,5.5,0,TAU); c.stroke();
      geom3.a1X=o.X; geom3.a1Y=o.Y; geom3.a1R=R*o.persp;
    }

    const lblPt=proj(zPos,0,-R-(s3<1?16:24));
    c.fillStyle=rimCol; c.font=`600 10.5px ${MONO}`; c.textAlign='center';
    c.fillText(label,lblPt.X,lblPt.Y);
    c.restore();
  }

  function drawWave3D(zA, zB, ang, ampPx, rgbStr, alphaScale=1, phaseOff=0, drawFill=true){
    if(alphaScale<0.02)return;
    const steps=84, dx=Math.sin(ang), dy=Math.cos(ang);
    if(drawFill){
      c.beginPath();
      const p0=proj(zA,0,0); c.moveTo(p0.X,p0.Y);
      for(let i=0;i<=steps;i++){
        const z=zA+(i/steps)*(zB-zA);
        const val=ampPx*Math.sin(TAU*(z*4.8 - t*1.5) + phaseOff);
        const pt=proj(z, dx*val, dy*val);
        c.lineTo(pt.X,pt.Y);
      }
      const p1=proj(zB,0,0); c.lineTo(p1.X,p1.Y); c.closePath();
      c.fillStyle=`rgba(${rgbStr},${(0.14*alphaScale).toFixed(3)})`;
      c.fill();
    }
    c.strokeStyle=`rgba(${rgbStr},${(0.32*alphaScale).toFixed(3)})`; c.lineWidth=1;
    for(let i=2;i<steps;i+=6){
      const z=zA+(i/steps)*(zB-zA);
      const val=ampPx*Math.sin(TAU*(z*4.8 - t*1.5) + phaseOff);
      const base=proj(z,0,0), tip=proj(z,dx*val,dy*val);
      c.beginPath(); c.moveTo(base.X,base.Y); c.lineTo(tip.X,tip.Y); c.stroke();
    }

    c.beginPath();
    for(let i=0;i<=steps;i++){
      const z=zA+(i/steps)*(zB-zA);
      const val=ampPx*Math.sin(TAU*(z*4.8 - t*1.5) + phaseOff);
      const pt=proj(z, dx*val, dy*val);
      i===0?c.moveTo(pt.X,pt.Y):c.lineTo(pt.X,pt.Y);
    }
    strokeGlow(c, drawFill?2.7:2.0, `rgba(${rgbStr},${Math.max(0.14,alphaScale).toFixed(3)})`, 0.20*alphaScale, 2.3, `rgba(${rgbStr},0.92)`);
  }

  function drawPolarRingGlyph(zPos, multiPlane, colStr, label){
    const rG=Math.round(30*s3);
    c.save();
    c.strokeStyle='rgba(203,213,225,.24)'; c.lineWidth=1;
    c.beginPath();
    for(let i=0;i<=28;i++){
      const a=(i/28)*TAU, pt=proj(zPos, rG*Math.sin(a), rG*Math.cos(a));
      i===0?c.moveTo(pt.X,pt.Y):c.lineTo(pt.X,pt.Y);
    }
    c.stroke();
    const dirs=multiPlane?[0,1,2,3,4,5]:[0];
    dirs.forEach(k=>{
      const a=(k*Math.PI)/6, dx=Math.sin(a), dy=Math.cos(a);
      const pA=proj(zPos,-dx*(rG-3),-dy*(rG-3)), pB=proj(zPos,dx*(rG-3),dy*(rG-3));
      c.strokeStyle=k===0?'rgba(56,189,248,.92)':colStr;
      c.lineWidth=k===0?2.1:1.35;
      c.beginPath(); c.moveTo(pA.X,pA.Y); c.lineTo(pB.X,pB.Y); c.stroke();
    });
    const lp=proj(zPos,0,rG+14);
    c.fillStyle='rgba(203,213,225,.72)'; c.font=`600 9px ${MONO}`; c.textAlign='center';
    c.fillText(label, lp.X, lp.Y);
    c.restore();
  }

  const A0=Math.round(54*s3), zP1=0.28, zA1=0.60 - mix3*0.07, zA2=0.80;

  // Unpolarised light before Polariser 0°: 6 depth-sorted 3D oscillation planes!
  const planes=[
    { idx:0, ang:0, rgb:'56,189,248', alpha:0.95, ph:0, fill:true },
    { idx:1, ang:Math.PI/6, rgb:'167,139,250', alpha:0.60, ph:0.55, fill:false },
    { idx:2, ang:Math.PI/3, rgb:'192,132,252', alpha:0.54, ph:1.10, fill:false },
    { idx:3, ang:Math.PI/2, rgb:'244,114,182', alpha:0.58, ph:1.65, fill:false },
    { idx:4, ang:(2*Math.PI)/3, rgb:'148,163,184', alpha:0.50, ph:2.20, fill:false },
    { idx:5, ang:(5*Math.PI)/6, rgb:'129,140,248', alpha:0.56, ph:2.75, fill:false }
  ];
  planes.sort((a,b)=>{
    const da=proj(zP1*0.5, Math.sin(a.ang)*A0, Math.cos(a.ang)*A0).depth;
    const db=proj(zP1*0.5, Math.sin(b.ang)*A0, Math.cos(b.ang)*A0).depth;
    return da-db;
  });
  planes.forEach(pl=>drawWave3D(0.0, zP1, pl.ang, pl.idx===0?A0:A0*0.84, pl.rgb, pl.alpha, pl.ph, pl.fill));
  drawPolarRingGlyph(0.02, true, 'rgba(167,139,250,.72)', APP.lang==='zh'?'自然光 (多方向)':'Unpolarised');

  // Filter 1 (Polariser 0°) blocks all non-0° planes, transmitting only 0° linear wave!
  drawGlassFilter(zP1, 0, 'rgba(52,211,153,1)', T('m3CvP1'), 1, false, false);
  drawWave3D(zP1, zA1, 0, A0, '56,189,248', 1.0, 0, true);
  drawPolarRingGlyph((zP1+zA1)*0.5, false, '', APP.lang==='zh'?'线偏振光 (0°)':'Plane-polarised');

  drawGlassFilter(zA1, th, 'rgba(251,191,36,1)', `${(APP.lang==='zh'&&mix3>0.5)?'中间片':T('m3CvA1')} ${Math.round(thDeg)}°`, 1, true, hv==='theta'||drag3Mode==='theta');

  const cos1=Math.cos(th), I1=cos1*cos1;
  const amp2=cos1*Math.sin(th), I2=amp2*amp2;

  if(mix3<0.02){
    drawWave3D(zA1, 1.0, th, A0*cos1, '251,191,36', 0.22+0.78*I1);
  } else {
    drawWave3D(zA1, zA2, th, A0*cos1, '251,191,36', 0.22+0.78*I1);
    if(mix3<0.98)drawWave3D(zA2, 1.0, th, A0*cos1, '251,191,36', (1-mix3)*(0.22+0.78*I1));
    drawGlassFilter(zA2, Math.PI/2, 'rgba(251,113,133,1)', T('m3CvA2'), mix3, false, false);
    drawWave3D(zA2, 1.0, Math.PI/2, A0*amp2, '52,211,153', mix3*(0.18+0.82*I2));
  }
  c.font=`500 9.5px ${MONO}`; c.textAlign='left';
  c.fillStyle='rgba(251,191,36,.85)'; c.fillText(`A∥ = A₀ cos ${Math.round(thDeg)}°`, 18, h-16);
  c.fillStyle='rgba(251,113,133,.80)'; c.fillText(APP.lang==='zh'?'A⊥ 被吸收':'A⊥ blocked', 148, h-16);
  c.textAlign='right'; c.fillStyle='rgba(148,163,184,.55)';
  c.fillText(APP.lang==='zh'?'拖玻璃盘旋 θ · 拖空白处转 3D 视角':'Drag disc: θ · Drag space: 3D orbit', w-18, h-16);
}

/* ---------- 4. 8.1 STATIONARY WAVES (APPARATUS / GRAPHICAL 0-3T/4 / PHASE X-Y) ---------- */

let drag3Mode=null, orbitLast={x:0,y:0};
export function bindDrag3() {
canvases.m3.style.cursor='grab';
function setAng3(e){
  const r=canvases.m3.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
  let deg;
  if(S.view3==='curve'){
    deg=Math.round(Math.max(0,Math.min(180,((x-geom3.gx)/(geom3.gw||400))*180)));
  } else {
    let th=Math.atan2(y-geom3.a1Y, x-geom3.a1X)*180/Math.PI+90;
    if(th<0)th+=180; if(th>180)th-=180;
    deg=Math.round(Math.max(0,Math.min(180,th)));
  }
  for(const d of [0,45,90,135,180]){
    if(Math.abs(deg-d)<=3){
      if(S.a3!==d)SFX.detent();
      deg=d; break;
    }
  }
  if(deg!==S.a3){
    S.a3=deg; $('s3a').value=String(deg); paintSlider($('s3a'));
    hooks.upd?.('m3'); refreshDynDefault('m3');
  }
}
canvases.m3.addEventListener('pointerdown',e=>{
  const r=canvases.m3.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
  if(S.view3==='curve'){
    drag3Mode='theta'; canvases.m3.style.cursor='ew-resize';
    canvases.m3.setPointerCapture(e.pointerId); setAng3(e); return;
  }
  const dist=Math.hypot(x-geom3.a1X, y-geom3.a1Y);
  if(dist<=geom3.a1R+18){
    drag3Mode='theta'; canvases.m3.style.cursor='grabbing';
    canvases.m3.setPointerCapture(e.pointerId); setAng3(e);
  } else {
    drag3Mode='orbit'; orbitLast={x:e.clientX, y:e.clientY};
    canvases.m3.style.cursor='move';
    canvases.m3.setPointerCapture(e.pointerId);
  }
});
canvases.m3.addEventListener('pointermove',e=>{
  if(drag3Mode==='theta'){setAng3(e); return;}
  if(drag3Mode==='orbit'){
    const dx=e.clientX-orbitLast.x, dy=e.clientY-orbitLast.y;
    orbitLast={x:e.clientX, y:e.clientY};
    cam3.targetYaw=Math.max(-0.75, Math.min(0.85, cam3.targetYaw + dx*0.0055));
    cam3.targetPitch=Math.max(-0.55, Math.min(0.65, cam3.targetPitch + dy*0.0048));
    return;
  }
  if(S.view3==='curve'){canvases.m3.style.cursor='ew-resize'; return;}
  const r=canvases.m3.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
  const onDisc=Math.hypot(x-geom3.a1X, y-geom3.a1Y)<=geom3.a1R+18;
  canvases.m3.style.cursor=onDisc?'grab':'move';
});
canvases.m3.addEventListener('dblclick',()=>{ if(S.view3==='bench'){ resetCam3(); SFX.tick(880); } });
['pointerup','pointercancel'].forEach(ev=>canvases.m3.addEventListener(ev,()=>{
  drag3Mode=null; canvases.m3.style.cursor=S.view3==='curve'?'ew-resize':'grab';
}));
}

hooks.buildEMBar = buildEMBar;
