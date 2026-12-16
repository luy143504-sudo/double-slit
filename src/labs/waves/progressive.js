import { $, MONO, TAU } from "../../core/dom.js";
import { SFX } from "../../core/audio.js";
import { APP, M, S, V, canvases, hooks } from "../../core/state.js";
import { T } from "../../core/i18n.js";
import { pal } from "../../render/palette.js";
import { drawGrid, drawHRuler, drawVRuler, drawCaliper, strokeGlow, fillGlowDot } from "../../render/instruments.js";
import { ensureCanvas } from "../../ui/stage-shell.js";
import { applyMagneticSnap, paintSlider } from "../../ui/sliders.js";
import { setDynPill, refreshDynDefault } from "../../ui/dyn-pill.js";

let geom1={padL:44, padR:20, usableW:600, topMid:215, splitY:430, sc:30, xP:4, xQ:8, srcX:110, rPxPerM:65};
export function d1(dt = 0){
  if(M.m1.phase===undefined)M.m1.phase=0;
  if(dt>0 && M.m1.run)M.m1.phase += dt*Math.max(0.05, V('f1'));
  const v=ensureCanvas('m1'); if(!v)return;
  const {ctx:c,w,h}=v; c.clearRect(0,0,w,h);
  const p=pal('m1'), hl=V('hl'), hv=S.hlVar;
  const t=M.m1.t, ph=M.m1.phase, fSmooth=Math.max(0.05, V('f1')), amp=V('a1'), lam=V('l1'), dx=V('dx1');

  if(S.m1Mode==='cro'){
    const padX=48, padY=h<260?46:56, gw=w-padX*2, gh=h-padY-(h<260?22:28);
    const cols=10, rows=8, dxG=gw/cols, dyG=gh/rows;
    const v0=V('v01'), tb=V('tb1'), yg=V('yg1');
    const bg=c.createRadialGradient(w/2,padY+gh/2,20,w/2,padY+gh/2,gw*0.72);
    bg.addColorStop(0,'#062115'); bg.addColorStop(1,'#020c08');
    c.fillStyle=bg; c.beginPath(); c.roundRect(padX,padY,gw,gh,10); c.fill();

    c.strokeStyle='rgba(52,211,153,.09)'; c.lineWidth=1;
    c.beginPath();
    for(let i=1;i<cols;i++){const x=padX+i*dxG; c.moveTo(x+0.5,padY); c.lineTo(x+0.5,padY+gh);}
    for(let j=1;j<rows;j++){const y=padY+j*dyG; c.moveTo(padX,y+0.5); c.lineTo(padX+gw,y+0.5);}
    c.stroke();

    const midY=padY+gh/2, midX=padX+gw/2;
    c.strokeStyle='rgba(52,211,153,.22)'; c.lineWidth=1;
    c.beginPath();
    c.moveTo(padX,midY+0.5); c.lineTo(padX+gw,midY+0.5);
    c.moveTo(midX+0.5,padY); c.lineTo(midX+0.5,padY+gh);
    for(let x=padX;x<=padX+gw+0.5;x+=dxG/5){c.moveTo(x+0.5,midY-3); c.lineTo(x+0.5,midY+3);}
    for(let y=padY;y<=padY+gh+0.5;y+=dyG/5){c.moveTo(midX-3,y+0.5); c.lineTo(midX+3,y+0.5);}
    c.stroke();

    c.fillStyle='rgba(148,163,184,.55)'; c.font=`500 9.5px ${MONO}`; c.textAlign='center';
    for(let i=0;i<=cols;i+=2)c.fillText(`${i-5}`,padX+i*dxG,padY+gh+15);
    c.textAlign='right';
    for(let j=0;j<=rows;j+=2)c.fillText(`${4-j}`,padX-8,padY+j*dyG+3.5);

    const fHz=fSmooth*100, Tms=1000/fHz, divsPerT=Tms/tb, ampDivs=v0/yg;
    const tShift=S.view1Cro==='cal'?0:t*0.42;
    c.save(); c.beginPath(); c.roundRect(padX,padY,gw,gh,10); c.clip();
    const gCro=S.ghost.m1;
    if(gCro && gCro.m1Mode==='cro'){
      const gTms=1000/(Math.max(0.05,gCro.f1)*100);
      c.save(); c.strokeStyle='rgba(242,230,208,.45)'; c.lineWidth=1.8; c.setLineDash([5,4]); c.beginPath();
      for(let px=0;px<=gw;px+=2){
        const timeMs=(px/dxG)*gCro.tb1;
        const volts=gCro.v01*Math.sin(TAU*(timeMs/gTms - tShift));
        const py=midY-(volts/gCro.yg1)*dyG;
        px?c.lineTo(padX+px,py):c.moveTo(padX+px,py);
      }
      c.stroke(); c.setLineDash([]); c.restore();
    }
    c.beginPath();
    for(let px=0;px<=gw;px+=2){
      const timeMs=(px/dxG)*tb;
      const volts=v0*Math.sin(TAU*(timeMs/Tms - tShift));
      const py=midY-(volts/yg)*dyG;
      px?c.lineTo(padX+px,py):c.moveTo(padX+px,py);
    }
    strokeGlow(c, 2.4, '#34d399', 0.24, 2.6);
    c.restore();

    const showCal=S.view1Cro==='cal';
    if(showCal || (hv==='tb' && hl>0.03)){
      const spanPx=Math.min(gw-16, divsPerT*dxG);
      const x0=padX+0.25*spanPx, x1=Math.min(padX+gw-4, x0+spanPx);
      const yTop=Math.max(padY+18, midY-Math.min(gh/2-14,ampDivs*dyG)-12);
      drawCaliper(c, x0, yTop, x1, yTop, APP.lang==='zh'?`1T = ${divsPerT.toFixed(2)} 格 (${Tms.toFixed(1)} ms)`:`1T = ${divsPerT.toFixed(2)} div (${Tms.toFixed(1)} ms)`, '#fbbf24', showCal?0.95:hl);
    }
    if(showCal || (hv==='yg' && hl>0.03)){
      const ampPx=Math.min(gh/2-6, ampDivs*dyG);
      const xPk=padX+Math.min(gw-36, 0.25*divsPerT*dxG);
      drawCaliper(c, xPk, midY, xPk, midY-ampPx, APP.lang==='zh'?`V₀ = ${ampDivs.toFixed(2)} 格 (${v0.toFixed(1)} V)`:`V₀ = ${ampDivs.toFixed(2)} div (${v0.toFixed(1)} V)`, '#38bdf8', showCal?0.95:hl);
    }

    // Recessed Machined Oscilloscope CRT Bezel + Corner Calibration Screws + CH1 Status
    c.strokeStyle='rgba(148,163,184,.24)'; c.lineWidth=3.5;
    c.beginPath(); c.roundRect(padX-1.5,padY-1.5,gw+3,gh+3,12); c.stroke();
    c.strokeStyle='rgba(52,211,153,.38)'; c.lineWidth=1.2;
    c.beginPath(); c.roundRect(padX+0.5,padY+0.5,gw,gh,10); c.stroke();
    [[padX+7,padY+7],[padX+gw-7,padY+7],[padX+7,padY+gh-7],[padX+gw-7,padY+gh-7]].forEach(([sx,sy]) => {
      c.fillStyle='rgba(148,163,184,.36)';
      c.beginPath(); c.arc(sx,sy,2.2,0,TAU); c.fill();
    });
    c.fillStyle='rgba(52,211,153,.78)';
    c.font=`650 9px ${MONO}`; c.textAlign='left';
    c.fillText(`CH1  ${yg.toFixed(1)} V/div  ·  TB ${tb.toFixed(1)} ms/div  ·  TRIG AUTO`, padX+16, padY+14);
    return;
  }

  drawGrid(c,w,h,p,40);
  const compact1=h<320;
  const padL=46, padR=22, usableW=w-padL-padR;
  const topStart=compact1?52:72, botEnd=compact1?(h-22):(h-28);

  /* --- VIEW 3: I = P / (4πr²) Spherical Wave Intensity --- */
  if(S.view1==='int'){
    const Pval=V('P1'), rVal=V('r1');
    const splitX=w>560?Math.round(w*0.56):w;
    const srcX=56, cy=(topStart+botEnd)/2+4;
    const maxRpx=Math.max(110, (w>560?splitX-84:w-90));
    const rPxPerM=maxRpx/5.2;
    const rPx=rVal*rPxPerM;
    geom1={...geom1, srcX, rPxPerM, cy};

    // Animated spherical wavefront shells
    c.save(); c.beginPath(); c.rect(0,topStart-6,splitX,botEnd-topStart+16); c.clip();
    const stepPx=32, phase=(t*1.4)%1;
    for(let rr=phase*stepPx; rr<maxRpx+30; rr+=stepPx){
      const a=Math.max(0.05, 0.55*(1-rr/(maxRpx+30)));
      c.strokeStyle=`rgba(${p.accRgb},${a.toFixed(3)})`;
      c.lineWidth=1.5;
      c.beginPath(); c.arc(srcX,cy,rr,-0.62,0.62); c.stroke();
    }
    // Cone rays bounding solid angle
    const coneAng=0.42;
    c.strokeStyle=p.axis; c.lineWidth=1; c.setLineDash([4,4]);
    c.beginPath();
    c.moveTo(srcX,cy); c.lineTo(srcX+maxRpx*Math.cos(coneAng), cy-maxRpx*Math.sin(coneAng));
    c.moveTo(srcX,cy); c.lineTo(srcX+maxRpx*Math.cos(coneAng), cy+maxRpx*Math.sin(coneAng));
    c.stroke(); c.setLineDash([]);

    // Reference 1m shell & active r shell
    const drawShell=(radM, col, lw, isCur)=>{
      const rx=radM*rPxPerM;
      c.save();
      c.beginPath(); c.arc(srcX,cy,rx,-coneAng,coneAng);
      if(isCur && !p.light) strokeGlow(c, lw, col, 0.22, 2.6);
      else { c.strokeStyle=col; c.lineWidth=lw; c.stroke(); }
      // Patch area shading
      c.fillStyle=col; c.globalAlpha=isCur?0.18:0.08;
      c.beginPath(); c.arc(srcX,cy,rx,-coneAng,coneAng);
      c.arc(srcX,cy,Math.max(4,rx-8),coneAng,-coneAng,true); c.closePath(); c.fill();
      c.restore();
    };
    drawShell(1.0, p.green, 1.8, false);
    if(S.ghost.m1 && S.ghost.m1.r1){
      const rxG=S.ghost.m1.r1*rPxPerM;
      c.save(); c.strokeStyle='rgba(242,230,208,.48)'; c.lineWidth=1.8; c.setLineDash([4,4]);
      c.beginPath(); c.arc(srcX,cy,rxG,-coneAng,coneAng); c.stroke(); c.setLineDash([]); c.restore();
    }
    drawShell(rVal, p.wave, 3.2, true);

    // Draggable handle on shell r
    const hx=srcX+rPx, hy=cy;
    c.fillStyle=p.wave; c.beginPath(); c.arc(hx,hy,6.5,0,TAU); c.fill();
    c.fillStyle='#fff'; c.beginPath(); c.arc(hx,hy,2.6,0,TAU); c.fill();

    // Point source glow
    if(!p.light) fillGlowDot(c, srcX, cy, 9, p.amber, 0.26, p.amber, 2.1);
    else { c.fillStyle=p.amber; c.beginPath(); c.arc(srcX,cy,9,0,TAU); c.fill(); }
    c.fillStyle='#fff'; c.beginPath(); c.arc(srcX,cy,3.5,0,TAU); c.fill();
    c.fillStyle=p.ink; c.font=`600 10.5px ${MONO}`; c.textAlign='center';
    c.fillText(`P=${Math.round(Pval)}W`,srcX,cy-18);

    // Distance caliper r
    drawCaliper(c, srcX, cy+maxRpx*Math.sin(coneAng)+16, srcX+rPx, cy+maxRpx*Math.sin(coneAng)+16, `r = ${rVal.toFixed(1)} m`, p.wave, 0.92);
    c.fillStyle=p.green; c.font=`500 9.5px ${MONO}`; c.textAlign='center';
    c.fillText('1m (A₀)',srcX+rPxPerM, cy-rPxPerM*Math.sin(coneAng)-8);
    c.fillStyle=p.wave; c.font=`650 10px ${MONO}`;
    c.fillText(`${(rVal*rVal).toFixed(1)}× A₀`,srcX+rPx, cy-rPx*Math.sin(coneAng)-10);
    c.restore();

    // Right Panel: I vs r (1/r²) and A vs r (1/r) curve
    if(w>560){
      const gx=splitX+34, gy=topStart+24, gw=w-gx-24, gh=botEnd-gy-26;
      c.strokeStyle=p.axis; c.lineWidth=1;
      c.beginPath(); c.moveTo(splitX,topStart); c.lineTo(splitX,botEnd); c.stroke();
      drawVRuler(c, gx, gy, gy+gh, 0, 1, 0.5, 2, p, true);
      drawHRuler(c, gx, gx+gw, gy+gh, 0, 5, 1, 2, p, 'm', false);

      // I ∝ 1/r² (normalized to r=1m = 1.0, clamped at top)
      c.strokeStyle=p.wave; c.lineWidth=2.5; c.beginPath();
      for(let px=0;px<=gw;px+=2){
        const rr=0.5+(px/gw)*4.5;
        const val=Math.min(1.05, 1/(rr*rr));
        const x=gx+((rr)/5)*gw, y=gy+gh-val*gh;
        px===0?c.moveTo(x,y):c.lineTo(x,y);
      }
      c.stroke();

      // A ∝ 1/r (dashed emerald)
      c.strokeStyle=p.green; c.lineWidth=2; c.setLineDash([5,4]); c.beginPath();
      for(let px=0;px<=gw;px+=2){
        const rr=0.5+(px/gw)*4.5;
        const val=Math.min(1.05, 1/rr);
        const x=gx+((rr)/5)*gw, y=gy+gh-val*gh;
        px===0?c.moveTo(x,y):c.lineTo(x,y);
      }
      c.stroke(); c.setLineDash([]);

      // Current r markers
      const cx=gx+(rVal/5)*gw;
      const yI=gy+gh-Math.min(1.05,1/(rVal*rVal))*gh;
      const yA=gy+gh-Math.min(1.05,1/rVal)*gh;
      c.strokeStyle=p.axis; c.setLineDash([3,3]);
      c.beginPath(); c.moveTo(cx,gy); c.lineTo(cx,gy+gh); c.stroke(); c.setLineDash([]);
      c.fillStyle=p.wave; c.beginPath(); c.arc(cx,yI,5,0,TAU); c.fill();
      c.fillStyle=p.green; c.beginPath(); c.arc(cx,yA,4.5,0,TAU); c.fill();

      c.font=`600 10px ${MONO}`; c.textAlign='right';
      c.fillStyle=p.wave; c.fillText('— I ∝ 1/r²', gx+gw-4, gy+14);
      c.fillStyle=p.green; c.fillText('-- A ∝ 1/r', gx+gw-4, gy+28);
    }
    return;
  }

  /* --- VIEW 2: FULL y–t DISPLACEMENT–TIME GRAPH (BOTH P & Q!) --- */
  if(S.view1==='yt'){
    const mid=(topStart+botEnd)/2;
    const scY=Math.min(34, (botEnd-topStart-44)/8.4);
    const tSpan=3.0, xP=4, xQ=Math.min(19.5, xP+dx);
    geom1={...geom1, padL, usableW, topMid:mid, splitY:botEnd};

    c.strokeStyle=p.axis; c.lineWidth=1;
    c.beginPath(); c.moveTo(padL,mid+0.5); c.lineTo(w-padR,mid+0.5); c.stroke();
    drawVRuler(c, padL, mid-4*scY, mid+4*scY, -4, 4, 2, 2, p, true);
    drawHRuler(c, padL, w-padR, botEnd, 0, tSpan, 0.5, 5, p, 's', false);

    // Ghost reference P trace in y-t
    if(S.ghost.m1){
      const g1=S.ghost.m1;
      c.save(); c.strokeStyle='rgba(242,230,208,.48)'; c.lineWidth=1.9; c.setLineDash([5,4]); c.beginPath();
      for(let px=0;px<=usableW;px+=2){
        const tau=(px/usableW)*tSpan;
        const y=g1.a1*Math.sin(TAU*(xP/g1.l1 - tau*Math.max(0.05,g1.f1)));
        px===0?c.moveTo(padL+px,mid-y*scY):c.lineTo(padL+px,mid-y*scY);
      }
      c.stroke(); c.setLineDash([]); c.restore();
    }

    // Particle P curve (emerald)
    c.beginPath();
    for(let px=0;px<=usableW;px+=2){
      const tau=(px/usableW)*tSpan;
      const y=amp*Math.sin(TAU*(xP/lam - tau*fSmooth));
      px===0?c.moveTo(padL+px,mid-y*scY):c.lineTo(padL+px,mid-y*scY);
    }
    if(!p.light) strokeGlow(c, 2.6, p.green, 0.22, 2.5);
    else { c.strokeStyle=p.green; c.lineWidth=2.6; c.stroke(); }

    // Particle Q curve (amber)
    c.save();
    c.setLineDash([6,4]); c.beginPath();
    for(let px=0;px<=usableW;px+=2){
      const tau=(px/usableW)*tSpan;
      const y=amp*Math.sin(TAU*(xQ/lam - tau*fSmooth));
      px===0?c.moveTo(padL+px,mid-y*scY):c.lineTo(padL+px,mid-y*scY);
    }
    if(!p.light) strokeGlow(c, 2.2, p.amber, 0.20, 2.4);
    else { c.strokeStyle=p.amber; c.lineWidth=2.2; c.stroke(); }
    c.setLineDash([]); c.restore();

    // Live time cursor & moving dots on P and Q
    const tMod=t%tSpan, curX=padL+(tMod/tSpan)*usableW;
    const yPcur=mid-amp*Math.sin(TAU*(xP/lam - tMod*fSmooth))*scY;
    const yQcur=mid-amp*Math.sin(TAU*(xQ/lam - tMod*fSmooth))*scY;
    c.strokeStyle=p.axis; c.lineWidth=1;
    c.beginPath(); c.moveTo(curX,topStart+12); c.lineTo(curX,botEnd); c.stroke();
    c.fillStyle=p.green; c.beginPath(); c.arc(curX,yPcur,5.5,0,TAU); c.fill();
    c.fillStyle='#fff'; c.beginPath(); c.arc(curX,yPcur,2.2,0,TAU); c.fill();
    c.fillStyle=p.amber; c.beginPath(); c.arc(curX,yQcur,5.5,0,TAU); c.fill();
    c.fillStyle='#fff'; c.beginPath(); c.arc(curX,yQcur,2.2,0,TAU); c.fill();

    // Period T caliper on P
    const Tsec=1/fSmooth, Tpx=(Tsec/tSpan)*usableW;
    const tPeakP=((xP/lam - 0.25)/fSmooth % Tsec + Tsec) % Tsec;
    const xPk1=padL+(tPeakP/tSpan)*usableW, xPk2=xPk1+Tpx;
    if(xPk2<w-padR){
      drawCaliper(c, xPk1, mid-amp*scY-16, xPk2, mid-amp*scY-16, `T = ${Tsec.toFixed(2)} s`, p.green, hv==='f'?1:0.78);
    }
    // Time lag Δt bracket between P and Q
    const lagFrac=((dx/lam)%1+1)%1;
    const dtLag=lagFrac*Tsec;
    if(dtLag>0.04 && xPk1+(dtLag/tSpan)*usableW < w-padR){
      drawCaliper(c, xPk1, mid+amp*scY+18, xPk1+(dtLag/tSpan)*usableW, mid+amp*scY+18, `Δt = ${dtLag.toFixed(2)} s (${Math.round(lagFrac*360)}°)`, p.amber, 0.9);
    }

    // Legend
    const y1Lbl=compact1?topStart-2:topStart+4;
    c.font=`600 10.5px ${MONO}`; c.textAlign='left';
    c.fillStyle=p.label; c.fillText(T('m1CvYT'), padL+6, y1Lbl);
    c.fillStyle=p.green; c.fillText('— P', w-110, y1Lbl);
    c.fillStyle=p.amber; c.fillText('-- Q', w-64, y1Lbl);
    return;
  }

  /* --- VIEW 1: FULL y–x DISPLACEMENT–DISTANCE GRAPH --- */
  const sc=usableW/20, xP=4, xQ=Math.min(19.5,xP+dx);
  if(S.m1Mode==='transverse'){
    const mid=(topStart+botEnd)/2;
    const scY=Math.min(34, (botEnd-topStart-44)/8.4);
    geom1={...geom1, padL, padR, usableW, topMid:mid, splitY:botEnd, sc, xP, xQ, scY};

    c.strokeStyle=p.axis; c.beginPath(); c.moveTo(padL,mid+0.5); c.lineTo(w-padR,mid+0.5); c.stroke();
    drawVRuler(c, padL, mid-4*scY, mid+4*scY, -4, 4, 2, 2, p, true);
    drawHRuler(c, padL, w-padR, botEnd, 0, 20, 5, 5, p, 'cm', false);

    const areaG=c.createLinearGradient(0,mid-4*scY,0,mid+4*scY);
    areaG.addColorStop(0,p.waveFillTop);
    areaG.addColorStop(0.5,'rgba(0,0,0,0)');
    areaG.addColorStop(1,p.waveFillBot);
    c.fillStyle=areaG; c.beginPath(); c.moveTo(padL,mid);
    for(let px=0;px<=usableW;px+=2){
      const x=px/sc, y=amp*Math.sin(TAU*(x/lam - ph));
      c.lineTo(padL+px,mid-y*scY);
    }
    c.lineTo(padL+usableW,mid); c.closePath(); c.fill();

    if(S.ghost.m1){
      const g1=S.ghost.m1;
      const gPh=M.m1.run ? (g1.ph + (t - g1.t)*Math.max(0.05,g1.f1)) : g1.ph;
      c.save(); c.strokeStyle='rgba(242,230,208,.48)'; c.lineWidth=1.9; c.setLineDash([5,4]); c.beginPath();
      for(let px=0;px<=usableW;px+=2){
        const x=px/sc, y=g1.a1*Math.sin(TAU*(x/g1.l1 - gPh));
        const py=mid-y*scY;
        px?c.lineTo(padL+px,py):c.moveTo(padL+px,py);
      }
      c.stroke(); c.setLineDash([]); c.restore();
    }

    c.beginPath();
    for(let px=0;px<=usableW;px+=2){
      const x=px/sc, y=amp*Math.sin(TAU*(x/lam - ph));
      const py=mid-y*scY;
      px?c.lineTo(padL+px,py):c.moveTo(padL+px,py);
    }
    if(!p.light) strokeGlow(c, 2.8, p.wave, 0.22, 2.6, p.waveGlow);
    else { c.strokeStyle=p.wave; c.lineWidth=2.8; c.stroke(); }

    c.fillStyle=p.light?'rgba(0,113,227,.38)':'rgba(165,180,252,.65)';
    for(let px=0;px<=usableW;px+=sc){
      const x=px/sc, y=amp*Math.sin(TAU*(x/lam - ph));
      c.beginPath(); c.arc(padL+px,mid-y*scY,2.8,0,TAU); c.fill();
    }

    const yP=amp*Math.sin(TAU*(xP/lam - ph));
    const yQ=amp*Math.sin(TAU*(xQ/lam - ph));
    const drawProbe=(xPx,yPx,col,lbl,draggable)=>{
      c.save();
      if(draggable){
        c.save(); c.globalAlpha=0.16; c.fillStyle=col;
        c.beginPath(); c.arc(xPx,yPx,12,0,TAU); c.fill(); c.restore();
      }
      if(!p.light) fillGlowDot(c, xPx, yPx, 6.2, col, 0.24, col, 2.0);
      else { c.fillStyle=col; c.beginPath(); c.arc(xPx,yPx,6.2,0,TAU); c.fill(); }
      c.fillStyle='#fff'; c.beginPath(); c.arc(xPx,yPx,2.4,0,TAU); c.fill();
      c.restore();
      c.font=`700 10.5px ${MONO}`; c.textAlign='center';
      c.fillStyle=col; c.fillText(lbl,xPx,yPx-13);
    };
    drawProbe(padL+xP*sc,mid-yP*scY,p.green,'P',false);
    drawProbe(padL+xQ*sc,mid-yQ*scY,p.amber,'Q',true);

    // Δx bracket
    const dxHi=(hv==='dx'||drag1Mode==='q')?1:0.62;
    c.save(); c.globalAlpha=dxHi;
    c.strokeStyle=p.amber; c.lineWidth=(hv==='dx'||drag1Mode==='q')?1.8:1.2;
    const by=compact1?topStart+24:topStart+20;
    c.beginPath(); c.moveTo(padL+xP*sc,by); c.lineTo(padL+xQ*sc,by);
    c.moveTo(padL+xP*sc,by-4); c.lineTo(padL+xP*sc,by+4);
    c.moveTo(padL+xQ*sc,by-4); c.lineTo(padL+xQ*sc,by+4); c.stroke();
    c.fillStyle=p.amber; c.font=`600 10.5px ${MONO}`; c.textAlign='center';
    c.fillText(`Δx = ${dx.toFixed(1)} cm`,padL+(xP+xQ)*sc/2,by-7);
    c.restore();

    if((hv==='amp'||drag1Mode==='amp') && (hl>0.03||drag1Mode==='amp')){
      const cx=padL+Math.min(usableW-40, ((ph+0.25)*lam % lam + lam)%lam * sc);
      drawCaliper(c, cx, mid, cx, mid-amp*scY, `A = ${amp.toFixed(1)} cm`, p.wave, drag1Mode==='amp'?1:hl);
    }
    if(hv==='lam' && hl>0.03){
      const c0=padL+2*sc, c1=Math.min(w-padR, c0+lam*sc);
      drawCaliper(c, c0, mid-amp*scY-16, c1, mid-amp*scY-16, `λ = ${lam.toFixed(1)} cm`, p.wave, hl);
    }
    c.fillStyle=p.label; c.font=`600 10.5px ${MONO}`; c.textAlign='left';
    c.fillText(T('m1CvYX'),padL+6,compact1?topStart-2:topStart+4);
  } else {
    /* Longitudinal Mode: Top = Particles, Bottom = Aligned Longitudinal y–x Graph (C = neg slope, R = pos slope!) */
    const splitY=Math.round(h*0.50);
    const partMid=topStart+(splitY-topStart)/2;
    const graphMid=splitY+(botEnd-splitY)/2;
    const scY=Math.min(18, (botEnd-splitY-24)/8.4);
    geom1={...geom1, padL, padR, usableW, topMid:graphMid, splitY:botEnd, sc, xP, xQ, scY};

    c.fillStyle=p.label; c.font=`600 10px ${MONO}`; c.textAlign='left';
    c.fillText(T('m1CvLong'),padL+4,compact1?topStart-2:topStart+4);

    // Compression glow bands & vertical guides linking particles to y–x zero-crossings!
    // Use modulo phase so C/R markers stay permanently visible across any elapsed time t!
    const tFrac=((ph)%1+1)%1;
    const maxK=Math.ceil(20/lam)+2;
    for(let k=-2;k<=maxK;k++){
      const cX=padL+(tFrac+k+0.5)*lam*sc;
      const rX=padL+(tFrac+k)*lam*sc;
      if(cX>padL && cX<w-padR){
        const cg=c.createRadialGradient(cX,partMid,4,cX,partMid,lam*sc*0.24);
        cg.addColorStop(0,p.light?'rgba(225,29,72,.13)':'rgba(251,113,133,.20)');
        cg.addColorStop(1,'rgba(225,29,72,0)');
        c.fillStyle=cg; c.fillRect(cX-lam*sc*0.26,topStart+12,lam*sc*0.52,splitY-topStart-18);
        c.strokeStyle=p.light?'rgba(225,29,72,.28)':'rgba(251,113,133,.32)';
        c.lineWidth=1; c.setLineDash([3,3]);
        c.beginPath(); c.moveTo(cX,partMid+38); c.lineTo(cX,graphMid); c.stroke(); c.setLineDash([]);
      }
      if(rX>padL && rX<w-padR){
        c.strokeStyle=p.light?'rgba(5,150,105,.24)':'rgba(52,211,153,.28)';
        c.lineWidth=1; c.setLineDash([3,3]);
        c.beginPath(); c.moveTo(rX,partMid+38); c.lineTo(rX,graphMid); c.stroke(); c.setLineDash([]);
      }
    }

    const cols=54, rows=4, spacing=usableW/cols, maxShift=amp*6.8;
    const colP=Math.round(xP*sc/spacing), colQ=Math.round(xQ*sc/spacing);
    let pPos=null, qPos=null;
    c.fillStyle=p.wave;
    c.beginPath();
    for(let r=0;r<rows;r++){
      const rowY=partMid-27+r*18;
      for(let i=0;i<=cols;i++){
        const x0=padL+i*spacing, xCm=(i*spacing)/sc;
        const disp=Math.sin(TAU*(xCm/lam - ph));
        const px=x0+disp*maxShift;
        if(r===1 && i===colP){pPos=[px,rowY]; continue;}
        if(r===1 && i===colQ){qPos=[px,rowY]; continue;}
        c.moveTo(px+2.5, rowY);
        c.arc(px,rowY,2.5,0,TAU);
      }
    }
    c.fill();
    if(pPos){c.fillStyle=p.green; c.beginPath(); c.arc(pPos[0],pPos[1],5.2,0,TAU); c.fill();}
    if(qPos){c.fillStyle=p.amber; c.beginPath(); c.arc(qPos[0],qPos[1],5.2,0,TAU); c.fill();}

    // Divider + Aligned Longitudinal Displacement–Distance Graph
    c.strokeStyle=p.axis; c.lineWidth=1;
    c.beginPath(); c.moveTo(0,splitY+0.5); c.lineTo(w,splitY+0.5);
    c.moveTo(padL,graphMid+0.5); c.lineTo(w-padR,graphMid+0.5); c.stroke();
    drawVRuler(c, padL, graphMid-4*scY, graphMid+4*scY, -4, 4, 4, 2, p, true);
    drawHRuler(c, padL, w-padR, botEnd, 0, 20, 5, 5, p, 'cm', false);

    if(S.ghost.m1){
      const g1=S.ghost.m1;
      const gPh=M.m1.run ? (g1.ph + (t - g1.t)*Math.max(0.05,g1.f1)) : g1.ph;
      c.save(); c.strokeStyle='rgba(242,230,208,.48)'; c.lineWidth=1.8; c.setLineDash([5,4]); c.beginPath();
      for(let px=0;px<=usableW;px+=2){
        const x=px/sc, y=g1.a1*Math.sin(TAU*(x/g1.l1 - gPh));
        px===0?c.moveTo(padL+px,graphMid-y*scY):c.lineTo(padL+px,graphMid-y*scY);
      }
      c.stroke(); c.setLineDash([]); c.restore();
    }
    c.beginPath();
    for(let px=0;px<=usableW;px+=2){
      const x=px/sc, y=amp*Math.sin(TAU*(x/lam - ph));
      px===0?c.moveTo(padL+px,graphMid-y*scY):c.lineTo(padL+px,graphMid-y*scY);
    }
    if(!p.light) strokeGlow(c, 2.5, p.wave, 0.22, 2.5, p.waveGlow);
    else { c.strokeStyle=p.wave; c.lineWidth=2.5; c.stroke(); }

    // Mark C (slope < 0) & R (slope > 0) right on the zero-crossings!
    c.font=`700 10.5px ${MONO}`; c.textAlign='center';
    for(let k=-2;k<=maxK;k++){
      const cX=padL+(tFrac+k+0.5)*lam*sc;
      const rX=padL+(tFrac+k)*lam*sc;
      if(cX>padL+10&&cX<w-padR-10){
        c.fillStyle=p.rose; c.beginPath(); c.arc(cX,graphMid,4.5,0,TAU); c.fill();
        c.fillText('C',cX,graphMid-10);
      }
      if(rX>padL+10&&rX<w-padR-10){
        c.fillStyle=p.green; c.beginPath(); c.arc(rX,graphMid,4.5,0,TAU); c.fill();
        c.fillText('R',rX,graphMid+18);
      }
    }
    c.font=`500 9.5px ${MONO}`; c.textAlign='right';
    c.fillStyle=p.rose; c.fillText(APP.lang==='zh'?'● C 密部（斜率 < 0）':'● C Compression (slope < 0)', w-padR, splitY+16);
    c.fillStyle=p.green; c.fillText(APP.lang==='zh'?'● R 疏部（斜率 > 0）':'● R Rarefaction (slope > 0)', w-padR, splitY+30);
  }
}

/* ---------- 2. 7.3 DOPPLER EFFECT (WAVEFRONTS / FREQUENCY GRAPHS) ---------- */

let drag1Mode=null;
export function bindDrag1() {
function hitQ1(x,y){
  if(S.m1Mode==='cro'||S.view1!=='yx')return false;
  const qx=geom1.padL+geom1.xQ*geom1.sc;
  return Math.abs(x-qx)<20 && y<geom1.splitY;
}
canvases.m1.addEventListener('pointerdown',e=>{
  if(S.m1Mode==='cro')return;
  const r=canvases.m1.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
  if(S.view1==='int'){
    drag1Mode='r'; canvases.m1.setPointerCapture(e.pointerId); applyDrag1(x,y); return;
  }
  if(S.view1!=='yx')return;
  drag1Mode=hitQ1(x,y)?'q':'amp';
  canvases.m1.setPointerCapture(e.pointerId);
  applyDrag1(x,y);
});
canvases.m1.addEventListener('pointermove',e=>{
  if(S.m1Mode==='cro'){canvases.m1.style.cursor='default'; return;}
  const r=canvases.m1.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
  if(drag1Mode){applyDrag1(x,y); return;}
  if(S.view1==='int'){canvases.m1.style.cursor='ew-resize'; return;}
  if(S.view1!=='yx'){canvases.m1.style.cursor='default'; return;}
  canvases.m1.style.cursor=hitQ1(x,y)?'ew-resize':'ns-resize';
});
function applyDrag1(x,y){
  if(drag1Mode==='r'){
    const val=Math.round(Math.max(0.5,Math.min(5.0,(x-geom1.srcX)/(geom1.rPxPerM||60)))*10)/10;
    if(val!==S.r1){
      S.r1=val; $('s1r').value=val.toFixed(1); paintSlider($('s1r'));
      SFX.tick(760+val*60); hooks.upd?.('m1'); setDynPill('m1',`r = ${val.toFixed(1)} m · I = ${(S.P1/(4*Math.PI*val*val)).toFixed(2)} W/m²`, true);
    }
  } else if(drag1Mode==='q'){
    const rawDx=Math.max(0,Math.min(16,(x-geom1.padL)/geom1.sc - geom1.xP));
    const snapDx=Math.round(rawDx*2)/2;
    const {val, snapped}=applyMagneticSnap($('s1dx'), snapDx);
    if(val!==S.dx1){
      S.dx1=val; $('s1dx').value=String(val); paintSlider($('s1dx'));
      if(snapped)SFX.detent(); else SFX.tick(860);
      hooks.upd?.('m1'); setDynPill('m1',`Δx = ${val.toFixed(1)} cm · Δφ = ${((val/S.l1)*360).toFixed(0)}°`, true);
    }
  } else {
    const scY=geom1.scY||22;
    const val=Math.round(Math.min(4,Math.max(0.5,Math.abs(geom1.topMid-y)/scY))*10)/10;
    if(val!==S.a1){
      S.a1=val; $('s1a').value=val.toFixed(1); paintSlider($('s1a'));
      SFX.tick(760+val*90); hooks.upd?.('m1'); setDynPill('m1',`A = ${val.toFixed(1)} cm · I/I₀ = ${Math.pow(val/2,2).toFixed(2)}×`, true);
    }
  }
}
['pointerup','pointercancel'].forEach(ev=>canvases.m1.addEventListener(ev,()=>{
  if(drag1Mode){drag1Mode=null; refreshDynDefault('m1');}
}));
}
