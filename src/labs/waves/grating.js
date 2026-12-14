import { MONO, TAU } from "../../core/dom.js";
import { SFX } from "../../core/audio.js";
import { APP, S, V, canvases, hooks } from "../../core/state.js";
import { T } from "../../core/i18n.js";
import { nmColor } from "../../core/theme.js";
import { pal } from "../../render/palette.js";
import { drawGrid, drawCaliper } from "../../render/instruments.js";
import { ensureCanvas } from "../../ui/stage-shell.js";
import { setDynPill, refreshDynDefault } from "../../ui/dyn-pill.js";

let rays7=[], spots7=[];
export function d7(){
  const v=ensureCanvas('m7'); if(!v)return;
  const {ctx:c,w,h}=v; c.clearRect(0,0,w,h);
  const p=pal('m7'), hl=V('hl'), hv=S.hlVar;
  drawGrid(c,w,h,p,40);
  const Nval=V('N7'), lVal=V('l7'), D7val=V('D7');
  const d_m=1/(Nval*1000), lam=lVal*1e-9;

  /* --- VIEW 2: FLAT SCREEN WAVELENGTH LAB (CIE 8.4(2): 2y, D, tan θ = y/D!) --- */
  if(S.view7==='screen'){
    const compact7=h<320;
    const gx=Math.round(w*0.18);
    const topY=compact7?48:68, botY=compact7?(h-20):(h-30);
    const cy=compact7?Math.round((topY+botY)/2):(h/2+12), halfH=(botY-topY)/2;
    const minSx=gx+(compact7?84:110), maxSx=Math.round(w*(w<460?0.56:0.68));
    const scrX=Math.round(minSx + ((D7val-0.5)/2.5)*(maxSx-minSx));
    let pxPerM=Math.max(compact7?34:55, (scrX-gx)/D7val);
    const nMaxPre=Math.min(5, Math.floor(d_m/lam));
    if(compact7 && nMaxPre>=1){
      const refOrd=Math.min(2, nMaxPre);
      const sinRef=Math.min(0.95, (refOrd*lam)/d_m);
      const yRef=D7val*Math.tan(Math.asin(sinRef));
      pxPerM=Math.min(pxPerM, (halfH-14)/Math.max(0.05, yRef));
    }

    // Axis & incident beam
    c.strokeStyle='rgba(203,213,225,.10)'; c.lineWidth=1;
    c.beginPath(); c.moveTo(16,cy+0.5); c.lineTo(scrX,cy+0.5); c.stroke();
    const incCol=S.m7Mode==='white'?'#ffffff':nmColor(lVal);
    c.save(); c.shadowColor=incCol; c.shadowBlur=14;
    c.strokeStyle=incCol; c.lineWidth=3.4;
    c.beginPath(); c.moveTo(16,cy); c.lineTo(gx-5,cy); c.stroke(); c.restore();

    // Grating
    const grH=compact7?42:60;
    c.fillStyle='#1e293b'; c.fillRect(gx-5,cy-grH,10,grH*2);
    c.strokeStyle='#34d399'; c.lineWidth=1.2;
    for(let y=-(grH-10);y<=grH-10;y+=7){c.beginPath(); c.moveTo(gx-4,cy+y); c.lineTo(gx+4,cy+y); c.stroke();}

    // Flat screen strip
    c.fillStyle='#0c1322'; c.fillRect(scrX-2,topY,10,botY-topY);
    c.strokeStyle='rgba(203,213,225,.24)'; c.lineWidth=1; c.strokeRect(scrX-2,topY,10,botY-topY);

    spots7=[];
    const col=S.m7Mode==='white'?'#ffffff':nmColor(lVal);
    const nMax=Math.min(5, Math.floor(d_m/lam));
    if(S.selOrd7>nMax)S.selOrd7=Math.max(1,nMax);

    c.save(); c.globalCompositeOperation='lighter';
    for(let n=-nMax;n<=nMax;n++){
      const sinTh=(n*lam)/d_m;
      if(Math.abs(sinTh)>=0.98)continue;
      const th=Math.asin(sinTh), yM=D7val*Math.tan(th);
      const py=cy - yM*pxPerM;
      if(py<topY+4 || py>botY-4)continue;
      const isSel=Math.abs(n)===S.selOrd7 && n!==0;
      spots7.push({n, th, yM, x:scrX+3, y:py});
      c.shadowColor=col; c.shadowBlur=isSel?18:10;
      c.strokeStyle=col; c.lineWidth=isSel?2.4:(n===0?2.6:1.6);
      c.globalAlpha=isSel?0.95:(n===0?0.9:0.55);
      c.beginPath(); c.moveTo(gx,cy); c.lineTo(scrX+3,py); c.stroke();
      c.fillStyle=col; c.beginPath(); c.arc(scrX+3,py,isSel?6:4.5,0,TAU); c.fill();
      c.fillStyle='#fff'; c.beginPath(); c.arc(scrX+3,py,2,0,TAU); c.fill();
    }
    c.restore();

    // Symmetric 2y caliper for selected order (offset cleanly right of n labels)!
    const posSpot=spots7.find(s=>s.n===S.selOrd7), negSpot=spots7.find(s=>s.n===-S.selOrd7);
    if(posSpot && negSpot){
      const calX=scrX+(compact7?42:48);
      drawCaliper(c, calX, posSpot.y, calX, negSpot.y, `2y${S.selOrd7}=${(2*Math.abs(posSpot.yM)).toFixed(2)}m`, '#fbbf24', 0.95);
    }
    // Distance D caliper
    drawCaliper(c, gx, botY-10, scrX, botY-10, `D = ${D7val.toFixed(1)} m`, '#38bdf8', hv==='D7'?1:0.8);

    // Order labels on screen
    c.font=`600 9.5px ${MONO}`; c.textAlign='left';
    spots7.forEach(s=>{
      c.fillStyle=Math.abs(s.n)===S.selOrd7?'#fbbf24':'rgba(203,213,225,.7)';
      c.fillText(`n=${s.n}`, scrX+10, s.y+3);
    });

    // Right-corner inset: sin θ vs n linear graph (gradient = λ/d)!
    if(w>560){
      const iw=Math.min(180, w-scrX-108), ih=120;
      if(iw>110){
        const ix=w-iw-16, iy=topY+10;
        c.fillStyle='rgba(12,16,28,.76)'; c.strokeStyle='rgba(255,255,255,.14)'; c.lineWidth=1;
        c.beginPath(); c.roundRect(ix,iy,iw,ih,12); c.fill(); c.stroke();
        const px0=ix+28, py0=iy+22, pw=iw-40, ph=ih-42;
        c.strokeStyle='rgba(203,213,225,.18)';
        c.beginPath(); c.moveTo(px0,py0); c.lineTo(px0,py0+ph); c.lineTo(px0+pw,py0+ph); c.stroke();
        const nSpan=Math.max(2,nMax);
        c.strokeStyle=col; c.lineWidth=1.8; c.beginPath();
        c.moveTo(px0,py0+ph);
        const sinEnd=Math.min(1, nSpan*lam/d_m);
        c.lineTo(px0+pw, py0+ph-sinEnd*ph); c.stroke();
        for(let n=0;n<=nMax;n++){
          const sn=(n*lam)/d_m;
          c.fillStyle=n===S.selOrd7?'#fbbf24':col;
          c.beginPath(); c.arc(px0+(n/nSpan)*pw, py0+ph-sn*ph, n===S.selOrd7?4.2:3, 0, TAU); c.fill();
        }
        c.fillStyle='#e2e8f0'; c.font=`600 9px ${MONO}`; c.textAlign='center';
        c.fillText(APP.lang==='zh'?'sin θ–n 线性图（斜率 λ/d）':'sin θ vs n (m = λ/d)', ix+iw/2, iy+13);
        c.fillStyle='rgba(148,163,184,.6)'; c.fillText('0', px0, py0+ph+12); c.fillText(`n=${nSpan}`, px0+pw, py0+ph+12);
      }
    }
    return;
  }

  /* --- VIEW 1: ANGULAR PROTRACTOR --- */
  const gx=Math.round(w*0.24), cy=h/2+10;
  const Rarc=Math.min(w-gx-98,h*0.41);

  c.strokeStyle='rgba(203,213,225,.12)'; c.lineWidth=2;
  c.beginPath(); c.arc(gx,cy,Rarc,-Math.PI/2+0.03,Math.PI/2-0.03); c.stroke();
  c.strokeStyle='rgba(203,213,225,.11)'; c.lineWidth=1;
  c.beginPath();
  for(let deg=-85;deg<=85;deg+=5){
    const rad=deg*Math.PI/180, isMajor=(deg%15===0);
    const r0=Rarc-(isMajor?8:4), r1=Rarc+(isMajor?3:1);
    c.moveTo(gx+r0*Math.cos(rad),cy-r0*Math.sin(rad));
    c.lineTo(gx+r1*Math.cos(rad),cy-r1*Math.sin(rad));
  }
  c.stroke();
  c.fillStyle='rgba(148,163,184,.44)'; c.font=`500 9.5px ${MONO}`; c.textAlign='center';
  [-60,-30,30,60].forEach(deg=>{
    const rad=deg*Math.PI/180;
    c.fillText(`${deg>0?'+':''}${deg}°`, gx+(Rarc-24)*Math.cos(rad), cy-(Rarc-24)*Math.sin(rad)+3);
  });

  c.strokeStyle='rgba(203,213,225,.09)'; c.lineWidth=1;
  c.beginPath(); c.moveTo(20,cy+0.5); c.lineTo(gx+Rarc,cy+0.5); c.stroke();

  const incCol=S.m7Mode==='white'?'#ffffff':nmColor(lVal);
  c.save(); c.shadowColor=incCol; c.shadowBlur=hv==='lam'?24:15;
  c.strokeStyle=incCol; c.lineWidth=hv==='lam'?5:3.6;
  c.beginPath(); c.moveTo(22,cy); c.lineTo(gx-5,cy); c.stroke();
  c.restore();
  c.fillStyle='rgba(148,163,184,.68)'; c.font=`600 10px ${MONO}`; c.textAlign='left';
  c.fillText(S.m7Mode==='white'?T('m7CvWhite'):T('m7CvMono'),24,cy-14);

  c.fillStyle='#1e293b'; c.fillRect(gx-5,cy-72,10,144);
  c.strokeStyle=hv==='d'?'#fbbf24':'#34d399'; c.lineWidth=hv==='d'?1.8:1.2;
  for(let y=-58;y<=58;y+=7){c.beginPath(); c.moveTo(gx-4,cy+y); c.lineTo(gx+4,cy+y); c.stroke();}
  c.fillStyle='rgba(203,213,225,.82)'; c.font=`600 10px ${MONO}`; c.textAlign='center';
  c.fillText(`${T('m7CvGr')} (${Math.round(Nval)}${APP.lang==='zh'?' 线/mm':'/mm'})`,gx,cy+92);

  rays7=[];
  if(S.m7Mode==='mono'){
    const col=nmColor(lVal);
    const maxScan=Math.min(10, Math.ceil(d_m/lam));
    c.save(); c.globalCompositeOperation='lighter';
    for(let n=-maxScan;n<=maxScan;n++){
      const sinTh=(n*lam)/d_m;
      if(Math.abs(sinTh)>=0.999)continue;
      const edgeAlpha=Math.min(1, (1 - Math.abs(sinTh)) / 0.08);
      const th=Math.asin(sinTh);
      const ex=gx+Rarc*Math.cos(th), ey=cy-Rarc*Math.sin(th);
      const isHov=S.hoverOrder7===n;
      const dim=(S.hoverOrder7!==null && !isHov)?0.35:1;
      rays7.push({n, th, gx, cy, ex, ey});
      c.globalAlpha=edgeAlpha*dim;
      c.shadowColor=col; c.shadowBlur=(isHov?24:14)*edgeAlpha;
      c.strokeStyle=col; c.lineWidth=isHov?3.6:(n===0?2.8:2);
      c.beginPath(); c.moveTo(gx,cy); c.lineTo(ex,ey); c.stroke();
      c.fillStyle=col; c.beginPath(); c.arc(ex,ey,isHov?7.5:(n===0?6:4.8),0,TAU); c.fill();
      c.fillStyle='#fff'; c.beginPath(); c.arc(ex,ey,isHov?2.8:2,0,TAU); c.fill();
    }
    c.restore();

    for(const r of rays7){
      const sinTh=(r.n*lam)/d_m;
      if(Math.abs(sinTh)>=0.995)continue;
      const edgeAlpha=Math.min(1, (1 - Math.abs(sinTh)) / 0.08);
      const isHov=S.hoverOrder7===r.n;
      const lx=gx+(Rarc+22)*Math.cos(r.th), ly=cy-(Rarc+22)*Math.sin(r.th);
      c.fillStyle=isHov?'#ffffff':`rgba(226,232,240,${(edgeAlpha*(S.hoverOrder7!==null?0.45:0.9)).toFixed(3)})`;
      c.font=`${isHov?700:600} 10.5px ${MONO}`; c.textAlign='left';
      c.fillText(`n=${r.n} (${(r.th*180/Math.PI).toFixed(1)}°)`,lx-4,ly+3.5);
    }

    const arcOrder=(S.hoverOrder7!==null && S.hoverOrder7!==0)?S.hoverOrder7:1;
    const arcSin=(arcOrder*lam)/d_m;
    if(Math.abs(arcSin)<0.99){
      const thA=Math.asin(arcSin);
      c.strokeStyle=(hv==='th'||S.hoverOrder7!==null)?'#fbbf24':'rgba(251,191,36,.68)';
      c.lineWidth=(hv==='th'||S.hoverOrder7!==null)?2.2:1.4;
      c.beginPath();
      if(thA>0)c.arc(gx,cy,58,-thA,0); else c.arc(gx,cy,58,0,-thA);
      c.stroke();
      c.fillStyle='#fbbf24'; c.font=`700 11px ${MONO}`;
      c.fillText(`θ${Math.abs(arcOrder)}`,gx+64,cy+(thA>0?-10:18));
    }
  } else {
    c.save(); c.globalCompositeOperation='lighter';
    c.shadowColor='#ffffff'; c.shadowBlur=14;
    c.strokeStyle='#ffffff'; c.lineWidth=3.2;
    c.beginPath(); c.moveTo(gx,cy); c.lineTo(gx+Rarc,cy); c.stroke();
    c.fillStyle='#ffffff'; c.beginPath(); c.arc(gx+Rarc,cy,6,0,TAU); c.fill();

    const maxPossible=Math.min(4,Math.floor(d_m/400e-9));
    for(let n=1;n<=maxPossible;n++){
      for(const sgn of [1,-1]){
        for(let wl=400;wl<=700;wl+=8){
          const sinTh=(n*wl*1e-9)/d_m;
          if(sinTh>=0.996)continue;
          const edgeAlpha=Math.min(1, (1-sinTh)/0.07);
          const th=sgn*Math.asin(sinTh);
          const ex=gx+Rarc*Math.cos(th), ey=cy-Rarc*Math.sin(th);
          const col=nmColor(wl);
          c.shadowBlur=0; c.strokeStyle=col; c.lineWidth=1.8; c.globalAlpha=0.45*edgeAlpha;
          c.beginPath(); c.moveTo(gx,cy); c.lineTo(ex,ey); c.stroke();
          c.globalAlpha=0.95*edgeAlpha; c.fillStyle=col; c.beginPath(); c.arc(ex,ey,3.2,0,TAU); c.fill();
        }
      }
    }
    c.restore();
    c.fillStyle='#f8fafc'; c.font=`600 10.5px ${MONO}`; c.textAlign='left';
    c.fillText(T('m7CvZero'),gx+Rarc+12,cy+3.5);
    const maxPossible2=Math.min(4,Math.floor(d_m/400e-9));
    for(let n=1;n<=maxPossible2;n++){
      for(const sgn of [1,-1]){
        const sinMid=(n*550e-9)/d_m;
        if(sinMid<=0.98){
          const th=sgn*Math.asin(sinMid);
          const lx=gx+(Rarc+18)*Math.cos(th), ly=cy-(Rarc+18)*Math.sin(th);
          c.fillStyle='#fbbf24'; c.fillText(`n=${sgn*n}`,lx,ly+3.5);
        }
      }
    }
  }
}


export function bindDrag7() {
canvases.m7.addEventListener('pointerdown',e=>{
  if(APP.activeMod!=='m7'||S.view7!=='screen'||S.m7Mode!=='mono')return;
  const r=canvases.m7.getBoundingClientRect(), mx=e.clientX-r.left, my=e.clientY-r.top;
  let best=null, bestD=26;
  for(const sp of spots7){
    if(sp.n===0)continue;
    const d=Math.hypot(mx-sp.x, my-sp.y);
    if(d<bestD){bestD=d; best=sp;}
  }
  if(best){
    S.selOrd7=Math.abs(best.n);
    SFX.detent(); hooks.upd?.('m7');
    setDynPill('m7', `n = ±${S.selOrd7} · 2y = ${(2*Math.abs(best.yM)).toFixed(2)} m · θ = ${(Math.abs(best.th)*180/Math.PI).toFixed(1)}°`, true, true);
  }
});
canvases.m7.addEventListener('pointermove',e=>{
  if(APP.activeMod!=='m7'||S.m7Mode!=='mono'){S.hoverOrder7=null; return;}
  const r=canvases.m7.getBoundingClientRect(), mx=e.clientX-r.left, my=e.clientY-r.top;
  if(S.view7==='screen'){
    const hit=spots7.some(sp=>sp.n!==0 && Math.hypot(mx-sp.x,my-sp.y)<26);
    canvases.m7.style.cursor=hit?'pointer':'default';
    return;
  }
  let best=null, bestDist=18;
  for(const ray of rays7){
    const dx=ray.ex-ray.gx, dy=ray.ey-ray.cy, len2=dx*dx+dy*dy||1;
    const t=Math.max(0.08,Math.min(1.08,((mx-ray.gx)*dx+(my-ray.cy)*dy)/len2));
    const dist=Math.hypot(mx-(ray.gx+t*dx), my-(ray.cy+t*dy));
    if(dist<bestDist){bestDist=dist; best=ray;}
  }
  const nextOrder=best?best.n:null;
  if(nextOrder!==S.hoverOrder7){
    S.hoverOrder7=nextOrder;
    canvases.m7.style.cursor=best?'pointer':'default';
    if(best){
      SFX.tick(900+Math.abs(best.n)*120);
      setDynPill('m7', `n = ${best.n} · θ = ${(best.th*180/Math.PI).toFixed(1)}° · d sin θ = ${best.n}λ`, true, true);
    } else {
      refreshDynDefault('m7');
    }
  }
});
canvases.m7.addEventListener('pointerleave',()=>{
  if(S.hoverOrder7!==null){S.hoverOrder7=null; refreshDynDefault('m7');}
});
}
