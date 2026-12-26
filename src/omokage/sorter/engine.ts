// @ts-nocheck
// The inbox sorter: one thing at a time, each one lights part of the little dragon. A plain canvas engine, so it stays smooth on the phone;
// Sorter.tsx owns the data (it is told what was filed, made, archived or skipped) and draws the few real controls on top.
const TAU=Math.PI*2,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),hyp=Math.hypot;
const eo=t=>1-(1-cl(t))**3,eio=t=>{t=cl(t);return t*t*(3-2*t)},back=t=>{t=cl(t);const c=.35;return 1+(c+1)*(t-1)**3+c*(t-1)**2};
const NIGHT={ink:'#F1EEE7',soft:'rgba(241,238,231,',acc:'#DCC48F',veil:'rgba(46,52,72,',a:['#3A4159','#4A5169','#5F657D','#747990'],b:['#414A69','#565F80','#777B97','#9A929F']},DAY={day:1,ink:'#2B3247',soft:'rgba(43,50,71,',acc:'#A47C35',veil:'rgba(233,238,245,',a:['#F4F7FA','#E9EEF5','#E1E8F1','#D8E0EB'],b:['#F8F8F7','#F1F0F0','#EFE9E6','#EADFD9']};
const SANS='-apple-system,"SF Pro Text",Inter,system-ui,sans-serif';
/* sound: soft bells, made on the spot */
let ac,mute=false,bus;const PEN=[0,2,4,7,9];const audio=()=>{if(ac){ac.state!=='running'&&ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A;bus=ac.createGain();bus.gain.value=.3;const d=ac.createDelay(1),f=ac.createGain(),lp=ac.createBiquadFilter();d.delayTime.value=.19;f.gain.value=.34;lp.frequency.value=2300;bus.connect(ac.destination);bus.connect(d);d.connect(lp);lp.connect(f);f.connect(d);f.connect(ac.destination)};
const bell=(n,v=.2,o=0,len=1.3)=>{if(!ac||mute)return;const t=ac.currentTime+o,f=261.6*2**((PEN[((n%5)+5)%5]+12*Math.floor(n/5))/12);for(const[m,a,l]of[[1,1,1],[2.01,.35,.6],[3.98,.12,.3]]){const s=ac.createOscillator(),e=ac.createGain();s.frequency.value=f*m;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v*a,t+.006);e.gain.exponentialRampToValueAtTime(.0001,t+len*l);s.connect(e);e.connect(bus);s.start(t);s.stop(t+len*l+.05)}};
const whoosh=(v=.12,hi=1400,len=.35)=>{if(!ac||mute)return;const n=ac.sampleRate*len|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.sin(i/n*Math.PI);const s=ac.createBufferSource(),f=ac.createBiquadFilter(),e=ac.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=hi;e.gain.value=v;s.connect(f);f.connect(e);e.connect(bus);s.start()};
const chord=()=>[0,2,4,5,7,9,10].forEach((n,i)=>bell(n,.17,i*.09,2.6));

const rgba=(h,a)=>{const n=parseInt(h.slice(1),16);return`rgba(${n>>16},${n>>8&255},${n&255},${a})`};
const lit=(h,k)=>{const n=parseInt(h.slice(1),16),f=v=>Math.round(k>0?v+(255-v)*k:v*(1+k));return`rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`};

const wrap=(q,s,mw,max)=>{const o=[];for(const L of s.split('\n')){let l='';for(const w of L.split(' ')){const t=l?l+' '+w:w;if(l&&q.measureText(t).width>mw){o.push(l);l=w}else l=t}o.push(l)}if(o.length>max){o.length=max;o[max-1]=o[max-1].replace(/\W*$/,'')+'…'}return o};

const RR=(q,x,y,w,h,r,c)=>{q.beginPath();q.roundRect(x,y,w,h,r);if(c){q.fillStyle=c;q.fill()}};
const cover=(q,m,x,y,w,h)=>{q.fillStyle='#E4E8EF';q.fillRect(x,y,w,h);if(!m?.naturalWidth)return;const k=Math.max(w/m.naturalWidth,h/m.naturalHeight),a=m.naturalWidth*k,b=m.naturalHeight*k;q.drawImage(m,x+(w-a)/2,y+(h-b)/2,a,b)};
/** up to four pictures filling a box */
const grid=(q,ms,x,y,w,h)=>{const n=Math.min(4,ms.length),G=3,s=(w-G)/2,t=(h-G)/2;if(n===1)cover2(q,ms[0],x,y,w,h);else if(n===2){cover2(q,ms[0],x,y,s,h);cover2(q,ms[1],x+s+G,y,s,h)}else if(n===3){cover2(q,ms[0],x,y,s,h);cover2(q,ms[1],x+s+G,y,s,t);cover2(q,ms[2],x+s+G,y+t+G,s,t)}else ms.slice(0,4).forEach((m,i)=>cover2(q,m,x+(i%2)*(s+G),y+(i>>1)*(t+G),s,t))};
const cover2=(q,m,x,y,w,h)=>{q.save();q.beginPath();q.rect(x,y,w,h);q.clip();cover(q,m,x,y,w,h);q.restore()};
/** A thing from the inbox, drawn as what it is: a photo, a post, a link or a note. Redrawn as its pictures arrive. */
const cardOf=o=>{const PAD=26,K=Math.min(3,window.devicePixelRatio||2),mk=(w,h,bg,r)=>{const c=o.cv||(o.cv=document.createElement('canvas'));c.width=(w+PAD*2)*K;c.height=(h+PAD*2)*K;const q=c.getContext('2d');q.scale(K,K);q.translate(PAD,PAD);q.shadowColor='rgba(30,36,60,.2)';q.shadowBlur=8.4*K;q.shadowOffsetY=2.4*K;RR(q,0,0,w,h,r,bg);q.shadowColor='transparent';q.beginPath();q.roundRect(0,0,w,h,r);q.clip();o.cw=w;o.ch=h;o.pad=PAD;q.textBaseline='middle';return q};
 const T=document.createElement('canvas').getContext('2d'),lines=(q,l,x,y,lh)=>l.forEach((s,i)=>q.fillText(s,x,y+i*lh)),ms=o.ms||[];
 if(o.k==='photo'){let w=272,h=196;if(ms.length===1){const nw=o.imgs[0].w||ms[0].naturalWidth||4,nh=o.imgs[0].h||ms[0].naturalHeight||3,k=Math.min(280/nw,232/nh);w=Math.max(96,nw*k);h=Math.max(76,nh*k)}grid(mk(w,h,'#fff',14),ms,0,0,w,h);return}
 if(o.k==='post'){const w=280,t=(o.t||'').replace(/\n\s*\n+/g,'\n').trim();T.font='400 15px '+SANS;const l=t?wrap(T,t,w-32,ms.length?3:7):[],mh=ms.length?118:0,h=62+l.length*20+(mh?mh+22:14),q=mk(w,h,'#fff',18);q.save();q.beginPath();q.arc(33,32,17,0,TAU);q.clip();cover(q,o.avm,16,15,34,34);q.restore();q.textAlign='left';q.fillStyle='#14171F';q.font='600 14.5px '+SANS;q.fillText(wrap(T,o.by||o.at||'',330,1)[0],60,24,180);q.fillStyle='#5F6675';q.font='400 13px '+SANS;if(o.at)q.fillText('@'+o.at,60,42,190);q.font='700 15px '+SANS;q.fillStyle='#14171F';q.textAlign='right';q.fillText('𝕏',w-16,25);q.textAlign='left';q.font='400 15px '+SANS;lines(q,l,16,70,20);if(mh){q.save();q.beginPath();q.roundRect(16,62+l.length*20+6,w-32,mh,12);q.clip();grid(q,ms,16,62+l.length*20+6,w-32,mh);q.restore()}return}
 if(o.k==='link'){const w=272,mh=ms.length?116:0;T.font='500 18px Lora,Georgia,serif';const l=wrap(T,o.t||o.site||'',w-36,ms.length?2:3);T.font='400 13.5px '+SANS;const d=o.d?wrap(T,o.d,w-36,mh?2:4):[],top=mh+(o.site?22:4),h=top+18+l.length*23+(d.length?d.length*18+8:0)+14,q=mk(w,h,'#fff',18);if(mh)grid(q,ms,0,0,w,mh);if(o.site){q.fillStyle='#5F6675';q.font='500 12px '+SANS;q.fillText(o.site,18,top,w-36)}q.fillStyle='#1E2436';q.font='500 18px Lora,Georgia,serif';lines(q,l,18,top+23,23);q.fillStyle='#4C5364';q.font='400 13.5px '+SANS;lines(q,d,18,top+23+l.length*23+4,18);return}
 {const w=244,t=(o.t||'').trim(),big=t.length<90,z=big?19:16,lh=big?27:23;T.font='400 '+z+'px Lora,Georgia,serif';const l=wrap(T,t,w-44,8),h=Math.max(84,l.length*lh+38),q=mk(w,h,'#FBF6E8',18);q.fillStyle='#2B3247';q.font='400 '+z+'px Lora,Georgia,serif';lines(q,l,22,(h-(l.length-1)*lh)/2,lh)}};

export const createSorter=(cv,opt)=>{
const g=cv.getContext('2d');let W,H,B,D,TH=opt.night?NIGHT:DAY,dead=false;
const IM={},img=n=>IM[n]||(IM[n]=Object.assign(new Image,{src:opt.art(n)}));img('dr-legs-c');
const tint=k=>k==='q'?'#DDB76A':'#86A3D2';
const GL={};const haze=(x,y,r,c,a=1)=>{let s=GL[c];if(!s){s=GL[c]=document.createElement('canvas');s.width=s.height=128;const q=s.getContext('2d'),d=q.createRadialGradient(64,64,0,64,64,64);d.addColorStop(0,rgba(c,1));d.addColorStop(.25,rgba(c,.45));d.addColorStop(.6,rgba(c,.1));d.addColorStop(1,rgba(c,0));q.fillStyle=d;q.fillRect(0,0,128,128)}g.globalAlpha=cl(a);g.drawImage(s,x-r,y-r,r*2,r*2);g.globalAlpha=1};
const pic=(n,x,y,s,a=1,rot=0)=>{const m=img(n);if(!m.complete||!m.naturalWidth)return;g.save();g.globalAlpha*=a;g.translate(x,y);rot&&g.rotate(rot);g.drawImage(m,-s/2,-s/2,s,s);g.restore()};
const disc=(x,y,r,c,ic,o={})=>{g.save();g.globalAlpha*=o.a??1;g.fillStyle=lit(c,TH.day?.84:.74);g.beginPath();g.arc(x,y,r,0,TAU);g.fill();ic&&pic(ic,x,y,r*1.5,1,o.rot||0);g.restore()};
const txt=(s,x,y,z=20,c='#fff',o={})=>{g.font=`${o.i?'italic ':''}400 ${z}px Lora,Georgia,serif`;g.textAlign=o.al||'center';g.textBaseline='middle';g.fillStyle=c;g.globalAlpha=o.a??1;const mw=o.w||W-60,ls=[];let l='';for(const w of s.split(' ')){if(l&&g.measureText(l+' '+w).width>mw){ls.push(l);l=w}else l=l?l+' '+w:w}ls.push(l);if(o.m&&ls.length>o.m){ls.length=o.m;ls[o.m-1]+='…'}ls.forEach((q,i)=>g.fillText(q,x,y+(i-(o.m?0:(ls.length-1)/2))*z*1.2));g.globalAlpha=1};
const grad=(...s)=>{const d=g.createLinearGradient(0,0,0,H);s.forEach((c,i)=>Array.isArray(c)?d.addColorStop(c[0],c[1]):d.addColorStop(i/(s.length-1),c));g.fillStyle=d;g.fillRect(0,0,W,H)};

const stars=Array.from({length:34},()=>[rnd(),rnd(),rnd(.5,1.5)]);
const card=(o,x,y,s,a=1,rot=0)=>{if(s<=.01||a<=0)return;g.save();g.globalAlpha*=a;g.translate(x,y);rot&&g.rotate(rot);g.scale(s,s);g.drawImage(o.cv,-o.cw/2-o.pad,-o.ch/2-o.pad,o.cw+o.pad*2,o.ch+o.pad*2);g.restore()};

/* pictures come in as they load */
const prep=o=>{if(o.cv)return o;const pull=(src,set)=>{const m=Object.assign(new Image,{referrerPolicy:'no-referrer'});m.onload=()=>{if(!dead)cardOf(o)};set(m);Promise.resolve(typeof src==='function'?src():src).then(u=>{if(u)m.src=u},()=>{});};o.ms=[];(o.imgs||[]).slice(0,4).forEach((p,i)=>pull(p.src,m=>o.ms[i]=m));if(o.av)pull(o.av,m=>o.avm=m);cardOf(o);return o};
const queue=opt.items.map(o=>({...o}));let round=[],total=1;
let caps=opt.caps.map(c=>({...c,c:tint(c.group),add:0,b:0,u:0})),hist=[],fl=[],born=null,more=null,busy=0,done=0,arch=0,sheet=0;caps.forEach(c=>img(c.i));
const state=()=>{if(!dead)opt.onState({undo:hist.length>0&&!busy,ended:!!S?.ended(),left:queue.length})};
/* the row at the thumb: new, the guess (ringed, the only slot that changes on its own), three that stay put, everything, archive.
   Pausing on a capsule that holds others opens it right there: it stays under the thumb and the slots around it become what is inside. Pulling up backs out. */
const N=7,RD=21,OPEN=.42,kids=c=>caps.filter(x=>x.p===c.id),topOf=c=>{let n=0;while(c?.p&&n++<20)c=caps.find(x=>x.id===c.p);return c},tops=()=>caps.filter(c=>!c.p);
const FIX=(()=>{const n={};opt.items.forEach(o=>opt.suggest(o.id).forEach((id,i)=>{const t=topOf(caps.find(c=>c.id===id));if(t)n[t.id]=(n[t.id]||0)+3-i}));return tops().sort((a,b)=>(n[b.id]||0)-(n[a.id]||0)).slice(0,3)})();
const guess=o=>{for(const id of opt.suggest(o.id)){const c=caps.find(c=>c.id===id);if(c)return c}return[...caps].sort((a,b)=>b.u-a.u).find(c=>c.u&&!FIX.includes(c))||null};
const DY=()=>B-66,sx=i=>W*(i+.5)/N,cap=c=>c?{k:'cap',c}:null;
let dockA=0,row=null,aim=-1,aimK=0,at=null,piv=0,dwell=0;const SI=Array(N).fill(0),SW=Array(N).fill(1),OLD=Array(N).fill(null);
const keyOf=e=>e?e.k+(e.c?.id||e.c?.n||'')+(e.g?'*':''):'',setRow=(e,o,n)=>{const d=at?piv:-1;for(let i=0;i<N;i++)if(row&&keyOf(row.e[i])!==keyOf(e[i])){OLD[i]=row.e[i];SW[i]=d<0&&!row.at?0:-Math.abs(i-(row.at?row.piv:d))*.09}row={e,o,n,at,piv}};
const lay=(o,n=caps.length)=>{if(!at)return setRow([{k:'new'},{k:'cap',c:guess(o),g:1},...[0,1,2].map(i=>cap(FIX[i])),{k:'more'},{k:'arc'}],o,n);
 const ks=kids(at),x=ks.length>5?[...ks.slice(0,4).map(cap),{k:'more'},{k:'new'}]:[...ks.map(cap),{k:'new'}],to=[...Array(N).keys()].filter(i=>i!==piv).sort((p,q)=>Math.abs(p-piv)-Math.abs(q-piv)||q-p).slice(0,x.length).sort((p,q)=>p-q),e=Array(N).fill(null);e[piv]={k:'cap',c:at,here:1};to.forEach((j,i)=>e[j]=x[i]);setRow(e,o,n)};
const openCap=(c,i)=>{at=c;piv=i;dwell=0;lay(row.o);opt.onTick(12);kids(c).slice(0,5).forEach((_,k)=>bell(k+2,.07,k*.05,.7))},shut=()=>{if(!at)return;at=null;dwell=0;row&&lay(row.o);bell(1,.05,0,.4)},holds=e=>e?.c&&e.c!==at&&kids(e.c).length>0;
const NM=e=>!e?'':e.k==='new'?(at?'New in '+at.n:'New capsule'):e.k==='cap'?e.c?.n||'':e.k==='more'?(at?'All in '+at.n:'All'):'Archive',LB=e=>e.k==='new'?'New':e.k==='more'?'All':NM(e);
/** a label size at which its longest word fits its slot */
const FT={},fit=(s,w)=>FT[s+w]??(g.font='400 11px Lora,Georgia,serif',FT[s+w]=Math.max(8.5,Math.min(11,11*w/Math.max(1,...s.split(' ').map(q=>g.measureText(q).width)))));
const star=(x,y,r)=>{g.fillStyle=TH.acc;g.beginPath();for(let k=0;k<8;k++){const a=k*TAU/8-TAU/4,q=k%2?r*.34:r;g[k?'lineTo':'moveTo'](x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath();g.fill()};
/** a capsule; one that holds others has a second one peeking out behind it */
const orb=(c,x,y,r,a=1)=>{if(kids(c).length){g.save();g.globalAlpha*=a;g.fillStyle=lit(c.c,TH.day?.5:.45);g.beginPath();g.arc(x+r*.24,y-r*.17,r*.95,0,TAU);g.fill();g.strokeStyle=TH.day?'#EEF2F8':'#5A617A';g.lineWidth=1.6;g.beginPath();g.arc(x,y,r+.8,0,TAU);g.stroke();g.restore()}disc(x,y,r,c.c,c.i,{a})};
const ent=(e,x,y,z,k,q)=>{const r=RD*z*q;if(!e||q<=.01)return;g.strokeStyle=TH.ink;
 if(e.k==='new'){const u=7*z*q;if(k>.02){g.fillStyle=TH.soft+k*.12+')';g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}g.lineWidth=1.3;g.setLineDash([3.5,4.42]);g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();g.setLineDash([]);g.beginPath();g.moveTo(x-u,y);g.lineTo(x+u,y);g.moveTo(x,y-u);g.lineTo(x,y+u);g.stroke()}
 else if(e.k==='cap'){if(e.c)orb(e.c,x,y,r*(1+Math.sin(e.c.b*Math.PI)*.09))}
 else if(e.k==='more'){g.fillStyle=TH.ink;for(let j=0;j<9;j++){g.beginPath();g.arc(x+(j%3-1)*9*z*q,y+((j/3|0)-1)*9*z*q,2*z*q,0,TAU);g.fill()}}
 else{g.save();g.lineWidth=1.4;g.lineJoin='round';g.translate(x,y);g.scale(z*q,z*q);g.beginPath();g.rect(-10,-9,20,5);g.moveTo(-8.5,-4);g.lineTo(-8.5,9);g.lineTo(8.5,9);g.lineTo(8.5,-4);g.moveTo(-3,0);g.lineTo(3,0);g.stroke();g.restore()}};
const ring=(x,y,r,w,a,u=1)=>{g.globalAlpha=a;g.strokeStyle=TH.acc;g.lineWidth=w;g.lineCap='round';g.beginPath();g.arc(x,y,r,-TAU/4,-TAU/4+TAU*u);g.stroke()};
const dock=(o,on,T,dt)=>{dockA+=((on?1:0)-dockA)*cl(dt*9);aimK+=((aim>=0?1:0)-aimK)*cl(dt*14);if(o&&!busy&&(row?.o!==o||row.n!==caps.length)){at=null;dwell=0;lay(o)}caps.forEach(c=>c.b=Math.max(0,c.b-dt*2.2));if(dockA<.01||!row)return;const y0=DY()+(1-dockA)*40,A=dockA;
 // paused on a capsule that holds others: a ring runs round it, then it opens
 if(aim>=0&&holds(row.e[aim])){dwell+=dt;if(dwell>=OPEN)openCap(row.e[aim].c,aim)}else dwell=0;
 for(let i=0;i<N;i++){SI[i]+=((i===aim?1:0)-SI[i])*cl(dt*18);SW[i]=Math.min(1,SW[i]+dt*3.4);const e=row.e[i],w=SW[i],k=SI[i],x=mix(sx(i),cl(sx(i),44,W-44),k)+(at?cl(sx(i)+SI.reduce((n,v,j)=>n+v*Math.sign(i-j)*[0,13,8,4,2,0,0][Math.abs(i-j)],0),25,W-25)-sx(i):0),y=y0-k*20,a=A*(1-aimK*(1-k)*(at?.3:.68)),z=1+k*.55;g.save();g.globalAlpha=a;
  if(w<1&&OLD[i])ent(OLD[i],x,y,z,k,1-eo(w*2.2));ent(e,x,y,z,k,w<1?back((w-.25)/.75):1);
  if(e?.g){g.save();ring(x,y,RD*z+4.5+(1-cl(w))*5,1.5+k*.6,a*(e.c?1:.4));const q=(RD*z+4.5)*.72;star(x+q,y-q,6.5+(1-cl(w))*3);g.restore()}
  else if(e?.here)ring(x,y,RD*z+5,2,a);
  else if(k>.02&&(e?.k==='cap'||e?.k==='new'))ring(x,y,RD*z+5,holds(e)?1:2,k*A*(holds(e)?.4:1));
  if(i===aim&&holds(e)&&dwell>.06)ring(x,y,RD*z+5,2.6,A,cl(dwell/OPEN));g.restore();
  if(e){const l=LB(e);txt(l,x,y0+38,fit(l,W/N-5),TH.ink,{w:W/N-3,m:2,a:A*(1-aimK*(at?.55:1))*(i===aim?1-aimK:1)*cl(w)})}}
 if(aimK>.02&&aim>=0&&row.e[aim]&&!at){const n=NM(row.e[aim]);g.font='400 20px Lora,Georgia,serif';const w=g.measureText(n).width/2+14;txt(n,cl(sx(aim),w,W-w),y0+44,20,TH.ink,{a:aimK*A})}
 else if(at&&aim>=0&&row.e[aim])txt(LB(row.e[aim]),cl(sx(aim),34,W-34),y0+38,fit(LB(row.e[aim]),62)*1.12,TH.ink,{w:66,m:2,a:aimK*A});g.globalAlpha=1};
const slotAt=x=>cl(Math.floor(x/W*N),0,N-1),aimAt=x=>{const i=slotAt(x);if(aim>=0&&row.e[aim]&&Math.abs(x-sx(aim))<W/N/2+9)return aim;const e=row?.e[i];return e&&(e.k!=='cap'||e.c)?i:-1};
const hitOf=i=>{const e=row?.e[i];return!e||e.k==='cap'&&!e.c?{k:'none'}:e.k==='cap'?{k:'cap',c:e.c,x:sx(i),y:DY()}:e.k==='arc'?{k:'arc',x:sx(i),y:DY()}:{k:e.k,in:at}};
const mlist=()=>more.at?[more.at,...kids(more.at)]:tops();
const mpos=i=>{const n=mlist().length,rows=Math.ceil(n/5),rh=Math.min(82,(B-150)/rows);return[W*((i%5)+.5)/5,DY()-24-(rows-(i/5|0)-.5)*rh+10]};
const mgo=(c,x,y)=>{more.at=c;more.t2=0;more.fx=x;more.fy=y;opt.onTick(8);bell(c?4:1,.08,0,.6)};
const drawMore=dt=>{if(!more)return;more.t+=dt*(more.out?-5:4);if(more.t<0){more=null;return}more.t=Math.min(more.t,1.6);more.t2=Math.min(1.6,(more.t2??1.6)+dt*3.2);const a=eo(more.t),L=mlist();g.fillStyle=TH.veil+.95*a+')';g.fillRect(0,0,W,H);L.forEach((c,i)=>{const[tx,ty]=mpos(i),k=back(more.t*1.7-Math.min(24,L.length-i)*.022);if(k<=0)return;const m=back(more.t2-i*.03),x=mix(more.fx??tx,tx,m),y=mix(more.fy??ty,ty,m);orb(c,x,y+(1-k)*24,Math.max(.1,23*k),a);if(c===more.at){g.save();ring(x,y,28.5,2,a);g.restore()}txt(c.n,x,y+35,10.5,TH.ink,{w:70,a:a*cl(m*1.4-.4),m:2})})};

/* a thing thins into a line and is taken in */
const send=(o,x,y,r,to,dl,cb,sc=1)=>fl.push({o,x,y,r,to,sc,t:-dl,cb,s:rnd()<.5?-1:1});
const flights=dt=>{for(const f of fl){f.t+=dt*2.1;const u=eio(f.t),tx=f.to.x,ty=f.to.y,bx=(f.x+tx)/2+f.s*60,by=Math.min(f.y,ty)+Math.abs(ty-f.y)*.35;const x=(1-u)**2*f.x+2*u*(1-u)*bx+u*u*tx,y=(1-u)**2*f.y+2*u*(1-u)*by+u*u*ty;if(f.t<0){card(f.o,f.x,f.y,f.sc);continue}trail(f,x,y);card(f.o,x,y,mix(f.sc,.05,eo(u*1.15)),cl(1.25-u*1.3),f.s*u*.25);if(f.t>=1&&!f.d){f.d=1;f.cb&&f.cb(f)}}fl=fl.filter(f=>!f.d)};
let note=0;const land=(c,k,n)=>{c&&(c.b=1);bell(3+k+Math.min(n,8)*.5|0,.18)};
const file=(os,to,after)=>{busy=1;const n=os.length;hist.push({os:os.map(o=>o.o),c:to.c,nw:0});os.forEach(o=>to.c?opt.onFile(o.o.id,to.c.id):opt.onArchive(o.o.id));state();if(to.c){to.c.add+=n;to.c.u=++note}else{arch+=n;whoosh(.08,900)}os.forEach((o,k)=>send(o.o,o.x,o.y,o.r,{...to},k*.16,()=>{done++;to.c?land(to.c,k,done):bell(1,.08);if(k===n-1){busy=0;after();state()}},o.sc))};

/* a capsule being made: the thing falls in, a ring closes, the picture washes in */
const make=(os,name,icon,h,after,cy,into)=>{busy=1;const c={n:name||'New capsule',i:icon,p:into?.id||null,group:into?.group||'s',c:tint(into?.group||'s'),add:os.length,b:0,u:++note,nw:1,h};hist.push({os:os.map(o=>o.o),c,nw:1});state();born={c,os,t:0,after,y:cy||B*.42,p:0,x:W/2};whoosh(.09,800,.6);os.forEach((_,k)=>bell(k+1,.13,.28+k*.11,.9))};
const drawBorn=(dt,T)=>{const b=born;if(!b)return;if(!sheet)b.t+=dt;const n=b.os.length,X=b.x,Y=b.y,t=b.t,t1=.62+n*.1,sh=cl(t*3)*(1-cl((t-t1-2.2)*3));g.fillStyle=TH.veil+.9*sh+')';g.fillRect(0,0,W,H);
 b.os.forEach((o,k)=>{const u=cl((t-k*.1)/.72);if(u>=1){if(!o.in){o.in=1;b.p=1}return}const e=u*u*(3-2*u),a0=Math.atan2(o.y-Y,o.x-X),d0=hyp(o.x-X,o.y-Y),a=a0+e*3.6,d=d0*(1-e)+Math.sin(u*Math.PI)*34,x=X+Math.cos(a)*d,y=Y+Math.sin(a)*d;trail(o,x,y);card(o.o,x,y,mix(o.sc||1,.06,e),cl(1.3-e*1.1),e*1.4)});
 b.p=Math.max(0,b.p-dt*4);const core=cl(t/t1);if(t<t1+.12)disc(X,Y,Math.max(.1,eo(core)*24*(1+b.p*.08)),b.c.c);
 const r=cl((t-t1)/.75);if(r>0){if(!b.f){b.f=1;[3,5,7,9].forEach((q,i)=>bell(q,.17,i*.07,2))}
  const out=cl((t-t1-2.1)/.5),R=56*back(r*1.25),oe=eio(out),dx=sx(1),dy=DY(),x=mix(X,dx,oe),y=mix(Y,dy,oe)-Math.sin(oe*Math.PI)*46,RR=Math.max(.1,mix(R,RD,oe));const w=cl((t-t1)/.9);
  disc(x,y,RR,b.c.c,null);g.save();g.beginPath();const v=eio((t-t1-.12)/.7);g.arc(x-RR*.4+RR*.4*v,y+RR*.4-RR*.4*v,RR*1.5*v,0,TAU);g.clip();pic(b.c.i,x,y,RR*1.5);g.restore();const q=eo((t-t1-.15)/.7);g.strokeStyle=TH.acc;g.lineWidth=2;g.lineCap='round';g.globalAlpha=1-oe;g.beginPath();g.arc(x,y,RR+7,-TAU/4,-TAU/4+TAU*q);g.stroke();g.globalAlpha=1;
  const na=cl((t-t1-.35)*3)*(1-oe);if(na>0){g.font='400 27px Lora,Georgia,serif';const nw=g.measureText(b.c.n).width;let xx=X-nw/2;g.textAlign='left';[...b.c.n].forEach((ch,i)=>{const e=eo((t-t1-.35-i*.025)*4);g.globalAlpha=e*(1-oe);g.fillStyle=TH.ink;g.textBaseline='middle';g.fillText(ch,xx,Y+96+(1-e)*12);xx=X-nw/2+g.measureText(b.c.n.slice(0,i+1)).width});g.globalAlpha=1;g.strokeStyle=TH.ink;g.lineWidth=1.3;g.globalAlpha=na*.8;const ex=X+nw/2+15,ey=Y+96;g.beginPath();g.moveTo(ex-4,ey+5);g.lineTo(ex-3,ey+1);g.lineTo(ex+4,ey-6);g.lineTo(ex+7,ey-3);g.lineTo(ex,ey+4);g.closePath();g.stroke();g.globalAlpha=1}
  if(!b.ask&&w>=1&&b.c.n==='New capsule'){b.ask=1;openSheet(b.c)}
  if(out>=1){b.c.id=opt.onMake(b.os.map(o=>o.o.id),{name:b.c.n,icon:b.c.i,group:b.c.group,into:b.c.p});caps.push(b.c);b.c.b=1;done+=n;busy=0;born=null;bell(8,.14);b.after();state()}}};
const bornTap=(x,y)=>{const b=born,t1=.62+b.os.length*.1;if(b.t<t1+.35)return;if(b.t<t1+2.1&&hyp(x-W/2,(y-b.y-34)*.8)<112)openSheet(b.c);else if(b.t<t1+2.1)b.t=t1+2.1};

const openSheet=c=>{sheet=1;opt.onName({name:c.n==='New capsule'?'':c.n,icon:c.i,group:c.group},r=>{if(r){c.n=r.name||c.n;c.i=r.icon;c.group=r.group;c.c=tint(r.group);img(c.i)}sheet=0})};
/* the place: haze that clears as you go */
let glowP=0;const space=(T,dt)=>{glowP+=(done/Math.max(1,total)-glowP)*cl(dt*2);const p=glowP,f=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));grad(...TH.a.map((a,i)=>{const A=f(a),Z=f(TH.b[i]);return`rgb(${A.map((v,k)=>mix(v,Z[k],p)|0)})`}));
 for(let i=0;i<5;i++){const x=W*(.5+.55*Math.sin(T*.035*(1+i*.2)+i*1.9)),y=H*(.14+i*.17)+Math.sin(T*.07+i)*14;g.save();g.translate(x,y);g.rotate(-.2+Math.sin(T*.05+i)*.08);g.scale(3,.36);haze(0,0,125,TH.day?'#FFFFFF':'#AEB4CC',TH.day?.6:.1);g.restore()}
 if(!TH.day){g.fillStyle=TH.ink;for(let i=0;i<34;i++){const[x,y,r]=stars[i];g.globalAlpha=.28;g.beginPath();g.arc(x*W,y*H*.8,r*.7,0,TAU);g.fill()}}g.globalAlpha=1};
/* a line left behind, fading */
let TR=[];const trails=dt=>{for(const t of TR){t.t+=dt;const n=t.p.length;for(let i=1;i<n;i++){const k=i/n,a=cl(1-(t.t-t.at[i])*2.2)*.6*k;if(a<=.01)continue;g.strokeStyle=TH.soft+a+')';g.lineWidth=.6+k*1.5;g.lineCap='round';g.beginPath();g.moveTo(...t.p[i-1]);g.lineTo(...t.p[i]);g.stroke()}}TR=TR.filter(t=>t.t<t.at.at(-1)+.6)};const trail=(o,x,y)=>{if(!o.tr||!TR.includes(o.tr))TR.push(o.tr={p:[],at:[],t:0});o.tr.p.push([x,y]);o.tr.at.push(o.tr.t)};

/* what you ended up with */
const finale=(e,cy,T)=>{const l=caps.filter(c=>c.add).sort((a,b)=>b.add-a.add),per=Math.min(4,l.length<=4?l.length:l.length<=6?3:4),rows=Math.ceil(l.length/per);l.forEach((c,i)=>{const r=i/per|0,inr=Math.min(per,l.length-r*per),k=back(e*1.5-i*.13);if(k<=0)return;if(!c.sg){c.sg=1;bell(2+i,.16)}const x=W/2+((i%per)-(inr-1)/2)*Math.min(92,(W-20)/per),y=cy+(r-(rows-1)/2)*112+Math.sin(T*1.4+i)*3;disc(x,y,Math.max(.1,32*k),c.c,c.i);txt('+'+c.add,x+31,y-25,14,TH.acc,{a:cl(k)});txt(c.n,x,y+46,12.5,TH.ink,{w:86,a:cl(k),m:2})})};

const pick=(h,os,o,after,cy)=>{if(h.k==='none')return;if(h.k==='new'){const s=opt.fresh(o.id,caps.map(c=>c.i));img(s.icon);make(os,s.name,s.icon,null,after,cy,h.in)}else if(h.k==='more'){more={t:0,os,after,at:h.in||null,root:h.in||null};bell(4,.07,0,.4)}else file(os,h,after)};
const moreTap=(x,y)=>{let b=-1,d=42;const L=mlist();L.forEach((c,i)=>{const[a,e]=mpos(i),k=hyp(a-x,e+6-y);if(k<d){d=k;b=i}});const m=more;if(m.out)return;if(b>=0&&L[b]!==m.at&&kids(L[b]).length)return mgo(L[b],...mpos(b));if(b<0&&m.at&&m.at!==m.root)return mgo(caps.find(c=>c.id===m.at.p)||null,W/2,DY()-90);m.out=1;m.t=Math.min(m.t,1);if(b>=0){const[a,e]=mpos(b);file(m.os,{k:'cap',c:L[b],x:a,y:e},m.after)}};


const One=()=>{let q=round,T=0,ap=0,on=null,st=[],end=0,SC1=1,PX=W/2,PY=B*.575,off=[],dim=new Set,skip=false;const PT=[[.02,.02],[.345,.05],[.68,.02],[.61,.23],[.36,.43],[.08,.23],[.2,.55],[.155,.7],[.21,.98],[.31,.8],[.47,.86],[.62,.93],[.79,.72],[.99,.6],[.69,.48],[.4,.52]],ED=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[4,6],[6,7],[7,8],[6,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,4],[15,10]];const dw=Math.min(W-130,B*.36),dh=dw*276/409,ox=(W-dw)/2,oy=opt.top+54;const pt=i=>[ox+PT[i][0]*dw,oy+PT[i][1]*dh+(end?Math.sin(T*1.6)*6*cl(end):0)];const cy=B*.575,cx=W/2;const next=()=>{q.shift();ap=0;if(!q.length){end=.01;setTimeout(state,1500)}};
 return{ended:()=>end>0,now:()=>q[0]?.id,drop:id=>{q=q.filter(o=>o.id!==id);if(!q.length&&!end)next()},undo(h){q.unshift(...h.os);ap=0;end=0},down(x,y){if(busy||!q.length)return;if(dockA>.6&&y>=DY()-36){const i=slotAt(x),e=row?.e[i];if(!e)return shut();return holds(e)?openCap(e.c,i):this.go(hitOf(i),cx,cy,1)}if(Math.abs(x-cx)<160&&y>cy-140&&y<DY()-36)on={sx:x,sy:y,x:cx,y:cy,fx:x,ts:performance.now(),lx:x,ly:y,vx:0,vy:0,at:0,side:0,far:0}},move(x,y){if(on){on.x=cx+x-on.sx;on.y=cy+y-on.sy;on.fx=x;
 // filing takes a real pull down: well past the middle, and more down than across. A move that set off sideways has to turn clearly downwards first.
 const dx=Math.abs(x-on.sx),dy=y-on.sy,t=performance.now(),e=Math.max(1,t-on.ts);on.vx=mix(on.vx,(x-on.lx)/e,.5);on.vy=mix(on.vy,(y-on.ly)/e,.5);on.ts=t;on.lx=x;on.ly=y;
 if(hyp(dx,dy)>8)on.far=1;if(!on.side&&hyp(dx,dy)>18)on.side=dx>Math.abs(dy)*.9?1:-1;
 const was=aim,need=aim>=0?Math.max(78,dx*.5):on.side>0?Math.max(120,dx*1.15):Math.max(104,dx*.75);aim=dy>need?aimAt(x):-1;if(was!==aim)dwell=0;if(at&&dy<need-14)shut();if(was<0&&aim>=0)on.at=t;if(aim!==was&&aim>=0)bell(aim+1,.05,0,.3)}},held:()=>!!on?.far,cancel(){on=null;aim=-1;shut()},up(){if(!on)return;const o=on,i=aim,now=performance.now(),dx=Math.abs(o.x-cx),dy=Math.abs(o.y-cy),fling=now-o.ts<80&&Math.abs(o.vx)>.55&&Math.abs(o.vx)>Math.abs(o.vy)*1.5&&o.side>0&&now-o.at<220;on=null;aim=-1;if(i>=0&&!fling)this.go(hitOf(i),o.cx??o.x,o.cy??o.y,SC1);else if(fling||dx>70&&dx>dy*.8){off.push({o:q[0],x:o.x,y:o.y,d:Math.sign(o.x-cx),t:0});hist.push({os:[q[0]],c:null,skip:1});skip=true;done++;whoosh(.06,1500);bell(1,.07);next();state()}else if(at)shut();else if(!o.far&&q[0]&&Math.abs(o.sy-cy)<q[0].ch/2+10)opt.onOpen(q[0].id)},go(h,x,y,sc){SC1=1;aim=-1;pick(h,[{o:q[0],x,y,r:46,sc}],q[0],next,B*.34)},
 frame(dt){T+=dt;ap+=dt*3;space(T,dt);const lit16=Math.floor(done/total*16+1e-6);while(st.length<lit16)st.push({t:0,dim:skip});skip=false;for(const f of off){f.t+=dt*2.6;const u=cl(f.t);card(f.o,f.x+f.d*(W*.9)*u*(.4+u*.6),f.y-18*u,1,1-u*u,f.d*(.12+u*.22))}off=off.filter(f=>f.t<1);st.length=Math.min(st.length,lit16);const fd=end?1-eio((end-.5)*.8)*.85:1;for(const[a,b]of ED){const A=pt(a),Z=pt(b);g.lineWidth=1;g.strokeStyle=TH.soft+.1*fd+')';g.beginPath();g.moveTo(...A);g.lineTo(...Z);g.stroke();if(st[a]&&st[b]){const u=eo(Math.min(st[a].t,st[b].t)*1.4);g.strokeStyle=TH.soft+.6*fd+')';g.lineWidth=1.2;g.beginPath();g.moveTo(...A);g.lineTo(mix(A[0],Z[0],u),mix(A[1],Z[1],u));g.stroke()}}for(let i=0;i<16;i++){const[x,y]=pt(i),s=st[i];g.fillStyle=TH.soft+(s?(s.dim?.5:1)*fd:.24)+')';if(s)s.t+=dt;g.beginPath();g.arc(x,y,s?(s.dim?2.2:3.4)*eo(s.t*3):1.6,0,TAU);g.fill();if(s&&s.t<.7){g.strokeStyle=TH.soft+.5*(1-s.t/.7)+')';g.lineWidth=1;g.beginPath();g.arc(x,y,4+eo(s.t/.7)*11,0,TAU);g.stroke()}}
  if(end){end+=dt;const k=eio((end-.3)*.6),m=img('dr-legs-c');if(m.naturalWidth&&k>0){g.save();g.beginPath();for(let i=0;i<16;i++){const[x,y]=pt(i);g.moveTo(x,y);g.arc(x,y,dw*.55*k,0,TAU)}g.clip();g.globalAlpha=k;const[a,b]=pt(0);g.drawImage(m,ox,b-dh*.02,dw,dh);g.restore()}finale(end-.9,B*.66,T)}
  const o=q[0];dock(o,!end&&!born,T,dt);if(o&&!busy){const a=back(ap),am=on&&aim>=0,x0=on?(am?cl(mix(sx(aim),on.fx,.25),o.cw*.21+12,W-o.cw*.21-12):on.x):cx,y0=on?(am?DY()-138:on.y):cy,k=am?Math.min(.42,92/o.ch):1;SC1+=(k-SC1)*cl(dt*16);PX=on?mix(PX,x0,am?cl(dt*20):1):x0;PY=on?mix(PY,y0,cl(dt*(am||SC1<.97?18:60))):y0;if(on){on.cx=PX;on.cy=PY}if(q[1]&&!on)card(q[1],W+18,cy+8,.5*cl(ap),.5,.12);if(am){const lx=cl(sx(aim),44,W-44);g.strokeStyle=TH.acc;g.globalAlpha=.8*aimK;g.lineWidth=1.3;g.beginPath();g.moveTo(PX,PY+o.ch*SC1/2+5);g.lineTo(lx,DY()-20-46);g.stroke();g.globalAlpha=1}card(o,PX,PY,(.94+.06*a)*SC1,cl(ap*1.6),on&&!am?cl((PX-cx)/500,-.14,.14):0)}}}};


let S=null,last=0,raf=0,shown=null;
const deal=()=>{round=queue.splice(0,16).map(prep);queue.slice(0,3).forEach(prep);total=Math.max(1,round.length);hist=[];fl=[];born=null;more=null;busy=0;done=0;TR=[];aim=-1;dockA=0;row=null;at=null;caps.forEach(c=>{c.add=0;c.sg=0});S=One();state()};
const size=()=>{const r=cv.getBoundingClientRect();if(!r.width||W===r.width&&H===r.height)return;const first=!W;W=r.width;H=r.height;B=H-opt.bot;D=Math.min(2.5,window.devicePixelRatio||1);cv.width=W*D;cv.height=H*D;if(first)deal()};
let pid=null;const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
cv.onpointerdown=e=>{if(pid!==null)return;pid=e.pointerId;try{cv.setPointerCapture(pid)}catch{}audio();if(sheet)return;if(born)return bornTap(...xy(e));if(more)return moreTap(...xy(e));S.down(...xy(e))};
cv.onpointermove=e=>{if(e.pointerId===pid)S.move(...xy(e))};
cv.onpointerup=e=>{if(e.pointerId===pid){pid=null;S.up();audio()}};
cv.onpointercancel=e=>{if(e.pointerId===pid){pid=null;S.cancel()}};   // the phone took the touch over: nothing is filed
const loop=t=>{raf=requestAnimationFrame(loop);if(document.hidden||!S)return;const dt=Math.min(.034,(t-last)/1000||.016);last=t;g.setTransform(D,0,0,D,0,0);g.globalAlpha=1;S.frame(dt);trails(dt);drawMore(dt);flights(dt);drawBorn(dt,t/1000);const n=!busy&&!more&&!born&&!S.ended()&&!S.held()&&S.now()||null;if(n!==shown){shown=n;opt.onNow(n)}};
window.addEventListener('resize',size);size();raf=requestAnimationFrame(loop);
return{
 undo(){if(busy||more||!hist.length)return;const h=hist.pop();if(h.c)h.c.add-=h.os.length;if(h.nw)caps=caps.filter(c=>c!==h.c);caps.forEach(c=>c.sg=0);done-=h.os.length;bell(0,.1);opt.onUndo({ids:h.os.map(o=>o.id),cap:h.c?.id,made:!!h.nw,skip:!!h.skip});S.undo(h);state()},
 next:deal,drop:id=>{S.drop(id);state()},
 destroy(){dead=true;cancelAnimationFrame(raf);window.removeEventListener('resize',size);cv.onpointerdown=cv.onpointermove=cv.onpointerup=cv.onpointercancel=null}
}};
