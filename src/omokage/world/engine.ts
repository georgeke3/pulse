// @ts-nocheck
/* eslint-disable */
// The trail as a world: a land you fly through, built from the same rows as the flat trail. Nothing here runs or loads until it is
// opened. The land is carved on the phone in small steps (so taps keep working), kept while you are on Home, and freed after.
// What the rows can't say (which place a trip was, what stands for what, when a motif begins) comes from one private row
// in the database, never from this file: the repo is public.
import { PLACES } from './places';
import { C, LM, MB, MO, crane, flower, lantern, mill, palm, raccoon } from './kit';
import { TAU, clamp, css, hash, mix, mixc, rgb, sm } from './maths';

export interface WorldConfig {
  /** arc id -> kind of ground: 0 terraces, 1 peaks, 2 hills, 3 soft hills, 4 steps, 5 and 6 flat, 7 rolling */
  arcs?: Record<string, number>;
  /** row id -> landmark or prop */
  models?: Record<string, string>;
  /** row id -> name tag */
  short?: Record<string, string>;
  trips?: { place: string; label: string; tag?: string; row?: string; a: string; b: string }[];
  motifs?: Partial<Record<'braid' | 'third' | 'full' | 'visitor' | 'mills', string>>;
  light?: [string, string][];
  nights?: [string, string | null];
  air?: [string, string, number, number][];
  ahead?: { id: string; label: string; a: string; model: string }[];
}
export interface WorldRow { id: string; kind: string; parent?: string | null; name: string; short?: string | null; a?: string | null; b?: string | null; w: number; tone: number }
export interface World {
  el: HTMLDivElement;
  start: (cb: { onRow: (id: string) => void; onDay: (day: string) => void; onLost: () => void }) => void;
  stop: () => void;
  goTo: (day: string) => void;
  /** the day in view */
  at: () => string;
  dispose: () => void;
}

/** A landmark for a row nobody has picked one for yet: by its words first, then by its part of life and its mood. */
const WORDS: [RegExp, string, string][] = [
  [/raccoon/i, 'cottage', 'raccoon'], [/deadlift/i, 'rack', 'floorBar'], [/squat|bench|lift|gym|\bpr\b/i, 'rack', 'rackPlain'], [/clean|snatch|press/i, 'rack', 'overhead'],
  [/dunk|windmill/i, 'bigHoop', 'swing'], [/jump|touch|vert/i, 'steps', 'targets'], [/born|birth/i, 'bloom', 'greatBloom'], [/bath/i, 'tub', 'bath'], [/tummy|play/i, 'crib', 'playMat'],
  [/coo|laugh|smile|word/i, 'nest', 'birds'], [/christmas|holiday/i, 'cottage', 'festiveTree'], [/birthday|month|anniversar/i, 'longTable', 'cake'], [/visit|famil|parents|mom|dad/i, 'twoHouses', 'guestsTwo'],
  [/hospital|\ber\b|doctor|clinic/i, 'cottage', 'hospital'], [/letter|card/i, 'heartbeat', 'letter'], [/drive|road/i, 'journey', 'car'], [/ski/i, 'journey', 'skis'], [/trip|flight|travel/i, 'journey', 'signpost'],
  [/reno|contractor|garage|build/i, 'scaffold', 'smallHouse'], [/sleep|night|nap/i, 'crib', 'twoLanterns'], [/app|code/i, 'mills', 'list'], [/launch|ship|promo|proposal/i, 'craneStar', 'rocket'], [/layoff|office|work/i, 'beacons', 'deskBox'],
];
const BIG: string[][] = [['stacks', 'beacons', 'cubes', 'officeRoad'], ['rock', 'mirrors', 'spring', 'prongs'], ['bridge', 'roots', 'heartbeat'], ['bloom', 'cottage', 'nest', 'seedbeds'], ['steps', 'rack', 'mesa', 'smallHoop'], ['workHouse', 'scaffold', 'cottage'], ['longTable', 'twoHouses', 'bench'], ['mills', 'heartbeat', 'stacks']];
const pickModel = (r: WorldRow, k: number, big: boolean) => {
  for (const [re, l, p] of WORDS) if (re.test(r.name)) return big ? l : p;
  const n = [...r.id].reduce((a, c) => a + c.charCodeAt(0), 0);
  return big ? BIG[k][n % BIG[k].length] : r.tone > 0 ? ['trophy', 'cairns', 'campfire'][n % 3] : r.tone < 0 ? ['ember', 'twoLanterns'][n % 2] : 'signpost';
};
const tagText = (r: WorldRow, cfg: WorldConfig) => {
  const s = cfg.short?.[r.id] || r.short || r.name; if (s.length <= 18) return s;
  const c = s.split(/[,:(]| and | with /)[0].trim(); if (c.length >= 4 && c.length <= 18) return c;
  let o = ''; for (const w of s.split(' ')) { if ((o + ' ' + w).trim().length > 17) break; o = (o + ' ' + w).trim(); } return (o || s.slice(0, 16)) + '…';
};
const pad2 = (n: number) => String(n).padStart(2, '0');

export const createWorld = async (rows: WorldRow[], cfg: WorldConfig, today: string, startDay?: string): Promise<World | null> => {
  const el = document.createElement('div');
  el.style.cssText = 'position:absolute;inset:0;overflow:hidden;user-select:none;-webkit-user-select:none;background:linear-gradient(#cfdbe6,#f1e9dc)';
  const fadeMask = 'linear-gradient(transparent,#000 30px)';
  el.innerHTML = `<canvas data-c="gl" style="position:absolute;inset:0;width:100%;height:100%;display:block"></canvas><canvas data-c="top" aria-label="Drag to move through time" style="position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none"></canvas>
  <div data-c="when" style="position:absolute;left:20px;top:26px;pointer-events:none;font:400 26px/1.1 var(--serif,Lora,Georgia,serif);transition:color .4s"><span></span><small style="display:block;font:italic 400 14px/1.35 var(--serif,Lora,Georgia,serif)"></small></div>
  <div data-c="rail" role="slider" tabindex="0" aria-label="Time" aria-orientation="vertical" style="position:absolute;right:8px;top:30px;bottom:14px;width:44px;border-radius:22px;background:rgba(255,255,255,.72);touch-action:none;overflow:hidden"><canvas></canvas><i style="position:absolute;left:5px;right:5px;height:3px;border-radius:2px;background:#A4501F;pointer-events:none"></i></div>`;
  el.style.maskImage = el.style.webkitMaskImage = fadeMask;
  const $ = (k) => el.querySelector(`[data-c=${k}]`), gc = $('gl'), tc = $('top'), R = $('rail'), WH = $('when'), g = tc.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const tick = () => new Promise(r => setTimeout(r, 0));

  /* ---- the rows as this file reads them ---- */
  const dated = rows.filter(r => r.a && r.a <= today), Y0 = Math.min(+today.slice(0, 4), ...dated.filter(r => r.kind === 'chapter' || r.kind === 'spike').map(r => +r.a.slice(0, 4)));
  const base = Date.UTC(Y0, 0, 1), D8 = (s) => { const [y, m, d] = s.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - base) / 864e5); }, D8n = (d) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - base) / 864e5);
  const dateOf = (d) => new Date(Y0, 0, 1 + Math.floor(d)), dayStr = (d) => { const x = dateOf(d); return `${x.getFullYear()}-${pad2(x.getMonth() + 1)}-${pad2(x.getDate())}`; };
  const NOW = Math.max(30, D8(today)), END = NOW + 46, K = 8;
  const kOf = (p) => { const v = cfg.arcs?.[p]; return v ?? [...(p ?? 'x')].reduce((a, c) => a + c.charCodeAt(0), 0) % 8; };
  const D = { trips: cfg.trips ?? [], motifs: cfg.motifs ?? {}, light: cfg.light ?? [], nights: cfg.nights, air: cfg.air ?? [] };
  const row = (r, type) => { const k = kOf(r.parent), a = D8(r.a), big = type === 'ch'; return { id: r.id, k, n: r.name, q: tagText(r, cfg), m: cfg.models?.[r.id] ?? pickModel(r, k, big), a, b: big ? (r.b ? Math.min(D8(r.b), NOW) : NOW) : a, w: clamp(Math.round(r.w || 1), 1, 3), t: r.tone, type, day: r.a }; };
  const ch = dated.filter(r => r.kind === 'chapter').map(r => row(r, 'ch')), sp = dated.filter(r => r.kind === 'spike').map(r => row(r, 'sp'));
  const de = [...rows.filter(r => r.kind === 'dest' && r.a && r.a > today).map(r => row(r, 'de')), ...(cfg.ahead ?? []).filter(o => o.a > today).map(o => ({ id: o.id, k: 2, n: o.label, q: o.label, m: o.model, a: D8(o.a), b: D8(o.a), w: 2, t: 1, type: 'de', day: o.a }))].sort((a, b) => a.a - b.a);
const noise=(x,y=0)=>{const i=Math.floor(x),j=Math.floor(y),u=sm(x-i),v=sm(y-j);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)};
const fbm=(x,y=0)=>noise(x,y)*.55+noise(x*2.1+7,y*2.1+3)*.29+noise(x*4.3+1,y*4.3+9)*.16;
  /* ---- how high and in what mood each part of life is on each day ---- */
const HT=[],TN=[];
for(let k=0;k<K;k++){const h=new Float32Array(END+1),t=new Float32Array(END+1);
 for(let d=0;d<=END;d++){let hh=.16,tw=0,ws=.001;
  for(const c of ch)if(c.k===k){const e=Math.min(9,(c.b-c.a)*.45+3),x=sm((d-c.a+e*.5)/e)*sm((c.b+e*.5-d)/e);const v=x*(.35+c.w*.62);hh=Math.max(hh,.16+v);tw+=c.t*x*c.w;ws+=x*c.w}
  for(const s of sp)if(s.k===k){const x=Math.exp(-(((d-s.a)/3.4)**2));hh+=x*s.w*.26;tw+=s.t*x*s.w;ws+=x*s.w*.8}
  h[d]=hh*(d>NOW?sm(1-(d-NOW)/26):1);t[d]=clamp(tw/Math.max(1,ws),-1,1)}
 HT.push(h);TN.push(t)}
const at=(A,d)=>{d=clamp(d,0,END-1.001);const i=Math.floor(d);return mix(A[i],A[i+1],d-i)};
const mood=(d)=>{let s=0,w=.6;for(let k=0;k<K;k++){const h=at(HT[k],d);s+=at(TN[k],d)*h;w+=h}return s/w};
/* ---- seasons ---- */
const SE=[['#E9EEF2','#AFC0CE','#C6D6E4','#F1F0EE','#BFD3DE'],['#C9D7B0','#93AF93','#BFD9E4','#F6F1E2','#B4D5D8'],['#DCD29A','#8FAE7A','#A9CFE6','#FCF0D2','#9CCBD6'],['#E3B27A','#B47C5A','#C4CFD9','#F9E3C6','#A9C2CB']].map(r=>r.map(rgb)), SK=[.5,3.8,6.8,9.8,12.5];

const season=(d)=>{const x=dateOf(d);let m=x.getMonth()+x.getDate()/31;if(m<.5)m+=12;let i=0;while(i<3&&m>SK[i+1])i++;const p=sm((m-SK[i])/(SK[i+1]-SK[i])),a=SE[i],b=SE[(i+1)%4];const c=a.map((q,j)=>mixc(q,b[j],p));return{land:c[0],land2:c[1],sky:c[2],hor:c[3],sea:c[4]}};
const SSN=Array.from({length:END+1},(_,d)=>season(d)), seas=(d)=>SSN[Math.round(clamp(d,0,END))];
  const STORM = [108, 112, 140], WARM = [240, 186, 96];
  let W = 1, H = 1, DP = 1, Q = 2, T = 5, day = startDay ? clamp(D8(startDay), 0, NOW + 20) : NOW - 3, goal = day, vel = 0, sel = null, hits = [];
  const side = 0, sideV = 0;
/* ---- name tags: one short line each, one size, few at a time, eased in and out ---- */
const tags=new Map(),fade=new Map();
const tag=(o)=>{const on=sel===o,k=o.type+o.a+o.n+on;if(tags.has(k))return tags.get(k);const it=o.type!=='ch',f=`${it?'italic ':''}500 15px Lora,Georgia,serif`,e=document.createElement('canvas'),q=e.getContext('2d');q.font=f;const w=Math.ceil(q.measureText(o.q).width)+(it?33:24),h=28,p=6,r=3;e.width=(w+p*2)*r;e.height=(h+p*2)*r;q.scale(r,r);q.translate(p,p);q.shadowColor='rgba(43,50,71,.22)';q.shadowBlur=5*r;q.shadowOffsetY=1.5*r;q.fillStyle=on?'#2B3247':'#FFFDF8';q.beginPath();q.roundRect(0,0,w,h,14);q.fill();q.shadowColor='transparent';if(it){q.beginPath();q.arc(14,14,3.6,0,TAU);q.fillStyle=o.t<0?'#7C82AE':'#DE9F3E';q.fill()}q.font=f;q.textBaseline='middle';q.fillStyle=on?'#FFFDF8':'#2B3247';q.fillText(o.q,it?22:12,14.8);const v={e,w,h,p};tags.set(k,v);return v};
const label=(list,max,dt)=>{hits=[];const used=[],now=new Set(),held=(o)=>fade.get(o)?.on?1.6:0;list.sort((a,b)=>b.p+held(b.o)-a.p-held(a.o));
 for(const l of list){if(now.size>=max)break;if(l.a<.05||now.has(l.o)&&l.o!==sel)continue;if([...now].some(o=>o.q===l.o.q))continue;const t=tag(l.o),z=l.z||1,w=t.w*z,h=t.h*z,x=clamp(l.x,w/2+8,W-w/2-60),y=l.y-h/2;if(Math.abs(x-l.x)>w/2-8||y-h/2<78||y+h/2>H-54)continue;const R=[x-w/2,y-h/2,x+w/2,y+h/2];if(used.some(u=>R[0]<u[2]+7&&R[2]>u[0]-7&&R[1]<u[3]+7&&R[3]>u[1]-7))continue;used.push(R);now.add(l.o);const f=fade.get(l.o)||{v:0};f.on=1;f.l={...l,x,z};fade.set(l.o,f);hits.push({o:l.o,r:R})}
 for(const l of list){const f=fade.get(l.o);if(f&&!now.has(l.o)&&f.on){f.on=0}if(f&&!f.on){const z=l.z||1,w=tag(l.o).w*z;f.l={...l,x:clamp(l.x,w/2+8,W-w/2-60),z}}}
 const dr=[...fade].sort((a,b)=>a[1].l.y-b[1].l.y);for(const[o,f]of dr){if(!now.has(o))f.on=0;f.v=clamp(f.v+(f.on?dt:-dt)*5);if(f.v<=0){fade.delete(o);continue}const l=f.l,t=tag(o),z=l.z;g.globalAlpha=f.v*l.a;if(l.stem!=null){g.beginPath();g.moveTo(l.x,l.y-3);g.lineTo(l.x,l.stem);g.strokeStyle='rgba(255,253,248,.95)';g.lineWidth=2;g.stroke()}g.drawImage(t.e,l.x-(t.w/2+t.p)*z,l.y-(t.h+t.p)*z,(t.w+t.p*2)*z,(t.h+t.p*2)*z);g.globalAlpha=1}};
  const build = async () => {
    const gl = gc.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'default' }); if (!gl) return null;
 /* ---- how much road a day gets: big weeks are long, quiet ones short, and older years shorter still ---- */
 const TZ=D.trips.filter(t=>PLACES[t.place]).map(t=>({...PLACES[t.place],...t,q:t.label,da:D8(t.a),db:D8(t.b)+1})).filter(t=>t.db>0&&t.da<NOW).sort((a,b)=>a.da-b.da);
 const DN=new Float32Array(END+2),fill=(old)=>{for(let d=0;d<=END+1;d++){const t=TZ.find(t=>d>=t.da&&d<t.db),age=NOW-d;DN[d]=t?t.len/(t.db-t.da):d>NOW?.75:age>357?.26*old:age>237?.34:age>58?.5:.86}
  for(const s of sp)if(!TZ.some(t=>s.a>=t.da&&s.a<t.db))for(let d=-1;d<=1;d++)if(s.a+d>=0&&DN[s.a+d]<1.6)DN[s.a+d]+=(.45+.16*s.w)*(NOW-s.a>357?Math.max(.4,old):1);return DN.reduce((a,b)=>a+b,0)};
 {let old=1;for(let i=0;i<6&&fill(old)>690;i++)old*=.6}
 const ZC=new Float32Array(END+2);for(let d=1;d<=END+1;d++)ZC[d]=ZC[d-1]+DN[d-1];
 const at2=(A,d)=>{const i=Math.min(END,Math.floor(d));return mix(A[i],A[i+1],d-i)};
 const Zo=(d)=>d>END?ZC[END]+(d-END)*.5:at2(ZC,Math.max(0,d))+Math.min(0,d)*.26;
 const Dz=(z)=>{if(z<=0)return z/.26;let l=0,r=END;while(l<r){const m=(l+r+1)>>1;ZC[m]<=z?l=m:r=m-1}return Math.min(END,l+(z-ZC[l])/DN[l])};
 for(const t of TZ){t.za=Zo(t.da);t.zb=Zo(t.db);t.w=(z)=>sm((z-t.za+.6)/2.2)*sm((t.zb+.6-z)/2.2)}
 const ZN=Zo(NOW),ZE=ZN+62;
 /* light through the days */
 const TOD={day:[[.70,.57,.36],[.47,.54,.70],0,0,0,0],noon:[[.78,.66,.42],[.46,.54,.72],0,0,0,0],grey:[[.40,.40,.40],[.50,.54,.62],0,'#93A0B4','#CDD2DA',.75],gold:[[.86,.56,.27],[.50,.48,.58],0,'#86AECB','#FBD79C',.7],dusk:[[.66,.37,.30],[.43,.38,.58],.3,'#6A679E','#F2A78A',.88],night:[[.19,.22,.36],[.23,.27,.47],1,'#1B2350','#4A568C',1],dawn:[[.78,.53,.45],[.50,.48,.64],.08,'#9FA3D8','#FFD0BE',.8]};
 /* the caller can name the light of a stretch; after that it follows the season and the mood */
 const TT=D.light.map(([d,t])=>[Zo(D8(d)),t]);{const from=TT.length?Math.max(0,D8(D.light.at(-1)[0]))+1:0;let was='';for(let d=from;d<=NOW;d+=9){const m=mood(d),mo=dateOf(d).getMonth(),t=m<-.32?(mo%2?'dusk':'grey'):m>.3?'gold':[1,4,7,10].includes(mo)?'gold':'day';if(t!==was&&d-from>16)TT.push([Zo(d),was=t])}}
 if(D.nights){let z=Zo(D8(D.nights[0]));const zz=D.nights[1]?Zo(D8(D.nights[1])):ZN-3;for(let i=TT.length-1;i>=0;i--)if(TT[i][0]>=z&&TT[i][0]<zz)TT.splice(i,1);while(z<zz){TT.push([z,'night'],[z+4.6,'dawn'],[z+6.4,'day'],[z+9,'dusk']);z+=10.6}TT.push([zz,'dawn'])}
 TT.push([ZN+4,'day']);TT.sort((a,b)=>a[0]-b[0]);if(!TT.length||TT[0][0]>0)TT.unshift([0,'day']);
 const todAt=(z)=>{const t=TZ.find(t=>z>=t.za&&z<t.zb);if(t)return TOD[t.tod];let r=TT[0];for(const x of TT)if(x[0]<=z)r=x;return TOD[r[1]]};

 const CE=.2,NX=171,X0=-17,Z0=-12,NZ=Math.floor((ZE-Z0)/CE)+1,TW=1024,L=[-.78,.52,-.02];{const l=Math.hypot(...L);L.forEach((v,i)=>L[i]=v/l)}
 /* fast gradient noise */
 let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;const PM=new Uint8Array(512),GX=[1,-1,1,-1,1.41,-1.41,0,0],GY=[1,1,-1,-1,0,0,1.41,-1.41];{const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(rnd()*(i+1));[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)PM[i]=p[i&255]}
 const pn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*a*(a*(a*6-15)+10),v=b*b*b*(b*(b*6-15)+10),I=i&255,J=j&255,q=(ii,jj,xx,yy)=>{const h=PM[PM[I+ii]+J+jj]&7;return GX[h]*xx+GY[h]*yy};return mix(mix(q(0,0,a,b),q(1,0,a-1,b),u),mix(q(0,1,a,b-1),q(1,1,a-1,b-1),u),v)};
 const fb=(x,y)=>pn(x,y)*.55+pn(x*2.03+5,y*2.03)*.28+pn(x*4.1,y*4.1+9)*.14, rid=(x,y)=>{let s=0,a=.55,w=1;for(let o=0;o<4;o++){let n=1-Math.abs(pn(x,y))*1.5;n=Math.max(0,n);n*=n*w;w=clamp(n*1.6);s+=n*a;a*=.5;x=x*2.07+3;y=y*2.07+7}return s};
  const far9=ZE+99,when=(k)=>D.motifs[k]?Zo(D8(D.motifs[k])):far9,zW=when('braid'),zP=when('third'),zM=when('full');
 const fbR=fb;
 const way=(()=>{const f=(z)=>Math.sin(z*.082+.4)*1.9+Math.sin(z*.031+1)*1.5;return{x:f,slow:(z)=>f(z)*.55+(f(z-6)+f(z+6))*.225}})();
 /* ---- where everything stands ---- */
 const pads=[],spots=[],anchors=[],taken=[];const own=new Set(D.trips.map(t=>t.row).filter(Boolean));
 const free=(x,z,r)=>{let o=0;for(const t of taken){const d=Math.hypot(t[0]-x,t[1]-z)-t[2]-r;if(d<0)o-=d}return o};
 const inTrip=(z)=>TZ.find(t=>z>t.za-1.5&&z<t.zb+1.5);
 const masses=[];
 for(const t of TZ){const row=t.row&&ch.concat(sp).find(o=>o.id===t.row),o=row||{k:2,n:t.label,q:t.label,a:t.da,b:t.db-1,w:2,t:1,type:'ch',day:t.a};t.src=o;t.put((dx,dz,s,yaw,fn,pad=.7,tag)=>{const z=t.za+dz,x=way.x(z)+dx;spots.push({x,z,s,yaw,fn,pad:pad>0?pad*s:0,sea:pad===-1,fly:pad===-2,tag:tag&&{...o,q:t.tag||t.label,type:'ch',w:3},trip:1});if(pad>0)taken.push([x,z,pad*s])})}
 {const side=[-1,1,-1,1,1,-1,1,-1];const list=[];for(const o of ch){if(own.has(o.id)||!LM[o.m])continue;const za=Zo(o.a),zb=Math.max(za+.5,Zo(Math.min(o.b,NOW))),n=Math.max(1,Math.min(4,Math.round((zb-za)/19)));for(let i=0;i<n;i++)list.push({o,i,z:mix(za,zb,(i+.5)/n)})}
  list.sort((a,b)=>b.o.w-a.o.w);for(const l of list){let b=null,bc=1e9;for(let dz=-7;dz<=7;dz+=1)for(const off of[3.3,-3.3,5.7,-5.7,8.4,-8.4]){const z=clamp(l.z+dz,1,ZN-1.5);if(inTrip(z))continue;const x=way.x(z)+off,c=free(x,z,2.1)*9+Math.abs(off)*.34+Math.abs(dz)*.28+(Math.sign(off)!==side[l.o.k]?.7:0);if(c<bc){bc=c;b=[x,z]}}if(!b)continue;taken.push([b[0],b[1],2]);const s=.82+l.o.w*.17;masses.push({...l,x:b[0],z:b[1],s});spots.push({x:b[0],z:b[1],s,yaw:clamp((b[0]-way.x(b[1]))*.05,-.4,.4),fn:m=>LM[l.o.m](m,l.i),pad:1.75*s,o:l.o,main:1})}
  for(const o of sp){if(own.has(o.id)||!MO[o.m])continue;const z0=Zo(o.a+.5);let b=null,bc=1e9;for(let dz=-3;dz<=3;dz+=.5)for(const off of[1.75,-1.75,2.7,-2.7,3.9,-3.9]){const z=z0+dz;const it=inTrip(z);if((it&&!(o.a>=it.da&&o.a<it.db))||z>ZN)continue;const x=way.x(z)+off,c=free(x,z,o.w>2?1:.75)*9+Math.abs(off)*.3+Math.abs(dz)*.35;if(c<bc){bc=c;b=[x,z]}}if(!b)continue;taken.push([b[0],b[1],.85]);spots.push({x:b[0],z:b[1],s:.72+o.w*.13,yaw:0,fn:MO[o.m],pad:.85,o})}}
 /* what is ahead: islands across the water */
 const ISL=de.slice(0,3).map((o,i)=>({o,x:[way.x(ZN+20)*.4+1.2,-1.6,2.6][i],z:ZN+21+i*16,r:2.6+(i%2)*.2,h:.9-(i%2)*.2,s:[1.15,1.6,1.2][i],fn:m=>(LM[o.m]||MO[o.m]||LM.bridge)(m,0)}));
 for(const i of ISL)spots.push({x:i.x,z:i.z,s:i.s,yaw:0,fn:i.fn,pad:1.9,o:i.o,main:1});
 /* ---- raise the land ---- */
 const N=NX*NZ;let h=new Float32Array(N);const tone=new Float32Array(N),tw=new Float32Array(N).fill(.12);
 const loadZ=[];for(let j=0;j<NZ;j++){const d=clamp(Dz(Z0+j*CE),0,NOW);let s=0;for(let k=0;k<K;k++)s+=at(HT[k],d);loadZ.push(clamp((s-1.2)*.72,.5,7))}{for(let n=0;n<30;n++)for(let j=1;j<NZ-1;j++)loadZ[j]=(loadZ[j-1]+loadZ[j]*2+loadZ[j+1])/4}
 for(let j=0;j<NZ;j++){if(j%500===499)await tick();const z=Z0+j*CE,px=way.x(z),T8=TZ.filter(t=>z>t.za-3&&z<t.zb+3);for(let i=0;i<NX;i++){const x=X0+i*CE,r=x-px,e=Math.abs(r);let v=.5+fb(x*.17,z*.17)*1.25+Math.abs(fb(x*.5+9,z*.5))*.35;v=mix(.4+fb(x*.3,z*.3)*.25,v,sm((e-1.2)/4.5));const bg=sm((e-8.2)/5);if(bg>0)v=mix(v,.5+loadZ[j]*(.3+.95*rid(x*.23,z*.23)),bg);for(const t of T8){const q=t.w(z);if(q>0)v=mix(v,t.lie(x,z-t.za,r,rid(x*.3,z*.3))+(e>2?fb(x*.4,z*.4)*.25:0),q)}h[j*NX+i]=v}}
 /* what kind of ground each part of life stands on */
 for(const l of masses){const w=l.o.w,R=2+w*.45;for(let j=Math.max(0,Math.floor((l.z-R*1.6-Z0)/CE));j<=Math.min(NZ-1,(l.z+R*1.6-Z0)/CE);j++)for(let i=Math.max(0,Math.floor((l.x-R*1.6-X0)/CE));i<=Math.min(NX-1,(l.x+R*1.6-X0)/CE);i++){const x=X0+i*CE,z=Z0+j*CE,u=(Math.hypot(x-l.x,z-l.z)+fb(x*.6,z*.6)*.8)/R,q=j*NX+i,near=sm((Math.abs(x-way.x(z))-.7)/1.2);if(u>1.5)continue;let a=0;const e=clamp(1.25-u);switch(l.o.k){case 0:a=w*.34*(sm((1.3-u)*7)*.45+sm((1.02-u)*7)*.55);break;case 4:a=w*.3*(sm((1.32-u)*9)+sm((1.05-u)*9)+sm((.8-u)*9))/1.6;break;case 1:a=w*.62*Math.pow(e,1.4)*(.7+rid(x*.5,z*.5)*.7);break;case 5:case 6:a=.12*w*sm(e*2);break;default:a=w*.34*sm(e*1.3)}h[q]+=a*near;const f=sm(e*1.5)*w;tone[q]+=l.o.t*f;tw[q]+=f}}
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=X0+i*CE,z=Z0+j*CE,q=j*NX+i,c1=sm((Math.abs(x)-15.6+fb(x*.21+40,z*.21)*3)/2.4),c2=sm((z-ZN-3+fb(x*.25,z*.2)*3)/3);h[q]=mix(h[q],-1.3,Math.max(c1,c2));if(z>ZN)for(const s of ISL){const d=Math.hypot(x-s.x,z-s.z)+fb(x*.5,z*.5)*1.1;h[q]=Math.max(h[q],mix(-1.3,s.h,sm((s.r+.9-d)/1.7)))}tone[q]/=tw[q]}
 await tick();/* ---- let water carve it ---- */
 {const S=1/CE;for(let q=0;q<N;q++)h[q]*=S;const h0=h.slice();const grad=(x,y,o)=>{const i=x|0,j=y|0,u=x-i,v=y-j,q=j*NX+i,a=h[q],b=h[q+1],c=h[q+NX],d=h[q+NX+1];o[0]=(b-a)*(1-v)+(d-c)*v;o[1]=(c-a)*(1-u)+(d-b)*u;o[2]=a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v};const G=[0,0,0],G2=[0,0,0],drops=Math.round(NZ*23);
  for(let n=0;n<drops;n++){if(n%7000===6999)await tick();let x=2+rnd()*(NX-5),y=2+rnd()*(NZ-5),dx=0,dy=0,sp=1,wa=1,se=0;for(let s=0;s<42;s++){const i=x|0,j=y|0,u=x-i,v=y-j,q=j*NX+i;grad(x,y,G);if(G[2]<-.6)break;dx=dx*.12-G[0]*.88;dy=dy*.12-G[1]*.88;const l=Math.hypot(dx,dy);if(l<1e-5)break;dx/=l;dy/=l;const X=x+dx,Y=y+dy;if(X<2||Y<2||X>NX-4||Y>NZ-4)break;grad(X,Y,G2);const dh=G2[2]-G[2],cap=Math.max(-dh,.012)*sp*wa*3.2;
    if(se>cap||dh>0){const dep=dh>0?Math.min(dh,se):(se-cap)*.28;se-=dep;h[q]+=dep*(1-u)*(1-v);h[q+1]+=dep*u*(1-v);h[q+NX]+=dep*(1-u)*v;h[q+NX+1]+=dep*u*v}
    else{const er=Math.min((cap-se)*.26,-dh);se+=er;const c=er*.32,e=er*.11,g=er*.06;h[q]-=c;h[q+1]-=e;h[q-1]-=e;h[q+NX]-=e;h[q-NX]-=e;h[q+NX+1]-=g;h[q+NX-1]-=g;h[q-NX+1]-=g;h[q-NX-1]-=g}
    sp=Math.sqrt(Math.max(0,sp*sp-dh*3.4));wa*=.985;x=X;y=Y}}
  for(let q=0;q<N;q++)h[q]=clamp(h[q],h0[q]-6,h0[q]+1.6);const o=h.slice();for(let j=0;j<NZ;j++)for(const i of[0,NX-1])h[j*NX+i]*=CE;for(let i=1;i<NX-1;i++)for(const j of[0,NZ-1])h[j*NX+i]*=CE;for(let j=1;j<NZ-1;j++)for(let i=1;i<NX-1;i++){const q=j*NX+i;h[q]=(o[q]*.5+(o[q-1]+o[q+1]+o[q-NX]+o[q+NX])*.125)*CE}}
 const H3=(x,z)=>{const a=clamp((x-X0)/CE,0,NX-1.01),b=clamp((z-Z0)/CE,0,NZ-1.01),i=a|0,j=b|0,u=a-i,v=b-j,q=j*NX+i;return mix(mix(h[q],h[q+1],u),mix(h[q+NX],h[q+NX+1],u),v)};
 const blur=(src,r)=>{const t=new Float32Array(N),o=new Float32Array(N);for(let j=0;j<NZ;j++){let s=0,b=j*NX;for(let i=-r;i<=r;i++)s+=src[b+clamp(i,0,NX-1)];for(let i=0;i<NX;i++){t[b+i]=s/(2*r+1);s+=src[b+Math.min(NX-1,i+r+1)]-src[b+Math.max(0,i-r)]}}for(let i=0;i<NX;i++){let s=0;for(let j=-r;j<=r;j++)s+=t[clamp(j,0,NZ-1)*NX+i];for(let j=0;j<NZ;j++){o[j*NX+i]=s/(2*r+1);s+=t[Math.min(NZ-1,j+r+1)*NX+i]-t[Math.max(0,j-r)*NX+i]}}return o};
 const b1=blur(h,3),b2=blur(blur(h,9),6);

 for(const s of spots){if(s.sea||s.fly){s.y=s.fly?.4:0;continue}s.y=Math.max(.12,H3(s.x,s.z));if(!s.pad)continue;const R=s.pad;if(s.main)s.y=Math.max(s.y,H3(s.x-.8,s.z),H3(s.x+.8,s.z));for(let j=Math.max(0,Math.floor((s.z-R*2-Z0)/CE));j<=Math.min(NZ-1,(s.z+R*2-Z0)/CE);j++)for(let i=Math.max(0,Math.floor((s.x-R*2-X0)/CE));i<=Math.min(NX-1,(s.x+R*2-X0)/CE);i++){const d=Math.hypot(X0+i*CE-s.x,Z0+j*CE-s.z);h[j*NX+i]=mix(h[j*NX+i],s.y-.02,sm((R*1.55-d)/(R*.6)))}}
 for(const s of spots)if(!s.sea&&!s.fly)s.y=H3(s.x,s.z)-.02;
 await tick();/* ---- light it once: slopes, cast shadows, hollows ---- */
 let TA=new Uint8Array(N*4),TB=new Uint8Array(N*4),P=new Float32Array(N*3);const sx=-L[0]/Math.hypot(L[0],L[2]),sz=-L[2]/Math.hypot(L[0],L[2]),tan=L[1]/Math.hypot(L[0],L[2]);
 for(let j=0;j<NZ;j++){if(j%200===199)await tick();for(let i=0;i<NX;i++){const q=j*NX+i,x=X0+i*CE,z=Z0+j*CE,f=(a,b)=>h[clamp(b,0,NZ-1)*NX+clamp(a,0,NX-1)],nx=(f(i-1,j)-f(i+1,j))/(2*CE),nz=(f(i,j-1)-f(i,j+1))/(2*CE),l=Math.hypot(nx,1,nz);let sh=1;for(let s=1;s<26;s++){const d=s*CE*(1+s*.05),y=h[q]+d*tan,gx=x-sx*d;if(gx<X0||y>8)break;sh=Math.min(sh,.5+(y-H3(gx,z-sz*d))*2.6/(.35+d*.35))}
  const ao=clamp(1+(h[q]-b1[q])*1.1+(h[q]-b2[q])*.17,.35,1.12)/1.12;TA.set([(nx/l*.5+.5)*255,(nz/l*.5+.5)*255,clamp(sh)*255,ao*255],q*4);const pd=Math.abs(x-way.x(z));TB.set([(tone[q]*.5+.5)*255,clamp((h[q]+1)/2)*255,clamp(pd/2)*255,255],q*4);P.set([x,h[q],z],q*3)}}
 for(const s of spots){if(s.sea||s.fly||(!s.pad&&!s.trip===false))continue;const R=(s.pad||.45)*.95,cx=s.x+.55*R,cz=s.z;for(let j=Math.max(0,Math.floor((cz-R*1.4-Z0)/CE));j<=Math.min(NZ-1,(cz+R*1.4-Z0)/CE);j++)for(let i=Math.max(0,Math.floor((cx-R*1.9-X0)/CE));i<=Math.min(NX-1,(cx+R*1.9-X0)/CE);i++){const q=(j*NX+i)*4,u=Math.hypot((X0+i*CE-cx)/(R*1.5),(Z0+j*CE-cz)/R),k=1-.42*sm((1.15-u)*1.6);TA[q+2]*=k;TA[q+3]*=mix(1,k,.45)}}
 let IX=new Uint32Array((NX-1)*(NZ-1)*6);{let n=0;for(let j=0;j<NZ-1;j++)for(let i=0;i<NX-1;i++){const a=j*NX+i;if((i+j)&1){IX[n++]=a;IX[n++]=a+NX;IX[n++]=a+1;IX[n++]=a+1;IX[n++]=a+NX;IX[n++]=a+NX+1}else{IX[n++]=a;IX[n++]=a+NX;IX[n++]=a+NX+1;IX[n++]=a;IX[n++]=a+NX+1;IX[n++]=a+1}}}
 await tick(); /* ---- shaders ---- */
 const COM=`uniform vec3 E;uniform sampler2D A;uniform sampler2D B;uniform sampler2D S;uniform vec3 hor;uniform float T;uniform float md;uniform float nt;
 const vec3 Ld=vec3(${L.map(v=>v.toFixed(4))});
 vec2 wuv(vec2 p){return vec2((p.x-(${X0.toFixed(1)}))/${(NX*CE).toFixed(3)},(p.y-(${Z0.toFixed(1)}))/${(NZ*CE).toFixed(3)})+vec2(${(.5/NX).toFixed(6)},${(.5/NZ).toFixed(6)});}
 vec3 pal(float z,float r){return texture(S,vec2(z/${ZE.toFixed(2)},(r+.5)/12.)).rgb;}
 float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.3);}
 float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 p){return ns(p)*.52+ns(p*2.1+3.)*.29+ns(p*4.3+7.)*.19;}
 vec3 haze(vec3 d){float s=max(dot(normalize(d.xz+1e-5),normalize(vec2(-.8,.6))),0.);return mix(hor,mix(vec3(.9,.9,.94),vec3(1.,.9,.72),md),pow(s,3.)*.5*(1.-nt));}
 vec3 air(vec3 c,vec3 w){vec3 v=w-E;float d=length(v);float f=1.-exp(-pow(d/54.,1.9));f=mix(f,1.,smoothstep(72.,90.,d));f*=mix(1.,.72,smoothstep(1.,6.,w.y)*smoothstep(80.,50.,d));c=mix(c,mix(c,vec3(.68,.76,.88)*mix(1.,.4,nt),.5),smoothstep(6.,34.,d)*.5);return mix(c,haze(v/d),f);}
 vec3 lit(vec3 c,float z,float l,float ao){return c*(pal(z,9.)*ao+pal(z,8.)*l*mix(.74,1.06,md)+vec3(.05,.045,.04));}float lum(float z){return dot(pal(z,8.)+pal(z,9.),vec3(.3));}
 float zA(vec3 w){return 1.-exp(-length(w-E)/14.);}vec3 dth(vec3 c,vec2 p){return c+(h2(p)-.5)/160.;}`;
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;precision highp sampler2D;\n'+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
 const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return{p,u}};
 const land=prog(`layout(location=0)in vec3 p;uniform mat4 M;out vec3 w;void main(){w=p;gl_Position=M*vec4(p,1);}`,COM+`in vec3 w;out vec4 o;void main(){
  vec4 a=texture(A,wuv(w.xz)),b=texture(B,wuv(w.xz));vec2 nn=a.xy*2.-1.;vec3 n=normalize(vec3(nn.x,sqrt(max(.02,1.-dot(nn,nn))),nn.y));float d=length(w-E),near=smoothstep(26.,5.,d);
  float q=fb(w.xz*1.1),f1=fb(w.xz*4.3),f2=ns(w.xz*15.);n=normalize(n+vec3(f1-.5,0.,ns(w.xz*4.3+31.)-.5)*(.16+.5*(1.-n.y))*near+vec3(f2-.5,0.,ns(w.xz*15.+9.)-.5)*(.10+.32*(1.-n.y))*smoothstep(18.,5.,d));
  float t=(b.r*2.-1.)*.75,sl=1.-n.y;vec3 g=mix(pal(w.z,0.),pal(w.z,1.),smoothstep(.3,.72,q+(f1-.5)*.35));float nn2=smoothstep(15.,4.,d),f3=ns(w.xz*46.),f4=ns(w.xz*vec2(95.,60.));g*=.95+.1*mix(.5,f2,near);g*=1.+((f3-.5)*.17+(f4-.5)*.14)*nn2;g=mix(g,pal(w.z,3.),smoothstep(.60,.72,ns(w.xz*8.)*.5+f3*.5)*.30*nn2);
  vec3 rk=pal(w.z,11.);rk=mix(rk*.86,rk*1.06+.03,smoothstep(.3,.7,f1+.18*sin(w.y*7.+q*5.)));rk*=1.+((f3-.5)*.12+(ns(vec2(w.y*26.+q*9.,f1*5.))-.5)*.22)*smoothstep(22.,5.,d);vec3 c=mix(g,rk,smoothstep(.17,.36,sl+(f1-.5)*.13+w.y*.018));
  float sl2=pal(w.z,6.).r;c=mix(c,vec3(.97,.965,.96),smoothstep(-.25,.35,w.y-mix(5.2,.1,sl2)+(q-.5)*1.5)*smoothstep(.5,.24,sl+(f1-.5)*.1));
  c=mix(pal(w.z,10.),c,smoothstep(.03,.2,w.y+(f1-.5)*.08));
  float gr=dot(c,vec3(.3,.55,.15));c=mix(c,mix(vec3(gr),vec3(.55,.60,.74),.42)*.92,smoothstep(.1,.85,-t)*.62);c=mix(c,c*vec3(1.09,1.,.84)+vec3(.03,.015,0.),smoothstep(.1,.85,t)*.6);
  float l=smoothstep(0.,1.,max(dot(n,Ld),0.)*1.12)*smoothstep(.0,1.,a.b);c=lit(c,w.z,l,a.a);o=vec4(dth(air(c,w),gl_FragCoord.xy),zA(w));}`);
 const water=prog(`layout(location=0)in vec2 p;uniform mat4 M;uniform vec3 E;out vec3 w;void main(){w=vec3(p.x*120.+E.x,0.,p.y*62.+E.z+52.);gl_Position=M*vec4(w,1);}`,COM+`in vec3 w;out vec4 o;void main(){vec2 u=wuv(w.xz);float in1=step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.),dp=mix(1.,clamp(-(texture(B,u).g*2.-1.),0.,1.),in1);vec3 v=normalize(w-E);float d=length(w-E);
  float r1=ns(w.xz*vec2(1.3,2.6)+vec2(T*.22,T*.1)),r2=ns(w.xz*vec2(3.1,6.2)-vec2(T*.3,0.));float fd=smoothstep(60.,8.,d);vec3 n=normalize(vec3((r1-.5)*.16*fd,1.,(r2-.5)*.2*fd));float fr=pow(1.-max(dot(-v,n),0.),3.);
  float lm=clamp(lum(w.z)*1.75,.3,1.1);vec3 dc=pal(w.z,4.)*lm,c=mix(mix(dc,vec3(.80,.90,.86)*lm,.45),dc*.86,smoothstep(0.,.75,dp));c=mix(c,mix(hor,pal(w.z,2.),.35),fr*.72);c+=smoothstep(.78,.9,r1*.55+r2*.5)*.10*fd*lm;
  float fo=smoothstep(.075,.0,abs(dp-.05-.035*sin(T*.5+w.x*1.3+w.z))-.01)*smoothstep(.35,.6,ns(w.xz*3.+T*.08));c=mix(c,vec3(1.)*lm,fo*.6*in1);o=vec4(dth(air(c,w),gl_FragCoord.xy),mix(.62,.97,smoothstep(0.,.3,dp)));}`);
 const sky=prog('out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(v,.9999,1);}',COM+`in vec2 v;uniform vec3 R;uniform vec3 U;uniform vec3 F;uniform vec2 fv;uniform vec3 top;out vec4 o;void main(){vec3 d=normalize(F+R*v.x*fv.x+U*v.y*fv.y);float e=d.y;vec3 c=mix(haze(d),top,pow(smoothstep(-.02,.75,e),.75));float az=atan(d.x,d.z);
  float b=0.;vec3 cc=mix(vec3(.93,.94,.97),vec3(1.,.985,.95),md)*mix(1.,.42,nt);for(int i=0;i<2;i++){float k=float(i);vec2 p=vec2(az*(3.2+k*1.9)+k*13.+T*.004*(1.+k),e*(9.+k*4.));float base=fb(p),m=smoothstep(-.02,.1,e-k*.05)*smoothstep(.40+k*.1,.04+k*.05,e);float a=smoothstep(.56,.74,base*.85+m*.22)*smoothstep(0.,.35,m);float up=smoothstep(-.02,.16,base-fb(p+vec2(.22,.3)));vec3 q=mix(1.,.42,nt)*mix(mix(vec3(.80,.83,.90),top,.18),mix(vec3(.93,.94,.97),vec3(1.,.985,.95),md),up);cc=mix(cc,q,a);b=b+a*(1.-b);}
  c=mix(c,mix(cc,haze(d),.25),b*mix(.8,.45,nt));{vec2 g=vec2(az*34.,e*34.);vec2 id=floor(g);float rr=h2(id);vec2 f=fract(g)-.5-(vec2(h2(id+3.),h2(id+7.))-.5)*.6;float tw=.65+.35*sin(T*1.4+rr*40.);c+=nt*step(.86,rr)*smoothstep(.11*rr,.0,length(f))*tw*smoothstep(.02,.2,e);float md2=length(vec2(az-.17,e-.40));c=mix(c,vec3(.99,.96,.86),nt*smoothstep(.052,.047,md2)*(1.-smoothstep(.052,.047,length(vec2(az-.195,e-.415)))*.0));c+=nt*vec3(.5,.5,.42)*exp(-md2*13.)*.55;}vec2 p=d.xz/(e+.18);c=mix(c,vec3(1.)*mix(1.,.4,nt),smoothstep(.55,.85,fb(p*vec2(.5,1.7)+4.))*.3*smoothstep(.12,.4,e));o=vec4(dth(c,gl_FragCoord.xy),1);}`);
 const tree=prog(`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 i;layout(location=3)in vec2 j;uniform mat4 M;uniform vec3 E;out vec3 w;out vec3 N;out vec2 v;out float y;void main(){float g=smoothstep(58.,50.,distance(i.xyz,E));float a=j.x*6.28;mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));vec3 q=p;q.xz=r*q.xz;w=i.xyz+q*i.w*g;N=vec3(r*n.xz,n.y).xzy;v=j;y=p.y;gl_Position=M*vec4(w,1);}`,
  COM+`in vec3 w;in vec3 N;in vec2 v;in float y;out vec4 o;void main(){vec4 a=texture(A,wuv(w.xz));float t=texture(B,wuv(w.xz)).r*2.-1.;vec3 c=mix(pal(w.z,3.),pal(w.z,5.),v.y);float gr=dot(c,vec3(.33));c=mix(c,vec3(gr)*vec3(.9,.95,1.1),smoothstep(.1,.85,-t)*.5);float l=smoothstep(-.7,1.,dot(normalize(N),Ld))*smoothstep(-.3,1.,a.b);c=lit(c*(.72+.38*y),w.z,l,mix(.75,1.,y));c=mix(c,vec3(.95,.96,.98)*lum(w.z)*1.42,smoothstep(.35,.85,pal(w.z,6.).r)*smoothstep(.15,.9,y)*.75);o=vec4(air(c,w),zA(w));}`);
 const bill=prog(`layout(location=0)in vec2 p;layout(location=1)in vec4 i;layout(location=2)in vec4 j;uniform mat4 M;uniform vec3 R;uniform vec3 U;uniform float T;uniform vec3 E;out vec2 u;out vec3 w;flat out vec4 J;out float fa;void main(){vec3 c=i.xyz;float k=j.x;if(k<1.5)c.x+=sin(T*.05+j.y*6.)*.35;vec3 up=k>1.5&&k<3.5?vec3(0,1,0):normalize(mix(vec3(0,1,0),U,.6));w=c+R*p.x*i.w*(k<1.5&&j.y>.5?-1.:1.)+up*p.y*i.w*j.w;u=p;J=j;float d=distance(c,E);fa=(k<1.5?smoothstep(6.,14.,d):smoothstep(3.,8.,d))*smoothstep(84.,64.,d);gl_Position=M*vec4(w,1);}`,
  COM+`uniform sampler2D C;in vec2 u;in vec3 w;flat in vec4 J;in float fa;out vec4 o;void main(){float k=J.x;
  if(k>1.5&&k<3.5){float x=abs(u.x),y=u.y*.5+.5;float s=exp(-x*x*34.)*.85+exp(-x*x*5.)*.28;float a=s*pow(1.-y,1.35)*smoothstep(0.,.03,y)*fa;vec3 c=k<2.5?mix(vec3(1.,.80,.42),vec3(1.,.97,.84),exp(-x*x*60.)):mix(vec3(.48,.50,.70),vec3(.86,.87,.97),exp(-x*x*60.));o=vec4(c,a*.9*(1.-smoothstep(.8,1.,x)));return;}
  vec2 q=(u*.5+.5)*.5+vec2(mod(floor(J.y*4.),2.),floor(J.y*2.))*.5;vec4 s=texture(C,q);vec2 e=wuv(w.xz);float gy=texture(B,e).g;float soft=1.;vec3 hi=k<.5?vec3(.86,.87,.92):vec3(1.,.985,.95),lo=k<.5?vec3(.47,.51,.65):vec3(.78,.83,.91);float l=clamp(s.r*1.1+u.y*.2-.05,0.,1.);vec3 c=mix(lo,hi,l);c*=clamp(lum(w.z)*1.75,.3,1.08);c=air(c,w);o=vec4(c,s.a*J.z*fa);}`);
 const rain=prog(`layout(location=0)in vec4 p;uniform mat4 M;uniform float T;uniform vec3 E;out float a;void main(){float f=fract(p.w-T*.55);vec3 w=p.xyz;float e=step(100.,w.y);w.y-=e*100.;float top=w.y;w.y=top-f*3.2-e*.42;w.x-=e*.05;float d=distance(w,E);a=smoothstep(0.,.15,f)*smoothstep(1.,.7,f)*smoothstep(34.,12.,d)*smoothstep(2.,5.,d);gl_Position=M*vec4(w,1);}`,`in float a;out vec4 o;void main(){o=vec4(.82,.86,.95,a*.5);}`);
 const rib=prog(`layout(location=0)in vec4 p;layout(location=1)in vec2 s;uniform mat4 M;uniform float T;out vec3 w;out vec2 v;out float f;void main(){w=p.xyz;float a=sin(p.z*.9+T*.35)*.5+sin(p.z*.37-T*.2)*.5;w.y+=a*.12+s.x*cos(p.z*.8+T*.3)*p.w*.4;w.x+=s.x*p.w*(.72+.28*sin(p.z*.8+s.y*2.));v=s;f=sin(p.z*.8+T*.3);gl_Position=M*vec4(w,1);}`,COM+`in vec3 w;in vec2 v;in float f;out vec4 o;void main(){float k=v.y;vec3 hi=k<.5?vec3(.98,.82,.46):k<1.5?vec3(.95,.55,.60):vec3(.86,.79,1.),lo=k<.5?vec3(.80,.55,.22):k<1.5?vec3(.74,.27,.36):vec3(.63,.54,.88);vec3 c=mix(lo,hi,smoothstep(-.7,.9,f+v.x*.5))*mix(1.,.86,nt);c=mix(c,vec3(1.,.94,.78),smoothstep(.72,.8,abs(v.x))*.7);float d=length(w-E);o=vec4(air(c,w),smoothstep(3.,6.,d)*smoothstep(1.,.9,abs(v.x)));}`);
 await tick(); /* ---- things on the land ---- */
 const buf=(d,t=gl.ARRAY_BUFFER)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,gl.STATIC_DRAW);return b}, vao=(f)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);f();gl.bindVertexArray(null);return v}, atr=(l,n,s=0,o=0,d=0)=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,s,o);gl.vertexAttribDivisor(l,d)};
 const vLand=vao(()=>{buf(P);atr(0,3);buf(IX,gl.ELEMENT_ARRAY_BUFFER)}), vW=vao(()=>{buf(new Float32Array([-1,-1,1,-1,-1,1,1,1]));atr(0,2)});
 const solid=(tris)=>{const o=[];for(const t of tris)for(const v of t)o.push(...v);return new Float32Array(o)};
 const cone=(r,y0,y1,s=7)=>Array.from({length:s},(_,i)=>{const a=i/s*TAU,b=(i+1)/s*TAU,k=r/(y1-y0),nv=(q)=>{const l=Math.hypot(1,k);return[Math.cos(q)/l,k/l,Math.sin(q)/l]};return[[r*Math.cos(a),y0,r*Math.sin(a),...nv(a)],[0,y1,0,...nv((a+b)/2)],[r*Math.cos(b),y0,r*Math.sin(b),...nv(b)]]});
 const ball=(()=>{const o=[],S=10,Q=6,p=(i,j)=>{const a=i/S*TAU,b=j/Q*Math.PI,x=Math.sin(b)*Math.cos(a),y=Math.cos(b),z=Math.sin(b)*Math.sin(a),r=1+.09*Math.sin(a*3+b*4);return[x*.42*r,.5+y*.46*r,z*.42*r,x,y,z]};for(let i=0;i<S;i++)for(let j=0;j<Q;j++){o.push([p(i,j),p(i+1,j),p(i,j+1)]);o.push([p(i+1,j),p(i+1,j+1),p(i,j+1)])}return o})();
 const fromMB=(f)=>{const m=MB();f(m);const o=[];for(let i=0;i<m.V.length;i+=11)o.push(...m.V.slice(i,i+6));return new Float32Array(o)};
 const kinds=[fromMB(m=>{m.cyl(0,0,0,.055,.05,.16,C.br,5);for(let k=0;k<4;k++)m.cyl(0,.1+k*.22,0,.37-k*.075,k<3?.07:0,.36-k*.01,C.gr,12)}),fromMB(m=>{m.cyl(0,0,0,.055,.04,.4,C.br,6);m.ball(0,.66,0,.33,C.gr);m.ball(.2,.52,-.08,.22,C.gr);m.ball(-.2,.55,.05,.23,C.gr);m.ball(.03,.86,.04,.2,C.gr)}),fromMB(m=>palm(m,0,0,.95)),fromMB(m=>{for(let i=0;i<4;i++)m.ball(Math.cos(i*1.7)*.18,.16+(i&1)*.08,Math.sin(i*1.7)*.18,.21,C.gr,0,.85)})],grove=[[],[],[],[]];
 for(let n=0;n<190000;n++){if(n%30000===29999)await tick();const x=X0+2+rnd()*(NX*CE-4),z=Z0+rnd()*(ZN+3-Z0),y=H3(x,z);if(y<.16||y>4.2)continue;if(Math.abs(x-way.x(z))<.95)continue;const q=(Math.round((z-Z0)/CE)*NX+Math.round((x-X0)/CE))*4,nx=TA[q]/127.5-1,nz=TA[q+1]/127.5-1;if(nx*nx+nz*nz>.42)continue;const t=TZ.find(t=>z>t.za&&z<t.zb),f=fb(x*.26+60,z*.26)+.1*pn(x*1.4,z*1.4);if(t?(rnd()>t.veg[0]*.075):(f<.05+y*.05||rnd()>.5))continue;let c=t?t.veg[1+(rnd()<.35?1:0)]:fb(x*.12,z*.12+30)+y*.1>.02?0:1;const sc=[.4,.32,.62,.62][c];if(free(x,z,sc*.5)>0)continue;grove[c].push([x,y-.04,z,sc*(.6+rnd()*.8),rnd(),rnd()])}
 const vT=grove.map((g,k)=>{g.sort((a,b)=>a[2]-b[2]);const z=g.map(t=>t[2]),ib=[null];const v=vao(()=>{buf(kinds[k]);atr(0,3,24,0);atr(1,3,24,12);ib[0]=buf(new Float32Array(g.flat()));atr(2,4,24,0,1);atr(3,2,24,16,1)});return{v,z,ib:ib[0],n:kinds[k].length/6}});
 const lowIdx=(a,x)=>{let l=0,r=a.length;while(l<r){const m=(l+r)>>1;a[m]<x?l=m+1:r=m}return l};
 const top=(x,z,r)=>{let m=-9,at=[x,z];for(let a=-r;a<=r;a+=.2)for(let b=-r;b<=r;b+=.2){const y=H3(x+a,z+b);if(y>m){m=y;at=[x+a,z+b]}}return[at[0],m,at[1]]};
 const bl=[],rn=[],MV=[];
 let mk=0;for(const s of spots){if(++mk%45===0)await tick();const m=MB().at(s.x,s.y,s.z,s.s*(s.trip?1:1.12),-s.yaw);s.fn(m);if(m.V.length)MV.push({z:s.z,V:new Float32Array(m.V)});const o=s.o||s.tag;if(o)anchors.push({o,p:[s.x,Math.min(m.top(),s.y+4.6*s.s)+.12,s.z],s:0,pr:s.tag?3:0})}
 for(const l of masses){if(l.o.t>=0)continue;const m=4+l.o.w*2;for(let i=0;i<m;i++){const x=l.x+(rnd()-.5)*4.6,z=l.z+(rnd()-.3)*4.4,y=H3(l.x,l.z)+3.7+l.o.w*.35+rnd()*.9;bl.push([x,y,z,1.05+rnd()*.85,0,rnd(),.72,.6]);for(let r=0;r<8;r++)rn.push([x+(rnd()-.5)*1.9,y-.25,z+(rnd()-.5)*1.9,rnd()])}}
 for(let i=0;i<120;i++){const z=Z0+rnd()*(ZE-Z0),s=rnd()<.5?-1:1;bl.push([s*(8+rnd()*10),5+rnd()*2.6,z,1.3+rnd()*1.6,1,rnd(),.7,.5])}
 for(let i=0;i<40;i++)bl.push([(rnd()-.5)*50,.8+rnd()*1.6,ZN+44+rnd()*14,2.6+rnd()*2.6,1,rnd(),.55,.36]);
 for(const s of spots)if(s.o&&s.o.type==='sp'&&s.o.w>2)bl.push([s.x,s.y+3.4,s.z+.2,.6,s.o.t<0?3:2,0,.8,5.6]);
 await tick();/* ---- what stays once it has arrived ---- */
 {const zR=when('visitor'),zA=when('mills');const put=(x,z,s,f)=>{if(free(x,z,.3)>0)return;const m=MB().at(x,H3(x,z)-.02,z,s);f(m);MV.push({z,V:new Float32Array(m.V)})};
  const post=(m,x,z,y,c)=>{m.bar([x,0,z],[x,y,z],.022,C.bk);lantern(m,x,y,z,.1,c)};
  for(let z=zW+4;z<ZN+1;z+=5.2){const x=way.x(z);put(x-1.15,z,1,m=>post(m,0,0,.8,C.go));put(x+1.15,z,1,m=>post(m,0,0,.8,C.ro));if(z>zM)put(x+.72,z-.25,1,m=>post(m,0,0,.42,C.li))}
  for(let z=zM+.5;z<ZN+1;z+=.62){const s=hash(z*3,1)>.5?1:-1,x=way.x(z)+s*(.6+hash(z,2)*.5);put(x,z,1,m=>flower(m,0,0,.17+hash(z,3)*.14,.12,[C.li,C.li,C.w][Math.floor(hash(z,5)*3)],1))}
  let n=0;for(let z=zR+9;z<ZN;z+=13.5,n++)if(!inTrip(z)){const s=n&1?1:-1;put(way.x(z)+s*1.6,z,.62,m=>{m.cyl(.3,0,.25,.26,.3,.62,C.te,8);raccoon(m,0,0,1)})}
  for(let z=zA+3,i=0;z<ZN;z+=7.5,i++)put(way.x(z)+(i&1?-1:1)*2.1,z,.55,m=>mill(m,0,0,1,[C.go,C.pu,C.li,C.te][i%4]));
  for(let z=3;z<ZN;z+=9)if(!inTrip(z)&&hash(z,9)>.3)for(let i=0;i<3;i++)put(way.x(z)+(hash(z,i)-.5)*9,z+i,1,m=>m.ball(0,.1,0,.16+hash(z,i+4)*.16,C.st,0,.7,6))}
 await tick(); /* year gates and month posts */
 const years=[];for(let y=Y0;D8(`${y}-01-01`)<=NOW+12;y++)years.push([String(y),D8(`${y}-01-01`)]);
 const SG=[],sc=document.createElement('canvas');sc.width=1024;sc.height=512;const sq=sc.getContext('2d');let sn=0;const sign=(t,x,y,z,w,hh,big)=>{const u=(sn%4)*256,v=Math.floor(sn/4)*64;sn++;sq.font=(big?'600 58px':'500 42px')+' Lora,Georgia,serif';sq.textAlign='center';sq.textBaseline='middle';sq.fillStyle='#fff';sq.fillText(t,u+128,v+34);const a=u/1024,b=(u+256)/1024,c=v/512,d=(v+64)/512;SG.push(x-w/2,y,z,b,d,x+w/2,y,z,a,d,x+w/2,y+hh,z,a,c,x-w/2,y,z,b,d,x+w/2,y+hh,z,a,c,x-w/2,y+hh,z,b,c)};
 for(const[t,d]of years){const z=Zo(d)+(d?0:4),x=way.x(z),y=d>NOW?-.1:Math.max(.1,H3(x-1.7,z)-.1);const m=MB().at(x,y,z,1);for(const s of[-1,1]){for(let i=0;i<7;i++)m.box(s*1.75,i*.62,0,.62-(i&1)*.05,.6,.56-(i&1)*.05,i&1?C.st:C.cr);m.box(s*1.75,4.34,0,.8,.16,.74,C.cr)}m.box(0,4.5,0,4.6,.8,.5,C.cr);m.box(0,5.3,0,4.9,.14,.64,C.st);MV.push({z,V:new Float32Array(m.V)});sign(t,x,y+4.5,z-.27,3.2,.8,1)}
 for(let i=1;i<240&&sn<31;i++){const dt=new Date(Y0,i,1,12),d=D8n(dt);if(d>NOW)break;if(dt.getMonth()===0||NOW-d>800&&dt.getMonth()%3)continue;const z=Zo(d)+.2,t=inTrip(z);if(t)continue;const x=way.x(z)-1.05,y=H3(x,z),m=MB().at(x,y,z,1);m.box(0,0,.03,.07,.62,.06,C.br);m.box(0,.5,0,.98,.27,.05,C.wd);MV.push({z,V:new Float32Array(m.V)});sign(dt.toLocaleDateString('en',{month:'long'}),x,y+.505,z-.032,1.06,.265)}
 MV.sort((a,b)=>a.z-b.z);let mt=0;for(const v of MV){v.i=mt;mt+=v.V.length/11}const MD=new ArrayBuffer(mt*20),Mf=new Float32Array(MD),Mb=new Int8Array(MD),Mu=new Uint8Array(MD);{let n=0;for(const v of MV)for(let i=0;i<v.V.length;i+=11,n++){const a=v.V;Mf[n*5]=a[i];Mf[n*5+1]=a[i+1];Mf[n*5+2]=a[i+2];Mb[n*20+12]=a[i+3]*127;Mb[n*20+13]=a[i+4]*127;Mb[n*20+14]=a[i+5]*127;Mb[n*20+15]=a[i+10]*127;Mu[n*20+16]=a[i+6];Mu[n*20+17]=a[i+7];Mu[n*20+18]=a[i+8];Mu[n*20+19]=a[i+9]*255;}for(const v of MV)v.V=null}
 const MZ=MV.map(v=>v.z),vM=vao(()=>{buf(MD);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.BYTE,true,20,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,20,16)}),vS=vao(()=>{buf(new Float32Array(SG));atr(0,3,20,0);atr(1,2,20,12)});
 const model=prog(`layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec4 c;uniform mat4 M;out vec3 w;out vec4 N;out vec4 k;void main(){w=p;N=n;k=c;gl_Position=M*vec4(p,1);}`,COM+`in vec3 w;in vec4 N;in vec4 k;out vec4 o;void main(){vec3 n=normalize(N.xyz);if(N.w<.5&&dot(n,E-w)<0.)n=-n;float nl=pal(w.z,6.).g;float l=smoothstep(-.35,1.,dot(n,Ld));vec3 c=lit(k.rgb,w.z,l*1.05,mix(.80,1.08,n.y*.5+.5));float rm=pow(1.-max(dot(n,normalize(E-w)),0.),3.);c+=k.rgb*pal(w.z,8.)*rm*.34*step(.5,N.w);c=mix(c,vec3(.97)*lum(w.z)*1.42,smoothstep(.72,.95,n.y)*smoothstep(.3,.8,pal(w.z,6.).r)*(1.-k.a)*.85);c=mix(c,k.rgb*mix(1.,1.22,nl)+vec3(.05)*nl,k.a*mix(.5,1.,nl));c=air(c,w);c=mix(c,k.rgb,k.a*nl*.35);o=vec4(c,zA(w));}`);
 const signP=prog(`layout(location=0)in vec3 p;layout(location=1)in vec2 t;uniform mat4 M;out vec3 w;out vec2 u;void main(){w=p;u=t;gl_Position=M*vec4(p,1);}`,COM+`uniform sampler2D G;in vec3 w;in vec2 u;out vec4 o;void main(){float a=texture(G,u).a;o=vec4(air(vec3(.17,.2,.28)*mix(1.,.55,nt),w),a*.95);}`);
 await tick(); /* things in the air */
 const pt=[];{const F=D.air.map(([a,b,k,n])=>[D8(a),D8(b),k,n]);for(let y=Y0;y<=Y0+Math.ceil(NOW/365);y++)for(const[a,b,k,n]of[[`${y}-01-01`,`${y}-02-28`,0,1.1],[`${y}-04-23`,`${y}-05-02`,1,1],[`${y}-09-24`,`${y}-11-08`,3,.85],[`${y}-12-03`,`${y}-12-31`,0,1.2]]){const p=D8(a),q=Math.min(D8(b),NOW);if(q>p&&p<NOW&&!D.air.some(([c,d])=>D8(c)<q&&D8(d)>p))F.push([p,q,k,n])}const cl=[['#FFFFFF'],['#F7C3D4','#FBE0E8'],['#FF5C9A','#FFE45C','#54D8F0','#6BEA9A','#F6F1E6'],['#D9762F','#C24B2E','#E9AE45'],['#FF8A3C','#FFC45C'],['#FFF09A'],['#C9B8F6','#F6D3E4','#FFFFFF'],['#B9C6D6']];for(const[a,b,k,n]of F){const za=Zo(Math.max(0,a)),zb=Zo(b);for(let i=0;i<(zb-za)*26*n;i++){const z=mix(za,zb,rnd()),c=rgb(cl[k][Math.floor(rnd()*cl[k].length)]);pt.push(way.x(z)+(rnd()-.5)*11,H3(way.x(z),z)+rnd()*5,z,k+rnd()*.98,c[0]/255,c[1]/255,c[2]/255)}}}
 const vP=vao(()=>{buf(new Float32Array(pt));atr(0,4,28,0);atr(1,3,28,16)}),airP=prog(`layout(location=0)in vec4 p;layout(location=1)in vec3 c;uniform mat4 M;uniform vec3 E;uniform float T;uniform float ph;out vec4 k;flat out float g;void main(){float t=floor(p.w),s=fract(p.w);vec3 w=p.xyz;float sp=t<.5?.35:t<3.5?.28:t<4.5?-.5:t<5.5?0.:t<6.5?.2:1.8;float y0=p.y-fract(p.y*.2)*0.;w.y=p.y+2.5-mod(p.y+s*5.+T*sp,5.)*(1.);w.y=p.y+(fract(s*7.-T*sp*.2)-.5)*5.;if(t>4.5&&t<5.5)w.y=p.y*.55+.35+sin(T*.5+s*30.)*.35;w.x+=sin(T*.6+s*50.)*.4;w.z+=cos(T*.45+s*30.)*.3;float d=distance(w,E);float tw=t>4.5&&t<5.5?.5+.5*sin(T*1.7+s*60.):1.;k=vec4(c,smoothstep(1.2,3.,d)*smoothstep(30.,18.,d)*tw);g=t>3.5&&t<5.5?1.:0.;gl_PointSize=ph*(g>.5?.13:.075)/max(d,.5);gl_Position=M*vec4(w,1);}`,`in vec4 k;flat in float g;out vec4 o;void main(){float r=length(gl_PointCoord*2.-1.);float a=g>.5?pow(max(0.,1.-r),2.)*1.4+smoothstep(.3,.2,r):smoothstep(1.,.65,r);o=vec4(k.rgb,min(a,1.)*k.a*.92);}`);
 const vStar=vao(()=>{buf(new Float32Array([-1,-1,1,-1,-1,1,1,1]));atr(0,2)}),starP=prog(`layout(location=0)in vec2 p;uniform mat4 M;uniform vec3 R;uniform vec3 U;uniform vec4 at;out vec2 u;void main(){u=p;gl_Position=M*vec4(at.xyz+(R*p.x+U*p.y)*at.w,1);}`,`uniform float T;in vec2 u;out vec4 o;void main(){float r=length(u),a=atan(u.y,u.x)+T*.12;float q5=abs(fract(a*5./6.2832)-.5)*2.;float s=mix(.085,.27,pow(q5,1.6));float core=smoothstep(s+.02,s-.02,r);float gl=exp(-r*4.6)*.75*(.9+.1*sin(T*1.3));float ray=pow(max(0.,1.-abs(u.x*u.y)*60.),3.)*exp(-r*5.)*.5;o=vec4(mix(vec3(.80,.72,1.),vec3(1.,.985,.93),core),clamp(core+(gl+ray)*smoothstep(1.,.6,r),0.,1.));}`);
 bl.sort((a,b)=>b[2]-a[2]);const vB=vao(()=>{buf(new Float32Array([-1,-1,1,-1,-1,1,1,1]));atr(0,2);buf(new Float32Array(bl.flat()));atr(1,4,32,0,1);atr(2,4,32,16,1)});
 const vR=vao(()=>{buf(new Float32Array(rn.flatMap(([x,y,z,s])=>[x,y,z,s,x,y+100,z,s])));atr(0,4)});
 const gy=(z)=>{let y=.3;for(let a=-.6;a<=.6;a+=.3)for(let b=-1;b<=1;b+=.5)y=Math.max(y,H3(way.x(z)+a,z+b));return y};const GZ=[];for(let z=-12;z<=ZN+4;z+=.5)GZ.push(gy(z));for(let n=0;n<12;n++)for(let i=1;i<GZ.length-1;i++)GZ[i]=(GZ[i-1]+GZ[i]*2+GZ[i+1])/4;const yR=(z)=>{const v=clamp((z+12)*2,0,GZ.length-1.01),i=v|0;return mix(GZ[i],GZ[i+1],v-i)+.52};
 const ribs=[0,1,2].map(k=>{const o=[];for(let z=k<2?-10:zP;z<=ZN+2.5;z+=.14){const j=sm((z-zW+7)/7),ph=z*.62+k*TAU/3,wd=(k<2?.085:mix(.012,.075,sm((z-zP)/(zM-zP))*.6+.4*sm((z-zM+1)/1.5)))*sm((ZN+2.5-z)/3)*sm((z+10)/3),x=way.x(z)+mix((k-.5)*1.5,Math.sin(ph)*.21,j),y=yR(z)+Math.cos(ph)*.1*j;o.push(x,y,z,wd,-1,k,x,y,z,wd,1,k)}return o});
 const vRb=vao(()=>{buf(new Float32Array(ribs.flat()));atr(0,4,24,0);atr(1,2,24,16)});
 await tick(); /* ---- textures ---- */
 const tex=(u,w,h2,d,mip)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h2,0,gl.RGBA,gl.UNSIGNED_BYTE,d);if(mip)gl.generateMipmap(gl.TEXTURE_2D);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b)};
 tex(0,NX,NZ,TA,1);tex(1,NX,NZ,TB,0);TA=TB=P=IX=null;
 /*   grass     grass2     sky       forest     sea      forest2    snow, by season */
 const LP=[['#DDE3E6','#C3CFD6','#A9C0D9','#6F8796','#93B3C6','#8FA3AC'],['#C4CF9E','#9DB588','#9FC4E2','#5F8468','#8EC0C6','#D9A9A6'],['#C9C784','#9DB673','#8DBBE0','#547F58','#7DB9C8','#7C9C58'],['#E2B376','#CB8F5A','#A9C2DA','#A4583A','#8FB0C0','#D79042']].map(r=>r.map(rgb)),SNW=[1,.1,0,.06];
 const PX2=new Uint8Array(TW*12*4);{const F=[];for(let i=0;i<TW;i++){const z=i/TW*ZE,x=dateOf(Dz(z));let m=x.getMonth()+x.getDate()/31;if(m<.5)m+=12;let s=0;while(s<3&&m>SK[s+1])s++;const p=sm((m-SK[s])/(SK[s+1]-SK[s])),S0=seas(clamp(Dz(z),0,END)),o=[];for(let r=0;r<6;r++)o.push(mixc(LP[s][r],LP[(s+1)%4][r],p));let sn=mix(SNW[s],SNW[(s+1)%4],p),snd=rgb('#EDDDBE'),rk=rgb('#B0A49E'),hor=mixc(S0.hor,[250,240,222],.35),tp=mixc(o[2],[120,168,214],.35);if(Dz(z)<365&&NOW>365&&!inTrip(z))for(const r of[0,1])o[r]=mixc(o[r],[222,196,146],.2);if(z>zM&&!inTrip(z))for(const r of[0,1])o[r]=mixc(o[r],[196,186,226],.22);const t=TZ.find(t=>z>=t.za&&z<t.zb);if(t){for(let r=0;r<6;r++)o[r]=rgb(t.pal[r]);tp=o[2];rk=rgb(t.pal[6]);sn=t.snow||0;if(t.sand)snd=rgb(t.sand);hor=mixc(tp,[250,246,236],.72)}
   const td=todAt(z);if(td[5]){tp=mixc(tp,rgb(td[3]),td[5]);hor=mixc(hor,rgb(td[4]),td[5])}F.push([o[0],o[1],tp,o[3],o[4],o[5],[sn*255,td[2]*255,0],hor,td[0].map(v=>v*255),td[1].map(v=>v*255),snd,rk])}
  for(let r=0;r<12;r++){const B=r===2||r===7||r===8||r===9||r===6?5:3;for(let i=0;i<TW;i++){const q=[0,0,0];let n=0;for(let d=-B;d<=B;d++){const f=F[clamp(i+d,0,TW-1)][r];q[0]+=f[0];q[1]+=f[1];q[2]+=f[2];n++}PX2.set([q[0]/n,q[1]/n,q[2]/n,255],(r*TW+i)*4)}}tex(2,TW,12,PX2,0)}
 {const t=gl.createTexture();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sc);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
 {const Z=256,px=new Uint8Array(Z*Z*4),c2=Z/2;for(let v=0;v<4;v++){const den=new Float32Array(c2*c2),bx=(v&1)*c2,by=(v>>1)*c2,bs=Array.from({length:9},()=>[(rnd()-.5)*1.05,(rnd()-.62)*.62,.24+rnd()*.24]);for(let y=0;y<c2;y++)for(let x=0;x<c2;x++){const u=x/c2*2-1,w=y/c2*2-1,wx=u+fb(u*3+v*9,w*3)*.42,wy=w+fb(u*3,w*3+v*9)*.42;let d=0;for(const b of bs)d=Math.max(d,1-Math.hypot(wx-b[0],wy-b[1])/b[2]/1.25);const edge=sm((1-Math.hypot(u,w))*3.2);den[y*c2+x]=Math.max(0,d+fb(u*5+v,w*5)*.2)*edge}
   const so=Float32Array.from(den,(d)=>Math.min(d,.75));for(let n=0;n<5;n++){const o2=so.slice();for(let y=3;y<c2-3;y++)for(let x=3;x<c2-3;x++){const q=y*c2+x;so[q]=(o2[q]*2+o2[q-3]+o2[q+3]+o2[q-3*c2]+o2[q+3*c2])/6}}for(let y=0;y<c2;y++)for(let x=0;x<c2;x++){const q=y*c2+x,g=(a,b)=>so[clamp(b,0,c2-1)*c2+clamp(a,0,c2-1)],gx=g(x-5,y)-g(x+5,y),gy=g(x,y-5)-g(x,y+5);const li=clamp(.5+(gy*1.1-gx*.7)*1.15+(y/c2-.5)*.55);const o=((by+y)*Z+bx+x)*4;px[o]=px[o+1]=px[o+2]=li*255;px[o+3]=sm(den[q]*1.9)*255}}tex(3,Z,Z,px,1)}
 await tick();/* ---- camera ---- */
 let M=new Float32Array(16),E=[0,6,0],ey=null,roll=0,B={};
 const cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],un=(v)=>{const l=Math.hypot(...v);return v.map(x=>x/l)};
 const FOV=1.0,aim=(e,t,ro,asp)=>{const f=un([t[0]-e[0],t[1]-e[1],t[2]-e[2]]),r0=un(cr(f,[0,1,0])),u0=cr(r0,f),c=Math.cos(ro),s=Math.sin(ro),R=r0.map((v,i)=>v*c+u0[i]*s),U=u0.map((v,i)=>v*c-r0[i]*s),k=Math.tan(FOV/2),n=.4,z=150,d=(a)=>-(a[0]*e[0]+a[1]*e[1]+a[2]*e[2]),a1=1/(k*asp),b1=1/k,p=-(z+n)/(z-n),q=-2*z*n/(z-n),F=f.map(v=>-v);
  B={R,U,F:f,fv:[k*asp,k]};return new Float32Array([a1*R[0],b1*U[0],p*F[0],-F[0],a1*R[1],b1*U[1],p*F[1],-F[1],a1*R[2],b1*U[2],p*F[2],-F[2],a1*d(R),b1*d(U),p*d(F)+q,-d(F)])};
 const pj=(p)=>{const q=[0,1,3].map(i=>M[i]*p[0]+M[4+i]*p[1]+M[8+i]*p[2]+M[12+i]);return[(q[0]/q[2]*.5+.5)*W,(.5-q[1]/q[2]*.5)*H,q[2]]};
 const hid=(p)=>{for(let i=2;i<30;i++){const u=i/30;if(H3(mix(E[0],p[0],u),mix(E[2],p[2],u))>mix(E[1],p[1]+.35,u))return true}return false};
 const eyeAt=(d,s)=>{const z=Zo(d)-7.6,x=mix(way.slow(z+2),way.slow(z+9),.4)-s*0;let y=0;for(let a=-1.6;a<=1.6;a+=.8)for(let b=-1.5;b<=4.5;b+=.75)y=Math.max(y,H3(x+a,z+b));return[x,Math.max(3.35,y+1.75)-TZ.reduce((s,t)=>s+(t.low||0)*t.w(z+1.5),0),z]};
 const use=(p,ex)=>{gl.useProgram(p.p);const u=p.u;if(u.M)gl.uniformMatrix4fv(u.M,false,M);if(u.E)gl.uniform3fv(u.E,E);if(u.T)gl.uniform1f(u.T,T);if(u.hor)gl.uniform3fv(u.hor,ex.hor);if(u.nt)gl.uniform1f(u.nt,nt);if(u.ph)gl.uniform1f(u.ph,gc.height*.92);if(u.md)gl.uniform1f(u.md,ex.md);for(const[n,i]of[['A',0],['B',1],['S',2],['C',3],['G',4]])if(u[n])gl.uniform1i(u[n],i);if(u.R)gl.uniform3fv(u.R,B.R);if(u.U)gl.uniform3fv(u.U,B.U);if(u.F)gl.uniform3fv(u.F,B.F);if(u.fv)gl.uniform2fv(u.fv,B.fv);if(u.top)gl.uniform3fv(u.top,ex.top)};
 const vP2=gl.createVertexArray();let fb0=null,fb1=null,tC=null,fw=0,fh=0;const target=()=>{if(fw===gc.width&&fh===gc.height)return;fw=gc.width;fh=gc.height;for(const x of[fb0,fb1])x&&(gl.deleteFramebuffer(x.f),x.r.forEach(r=>gl.deleteRenderbuffer(r)));tC&&gl.deleteTexture(tC);const sm3=Math.min(4,gl.getParameter(gl.MAX_SAMPLES)),mk=()=>({f:gl.createFramebuffer(),r:[]});fb0=mk();gl.bindFramebuffer(gl.FRAMEBUFFER,fb0.f);for(const[f,a]of[[gl.RGBA8,gl.COLOR_ATTACHMENT0],[gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]]){const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,sm3,f,fw,fh);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,a,gl.RENDERBUFFER,r);fb0.r.push(r)}
  fb1=mk();tC=gl.createTexture();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tC);gl.texStorage2D(gl.TEXTURE_2D,5,gl.RGBA8,fw,fh);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.bindFramebuffer(gl.FRAMEBUFFER,fb1.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tC,0)};
 const VQ='void main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(v,0,1);}',PC=`uniform sampler2D I;uniform vec2 rs;uniform float dp;uniform float T;uniform float nt;out vec4 o;
 float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.3);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return ns(p)*.55+ns(p*2.1+3.)*.28+ns(p*4.3+7.)*.17;}
 float dz(float a){return -14.*log(max(1.-a,.0015));}float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}
 vec4 S(vec2 p){return texture(I,p/rs);}
 vec3 kuw(vec2 p,float r){vec3 bc=vec3(0);float bw=0.;for(int k=0;k<6;k++){float a0=float(k)*1.0472;vec3 m=vec3(0),q=vec3(0);for(int j=0;j<6;j++){float a=a0+(float(j)-2.5)*.2,d=r*(.28+.72*fract(float(j)*.618+.3));vec3 c=S(p+vec2(cos(a),sin(a))*d).rgb;m+=c;q+=c*c;}m/=6.;q=abs(q/6.-m*m);float w=1./(1.+pow(900.*(q.r+q.g+q.b),4.));w=max(w,1e-4);bc+=m*w;bw+=w;}return bc/bw;}
 float edge(vec2 p,float t){float c=dz(S(p).a),e=0.;vec2 q[4]=vec2[4](vec2(1,0),vec2(0,1),vec2(.7,.7),vec2(.7,-.7));for(int i=0;i<4;i++){float a=dz(S(p+q[i]*t).a),b=dz(S(p-q[i]*t).a);e=max(e,abs(a+b-2.*c)/(c*.05+.12)-max(0.,abs(a-b)-c*.4)*.0);}return smoothstep(.55,1.5,e)*smoothstep(46.,14.,min(c,min(dz(S(p+vec2(t,0)).a),dz(S(p-vec2(t,0)).a))));}`;
 const INKP=prog(VQ,PC+/* ink and print */ `void main(){vec2 p=gl_FragCoord.xy,u=p/dp;p+=(vec2(ns(u*.11),ns(u*.11+9.))-.5)*1.9*dp;float z=dz(S(p).a);vec3 c=kuw(p,mix(3.6,2.,smoothstep(8.,40.,z))*dp);float l=lu(c);vec3 h=c/max(l,.02);float n=6.,sl=l*n+ (fb(u*.12)-.5)*.42,f=floor(sl),t=smoothstep(.40,.60,fract(sl));float q=(f+t)/n;c=h*mix(l,q,.85);c=mix(vec3(lu(c)),c,.86);c=mix(c,mix(vec3(.17,.20,.32),vec3(.985,.95,.88),smoothstep(.0,.95,lu(c))),mix(.24,.10,nt));
   float th=mix(.70,.42,smoothstep(6.,30.,z))*(.75+.5*fb(u*.07));float e=edge(p,th*dp);vec3 a=S(p+vec2(1.1,0)*dp).rgb-S(p-vec2(1.1,0)*dp).rgb,b=S(p+vec2(0,1.1)*dp).rgb-S(p-vec2(0,1.1)*dp).rgb;float ce=smoothstep(.30,.62,length(a)+length(b))*smoothstep(26.,9.,z)*.55;c=mix(c,mix(vec3(.13,.15,.27),vec3(.05,.06,.16),nt),max(e*.82,ce*.62));c*=1.+(ns(u*1.3)-.5)*.05+(fb(u*.5)-.5)*.05;o=vec4(c,1);}`);
 const nightAt=(z)=>PX2[(6*TW+clamp(Math.round(z/ZE*TW),0,TW-1))*4+1]/255,skyAt=(z,r)=>{const i=(r*TW+clamp(Math.round(z/ZE*TW),0,TW-1))*4;return[PX2[i]/255,PX2[i+1]/255,PX2[i+2]/255]};let nt=0,place='';return{Zo,Dz,free_:()=>{gl.getExtension('WEBGL_lose_context')?.loseContext()},night:()=>nt,place:()=>place,reset(){ey=null},draw(dt=.016){const m=clamp(mood(day+6)*.9+.72),e=eyeAt(day,side);if(ey==null)ey=e[1];ey=mix(ey,e[1],1-Math.exp(-dt*3.2));roll=mix(roll,clamp(sideV*.03,-.07,.07),1-Math.exp(-dt*5));E=[e[0],ey,e[2]];const tz=E[2]+15,tx=way.slow(tz);M=aim(E,[mix(E[0],tx,.55),ey-3.05,tz],roll,W/H);
  const zc=E[2]+15,sk=skyAt(zc,2),hz=skyAt(zc,7);nt=nightAt(zc);const pz=Zo(day)+2,tz0=TZ.find(t=>pz>t.za-1&&pz<t.zb-1);place=tz0?tz0.q:'';const gr=(c,k)=>{const l=(c[0]+c[1]+c[2])/3;return c.map((v,i)=>mix(v,mix(l,[.80,.82,.88][i],.5)*mix(1,.6,nt),k))},ex={md:m,hor:gr(hz,(1-m)*.5*(1-nt)),top:gr(sk,(1-m)*.5*(1-nt))};
  target();gl.bindFramebuffer(gl.FRAMEBUFFER,fb0.f);gl.viewport(0,0,gc.width,gc.height);gl.colorMask(true,true,true,true);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  const j0=clamp(Math.floor((E[2]-1-Z0)/CE),0,NZ-2),j1=clamp(Math.ceil((E[2]+90-Z0)/CE),j0+1,NZ-1);
  use(land,ex);gl.bindVertexArray(vLand);gl.drawElements(gl.TRIANGLES,(j1-j0)*(NX-1)*6,gl.UNSIGNED_INT,j0*(NX-1)*24);
  use(model,ex);gl.bindVertexArray(vM);{const a=lowIdx(MZ,E[2]-2),b=lowIdx(MZ,E[2]+84);if(b>a){const s0=MV[a].i,e0=b<MV.length?MV[b].i:mt;gl.drawArrays(gl.TRIANGLES,s0,e0-s0)}}use(tree,ex);for(const t of vT){const a=lowIdx(t.z,E[2]),b=lowIdx(t.z,E[2]+58);if(b<=a)continue;gl.bindVertexArray(t.v);gl.bindBuffer(gl.ARRAY_BUFFER,t.ib);gl.vertexAttribPointer(2,4,gl.FLOAT,false,24,a*24);gl.vertexAttribPointer(3,2,gl.FLOAT,false,24,a*24+16);gl.drawArraysInstanced(gl.TRIANGLES,0,t.n,b-a)}
  use(sky,ex);gl.bindVertexArray(vW);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.colorMask(true,true,true,false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);use(water,ex);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  use(rib,ex);gl.bindVertexArray(vRb);{let o=0;for(const b of ribs){gl.drawArrays(gl.TRIANGLE_STRIP,o,b.length/6);o+=b.length/6}}
  use(signP,ex);gl.bindVertexArray(vS);gl.drawArrays(gl.TRIANGLES,0,SG.length/5);gl.depthMask(false);use(rain,ex);gl.bindVertexArray(vR);gl.drawArrays(gl.LINES,0,rn.length*2);use(bill,ex);gl.bindVertexArray(vB);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,bl.length);use(airP,ex);gl.bindVertexArray(vP);gl.drawArrays(gl.POINTS,0,pt.length/7);{const z=E[2]+13.5,k=sm((z-zP)/(zM-zP))*.28+.72*sm((z-zM+1.5)/3);if(z>zP&&k>0){use(starP,ex);gl.uniform4f(starP.u.at,way.x(z)*.6+way.slow(z)*.4,yR(Math.min(z,ZN+3))+1.75+Math.sin(T*.8)*.1,z,1.25*k);gl.bindVertexArray(vStar);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}}gl.depthMask(true);
  gl.colorMask(true,true,true,true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb0.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb1.f);gl.blitFramebuffer(0,0,fw,fh,0,0,fw,fh,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tC);gl.generateMipmap(gl.TEXTURE_2D);{const q=INKP;gl.useProgram(q.p);const u=q.u;gl.uniform1i(u.I,5);gl.uniform2f(u.rs,fw,fh);gl.uniform1f(u.dp,fw/W);u.nt&&gl.uniform1f(u.nt,nt);u.T&&gl.uniform1f(u.T,T);gl.bindVertexArray(vP2);gl.drawArrays(gl.TRIANGLES,0,3)}
  const l=[];for(const a of anchors){const dz=a.p[2]-E[2];if(dz<4.6||dz>40)continue;const q=pj(a.p);if(q[0]<-10||q[0]>W+10)continue;if(hid(a.p))continue;const it=a.o.type!=='ch';l.push({o:a.o,x:q[0],y:q[1]-mix(30,16,clamp((dz-6)/40)),stem:q[1],z:mix(1,.84,clamp((dz-9)/30)),a:sm((dz-4.6)/2)*sm((40-dz)/10),p:a.pr+a.o.w*2.2+(it?.8:.4)-Math.abs(dz-12)*.2-Math.abs(q[0]-W/2)/W*2})}label(l,5,dt)}}
};
  const fly = await build(); if (!fly) return null;

  /* ---- the time rail ---- */
  const rail = () => {
    const e = R.querySelector('canvas'), len = R.clientHeight, h = 44, q = e.getContext('2d'); if (!len) return;
    e.width = h * DP; e.height = len * DP; e.style.width = h + 'px'; e.style.height = len + 'px'; q.setTransform(DP, 0, 0, DP, 0, 0); q.translate(0, len); q.rotate(-Math.PI / 2);
    const x = (d) => 22 + d / END * (len - 44), step = Math.max(1, Math.round(END / 250)), tot = (d) => HT.reduce((s, a) => s + at(a, d), 0); let mx = 1; for (let d = 0; d < NOW; d += step) mx = Math.max(mx, tot(d));
    for (let d = 0; d < NOW; d += step) { const m = mood(d), hh = 2 + tot(d) / mx * 18; q.fillStyle = css(m < 0 ? mixc([176, 180, 194], STORM, clamp(-m * 2.2)) : mixc([196, 196, 186], [214, 150, 58], clamp(m * 2.2)), .85); q.fillRect(x(d), h - 8 - hh, Math.max(1.2, (len - 44) / END * step - .5), hh); }
    q.setTransform(DP, 0, 0, DP, 0, 0); q.font = '500 11px Inter,system-ui,sans-serif'; q.fillStyle = '#59617A'; q.textAlign = 'left'; let last = 1e9;
    for (let y = Y0; y <= +today.slice(0, 4); y++) { const yy = len - x(Math.max(0, D8(`${y}-01-01`))) + 4; if (last - yy > 16) { q.fillText(String(y), 6, yy); last = yy; } }
  };
  const knob = R.querySelector('i');

  /* ---- drawing, only as often as it is worth: full speed while moving, slower when idle, then still ---- */
  let raf = 0, last = 0, on = false, slow = 0, input = performance.now(), cb = null, shown = '';
  const size = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; W = w; H = h; DP = Math.min(2.5, devicePixelRatio || 1); tc.width = W * DP; tc.height = H * DP; const q = Math.min(Q, DP); gc.width = Math.round(W * q); gc.height = Math.round(H * q); g.setTransform(DP, 0, 0, DP, 0, 0); rail(); wake(); };
  const paint = (dt) => {
    g.clearRect(0, 0, W, H); fly.draw(dt);
    const len = R.clientHeight; knob.style.top = `${len - (22 + day / END * (len - 44)) - 1.5}px`;
    const d = dateOf(day), t = d.toLocaleDateString('en', { month: 'long', year: 'numeric' }), p = fly.place() || (day > NOW + 1 ? 'ahead' : ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][d.getMonth()]), n = fly.night() > .5, k = t + p + n;
    if (k !== shown) { shown = k; WH.firstElementChild.textContent = t; WH.lastElementChild.textContent = p; WH.style.color = n ? '#FFFDF8' : '#2B3247'; WH.style.textShadow = n ? '0 0 12px rgba(20,24,60,.7)' : '0 0 14px rgba(255,255,255,.9),0 0 4px rgba(255,255,255,.8)'; R.setAttribute('aria-valuenow', String(Math.round(day))); R.setAttribute('aria-valuetext', t); }
  };
  const frame = (ms) => {
    raf = 0; if (!on) return;
    const idle = performance.now() - input, moving = Math.abs(goal - day) > .003 || Math.abs(vel) > .02 || ptr.size > 0;
    if (!moving && idle > 40000) { last = 0; return; }                       // still picture until the next touch
    raf = requestAnimationFrame(frame);
    if (!moving && idle > 1500 && last && ms - last < 30) return;            // 30 a second for the water and the snow
    const gap = last ? ms - last : 16, dt = Math.min(.05, gap / 1000); last = ms; if (!still) T += dt;
    if (moving) { slow = mix(slow, gap > 24 ? 1 : 0, .04); if (slow > .6 && Q > 1.25) { Q -= .25; slow = 0; size(); } }   // a tired phone gets a softer picture, not a slower one
    if (!ptr.size && vel) { goal = clamp(fly.Dz(fly.Zo(goal) + vel * dt), 0, NOW + 20); vel *= Math.exp(-dt * 2.6); if (Math.abs(vel) < .02) vel = 0; }
    const a = fly.Zo(day), b = fly.Zo(goal); day = still || Math.abs(b - a) < .002 ? goal : fly.Dz(mix(a, b, 1 - Math.exp(-dt * 11)));
    paint(dt);
  };
  const wake = () => { input = performance.now(); if (on && !raf) raf = requestAnimationFrame(frame); };

  /* ---- one direction: drag down to pull the land closer ---- */
  const ptr = new Map(); let moved = 0;
  tc.addEventListener('pointerdown', e => { tc.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = ptr.size > 1 ? 99 : 0; vel = 0; wake(); });
  tc.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = (e.clientY - p[1]) / ptr.size; ptr.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.hypot(dx, dy); input = performance.now(); if (moved > 5) { goal = clamp(fly.Dz(fly.Zo(goal) + dy * .062), 0, NOW + 20); vel = mix(vel, dy * .062 * 60, .5); } });
  const up = e => {
    if (!ptr.delete(e.pointerId)) return; wake();
    if (e.type !== 'pointerup' || moved >= 7) return;
    vel = 0; const r = tc.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let b = null, bd = 22;
    for (const h of hits) { const d = Math.max(h.r[0] - x, x - h.r[2], h.r[1] - y, y - h.r[3], 0); if (d < bd) { bd = d; b = h.o; } }
    if (!b) return; if (rows.some(q => q.id === b.id)) cb?.onRow(b.id); else if (b.day && b.day <= today) cb?.onDay(b.day);
  };
  tc.addEventListener('pointerup', up); tc.addEventListener('pointercancel', up);
  tc.addEventListener('wheel', e => { e.preventDefault(); goal = clamp(fly.Dz(fly.Zo(goal) - e.deltaY * .03), 0, NOW + 20); wake(); }, { passive: false });
  let held = false; const jump = e => { const r = R.getBoundingClientRect(); goal = clamp((r.bottom - e.clientY - 22) / (r.height - 44) * END, 0, NOW + 20); vel = 0; wake(); };
  R.addEventListener('pointerdown', e => { R.setPointerCapture(e.pointerId); held = true; jump(e); }); R.addEventListener('pointermove', e => held && jump(e)); for (const x of ['pointerup', 'pointercancel']) R.addEventListener(x, () => { held = false; });
  R.addEventListener('keydown', e => { const s = { ArrowUp: 7, ArrowRight: 7, ArrowDown: -7, ArrowLeft: -7 }[e.key]; if (s) { e.preventDefault(); goal = clamp(goal + s, 0, NOW + 20); wake(); } });
  gc.addEventListener('webglcontextlost', e => { e.preventDefault(); if (on) cb?.onLost(); });
  const ro = new ResizeObserver(size), vis = () => { if (!document.hidden) { last = 0; wake(); } };
  void document.fonts?.ready.then(() => { tags.clear(); });
  return {
    el,
    start: (c) => { cb = c; on = true; last = 0; ro.observe(el); document.addEventListener('visibilitychange', vis); size(); },
    stop: () => { on = false; if (raf) cancelAnimationFrame(raf); raf = 0; vel = 0; ptr.clear(); ro.disconnect(); document.removeEventListener('visibilitychange', vis); },
    goTo: (s) => { goal = clamp(D8(s), 0, NOW + 20); vel = 0; wake(); },
    at: () => dayStr(day),
    dispose: () => { on = false; if (raf) cancelAnimationFrame(raf); ro.disconnect(); cb = null; fly.free_(); gc.width = gc.height = tc.width = tc.height = 1; },
  };
};
