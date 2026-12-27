const $=i=>document.getElementById(i);
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(x,a=0,b=1)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const V={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
 dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 norm:a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},mix:(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t))};
const TH=.8,CELL=7;

/* ---------- malla ---------- */
function triangulate(THREE,g){const polys=[];g.parts.forEach((o,part)=>{
  const pts=o.map(([x,y])=>new THREE.Vector2(x,y));if(THREE.ShapeUtils.isClockWise(pts))pts.reverse();
  const vs=pts.map(p=>({u:p.x,v:p.y,p:[p.x,p.y,0],part}));
  THREE.ShapeUtils.triangulateShape(pts,[]).forEach(t=>polys.push(t.map(i=>vs[i])))});return polys}
function split(polys,n,k){const cut=new Map(),out=[];let id=split.id||0;
 const vid=v=>v.id??(v.id=++id),D=v=>v.p[0]*n[0]+v.p[1]*n[1]-k;
 for(const poly of polys){const d=poly.map(D);if(!(d.some(x=>x>.02)&&d.some(x=>x<-.02))){out.push(poly);continue}
  const a=[],b=[];poly.forEach((v,i)=>{const j=(i+1)%poly.length,w=poly[j];if(d[i]>=-.02)a.push(v);if(d[i]<=.02)b.push(v);
   if((d[i]>.02&&d[j]<-.02)||(d[i]<-.02&&d[j]>.02)){const A=vid(v),B=vid(w),key=A<B?A+'_'+B:B+'_'+A;let q=cut.get(key);
    if(!q){const t=d[i]/(d[i]-d[j]);q={u:lerp(v.u,w.u,t),v:lerp(v.v,w.v,t),p:V.mix(v.p,w.p,t),part:v.part};cut.set(key,q)}a.push(q);b.push(q)}});
  if(a.length>2)out.push(a);if(b.length>2)out.push(b)}
 split.id=id;return out}
const uniq=polys=>[...new Set(polys.flat())];

/* ---------- un pliegue: la tela se despega y rueda sobre la línea ---------- */
const DIR={R:[1,0],L:[-1,0],N:[0,-1],F:[0,1]};
function resolve(op,pos){if(op.d=='M')return{...op};
 if(op.d=='V'){const x=pos.map(p=>p[0]),y=pos.map(p=>p[1]),a=Math.min(...x)-.3,b=Math.max(...x);return{...op,n:[1,0],kk:a,D:b-a,cx:(a+b)/2,w:(b-a)/2,cy:(Math.min(...y)+Math.max(...y))/2,h:Math.max(...pos.map(p=>p[2]))/2+.1}}
 const n=DIR[op.d];let hi=-1e9,lo=1e9,top=-1e9;
 for(const p of pos){const d=p[0]*n[0]+p[1]*n[1];hi=Math.max(hi,d);lo=Math.min(lo,d);top=Math.max(top,p[2])}
 const k=op.k!==undefined?op.k*(n[0]+n[1]):hi-op.f*(hi-lo);return{...op,n,kk:k,D:hi-k,h:top+TH/2}}
function roll(o,e){const D=o.D,a=lerp(D,-.4,e),w=.8+1.15*D*Math.pow(Math.sin(Math.PI*clamp(e)),.8);
 return s=>{if(s<=a)return[s,0,0];const q=w/Math.PI;if(s<a+w){const f=(s-a)/q;return[a+q*Math.sin(f),q*(1-Math.cos(f)),f]}return[a-(s-a-w),2*q,Math.PI]}}
function runOp(o,start,verts,e){
 if(o.d=='M'){const top=TH;return start.map((p,i)=>verts[i].part==o.part?[p[0]+o.dx*e,p[1],p[2]+top*e+Math.sin(Math.PI*e)*(26-12*Math.cos(Math.PI*p[1]/124))]:p)}
 const f=roll(o,e),{n,kk,h,D}=o,q=o.d=='V'?1:lerp(1,Math.min(1,9/(2*h)),sm(e,.7,1)),aire=Math.sin(Math.PI*clamp(e));return start.map(p=>{const s=p[0]*n[0]+p[1]*n[1]-kk;if(s<-.05)return[p[0],p[1],p[2]*q];
  const l=Math.max(0,s-D),g=f(clamp(s,0,D)),phi=g[2],r=p[2]-h;let x=g[0],z=g[1];
  if(o.hold){const T=p[1]*n[0]-p[0]*n[1],[a,b]=o.hold,k=b-a<1?.4*Math.min(1,Math.abs(T-a)/45):T<a?.35*Math.min(1,(a-T)/25):T>b?.35*Math.min(1,(T-b)/25):.34*Math.sin(Math.PI*(T-a)/(b-a));z*=1-k*Math.min(1,s/D)*aire}
  let Z=h+z+r*Math.cos(phi),X=x-r*Math.sin(phi);
  if(l>0){const piso=lerp(p[2],2*h-p[2],sm(e,.4,.9)),alto=Math.max(0,Z-piso),c=Math.max(0,l-alto);X+=c*lerp(1,-1,sm(e,.45,.95));Z-=l-c}
  return[p[0]+n[0]*(X-s),p[1]+n[1]*(X-s),Z*q]})}

/* ---------- método de pellizco (manga corta) ---------- */
const YL=-22,HANG=94,PANEL=44;
// recién descruzada: floja entre las manos, con pliegues, borde disparejo y la manga enganchada
function arruga([x,y,z],k,q,ab,far){if(k<=0)return[x,y,z];const c=clamp(q/26),u=x/35,sube=.2+.13*Math.sin(x/13+.8)+(ab?0:.1);
 const X=x*(1-.17*k)+k*(ab?-3:5)*q/90,Z=z+k*(q*sube+(far?20*sm(q,56,84):0)-9*(1-u*u)),d=HANG-Z; // el pliegue depende del lugar, así todas las capas ondulan juntas
 return[X,y+k*c*(5*Math.sin(X/5.2+d/17)+3*Math.sin(X/9-d/8))+k*(far?6*sm(q,56,84):0),Z]}
function pellizco(verts,stage,e){return verts.map(({u:x,v:y})=>{const b=y-YL,q=Math.abs(b),far=b>=0,ab=x<0;
  if(stage<=1){let z=0;if(stage==1)for(const c of[-66,0])z+=9*sm(e,.2,1)*Math.exp(-((x-c)**2/160+b*b/40));return[x,y,z]}
  const flat=e=>{const r=roll({D:70},e);const[X,z]=r(Math.max(0,-x)),px=ab?-X:x,Z=ab?z:0;
    const alto=30*sm(e,.35,.75)*sm(px,-1,3)*(1-sm(px,24,50))*(1-sm(b,14,38)),bol=ab?Math.max(0,alto-Z):0,pin=9*(1-e)*Math.exp(-((x+66)**2/160+b*b/40))+7*Math.exp(-(x*x/160+b*b/40));
    return[px-(ab?5*bol/30*(1-sm(px,0,14)):0),y-(ab&&b<0?9*bol/30*sm(-b,2,13):0),Z+(ab?TH*sm(e,.7,1):0)+bol+(ab&&px>0?0:pin)]};
  if(stage==2)return flat(e);
  const lay=(ab?1:-1)*(far?1.5:.5)*TH; // capas: de cerca a lejos = pecho trasero, tiras, frente
  const lx=Math.abs(x);
  if(stage==3){const up=sm(e,0,.45),H=HANG*up,t=sm(e,.3,1),lag=clamp(q/HANG)*.16,ang=-Math.PI*sm(clamp((t-lag)/(1-.16)));
    const k=5*(1-up)+.6,s=(q-H)/k,hor=s>30?q-H:k*Math.log(1+Math.exp(s)),drop=q-hor;
    const lo=(ab?-1:1)*(far?1.5:.5)*TH,P=[lx,YL+(far?1:-1)*hor+lo*up,Math.max(0,H-drop)+(ab?TH:0)*(1-up)];
    const f=flat(1),w=sm(e,.04,.32);const M=V.mix(f,P,w);if(ab)M[1]-=22*w*(1-sm(e,.34,.5))*(1-sm(lx,14,42))*(1-sm(q,16,60));
    const cx=35,dx=M[0]-cx,dy=M[1]-YL,c=Math.cos(ang),sn=Math.sin(ang),sag=Math.sin(Math.PI*t)*3*Math.sin(lx/70*Math.PI)*(1-q/120);
    return arruga([cx+dx*c-dy*sn-35*t,YL+dx*sn+dy*c,M[2]-sag+sm(e,.34,.48)*(1-sm(e,.62,.8))*lerp(-14,20,lx/70)],sm(e,.52,.86),q,ab,far)}
  const X=35-lx; // tras el giro: A/C a la izquierda, B a la derecha
  if(stage==4){const d=q/HANG,w=Math.sin(Math.PI*e),osc=Math.sin(e*Math.PI*4-d*2.4);return arruga([X,YL+lay+w*13*d*d*osc,HANG-q+w*13*Math.sin(e*Math.PI*4)],1-sm(e,.2,.72),q,ab,far)}
  // bajar: primero toca la mesa la parte suelta, después se acuesta el panel encima
  const a=sm(e,0,.42),psi=sm(e,.4,1),yc=YL+44*sm(e,0,.42),H=lerp(HANG,PANEL,a),u=H-q,th=Math.PI/2*(1+psi);
  const m=sm(u,-3,3),base=[u>0?u*Math.cos(th):-Math.abs(u),u>0?u*Math.sin(th):0],N=lerp(-Math.PI/2,th-Math.PI/2,m),lift=2*TH+4.5*TH*m*psi;
  const bow=u>0?Math.sin(Math.PI*clamp(u/44))*5*Math.sin(Math.PI*psi):0;
  return[X,yc+base[0]+lay*Math.cos(N),lift+base[1]+lay*Math.sin(N)+bow]})}

/* ---------- compilar prenda ---------- */
function compile(THREE,g){if(g.C)return g.C;let polys=triangulate(THREE,g);
 for(const n of[[1,0],[0,1]])for(let k=-98;k<=98;k+=CELL)polys=split(polys,n,k+.001);
 if(g.special)for(const[n,k]of[[[1,0],-1.5],[[1,0],1.5],[[1,0],0],[[0,1],YL-1.2],[[0,1],YL+1.2],[[0,1],YL],[[0,1],20],[[0,1],24],[[0,1],22]])polys=split(polys,n,k);
 else{for(const s of g.steps)for(const op of s.ops||[]){let vs=uniq(polys);const o=resolve(op,vs.map(v=>v.p));
   if(o.n){for(const e of[-1.3,1.3,0])polys=split(polys,o.n,o.kk+e);vs=uniq(polys)}const r=runOp(o,vs.map(v=>v.p),vs,1);vs.forEach((v,i)=>v.p=r[i])}}
 const verts=uniq(polys),ix=new Map(verts.map((v,i)=>[v,i])),tri=[];
 polys.forEach(p=>{for(let i=1;i<p.length-1;i++)tri.push(ix.get(p[0]),ix.get(p[i]),ix.get(p[i+1]))});
 const segs=[];let pos=verts.map(v=>[v.u,v.v,0]);
 g.steps.forEach((s,step)=>{if(s.store){segs.push({step,store:1,start:pos,sp:g.special?-1:undefined});return}if(g.special){segs.push({step,sp:step});return}
  if(!s.ops){segs.push({step,start:pos,per:s.per});return}
  s.ops.forEach(op=>{const o=resolve(op,pos),seg={step,o,start:pos};grips(seg,o,pos,verts);segs.push(seg);pos=runOp(o,pos,verts,1)})});
 return g.C={verts,tri,segs,g}}
const near=(pos,x,y,ok=()=>1,hi=0)=>{let b=0,bd=1e9;pos.forEach((p,i)=>{const d=Math.hypot(p[0]-x,p[1]-y)-hi*p[2];if(d<bd&&ok(p,i)){bd=d;b=i}});return b};
const uvNear=(vs,[x,y])=>near(vs.map(v=>[v.u,v.v,0]),x,y);
/* dónde va cada mano: extremos del borde que se mueve; si es angosto, una lleva y la otra sujeta el doblez */
const toma=(o,a,b=a)=>{const t=[a,b].map(p=>p[1]*o.n[0]-p[0]*o.n[1]);o.hold=[Math.min(...t),Math.max(...t)]};
function grips(seg,o,pos,verts){
 if(o.d=='V'){seg.R={i:near(pos,o.cx+o.w,o.cy-8,(p)=>p[0]>o.cx+o.w-3),pose:'agarre',yaw:-55};seg.L={at:[o.cx-o.w*.4,o.cy-8],z:2*o.h,pose:'plana',fuera:1};return}
 if(o.d=='M'){const pt=i=>verts[i].part==o.part;let ys=pos.filter((p,i)=>pt(i)).map(p=>p[1]),x=pos.filter((p,i)=>pt(i)).reduce((a,p,_,A)=>a+p[0]/A.length,0);
  seg.R={i:near(pos,x+4,Math.min(...ys)+16,(p,i)=>pt(i)),pose:'pinza'};seg.L={i:near(pos,x-2,Math.max(...ys)-6,(p,i)=>pt(i)),pose:'pinza'};return}
 const[nx,ny]=o.n,c=[-ny,nx],S=p=>p[0]*nx+p[1]*ny-o.kk,T=p=>p[0]*c[0]+p[1]*c[1];
 const edge=pos.map((p,i)=>i).filter(i=>S(pos[i])>o.D-Math.max(5,o.D*.16));let a=edge[0],b=edge[0];
 for(const i of edge){const t=T(pos[i])+S(pos[i])*.15;if(t<T(pos[a])-S(pos[a])*.15)a=i;if(t>T(pos[b])+S(pos[b])*.15)b=i}
 if(o.h2){const far=uvNear(verts,o.h2[0]),cer=uvNear(verts,o.h2[1]),left=nx<0;seg.codo=left?'L':'R';seg[left?'L':'R']={i:far,pose:o.pose||'pinza'};seg[left?'R':'L']={i:cer,pose:o.pose||'agarre',yaw:left?-12:12};o.D=Math.max(S(pos[far]),S(pos[cer]))+1;toma(o,pos[far],pos[cer]);return}
 const span=T(pos[b])-T(pos[a]),st=pos.filter(p=>S(p)<0),ctr=[0,1].map(j=>(Math.min(...st.map(p=>p[j]))+Math.max(...st.map(p=>p[j])))/2);
 const side=ny==0,hold=by=>{const s=by=='L'?-1:1;const al=side?[o.kk*nx-nx*(o.D*.55+14),ctr[1]-4]:[ctr[0]+s*8,o.kk*ny-ny*10];const libre=Math.max(...st.map(p=>-S(p)))-o.D;return{at:al,fuera:side?libre<45:o.D>0&&span<36,slide:!side&&ny<0,z:o.h-TH/2,pose:'plana'}};
 if(o.by){const me=o.by=='l'?'L':'R',ot=me=='L'?'R':'L',mid=edge.reduce((s,i)=>V.add(s,V.mul(pos[i],1/edge.length)),[0,0,0]);
  const cuff=near(pos,mid[0]+nx*4,mid[1]-4,(p,i)=>S(p)>0);seg[me]={i:cuff,pose:'agarre',yaw:me=='L'?35:-35};seg[ot]={at:[me=='L'?30:-30,ctr[1]-8],z:o.h-TH/2,pose:'plana'};return}
 if(side){const far=pos[a][1]>pos[b][1]?a:b,cer=far==a?b:a,left=nx<0,fh=left?'L':'R',ch=left?'R':'L';
  if(span>42){seg.codo=fh;seg[fh]={i:far,pose:o.pose||'pinza'};seg[ch]={i:cer,pose:o.pose||'agarre',yaw:left?-12:12}}
  else{const me=left?'L':'R',i=near(pos,pos[a][0],(pos[a][1]+pos[b][1])/2,(p,i)=>S(p)>o.D*.7);seg[me]={i,pose:'agarre',yaw:left?58:-58};seg[me=='L'?'R':'L']=hold(me=='L'?'R':'L');toma(o,pos[i])}
  if(span>42)toma(o,pos[a],pos[b]);return}
 const izq=pos[a][0]<pos[b][0]?a:b,der=izq==a?b:a,cerca=ny<0;
 if(span>(cerca?46:28)){seg.L={i:izq,pose:o.pose||(cerca?'agarre':'pinza'),yaw:cerca?52:14};seg.R={i:der,pose:o.pose||(cerca?'agarre':'pinza'),yaw:cerca?-52:-14}}
 else{seg.R={i:cerca?der:near(pos,(pos[a][0]+pos[b][0])/2,pos[a][1]),pose:cerca?'agarre':'pinza',yaw:cerca?-50:-10};seg.L=hold('L');if(!cerca)seg.L.at=[ctr[0]-6,ctr[1]-8];toma(o,pos[seg.R.i])}
 if(span>(cerca?46:28))toma(o,pos[a],pos[b])}

/* ---------- manos: [flexión de 3 falanges]x4, apertura, pulgar(x,y,z), contacto(x,y,z), inclinación ---------- */
const POSE={ // x+: meñique · y+: dorso · z: hacia los dedos
 pinza:{f:[[34,74,96],[52,112,150],[58,122,162],[62,128,168]],s:0,t:[-6,-14.2,23.5],c:[-6.2,-15.2,24.8],p:30},
 agarre:{f:[[14,30,40],[14,30,42],[16,33,46],[19,38,54]],s:.35,t:[-3,-10.5,27],c:[-1.5,-8.6,30],p:14},
 plana:{f:[[5,12,15],[4,10,13],[5,12,15],[8,16,20]],s:1,t:[-17,-3,16],c:[0,-4,24],p:12},
 bolsillo:{f:[[2,6,9],[2,6,9],[2,6,9],[3,8,11]],s:.05,t:[-9,-3,21],c:[0,-3,34],p:10},
 suelta:{f:[[18,38,52],[22,46,62],[26,50,66],[28,54,70]],s:.6,t:[-11,-8,19],c:[0,-8,24],p:18}};
const flatPose=p=>[...p.f.flat(),p.s,...p.t,...p.c,p.p];for(const k in POSE)POSE[k]=flatPose(POSE[k]);
const BASE=[[-6.4,0,17],[-2.1,.6,18],[2.2,.3,17.2],[6.2,-.5,15]],LEN=[[9,6.4,5],[10,7,5.200],[9.2,6.600,5],[7,5,4.300]],RAD=[2.35,2.4,2.3,2];
const SPR=[-13,-3,6,17];
/* devuelve segmentos [a,b,radio,tipo] en el mundo */
function handSegs(h,izq){const p=h.pose,rad=Math.PI/180,seg=[],F=h.F;let U=V.sub(h.U,V.mul(F,V.dot(h.U,F)));U=V.norm(U);
 const X=V.cross(F,U),sx=izq?-1:1,c=[p[16],p[17],p[18]],K=h.k||1;
 const W=([x,y,z])=>[0,1,2].map(i=>h.P[i]+K*((x*sx-c[0]*sx)*X[i]+(y-c[1])*U[i]+(z-c[2])*F[i]));
 for(let i=0;i<4;i++){let q=BASE[i],y=SPR[i]*p[12]*rad;seg.push([W([q[0]*.62,0,2]),W(q),i==3?3.300:3.800,0]);
  for(let j=0;j<3;j++){const a=p[i*3+j]*rad,L=LEN[i][j],d=[Math.sin(y)*Math.cos(a),-Math.sin(a),Math.cos(a)*Math.cos(y)],r=V.add(q,V.mul(d,L));seg.push([W(q),W(r),RAD[i]*(1-j*.07),0]);
   if(j==2){const nrm=[0,Math.cos(a),Math.sin(a)],o=V.mul(nrm,1.35);seg.push([W(V.add(V.add(q,V.mul(d,L*.55)),o)),W(V.add(V.add(q,V.mul(d,L*1.02)),o)),RAD[i]*.62,2])}q=r}}
 const b=[-4.5,-1.500,4],t=[p[13],p[14],p[15]],mid=V.mix(b,t,.42),out=[-4.200,-.5,-1],m1=V.add(mid,out),m2=V.add(V.mix(b,t,.74),V.mul(out,.62));
 seg.push([W(b),W(m1),3.300,0],[W(m1),W(m2),2.700,0],[W(m2),W(t),2.500,0]);
 const td=V.sub(t,m2),tn=V.norm([-.75,.65,0]);seg.push([W(V.add(V.add(m2,V.mul(td,.55)),V.mul(tn,1.4))),W(V.add(V.add(m2,td),V.mul(tn,1.4))),1.700,2]);
 const w0=W([0,0,0]),dir=V.norm(V.sub([h.S[0],h.S[1],Math.max(9,w0[2]+(h.S[2]??25),h.S[2]===undefined?40:0)],w0));
 seg.push([w0,V.add(w0,V.mul(dir,13*K)),4.700,0],[V.add(w0,V.mul(dir,13*K)),V.add(w0,V.mul(dir,280)),6.600,izq?3:4]);
 h.tag=V.add(w0,V.mul(dir,27*K));return seg}
// al cruzar, el brazo izquierdo va por arriba y el derecho pegado a la mesa
const o_dz=(g,izq,e)=>g.mete&&!izq?-5:g.sp==2?lerp(28,izq?62:-6,sm(e,.1,.6)):g.sp==3?(izq?lerp(62,25,sm(e,.6,.9)):e<.6?lerp(-6,-52,sm(e,.1,.4)):lerp(-52,25,sm(e,.68,.95))):25;
/* postura objetivo de una mano en un tramo */
function target(seg,which,e,pos,C){const izq=which=='L',s=izq?-1:1,S=[s*(62+(seg.codo==which?46:0)+(seg.sp==3&&!izq?70*sm(e,.3,.46)*(1-sm(e,.72,.95)):0)),-215,o_dz(seg,izq,e)];
 const mk=(P,pose,o={})=>{let yaw=o.yaw!==undefined?o.yaw*Math.PI/180:Math.atan2(P[0]-S[0],P[1]-S[1]);const A=POSE[pose],pi=(o.pitch??A[19])*Math.PI/180;
  return{P,F:[Math.sin(yaw)*Math.cos(pi),Math.cos(yaw)*Math.cos(pi),-Math.sin(pi)],U:o.U||[0,0,1],pose:A.slice(),S,k:C.g.hk||1}};
 if(seg.sp!==undefined){const b=C.pin||(C.pin={A:near(C.verts.map(v=>[v.u,v.v,0]),-66,YL),B:near(C.verts.map(v=>[v.u,v.v,0]),0,YL)});
  if(seg.sp==0)return mk([s*lerp(24,42,e),lerp(-4,6,e),0],'plana');
  const P=pos[izq?b.A:b.B].slice();
  if(seg.sp==1)return mk(V.add(P,[0,0,1]),'pinza');
  const den=izq?0:seg.sp==2?sm(e,.1,.45):seg.sp==3?1-sm(e,.2,.5):0; // cuánto está metida la derecha en el pliegue
  P[0]+=7*den;P[1]+=6*den;P[2]-=3*den;
  if(seg.sp==2)return mk(P,'pinza',izq?{yaw:lerp(-3,38,e)}:{yaw:lerp(-16,8,sm(e,.1,.45)),pitch:lerp(30,10,sm(e,.1,.5))});
  if(seg.sp==3){const t=sm(e,.3,1);return mk(V.add(P,[0,0,-2]),'pinza',izq?{yaw:lerp(38,22,t),pitch:lerp(30,16,sm(e,0,.4))}:{yaw:lerp(8,-22,sm(e,.2,.6)),pitch:lerp(10,16,t)})}
  if(seg.sp==4)return mk(V.add(P,[0,0,-2]),'pinza',{yaw:-s*22,pitch:16});
  return mk(V.add(P,[0,0,lerp(-2,1,e)]),'pinza',{yaw:-s*22,pitch:lerp(16,34,e)})}
 const h=seg[which];if(seg.per){const q=C.g.percha,k=perchaEn(C,e);seg.mete=!q.arriba;
  if(q.arriba)return mk([s*(q.pinza?q.x+3:q.x-1),(q.pinza?q.y+3:q.b)+k.y,k.z+2],'pinza',{yaw:-s*10});
  return izq?mk([-20,C.lo+3,2],'agarre',{yaw:14,U:[0,0,-1]}):mk([5,k.mano,3],'pinza',{pitch:8})}
 if(!seg.o){const g=C.box;return mk([s*lerp(Math.max(22,g*.3),Math.max(29,g*.62),e),lerp(-8,14,e),0],'plana')}
 if(h.at){if(h.fuera){const k=sm(e,.02,.36);return mk([lerp(h.at[0],s*52,k),lerp(h.at[1],-88,k),lerp(h.z,0,k)+10*Math.sin(Math.PI*k)],'plana')}
  if(!h.slide)return mk([h.at[0],h.at[1],h.z],'plana');
  // suelta el doblez antes de que lo tape la tela y vuelve a aplastarlo por encima
  const out=sm(e,.08,.34),back=sm(e,.78,1),k=out*(1-back);return mk([h.at[0]-16*k,h.at[1]-46*k,lerp(h.z,Math.min(9,2*seg.o.h),back)+9*k],'plana')}
 const P=pos[h.i].slice();
 if(h.pose=='agarre'){const f=seg.o.n?roll(seg.o,e)(seg.o.D)[2]:Math.PI*e,q=clamp(f,.12,Math.PI-.12),n=seg.o.n||[1,0];
  return mk(P,'agarre',{yaw:h.yaw,pitch:lerp(12,14,e),U:[n[0]*Math.sin(q),n[1]*Math.sin(q),-Math.cos(q)]})}
 if(h.pose=='bolsillo')return mk(V.add(P,[0,0,2]),'bolsillo',{yaw:h.yaw});
 return mk(V.add(P,[0,0,.5]),'pinza',{yaw:h.yaw})}
const mixHand=(a,b,t)=>({P:V.add(V.mix(a.P,b.P,t),[0,0,22*Math.sin(Math.PI*t)*clamp(Math.hypot(...V.sub(a.P,b.P))/40)]),F:V.norm(V.add(V.mix(a.F,b.F,t),[0,0,1e-4])),U:V.norm(V.add(V.mix(a.U,b.U,t),[0,.3*Math.sin(Math.PI*t),1e-3])),pose:V.mix(a.pose,b.pose,t),S:V.mix(a.S,b.S,t),k:b.k});
const CASA=w=>[w=='L'?-52:52,-84,16];
function paso(a,b,t,w,porCasa){if(!porCasa)return mixHand(a,b,t);const c={...b,P:CASA(w),F:V.norm([0,.95,-.3]),U:[0,0,1],pose:POSE.suelta};return t<.5?mixHand(a,c,sm(t*2)):mixHand(c,b,sm(t*2-1))}
function distSeg(p1,q1,p2,q2){const d1=V.sub(q1,p1),d2=V.sub(q2,p2),r=V.sub(p1,p2),a=V.dot(d1,d1)||1e-6,e=V.dot(d2,d2)||1e-6,f=V.dot(d2,r),c=V.dot(d1,r),b=V.dot(d1,d2),dn=a*e-b*b;let s=dn>1e-6?clamp((b*f-c*e)/dn):0,t=(b*s+f)/e;if(t<0){t=0;s=clamp(-c/a)}else if(t>1){t=1;s=clamp((b-c)/a)}return Math.hypot(...V.sub(V.add(p1,V.mul(d1,s)),V.add(p2,V.mul(d2,t))))}
/* holgura entre los dos brazos (negativa = se atraviesan) */
function holgura(L,R){const a=handSegs(L,true).filter(s=>s[3]!=2),b=handSegs(R,false).filter(s=>s[3]!=2);let m=1e9;for(const x of a)for(const y of b)m=Math.min(m,distSeg(x[0],x[1],y[0],y[1])-x[2]-y[2]);return m}
/* percha que entra por abajo: la tela se levanta sobre la mano y el brazo */
function perchaEn(C,e){const q=C.g.percha,lo=C.lo??=Math.min(...C.verts.map(v=>v.v));if(q.arriba){const k=1-sm(e,0,.72);return{x:0,y:46*k,z:60*k}}
 return{x:0,y:-(q.y-lo+45)*(1-sm(e,0,.62)),z:0,mano:q.y-22-(q.y-lo+45)*(1-sm(e,0,.62))-(q.y-lo+40)*sm(e,.66,1)}}
function bulto(C,start,e){const y0=perchaEn(C,e).mano;if(y0===undefined)return start;return start.map(([x,y,z])=>{const cx=5+57*Math.max(0,y0-y)/(y0+215);return[x,y,z+25*Math.exp(-((x-cx)**2)/330)*(1-sm(y,y0+10,y0+40))]})}
function clothAt(C,seg,e){if(seg.per)return bulto(C,seg.start,e);return seg.sp!==undefined?pellizco(C.verts,seg.sp,e):seg.o?runOp(seg.o,seg.start,C.verts,e):seg.start}
const REACH=.36;
function frame(C,si,t){const fin=!!C.segs[si+1]?.store,away=fin?sm(t,.83,1):0;if(fin)t=Math.min(1,t/.81);const seg=C.segs[si],prev=C.segs[si-1],cont=seg.sp>1,r=cont||!prev?1:sm(t,0,REACH),e=cont||!prev?sm(t):sm(t,REACH,1);
 const pos=clothAt(C,seg,e),out={pos,H:{}};let antes;
 if(prev&&!cont){const pp=(C.endPos||={})[si]||(C.endPos[si]=clothAt(C,prev,1));antes={L:target(prev,'L',1,pp,C),R:target(prev,'R',1,pp,C)};
  if(seg.casa===undefined){seg.casa=false;const p0=clothAt(C,seg,0),A=target(seg,'L',0,p0,C),B=target(seg,'R',0,p0,C);for(let k=1;k<10;k++)if(holgura(mixHand(antes.L,A,sm(k/10)),mixHand(antes.R,B,sm(k/10)))<2)seg.casa=true}}
 for(const w of['L','R']){let h=target(seg,w,e,pos,C);
  if(r<1)h=paso(antes[w],h,r,w,seg.casa);
  if(away){h.P=V.add(V.mix(h.P,[w=='L'?-58:58,-98,2],away),[0,0,16*Math.sin(Math.PI*away)]);h.pose=V.mix(h.pose,POSE.suelta,sm(away,0,.5))} // al final se retiran para ver el resultado
  out.H[w]=h}
 return out}

/* ---------- escena ---------- */
let S3=null;
async function scene(){if(S3)return S3;const THREE=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js');
 const el=$('stage'),r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setPixelRatio(Math.min(2,devicePixelRatio));r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
 el.append(r.domElement);r.domElement.setAttribute('role','img');r.domElement.setAttribute('aria-label','Animación 3D del doblado con las dos manos');
 const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,1,20,1500);cam.up.set(0,0,1);
 sc.add(new THREE.HemisphereLight(0xffffff,0xb8c8d6,2.1));const sun=new THREE.DirectionalLight(0xffffff,2);sun.position.set(-80,-130,250);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-150,right:150,top:150,bottom:-150,near:50,far:500});sun.shadow.bias=-.0006;sun.shadow.normalBias=.35;sun.shadow.radius=3;sc.add(sun);
 const table=new THREE.Mesh(new THREE.PlaneGeometry(1200,1200),new THREE.ShadowMaterial({opacity:.2,depthWrite:false}));table.position.z=-.5;table.receiveShadow=true;sc.add(table);
 const mats=[THREE.FrontSide,THREE.BackSide].map(side=>new THREE.MeshLambertMaterial({side,shadowSide:THREE.DoubleSide}));
 const cloth=mats.map(m=>{const o=new THREE.Mesh(new THREE.BufferGeometry(),m);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;sc.add(o);return o});
 const MAX=64,cyl=new THREE.CylinderGeometry(1,1,1,14,1,true),sph=new THREE.SphereGeometry(1,14,10);
 const kinds={mano:[new THREE.MeshLambertMaterial({transparent:true}),3],borde:[new THREE.MeshBasicMaterial({color:0x2b1a14,side:THREE.BackSide,transparent:true}),2],rayos:[new THREE.MeshBasicMaterial({color:0x8a4b2f,transparent:true,opacity:.2,depthFunc:THREE.GreaterDepth,depthWrite:false}),1]};
 const inst={};for(const k in kinds){const[m,ro]=kinds[k];inst[k]=[cyl,sph].map((g,j)=>{const o=new THREE.InstancedMesh(g,m,MAX*(j+1));o.frustumCulled=false;o.renderOrder=ro;o.castShadow=k=='mano';o.receiveShadow=k=='mano';sc.add(o);return o})}
 const tag=(t,col,ink)=>{const c=document.createElement('canvas');c.width=192;c.height=96;const x=c.getContext('2d');x.fillStyle=col;x.beginPath();x.roundRect(4,12,184,72,36);x.fill();x.fillStyle=ink;x.font='800 50px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(t,96,50);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true}));s.material.map.colorSpace=THREE.SRGBColorSpace;s.scale.set(22,11,1);s.renderOrder=9;sc.add(s);return s};
 const tags={L:tag('IZQ','#1f6feb','#ffffff'),R:tag('DER','#ffc62e','#12263a')},pts=['A','B','C'].map(t=>{const s=tag(t,'#12263a','#ffffff');s.scale.set(20,10,1);return s});
 const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),a=new THREE.Vector3(),b=new THREE.Vector3(),d=new THREE.Vector3(),sc3=new THREE.Vector3();
 const COL=['#f0b48f','#f0b48f','#ffe3d3','#1f6feb','#ffc62e'].map(c=>new THREE.Color(c));
 function hands(list){for(const k in inst){const g=k=='borde'?.75:0,[C,B]=inst[k];list.forEach(([p,q,r,c],i)=>{a.set(...p);b.set(...q);d.subVectors(b,a);const L=d.length()||.01;Q.setFromUnitVectors(Y,d.divideScalar(L));
    const hide=c==2&&k!='mano'?.01:1,R=(r+g)*hide;M.compose(a.clone().lerp(b,.5),Q,sc3.set(R,L,R));C.setMatrixAt(i,M);[a,b].forEach((v,j)=>{M.compose(v,Q,sc3.set(R,R,R));B.setMatrixAt(i*2+j,M);if(k=='mano')B.setColorAt(i*2+j,COL[c])});if(k=='mano')C.setColorAt(i,COL[c])});
   C.count=list.length;B.count=list.length*2;for(const o of[C,B]){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true}}}
 function load(g){const C=compile(THREE,g);const xs=C.verts.map(v=>v.u),ys=C.verts.map(v=>v.v),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);C.box=x1;
  if(!C.tex)C.tex=[0,1].map(back=>{const c=document.createElement('canvas'),k=6;c.width=(x1-x0)*k;c.height=(y1-y0)*k;const x=c.getContext('2d');x.fillStyle=back^(g.down||0)?shade(g.col,.5):g.col;x.fillRect(0,0,c.width,c.height);x.setTransform(k,0,0,-k,-x0*k,y1*k);
    tela(x,g,back^(g.down||0),0,back);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t});
  if(!C.geo){C.geo=new THREE.BufferGeometry();C.geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(C.verts.length*3),3));
   C.geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(C.verts.flatMap(v=>[(v.u-x0)/(x1-x0),(v.v-y0)/(y1-y0)])),2));C.geo.setIndex(C.tri)}
  cloth.forEach((o,i)=>{o.geometry=C.geo;mats[i].map=C.tex[i];mats[i].needsUpdate=true});
  const bb=p=>{let l=[1e9,1e9],h=[-1e9,-1e9];p.forEach(q=>{for(const j of[0,1]){l[j]=Math.min(l[j],q[j]);h[j]=Math.max(h[j],q[j])}});return[(l[0]+h[0])/2,(l[1]+h[1])/2,h[0]-l[0],h[1]-l[1]]};
  C.view??=C.segs.map((s,i)=>{if(s.store)return guardar(C).view;if(s.sp==3||s.sp==4)return{t:[0,-14,52],el:20,w:156,h:175};
   const p=clothAt(C,s,1),[a,b,w,h]=bb(s.o?p.concat(s.start):p);if(s.per||C.g.colgar&&!s.o&&s.sp===undefined&&C.g.steps[1].per)return{t:[a,b-4,0],el:54,w:Math.max(130,w+40),h:h*.95+78};return{t:[s.sp<=2?0:a,b-12,0],el:s.sp==5?44:54,w:s.sp<=2?186:s.sp==5?158:Math.max(120,w*.94+52),h:Math.max(132,h*.95+56)}});return C}

 // ---- cajón o repisa con varias prendas dobladas ----
 const store=new THREE.Group();sc.add(store);
 const madera=new THREE.MeshLambertMaterial({color:0xc99a62}),fondo=new THREE.MeshLambertMaterial({color:0xe7c999});
 const VAR=['','#f2b632','#3b82c4','#7b61b8','#3f9d73'];
 function tex(g,C,col,back){const c=document.createElement('canvas'),k=4,xs=C.verts.map(v=>v.u),ys=C.verts.map(v=>v.v),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);c.width=(x1-x0)*k;c.height=(y1-y0)*k;const x=c.getContext('2d'),G=col?{...g,col}:g,b=back^(g.down||0);
  x.fillStyle=b&&!g.guarda.atras?shade(G.col,.5):G.col;x.fillRect(0,0,c.width,c.height);x.setTransform(k,0,0,-k,-x0*k,y1*k);tela(x,G,b,g.guarda.atras,back);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
 function guardar(C){const modo=modoDe(C.g);C.stores||={};if(C.stores[modo])return C.stores[modo];if(modo=='colgado')return C.stores[modo]=colgar(C);const g=C.g,o=g.guarda,seg=C.segs.at(-1);let p=g.special?pellizco(C.verts,5,1):seg.start;
  if(o.copas)p=p.map(([x,y,z])=>[x,y,z-15*Math.max(0,1-((Math.abs(x)-35)**2+(y-1)**2)/700)]);
  const a=(modo=='repisa'?o.giroPila??o.giro??0:o.giro||0)*Math.PI/180;p=p.map(([x,y,z])=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z]);if(o.copas||o.atras)p=p.map(([x,y,z])=>[-x,y,-z]); // muestra la cara de abajo: pretina, elástico o puño
  const lo=[0,1,2].map(i=>Math.min(...p.map(q=>q[i]))),hi=[0,1,2].map(i=>Math.max(...p.map(q=>q[i]))),w=hi[0]-lo[0],h=hi[1]-lo[1],gr=o.copas?1:1.25;
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p.flatMap(q=>[q[0]-(lo[0]+hi[0])/2,q[1]-(lo[1]+hi[1])/2,(q[2]-lo[2])*gr])),3));geo.setAttribute('uv',C.geo.attributes.uv);geo.setIndex(C.tri);geo.computeVertexNormals();
  const G=new THREE.Group(),n=modo=='repisa'?4:modo=='organizador'?6:5,items=[],esp=(hi[2]-lo[2])*gr,add=(m,sx,sy,sz,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;G.add(b)};
  const pila=modo=='repisa',orga=modo=='organizador',sp=o.paso||17,th=(o.angulo||66)*Math.PI/180;
  for(let i=0;i<n;i++){const it=new THREE.Group(),col=VAR[(i+(pila?n:0))%5&&(i%5)];[THREE.FrontSide,THREE.BackSide].forEach((side,b)=>{const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({side,shadowSide:THREE.DoubleSide,map:tex(g,C,o.mismo?'':VAR[i%5],b)}));m.castShadow=m.receiveShadow=true;it.add(m)});
   if(pila)it.userData.p=[(i%2?1.5:-1.5),0,3+i*esp*.82];else if(orga){it.rotation.x=1.36;it.userData.p=[(i%3-1)*(w+9),(i<3?-.5:.5)*(esp+20)+2,2+h/2]}else{it.rotation.x=th;it.userData.p=[0,(i-(n-1)/2)*sp,2+h/2*Math.sin(th)]}
   G.add(it);items.push(it)}
  let view;if(pila){const W=w+34,dp=h+22;add(fondo,W,dp,3,0,0,1);add(madera,4,dp,n*esp+30,-W/2,0,(n*esp+30)/2);add(madera,4,dp,n*esp+30,W/2,0,(n*esp+30)/2);view={t:[0,0,n*esp/2],el:26,w:W+34,h:n*esp+100}}
  else if(orga){const cw=w+9,cd=esp+20,W=cw*3+3,Dp=cd*2+3,al=h*.62;add(fondo,W,Dp,2,0,0,1);for(let i=0;i<4;i++)add(madera,2.5,Dp,al,(i-1.5)*cw,0,al/2);for(let i=0;i<3;i++)add(madera,W,2.5,al,0,(i-1)*cd,al/2);view={t:[0,0,h*.35],el:46,w:W+34,h:Dp+h+40}}
  else{const W=w+14,cola=h*Math.cos(th),dp=(n-1)*sp+cola+26,al=Math.min(30,h*.5);add(fondo,W,dp,2,0,0,1);for(const s of[-1,1])add(madera,4,dp,al,s*(W/2),0,al/2);add(madera,W+4,4,al,0,dp/2,al/2);add(madera,W+10,5,al*.85,0,-dp/2-1,al*.42);
   const t=new THREE.Mesh(new THREE.SphereGeometry(3.2,16,12),madera);t.position.set(0,-dp/2-6,al*.42);t.castShadow=true;G.add(t);view={t:[0,0,h*.32],el:40,w:W+38,h:dp*.75+h+34}}
  return C.stores[modo]={G,items,view,orden:i=>pila?i:orga?(i+3)%6:n-1-i,desde:[0,0,70]}}
 const metal=new THREE.MeshLambertMaterial({color:0x9aa7b1}),palo=(pa,pb,ra,m)=>{const A=new THREE.Vector3(...pa),B=new THREE.Vector3(...pb),o=new THREE.Mesh(new THREE.CylinderGeometry(ra,ra,A.distanceTo(B),10),m);o.position.copy(A).lerp(B,.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.sub(A).normalize());o.castShadow=true;return o};
 function hacePercha(q){const it=new THREE.Group(),top=q.y+21,z=q.y-top;
   const gancho=new THREE.Mesh(new THREE.TorusGeometry(4.2,.8,8,20,Math.PI*1.25),metal);gancho.rotation.x=Math.PI/2;gancho.rotation.y=.75;gancho.position.z=-1.5;it.add(gancho,palo([0,0,-5.5],[0,0,z+(q.pinza?3:0)],.8,metal));
   if(q.pinza){it.add(palo([-q.x-5,0,z+3],[q.x+5,0,z+3],1.3,madera));for(const s of[-1,1]){const c=new THREE.Mesh(new THREE.BoxGeometry(5,7,8),metal);c.position.set(s*q.x,-1,z);it.add(c)}}
   else for(const s of[-1,1])it.add(palo([0,1.2,z],[s*q.x,1.2,q.b-top],1.5,madera));
   return it}
 const mesaPercha=new THREE.Group();mesaPercha.rotation.x=-Math.PI/2;sc.add(mesaPercha);
 // ---- barra del clóset: la prenda sin doblar, en su percha ----
 function colgar(C){const g=C.g,q=g.percha,G=new THREE.Group(),items=[],n=q.n||4,a=(g.guarda.giro||0)*Math.PI/180,fl=g.down?-1:1;
  let p=C.verts.map(v=>{const x=v.u*Math.cos(a)-v.v*Math.sin(a),y=v.u*Math.sin(a)+v.v*Math.cos(a);return[x*fl,y]});const top=q.y+21,lo=Math.min(...p.map(v=>v[1])),wx=Math.max(...p.map(v=>Math.abs(v[0])));
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p.flatMap(([x,y])=>{let cae=0;if(q.capucha&&y>q.capucha){cae=Math.min(9,2+(y-q.capucha)*.5);y=2*q.capucha-y} // la capucha cae por la espalda
   const b=clamp((q.y-y)/90);return[x*(1-.05*b),cae-2.5*Math.cos(clamp(x/wx,-1,1)*Math.PI/2)+b*3.2*Math.sin(x/6.5),y-top]})),3));geo.setAttribute('uv',C.geo.attributes.uv);geo.setIndex(C.tri);geo.computeVertexNormals();
  const z=q.y-top,L=-lo+top,alto=L+16,sep=q.sep||30,W=(n-1)*sep+wx*1.55+26;
  for(let i=0;i<n;i++){const it=new THREE.Group();[THREE.FrontSide,THREE.BackSide].forEach((side,b)=>{const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({side,shadowSide:THREE.DoubleSide,map:tex(g,C,VAR[i],b)}));m.castShadow=m.receiveShadow=true;it.add(m)});
   it.add(hacePercha(q));
   it.rotation.z=-.72;it.userData.p=[(i-(n-1)/2)*sep,0,alto];G.add(it);items.push(it)}
  G.add(palo([-W/2,0,alto-.5],[W/2,0,alto-.5],2,metal));const add=(m,sx,sy,sz,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);b.position.set(x,y,z);b.receiveShadow=b.castShadow=true;G.add(b)};
  for(const s of[-1,1])add(madera,4,64,alto+14,s*W/2,6,(alto+14)/2);add(madera,W+4,64,4,0,6,alto+16);add(fondo,W,64,3,0,6,1);
  return{G,items,view:{t:[0,0,alto/2+4],el:9,w:W+30,h:alto+48},orden:i=>n-1-i,desde:[0,-85,-8]}}
 const orb={az:0,el:0};
 function camara(C,si,t){const v=C.view[si],o=C.view[Math.max(0,si-1)],k=sm(t,0,C.segs[si].sp>=0?.6:.3),tg=V.mix(o.t,v.t,k),el=clamp(lerp(o.el,v.el,k)+orb.el,8,86)*Math.PI/180,az=orb.az*Math.PI/180,D=1.744*lerp(Math.max(o.w/cam.aspect,o.h),Math.max(v.w/cam.aspect,v.h),k);
  cam.position.set(tg[0]+D*Math.cos(el)*Math.sin(az),tg[1]-D*Math.cos(el)*Math.cos(az),tg[2]+D*Math.sin(el));cam.lookAt(...tg);r.render(sc,cam)}
 function draw(C,si,t){const st=!!C.segs[si].store;store.visible=st;cloth.forEach(o=>o.visible=!st);for(const k in inst)inst[k].forEach(o=>o.visible=!st);for(const w of['L','R'])tags[w].visible=!st;
  if(st){mesaPercha.visible=false;pts.forEach(p=>p.visible=false);const S=guardar(C);if(store.children[0]!=S.G){store.clear();store.add(S.G)}
   C.view[si]=S.view;S.items.forEach((it,i)=>{const n=S.items.length,orden=S.orden(i),q=clamp((t-.12-orden*.6/n)/.26),cae=1-q*q,[x,y,z]=it.userData.p;it.visible=q>0||t>=1;const k=t>=1?0:cae,f=S.desde;it.position.set(x+f[0]*k,y+f[1]*k,z+f[2]*k)});camara(C,si,t>=1?1:t);return}
  const per=C.segs[si].per;mesaPercha.visible=!!per;if(per){if(mesaPercha.q!=C.g.percha){mesaPercha.clear();const o=hacePercha(mesaPercha.q=C.g.percha);if(C.g.percha.capucha)o.children.slice(0,2).forEach(c=>c.position.y-=3.5);mesaPercha.add(o)}const e=sm(Math.min(1,t/.81),REACH,1),k=perchaEn(C,e);mesaPercha.position.set(0,C.g.percha.y+21+k.y,k.z+(C.g.percha.arriba?.9:-1.8))}
  const f=frame(C,si,t),p=C.geo.attributes.position;f.pos.forEach((q,i)=>p.setXYZ(i,q[0],q[1],q[2]));p.needsUpdate=true;C.geo.computeVertexNormals();
  hands([...handSegs(f.H.L,true),...handSegs(f.H.R,false)]);for(const w of['L','R'])tags[w].position.set(...f.H[w].tag);
  const sp=C.segs[si].sp;[-66,0,64].forEach((x,i)=>{pts[i].visible=sp==1||(sp==2&&(i||t<.35));if(sp<=2)pts[i].position.set(x,YL+30,5)});
  camara(C,si,t)}
 function size(){const w=el.clientWidth,h=el.clientHeight;if(!w)return;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
 new ResizeObserver(()=>{size();paint()}).observe(el);size();$('msg').hidden=true;
 return S3={load,draw,size,orb}}

/* ---------- app ---------- */
const MODOS={cajon:['Cajón','M3 5h18v14H3zM3 12h18M10 8.500h4M10 15.500h4'],repisa:['Repisa','M4 3v18M20 3v18M4 19h16M7 19v-4h10v4M7 15v-4h10v4M7 11V7h10v4'],colgado:['Colgado','M12 9V7.500a2.300 2.300 0 1 0-2.300-2.300M12 9l9 7.500H3z'],organizador:['Organizador','M3 5h18v14H3zM9 5v14M15 5v14M3 12h18']};
let gusto='',modo='cajon';try{gusto=localStorage.getItem('guardado')||''}catch{}
const modoDe=()=>modo;
let C=null,si=0,t=1,playing=false,slow=false,last=0,raf=0,wait=0,stop=0;
const DUR=C=>C.segs[si].store?2800:C.segs[si].sp==3?3400:C.segs[si].sp==5?3000:C.segs[si].sp>=0||!C.segs[si].o?1900:2600;
const paint=()=>{if(C&&S3)S3.draw(C,si,t)};
function ui(){opinar();const g=C.g,step=C.segs[si].step;const st=C.segs[si].store;$('cap').textContent=st?g.modos[modoDe(g)]:g.steps[step].c;
 [...$('modos').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.m==modoDe(g)));[...$('bar').children].forEach((b,i)=>{b.className=i<=step?'on':'';b.ariaCurrent=i==step?'step':null});
 $('play').querySelector('path').setAttribute('d',playing?'M6 4h4.500v16H6zM13.500 4H18v16h-4.500z':'M7 4v16l13-8z');$('play').setAttribute('aria-label',playing?'Pausar':'Reproducir todo');$('prev').style.opacity=step?1:.35;
 $('next').style.opacity=step<g.steps.length-1?1:.45}
function tick(now){raf=0;const dt=Math.min(60,now-last);last=now;if(!C)return;
 if(t<1){t=Math.min(1,t+dt*(slow?.35:1)/DUR(C));paint();wait=0}
 else if(si<stop){si++;t=0}
 else if(playing){wait+=dt;if(wait>650){if(si<C.segs.length-1){si++;stop=si;t=0;ui()}else{playing=false;ui();return}}}
 else return;kick(now)}
function kick(now){if(!raf){last=now??performance.now();raf=requestAnimationFrame(tick)}}
function go(step,play=false){if(!C||step<0||step>=C.g.steps.length)return;playing=play;si=C.segs.findIndex(s=>s.step==step);stop=C.segs.findLastIndex(s=>s.step==step);t=step?0:play?0:1;wait=0;ui();paint();kick()}
async function route(){const g=PRENDAS[location.hash.slice(1)];playing=false;$('home').hidden=!!g;$('view').hidden=!g;scrollTo(0,0);if(!g){C=null;return}
 $('name').textContent=g.name=='Largo'?'Pantalón largo':({'Manga corta':'Polera manga corta','Manga larga':'Polera manga larga','Sin mangas':'Polera sin mangas','Sin capucha':'Polerón sin capucha','Con capucha':'Polerón con capucha','Calcetín':'Calcetines'})[g.name]||g.name;$('cap').textContent=g.steps[0].c;
 const ms=Object.keys(g.modos);modo=ms.includes(gusto)?gusto:ms[0]; // se recuerda cajón, repisa u organizador; "colgado" se elige cada vez
 $('modos').replaceChildren(...ms.map(m=>{const b=document.createElement('button');b.dataset.m=m;b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${MODOS[m][1]}"/></svg>${MODOS[m][0]}`;b.onclick=()=>elegir(g,m);return b}));
 try{const s=await scene();if(PRENDAS[location.hash.slice(1)]!=g)return;s.orb.az=s.orb.el=0;s.size();montar(g)}catch(e){console.error(e);$('msg').hidden=false;$('msg').textContent='No se pudo cargar la animación. Revisa la conexión y vuelve a entrar.'}}
function montar(g){const v=modo=='colgado'?paraColgar(g):g;C=S3.load(v);
 contar('abrio',...clave().split('/'));$('bar').replaceChildren(...v.steps.map((_,i)=>{const b=document.createElement('button');b.setAttribute('aria-label','Paso '+(i+1));b.append(document.createElement('i'));b.onclick=()=>go(i);return b}));go(0)}
function elegir(g,m){if(!C||m==modo)return;const cambia=m=='colgado'||modo=='colgado';modo=m;if(m!='colgado'){gusto=m;try{localStorage.setItem('guardado',m)}catch{}}
 if(cambia)montar(g);else if(C.segs[si].store)go(C.g.steps.length-1);else ui()}
/* ---------- ¿Te resultó? ----------
   Sin nombre, correo ni cuenta: solo prenda, lugar, sí/no, paso y comentario opcional.
   DESTINO: dirección de la aplicación web de Google Apps Script (ver feedback/Codigo.gs). Vacío = no se envía nada. */
const DESTINO='https://script.google.com/macros/s/AKfycbxcN5TAsiCF2jOdyIdx-kxEOgAx5E0IY-5Y-fCYdYnoFJDZFMSUme2eDEks1Tr_xLRL/exec',VERSION='2026-12-27';
/* Uso anónimo: cuántas visitas abren y terminan cada prenda, para leer los votos en proporción.
   "sesion" es un número al azar que se borra al cerrar la pestaña. ?yo=1 deja de contar este equipo y ?yo=0 lo vuelve a contar. */
let ajeno=true,sesion=Math.random().toString(36).slice(2,10).padEnd(8,'0');const contado=new Set();
try{const y=new URLSearchParams(location.search).get('yo');if(y=='1')localStorage.setItem('nocontar','1');if(y=='0')localStorage.removeItem('nocontar');ajeno=!localStorage.getItem('nocontar');
 const g=JSON.parse(sessionStorage.getItem('uso')||'null');if(g){sesion=g.s;g.c.forEach(x=>contado.add(x))}}catch{}
function contar(evento,prenda='',lugar=''){const k=evento+'/'+prenda;if(!DESTINO||!ajeno||contado.has(k))return;contado.add(k);try{sessionStorage.setItem('uso',JSON.stringify({s:sesion,c:[...contado]}))}catch{}
 fetch(DESTINO,{method:'POST',mode:'no-cors',keepalive:true,body:JSON.stringify({evento,prenda,lugar,sesion,version:VERSION})}).catch(()=>{})}
const dado={};let pasoMalo=null;
const clave=()=>location.hash.slice(1)+'/'+modo;
function opinar(){const fin=!!C.segs[si].store,f=$('fb');$('view').classList.toggle('fin',fin);f.hidden=!fin;if(fin)contar('termino',...clave().split('/'));if(!fin){$('fbno').hidden=true;f.dataset.k='';return}
 const k=clave();if(f.dataset.k==k&&!dado[k])return;f.dataset.k=k;pasoMalo=null;$('fbno').hidden=true;$('fbq').hidden=!!dado[k];$('fbmsg').textContent=dado[k]||'';
 $('no').setAttribute('aria-expanded',false);try{$('fbtxt').value=sessionStorage.getItem('opinion')||''}catch{}
 $('fbpasos').replaceChildren(...C.g.steps.slice(0,-1).map((_,i)=>{const b=document.createElement('button');b.textContent=i+1;b.setAttribute('aria-label','Paso '+(i+1));b.setAttribute('aria-pressed',false);
  b.onclick=()=>{pasoMalo=pasoMalo==i+1?null:i+1;[...$('fbpasos').children].forEach((x,j)=>x.setAttribute('aria-pressed',j+1===pasoMalo))};return b}))}
async function enviar(resulto){const k=clave(),[prenda,lugar]=k.split('/'),txt=resulto?'':$('fbtxt').value.trim().slice(0,300),bs=$('view').querySelectorAll('#fb button,#fbok');
 const datos={prenda,lugar,resulto:resulto?'sí':'no',paso:resulto?'':pasoMalo||'',comentario:txt,version:VERSION};
 if(!DESTINO||!ajeno){dado[k]='Modo prueba: tu respuesta no se guarda.'}
 else{bs.forEach(b=>b.disabled=true);$('fbmsg').textContent='Enviando…';
  try{const q=await fetch(DESTINO,{method:'POST',body:JSON.stringify(datos)});if(!(await q.json()).ok)throw 0;dado[k]='¡Gracias! Con eso la mejoramos.'}
  catch{if(clave()==k)$('fbmsg').textContent='No se pudo enviar. Revisa la conexión e intenta de nuevo.';return}finally{bs.forEach(b=>b.disabled=false)}}
 if(!resulto){$('fbtxt').value='';try{sessionStorage.removeItem('opinion')}catch{}}
 if(clave()==k&&C)opinar()}
$('si').onclick=()=>enviar(true);
$('no').onclick=()=>{$('fbno').hidden=false;$('no').setAttribute('aria-expanded',true);$('fbno').scrollIntoView({block:'nearest'})};
$('fbok').onclick=()=>enviar(false);
$('fbtxt').oninput=()=>{try{sessionStorage.setItem('opinion',$('fbtxt').value)}catch{}};
const fams=[...new Set(Object.values(PRENDAS).map(g=>g.fam))];
fams.forEach(f=>{const s=document.createElement('section'),h=document.createElement('h2'),d=document.createElement('div');const nf=Object.values(PRENDAS).filter(g=>g.fam==f).length;s.className='fam';s.style.gridColumn=nf>2?'span 2':'';d.style.setProperty('--n',nf);h.textContent=f;d.className='cordel';
 Object.entries(PRENDAS).filter(([,g])=>g.fam==f).forEach(([id,g])=>{const b=document.createElement('button'),c=document.createElement('canvas');c.width=300;c.height=336;const x=c.getContext('2d');
  let P=g.parts.flat();if(g.special)P=P.map(([a,b])=>[b,-a]);const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),w=Math.max(...xs)-Math.min(...xs),hh=Math.max(...ys)-Math.min(...ys),k=Math.min(272/w,284/hh,2.300),top=Math.max(...ys);
  x.save();x.translate(150-(Math.max(...xs)+Math.min(...xs))/2*k,30+top*k);x.scale(k,-k);if(g.special)x.rotate(-Math.PI/2);tela(x,g,0);x.restore();
  const top10=P.filter(p=>p[1]>top-hh*.09),px=Math.max(...top10.map(p=>Math.abs(p[0]-(Math.max(...xs)+Math.min(...xs))/2)))*k*.8;for(const s of[-1,1]){x.fillStyle='#d9a441';x.beginPath();x.roundRect(150+s*px-6,8,12,42,4);x.fill();x.fillStyle='#8f6416';x.fillRect(150+s*px-6,24,12,4)}
  b.append(c,g.name);b.onclick=()=>{location.hash=id};d.append(b)});s.append(h,d);$('menu').append(s)});
$('back').onclick=()=>{location.hash='prendas'};
$('next').onclick=()=>C&&go(C.segs[si].step+1);$('prev').onclick=()=>C&&go(C.segs[si].step-1);
$('play').onclick=()=>{if(!C)return;if(playing){playing=false;stop=si;ui()}else go(C.segs[si].step==C.g.steps.length-1?0:C.segs[si].step,true)};
$('slow').onclick=()=>{slow=!slow;$('slow').setAttribute('aria-pressed',slow)};
addEventListener('keydown',e=>{if(!C||e.target.id=='fbtxt')return;if(e.key=='ArrowRight')$('next').click();if(e.key=='ArrowLeft')$('prev').click()});
let drag=null;$('stage').onpointerdown=e=>{drag=[e.clientX,e.clientY];$('stage').setPointerCapture(e.pointerId)};
$('stage').onpointermove=e=>{if(!drag||!S3)return;S3.orb.az=clamp(S3.orb.az-(e.clientX-drag[0])*.4,-80,80);if(e.pointerType=='mouse')S3.orb.el=clamp(S3.orb.el+(e.clientY-drag[1])*.3,-40,35);drag=[e.clientX,e.clientY];paint()};
$('stage').onpointerup=$('stage').onpointercancel=()=>{drag=null};
addEventListener('hashchange',route);contar('entro');route();
self.__t={modos:()=>Object.keys(C.g.modos),modo(m){elegir(PRENDAS[location.hash.slice(1)],m)},aud(){const out=[];C.segs.forEach((g,i)=>{if(g.store)return;let m=1e9,mt=0;for(let k=0;k<=24;k++){const f=frame(C,i,k/24),d=holgura(f.H.L,f.H.R);if(d<m){m=d;mt=k/24}}out.push([i,+m.toFixed(1),+mt.toFixed(2),!!g.casa])});return out},set(s,x){si=s;t=x;playing=false;stop=s;ui();paint()},segs:()=>C?.segs.length,ready:()=>!!C};
