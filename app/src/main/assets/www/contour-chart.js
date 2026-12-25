/* Contour chart: sales on top, profit below, and the costs between them drawn as layers.
   Plain-JavaScript adaptation of the "Contour Line Chart" React component from 21st.dev. No dependencies. */
window.ContourChart=(()=>{
'use strict';
const LAYERS=8,STEPS=14,HEIGHT=300,PAD={top:18,right:16,bottom:32};
const SALES='#167044',PROFIT='#d98a1f',LOW=[232,190,150],HIGH=[22,112,68];
const calm=matchMedia('(prefers-reduced-motion: reduce)');
let stop=()=>{};

// Monotone curve: smooth, but never rises above or dips below the real daily figures.
function smooth(xs,ys){
 const n=xs.length;if(n<2)return ys.slice();
 const slope=[],tangent=[],out=[];
 for(let i=0;i<n-1;i++)slope.push((ys[i+1]-ys[i])/(xs[i+1]-xs[i]));
 for(let i=0;i<n;i++){
  const a=slope[i-1]??slope[i],b=slope[i]??slope[i-1];
  tangent.push(a*b<=0?0:2*a*b/(a+b));
 }
 for(let i=0;i<n-1;i++)for(let s=0;s<STEPS;s++){
  const t=s/STEPS,h=xs[i+1]-xs[i],t2=t*t,t3=t2*t;
  out.push((2*t3-3*t2+1)*ys[i]+(t3-2*t2+t)*h*tangent[i]+(3*t2-2*t3)*ys[i+1]+(t3-t2)*h*tangent[i+1]);
 }
 out.push(ys[n-1]);return out;
}
function scale(points){
 const values=points.flatMap(p=>[p.sales,p.profit]),min=Math.min(0,...values),max=Math.max(100,...values);
 const raw=(max-min)/4,unit=10**Math.floor(Math.log10(raw)),step=[1,2,2.5,5,10].map(x=>x*unit).find(x=>x>=raw);
 const ticks=[];for(let v=Math.floor(min/step)*step;v<max+step;v+=step)ticks.push(Math.round(v*100)/100);
 return ticks;
}

/* points: [{date,label,sales,profit}] in date order. money: formats an amount. */
function mount(host,points,{money}){
 stop();
 if(!host||points.length<2)return;
 const canvas=document.createElement('canvas'),tip=document.createElement('div');
 canvas.tabIndex=0;canvas.setAttribute('role','img');
 canvas.setAttribute('aria-label','Sales and estimated profit by day. Use the left and right arrow keys to read each day. The same figures are in the table below.');
 tip.className='contour-tip';tip.hidden=true;tip.setAttribute('role','status');
 host.replaceChildren(canvas,tip);
 const ctx=canvas.getContext('2d'),ticks=scale(points),low=ticks[0],high=ticks[ticks.length-1];
 const font=getComputedStyle(host).fontFamily;
 const first=Date.parse(points[0].date),span=Date.parse(points[points.length-1].date)-first;
 let width=0,left=0,xs=[],curveX=[],sales=[],profit=[],active=-1,frame=0,last=0,phase=0,visible=true;
 const y=v=>PAD.top+(HEIGHT-PAD.top-PAD.bottom)*(1-(v-low)/(high-low));
 const axisText=v=>(v<0?'−':'')+'$'+Math.abs(v).toLocaleString('en-US');

 function resize(){
  width=host.clientWidth;if(!width)return;
  const dpr=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(HEIGHT*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.font='12px '+font;left=Math.ceil(Math.max(...ticks.map(t=>ctx.measureText(axisText(t)).width)))+12;
  xs=points.map(p=>left+(Date.parse(p.date)-first)/span*(width-left-PAD.right));
  curveX=xs.slice(0,-1).flatMap((x,i)=>Array.from({length:STEPS},(_,s)=>x+(xs[i+1]-x)*s/STEPS)).concat(xs[xs.length-1]);
  sales=smooth(xs,points.map(p=>y(p.sales)));profit=smooth(xs,points.map(p=>y(p.profit)));
  draw();if(active>=0)select(active);
 }
 function path(ys,back){
  ctx.beginPath();ys.forEach((v,i)=>i?ctx.lineTo(curveX[i],v):ctx.moveTo(curveX[i],v));
  if(back)for(let i=back.length-1;i>=0;i--)ctx.lineTo(curveX[i],back[i]);
 }
 function draw(){
  ctx.clearRect(0,0,width,HEIGHT);ctx.font='12px '+font;ctx.lineWidth=1;
  ctx.textAlign='right';ctx.textBaseline='middle';
  for(const t of ticks){
   ctx.strokeStyle=t===0?'#879389':'#e6ebe8';ctx.beginPath();ctx.moveTo(left,y(t));ctx.lineTo(width-PAD.right,y(t));ctx.stroke();
   ctx.fillStyle='#55625b';ctx.fillText(axisText(t),left-8,y(t));
  }
  // Only the inner layers drift. The two outer lines are the data and stay still.
  const level=k=>sales.map((s,i)=>{
   const f=k/LAYERS,gap=profit[i]-s,drift=k===0||k===LAYERS?0:Math.sin(phase+i*.05+k*.6)*Math.min(2.5,Math.abs(gap)/LAYERS*.35);
   return profit[i]-gap*f+drift;
  });
  let below=level(0);
  for(let k=1;k<=LAYERS;k++){
   const above=level(k),mix=(k-1)/(LAYERS-1),rgb=LOW.map((c,i)=>Math.round(c+(HIGH[i]-c)*mix));
   path(above,below);ctx.closePath();ctx.fillStyle=`rgba(${rgb},${.3+.12*mix})`;ctx.fill();
   if(k<LAYERS){path(above);ctx.strokeStyle=`rgba(${rgb},.65)`;ctx.lineWidth=1;ctx.stroke();}
   below=above;
  }
  ctx.lineJoin='round';ctx.lineWidth=2.5;
  path(profit);ctx.strokeStyle=PROFIT;ctx.stroke();
  path(sales);ctx.strokeStyle=SALES;ctx.stroke();
  // Date labels: as many as fit, always including the last day.
  ctx.textBaseline='top';ctx.fillStyle='#55625b';let edge=Infinity;
  for(let i=points.length-1;i>=0;i--){
   const w=ctx.measureText(points[i].label).width,x=Math.min(width-w/2-2,Math.max(w/2,xs[i]));
   if(x+w/2+14>edge)continue;
   ctx.textAlign='center';ctx.fillText(points[i].label,x,HEIGHT-PAD.bottom+10);edge=x-w/2;
  }
  if(active>=0){
   ctx.strokeStyle='#879389';ctx.lineWidth=1;ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(xs[active],PAD.top);ctx.lineTo(xs[active],HEIGHT-PAD.bottom);ctx.stroke();ctx.setLineDash([]);
  }
  points.forEach((p,i)=>{
   if(points.length>16&&i!==active)return;
   for(const [v,color] of [[p.profit,PROFIT],[p.sales,SALES]]){
    ctx.beginPath();ctx.arc(xs[i],y(v),i===active?6:4,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
   }
  });
 }
 function select(i){
  active=i;
  if(i<0){tip.hidden=true;draw();return;}
  const p=points[i],line=(name,value,color='')=>{
   const row=document.createElement('div'),label=document.createElement('span'),amount=document.createElement('strong');
   if(color){const key=document.createElement('i');key.style.background=color;label.append(key);}
   label.append(name);amount.textContent=money(value);row.append(label,amount);return row;
  };
  const title=document.createElement('b');title.textContent=p.label;
  tip.replaceChildren(title,line('Sales',p.sales,SALES),line('Costs',p.sales-p.profit),line('Profit',p.profit,PROFIT));
  tip.hidden=false;
  const w=tip.offsetWidth,x=xs[i]+14+w>width?xs[i]-w-14:xs[i]+14;
  tip.style.left=Math.max(0,Math.min(width-w,x))+'px';
  draw();
 }
 const nearest=e=>{const x=e.clientX-canvas.getBoundingClientRect().left;return xs.reduce((best,v,i)=>Math.abs(v-x)<Math.abs(xs[best]-x)?i:best,0)};
 const point=e=>{const i=nearest(e);if(i!==active)select(i)};
 canvas.addEventListener('pointermove',point);
 canvas.addEventListener('pointerdown',point);
 // After a tap the figures stay on screen; with a mouse they go when it leaves.
 canvas.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')select(-1)});
 canvas.addEventListener('blur',()=>select(-1));
 canvas.addEventListener('keydown',e=>{
  const end=points.length-1,to={ArrowLeft:active<0?end:Math.max(0,active-1),ArrowRight:active<0?0:Math.min(end,active+1),Home:0,End:end,Escape:-1}[e.key];
  if(to===undefined)return;e.preventDefault();select(to);
 });

 // About 20 frames a second, and none while off screen, to spare the phone's battery.
 function tick(now){
  if(!host.isConnected){stop();return;}
  frame=requestAnimationFrame(tick);
  if(now-last<50)return;
  phase+=Math.min(.1,(now-last)/1000)*.9;last=now;draw();
 }
 function play(){cancelAnimationFrame(frame);if(visible&&!calm.matches)frame=requestAnimationFrame(tick);}
 const sized=new ResizeObserver(resize),seen=new IntersectionObserver(([e])=>{visible=e.isIntersecting;play()});
 stop=()=>{cancelAnimationFrame(frame);sized.disconnect();seen.disconnect();calm.removeEventListener('change',play);stop=()=>{}};
 calm.addEventListener('change',play);resize();sized.observe(host);seen.observe(host);
}
return {mount,unmount:()=>stop()};
})();
