/* 3S Stadium, built to the measures of Old Trafford in Manchester. Everything below is in metres of the real ground: x = east, z = south, y = up,
   (0,0) = the centre spot; the whole model is scaled once at the end, so every proportion stays true.
   Outline, stand depths and heights: OpenStreetMap contributors (ODbL): pitch 105 x 68, north stand 42 high, east and west 37, south 18, corner fins 52.
   The club's crest, name and sponsors are left out on purpose; the ground carries the company's own signs. */
(function(root){'use strict';
/* the match: two teams that keep their shape, pass, press, shoot and score. Metres and seconds; x = along the pitch; no drawing in here */
const match=(rnd=Math.random)=>{const PI=Math.PI,T=[[[-50,0],[-32,-22],[-36,-8],[-36,8],[-32,22],[-14,-13],[-19,0],[-14,13],[5,-21],[10,0],[5,21]],[[-50,0],[-32,-22],[-36,-7],[-36,7],[-32,22],[-13,-23],[-17,-7],[-17,7],[-13,23],[6,-6],[6,6]]];
 const pl=[];T.forEach((t,j)=>t.forEach(([a,b],i)=>pl.push({j,i,s:j?-1:1,ax:j?-a:a,az:j?-b:b,x:j?-a:a,z:j?-b:b,vx:0,vz:0,r:j?-PI/2:PI/2,ph:rnd()*6,fast:5.6+rnd()*1.6})));pl.push({j:2,i:0,s:1,ax:0,az:8,x:4,z:9,vx:0,vz:0,r:0,ph:0,fast:5});
 const G={a:0,b:0,min:1,joy:0,who:pl[9],hold:1.2,fly:null,x:0,z:0,y:.8,cel:0,games:0,shots:0,last:''};
 const near=(x,z,f)=>{let b=null,d=1e9;for(const p of pl){if(!f(p))continue;const e=(p.x-x)**2+(p.z-z)**2;if(e<d){d=e;b=p}}return b};
 const kick=(x,z,h,sp,then)=>{const d=Math.hypot(x-G.x,z-G.z);G.fly={x0:G.x,z0:G.z,x1:x,z1:z,h,t:0,T:Math.max(.25,d/sp),then};G.who=null};
 const act=p=>{const gx=p.s*52.5,dg=Math.hypot(gx-p.x,p.z);
  if(p.i&&dg<32&&rnd()<(dg<18?.9:.5)){G.shots++;const good=rnd()<(dg<18?.46:.24),z=good?(rnd()-.5)*6.4:(rnd()<.5?-1:1)*(4.4+rnd()*5);return kick(gx+p.s*(good?1.3:2),z,good?.6+rnd()*.8:1.6+rnd()*2.6,24,()=>{if(good){G[p.j?'b':'a']++;G.cel=5.5;G.joy=1;G.star=p}else{G.who=pl.find(q=>q.j===1-p.j&&!q.i);G.hold=1.6}})}
  let best=null,bs=-1e9;for(const q of pl){if(q===p||q.j!==p.j||!q.i)continue;const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<6||d>42)continue;const f=near(q.x,q.z,e=>e.j===1-p.j),free=Math.min(9,Math.hypot(f.x-q.x,f.z-q.z)),s=(q.x-p.x)*p.s*1.1+free*1.4-d*.2+rnd()*15;if(s>bs){bs=s;best=q}}if(!best)return void(G.hold=.5);
  const lost=rnd()<.13,to=lost?near(best.x,best.z,e=>e.j===1-p.j):best,d=Math.hypot(to.x-p.x,to.z-p.z);kick(to.x+to.vx*.4,to.z+to.vz*.4,d>24?1.6:.2,d>24?19:16,()=>{G.who=to;G.hold=.5+rnd()*1.5})};
 const play=dt=>{G.min+=dt/4;if(G.min>=91){G.last=G.a+'-'+G.b;G.games++;G.min=1;G.a=G.b=0;G.cel=0;G.joy=0;G.fly=null;G.x=G.z=0;G.who=pl[9];G.hold=1}
  if(G.cel>0){G.cel-=dt;G.joy=Math.min(1,G.cel/1.4);if(G.cel<=0){G.joy=0;G.x=G.z=0;G.y=.8;G.who=G.star.j?pl[9]:pl[20];G.hold=1.4}}
  else if(G.fly){const f=G.fly;f.t+=dt/f.T;const u=Math.min(1,f.t);G.x=f.x0+(f.x1-f.x0)*u;G.z=f.z0+(f.z1-f.z0)*u;G.y=.8+f.h*4*u*(1-u);if(u>=1){G.fly=null;f.then()}}
  else if(G.who){const p=G.who;G.hold-=dt;const l=Math.hypot(p.vx,p.vz)||1,e=1-Math.exp(-dt*12);G.x+=(p.x+p.vx/l*1.1-G.x)*e;G.z+=(p.z+p.vz/l*1.1-G.z)*e;G.y=.8;if(G.hold<=0)act(p)}
  const press=[0,1].map(j=>G.who&&G.who.j===1-j?near(G.x,G.z,p=>p.j===j&&p.i):null);
  for(const p of pl){let tx,tz,v=p.fast;if(p.j===2){tx=G.x*.7-6;tz=G.z*.6+9}else if(G.cel>0&&G.star){if(p.j===G.star.j&&p.i){tx=G.star.s*46+(p.i%4-1.5)*1.8;tz=-28+(p.i/4|0)*1.8}else{tx=p.ax*.9;tz=p.az;v*=.5}}else if(!p.i){tx=-p.s*(50.5-Math.max(0,1-Math.abs(G.x+p.s*52)/60)*2.5);tz=Math.max(-3.2,Math.min(3.2,G.z*.18))}else if(p===G.who){tx=p.x+p.s*8;tz=p.z*.9;v*=.76}else if(p===press[p.j]){tx=G.x-p.s*1.4;tz=G.z}else{const own=G.who?G.who.j===p.j:0;tx=p.ax*.72+G.x*.58+p.s*(own?8:-3);tz=p.az*.86+G.z*.24;v*=.8}
   tx=Math.max(-50,Math.min(50,tx));tz=Math.max(-33,Math.min(33,tz));const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz),sp=Math.min(v,d*1.4),e=1-Math.exp(-dt*3.2);p.vx+=((d>.3?dx/d*sp:0)-p.vx)*e;p.vz+=((d>.3?dz/d*sp:0)-p.vz)*e;p.x+=p.vx*dt;p.z+=p.vz*dt;const q=Math.hypot(p.vx,p.vz),a=q>.7?Math.atan2(p.vx,p.vz):Math.atan2(G.x-p.x,G.z-p.z);let w=a-p.r;w=Math.atan2(Math.sin(w),Math.cos(w));p.r+=w*Math.min(1,dt*7);p.ph+=dt*q*1.25}};
 return{G,pl,play}};
root.Arena3S=K=>{const{THREE,M,cv,tx,lin,wind,small}=K,Q=Math.SQRT1_2,PI=Math.PI,F='"Be Vietnam Pro",system-ui,sans-serif';
 /* half sizes of the hole in the middle, stand depths, and the way in through the south-east corner */
 const X0=56.5,ZN=39.4,ZS=41,ZE=43,DN=60,DS=50,DC=41,GATE=11.6,GD=24,GH=8.6,g2=GATE/2;
 let seed=77;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

 /* ---------- one mesh per material ---------- */
 const bags=new Map(),bag=m=>{let b=bags.get(m);if(!b)bags.set(m,b={p:[],n:[],u:[]});return b};
 const v=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const UV=[[0,0],[1,0],[1,1],[0,1]];
 /* four corners in order; `to` = the side it is seen from */
 const quad=(m,a,b,c,d,to,uv=UV)=>{let n=cross(v(b,a),v(d,a));if(dot(n,n)<1e-6)n=cross(v(c,b),v(a,b));const l=Math.hypot(...n);if(l<1e-5)return;let q=[a,b,c,a,c,d],w=[uv[0],uv[1],uv[2],uv[0],uv[2],uv[3]];if(dot(n,to)<0){n=n.map(k=>-k);q=[a,c,b,a,d,c];w=[uv[0],uv[2],uv[1],uv[0],uv[3],uv[2]]}const g=bag(m);q.forEach((k,i)=>{g.p.push(k[0],k[1],k[2]);g.n.push(n[0]/l,n[1]/l,n[2]/l);g.u.push(w[i][0],w[i][1])})};
 const box=(m,x,y,z,w,h,d,ry=0,rep)=>{const c=Math.cos(ry),s=Math.sin(ry),f=(a,b,e)=>[x+a*w/2*c+e*d/2*s,y+b*h/2,z-a*w/2*s+e*d/2*c],r=(a,b)=>rep?[[0,0],[a/rep,0],[a/rep,b/rep],[0,b/rep]]:UV,D=(a,b,e)=>[a*c+e*s,b,-a*s+e*c];
  [1,-1].forEach(k=>{quad(m,f(-1,-1,k),f(1,-1,k),f(1,1,k),f(-1,1,k),D(0,0,k),r(w,h));quad(m,f(k,-1,-1),f(k,-1,1),f(k,1,1),f(k,1,-1),D(k,0,0),r(d,h));quad(m,f(-1,k,-1),f(1,k,-1),f(1,k,1),f(-1,k,1),[0,k,0],r(w,d))})};
 const beam=(m,a,b,t=.8)=>{const d=v(b,a),L=Math.hypot(...d);if(L<.01)return;const u=d.map(k=>k/L),s=Math.abs(u[1])>.9?[1,0,0]:[0,1,0];let p=cross(u,s);const pl=Math.hypot(...p);p=p.map(k=>k/pl*t/2);const q=cross(u,p),c=(e,i,j)=>[e[0]+p[0]*i+q[0]*j,e[1]+p[1]*i+q[1]*j,e[2]+p[2]*i+q[2]*j];
  [[1,1,1,-1],[1,-1,-1,-1],[-1,-1,-1,1],[-1,1,1,1]].forEach(([i,j,k,l])=>quad(m,c(a,i,j),c(b,i,j),c(b,k,l),c(a,k,l),[p[0]*(i+k)+q[0]*(j+l),p[1]*(i+k)+q[1]*(j+l),p[2]*(i+k)+q[2]*(j+l)]))};
 /* a flat plate with an outline in its own plane (s along, y up), `t` thick; at(s,y,k) places a point */
 const plate=(m,pts,at,out,side)=>{const c=[pts.reduce((a,p)=>a+p[0],0)/pts.length,pts.reduce((a,p)=>a+p[1],0)/pts.length];pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];[1,-1].forEach(k=>quad(m,at(...c,k),at(...p,k),at(...q,k),at(...c,k),out.map(o=>o*k),[[c[0]/8,c[1]/8],[p[0]/8,p[1]/8],[q[0]/8,q[1]/8],[c[0]/8,c[1]/8]]));const e=[(p[0]+q[0])/2-c[0],(p[1]+q[1])/2-c[1]],o=v(at(c[0]+e[0],c[1]+e[1],0),at(...c,0));quad(m,at(...p,-1),at(...q,-1),at(...q,1),at(...p,1),o)})};

 /* ---------- the eight parts of the ring, clockwise from the north: a(u,d) = point d metres behind the first row, u = 0..1 along ---------- */
 const arc=(cx,cz,a0)=>({n:small?8:14,arc:1,a:(u,d)=>{const t=a0+u*PI/2;return[cx+Math.sin(t)*d,cz-Math.cos(t)*d]},o:u=>{const t=a0+u*PI/2;return[Math.sin(t),-Math.cos(t)]},len:d=>d*PI/2});
 const seg=(x0,z0,x1,z1,ox,oz)=>({n:1,a:(u,d)=>[x0+(x1-x0)*u+ox*d,z0+(z1-z0)*u+oz*d],o:()=>[ox,oz],len:()=>Math.hypot(x1-x0,z1-z0)});
 const S={N:seg(-X0,-ZN,X0,-ZN,0,-1),NE:arc(X0,-ZN,0),E:seg(X0,-ZN,X0,ZE,1,0),SE:arc(X0,ZS,PI/2),S:seg(X0,ZS,-X0,ZS,0,1),SW:arc(-X0,ZS,PI),W:seg(-X0,ZE,-X0,-ZN,-1,0),NW:arc(-X0,-ZN,PI*1.5)};
 const at=(s,u,d,y)=>{const p=s.a(u,d);return[p[0],y,p[1]]};
 /* surface between two lines of a part; to: 'up' 'down' 'in' 'out'; cu,cv = texture steps along and across; u0,u1 may depend on the depth */
 const strip=(m,s,d0,y0,d1,y1,to,cu=1,v0=0,v1=1,u0=()=>0,u1=()=>1)=>{const n=s.n;for(let i=0;i<n;i++){const f=(d,k)=>{const a=u0(d),b=u1(d);return a+(b-a)*k/n},a=f(d0,i),b=f(d0,i+1),c=f(d1,i+1),e=f(d1,i),o=s.o((a+b)/2),D=to==='up'?[0,1,0]:to==='down'?[0,-1,0]:to==='in'?[-o[0],.01,-o[1]]:[o[0],.01,o[1]];quad(m,at(s,a,d0,y0),at(s,b,d0,y0),at(s,c,d1,y1),at(s,e,d1,y1),D,[[a*cu,v0],[b*cu,v0],[c*cu,v1],[e*cu,v1]])}};
 const wall=(m,s,d,y0,y1,to,cu,vr=1,u0,u1)=>strip(m,s,d,y0,d,y1,to,cu,0,vr,u0,u1);

 /* ---------- materials ---------- */
 const canvas=(w,h,f)=>{const c=cv(w,h);f(c.getContext('2d'),w,h);return c},rep=c=>tx(c,[1,1]);
 const conc=M(0xc9d0d3),concD=M(0x9aa3a8),dark=M(0x2a3036),under=M(0x474e55),white=M(0xf4f6f6),steel=M(0xe9edee),brick=M(0x9c5546),redC=M(0xffffff,{map:rep(canvas(64,64,(x,w,h)=>{x.fillStyle='#c4303a';x.fillRect(0,0,w,h);x.fillStyle='rgba(90,8,14,.28)';for(let y=0;y<h;y+=8)x.fillRect(0,y,w,3)}))}),
  ribs=(a,b,n=8)=>M(0xffffff,{map:rep(canvas(64,16,(x,w,h)=>{x.fillStyle=a;x.fillRect(0,0,w,h);x.fillStyle=b;for(let i=0;i<w;i+=n)x.fillRect(i,0,2,h)}))}),
  grey=ribs('#7d8a94','#697680'),silver=ribs('#d5dadd','#bcc4c9'),navy=ribs('#53657a','#465669'),roofM=M(0xffffff,{map:rep(canvas(64,64,(x,w,h)=>{x.fillStyle='#d3d9dc';x.fillRect(0,0,w,h);x.fillStyle='#bfc7cc';for(let i=0;i<w;i+=16)x.fillRect(i,0,3,h);x.fillStyle='rgba(80,95,105,.18)';x.fillRect(0,0,w,2)}))}),
  clear=M(0xffffff,{map:rep(canvas(64,64,(x,w,h)=>{x.fillStyle='#e6f0f3';x.fillRect(0,0,w,h);x.fillStyle='#a9bcc4';for(let i=0;i<w;i+=16)x.fillRect(i,0,2,h);x.fillRect(0,0,w,3)}))}),pave=M(0xb98a78),pale=M(0xdfe3e2);
 /* glass wall, 8 x 8 panes, lit from inside at night */
 const glassC=canvas(256,256,(x,w)=>{for(let j=0;j<8;j++)for(let i=0;i<8;i++){const t=rnd();x.fillStyle=t<.3?'#3f8f8a':t<.6?'#4b9d97':t<.85?'#5aaca4':'#79c4ba';x.fillRect(i*32,j*32,32,32);x.fillStyle='rgba(255,255,255,.10)';x.beginPath();x.moveTo(i*32,j*32+32);x.lineTo(i*32+20,j*32);x.lineTo(i*32+30,j*32);x.lineTo(i*32+10,j*32+32);x.fill()}x.fillStyle='#24504f';for(let i=0;i<=8;i++){x.fillRect(i*32-1,0,3,w);x.fillRect(0,i*32-1,w,2)}}),
  glowC=canvas(64,64,x=>{x.fillStyle='#000';x.fillRect(0,0,64,64);for(let j=0;j<8;j++)for(let i=0;i<8;i++){const t=rnd();x.fillStyle=t<.25?'#1c4a45':t<.7?'#b7d8a8':'#ffe6b0';x.fillRect(i*8+1,j*8+1,7,7)}}),
  glass=M(0xffffff,{map:rep(glassC),emissive:0xffffff,emissiveMap:rep(glowC),emissiveIntensity:0,roughness:.35});
 /* seats: 12 m of a row = 24 seats and a stairway */
 const seatM=M(0xffffff,{map:rep(canvas(512,32,(x,w,h)=>{x.fillStyle='#8e1a22';x.fillRect(0,0,w,h);for(let i=0;i<24;i++){x.fillStyle=i%2?'#cf2b34':'#c4252e';x.fillRect(22+i*20,3,17,22)}x.fillStyle='#d9dedf';x.fillRect(0,0,14,h);x.fillRect(w-8,0,8,h)}))});
 const lampM=new THREE.MeshStandardMaterial({color:0xf3f6f8,emissive:0xfff6e0,emissiveIntensity:.1});
 const plain=(w,h,f)=>new THREE.MeshBasicMaterial({map:tx(canvas(w,h,f)),toneMapped:false});
 const fit=(x,t,px,wt,max)=>{x.font=`${wt} ${px}px ${F}`;const m=x.measureText(t).width;if(m>max)x.font=`${wt} ${px*max/m}px ${F}`};
 const letters=(t,col,w=1024,h=128)=>{const m=M(0xffffff,{map:tx(canvas(w,h,x=>{x.textAlign='center';x.textBaseline='middle';x.fillStyle=col;fit(x,t,h*.96,800,w*.98);x.fillText(t,w/2,h*.54)})),alphaTest:.06,transparent:true,depthWrite:false,emissive:0xffffff,emissiveIntensity:0,side:THREE.DoubleSide});m.emissiveMap=m.map;return m};
 const board=(t,bg='#c4252e',col='#fff',w=1024,h=96)=>plain(w,h,x=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=col;x.textAlign='center';x.textBaseline='middle';fit(x,t,h*.62,700,w*.92);x.fillText(t,w/2,h*.54)});
 /* a sign w x h centred on x,y,z, seen from direction (ox,oz) */
 const panel=(m,x,y,z,w,h,ox,oz)=>{const l=Math.hypot(ox,oz),a=oz/l*w/2,b=-ox/l*w/2;quad(m,[x-a,y-h/2,z-b],[x+a,y-h/2,z+b],[x+a,y+h/2,z+b],[x-a,y+h/2,z-b],[ox,0,oz])};

 /* ---------- ground and pitch (Laws of the Game measures) ---------- */
 const pitch=canvas(small?1024:2048,small?725:1450,(x,w,h)=>{const s=w/113,cx=w/2,cy=h/2;x.fillStyle='#3f8f45';x.fillRect(0,0,w,h);for(let i=0;i<20;i++){x.fillStyle=i%2?'#4aa251':'#3f9548';x.fillRect(cx+(-52.5+i*5.25)*s,cy-34*s,5.25*s+1,68*s)}for(let i=0;i<2600;i++){x.fillStyle=rnd()<.5?'rgba(20,70,25,.10)':'rgba(190,235,150,.10)';x.fillRect(rnd()*w,rnd()*h,3,3)}
  x.strokeStyle=x.fillStyle='#f6faf5';x.lineWidth=Math.max(2,.26*s);const R=(a,b,c,d)=>x.strokeRect(cx+a*s,cy+b*s,c*s,d*s),A=(a,b,r,p,q)=>{x.beginPath();x.arc(cx+a*s,cy+b*s,r*s,p,q);x.stroke()},D=(a,b)=>{x.beginPath();x.arc(cx+a*s,cy+b*s,.32*s,0,7);x.fill()};
  R(-52.5,-34,105,68);x.beginPath();x.moveTo(cx,cy-34*s);x.lineTo(cx,cy+34*s);x.stroke();A(0,0,9.15,0,7);D(0,0);const t=Math.acos(5.5/9.15);[-1,1].forEach(k=>{R(k<0?-52.5:36,-20.16,16.5,40.32);R(k<0?-52.5:47,-9.16,5.5,18.32);D(k*41.5,0);A(k*41.5,0,9.15,k<0?-t:PI-t,k<0?t:PI+t);A(k*52.5,-34,1,k<0?0:PI/2,k<0?PI/2:PI);A(k*52.5,34,1,k<0?-PI/2:PI,k<0?0:PI*1.5)})});
 const pitchM=M(0xffffff,{map:tx(pitch),emissive:0xffffff,emissiveIntensity:0});pitchM.emissiveMap=pitchM.map;
 quad(pitchM,[-X0,.35,ZS],[X0,.35,ZS],[X0,.35,-ZN],[-X0,.35,-ZN],[0,1,0],[[0,1-(ZS+39.93)/80.02],[1,1-(ZS+39.93)/80.02],[1,1],[0,1]].map(([a,b])=>[a,Math.max(0,Math.min(1,b))]));
 const rim=(dn,dc,ds)=>{const l=[];[[S.N,dn],[S.NE,dn],[S.E,dn],[S.SE,dc],[S.S,ds],[S.SW,dc],[S.W,dn],[S.NW,dn]].forEach(([s,d])=>{for(let i=0;i<=s.n;i++)l.push(s.a(i/s.n,d))});return l};
 const RIM=rim(DN,DC,DS);RIM.forEach((p,i)=>{const q=RIM[(i+1)%RIM.length];quad(conc,[0,.12,0],[p[0],.12,p[1]],[q[0],.12,q[1]],[0,.12,0],[0,1,0])});
 quad(pave,[117,.1,-44],[131,.1,-44],[131,.1,46],[117,.1,46],[0,1,0]);

 /* ---------- seats ---------- */
 /* rows: depth from-to, height from-to, number of rows; every part of the ring has its own */
 const N3=[[.6,21,1.1,8.8,15],[20,40,12.6,24,14],[37.5,57.5,26.6,37.4,14]],E2=[[.6,27,1.1,10.5,19],[26,55,14.3,30,20]],S1=[[.6,34,1.1,13.2,24]];
 const gate=d=>d<=g2?.5:Math.asin(g2/d)/(PI/2),gA=d=>.5-gate(d),gB=d=>.5+gate(d);
 const people=[],aisles={N:8,E:7,W:7,S:9,NE:4,NW:4,SE:3,SW:3};
 const stand=(k,tiers)=>{const s=S[k],au=aisles[k];tiers.forEach(([d0,d1,y0,y1,n],ti)=>{const dd=(d1-d0)/n,dy=(y1-y0)/(n-1||1);
   for(let r=0;r<n;r++){const a=d0+r*dd,b=a+dd,y=y0+r*dy,cut=k==='SE'&&b<=GD+dd,sides=cut?[[()=>0,gA],[gB,()=>1]]:[[()=>0,()=>1]];
    sides.forEach(([p,q])=>{strip(seatM,s,a,y,b,y,'up',au,0,.62,p,q);wall(seatM,s,a,r?y-dy:y-1,y,'in',au,.3,p,q)});
    if(cut)[gA,gB].forEach((f,i)=>{const e=s.o(.5),t=[e[1]*(i?1:-1),0,-e[0]*(i?1:-1)];if(a>g2)quad(concD,at(s,f(a),a,.1),at(s,f(b),b,.1),at(s,f(b),b,y),at(s,f(a),a,y),t)});
    const c=a+dd*.45,L=s.len(c),m=Math.floor(L/(small?2.1:1.42));for(let i=0;i<m;i++){const u=(i+.5)/m,w=(u*au)%1;if(w<.055||w>.945)continue;if(cut&&Math.abs(u-.5)<gate(a)+.8/(L||1))continue;if(rnd()>.84&&!(k==='N'&&!ti))continue;const P=s.a(u,c),o=s.o(u);people.push([P[0]+(rnd()-.5)*.35,y,P[1]+(rnd()-.5)*.35,o,k,ti,r/n,u])}}
   if(ti){/* front of an upper tier: parapet with a white band, dark gallery below */wall(dark,s,d0+.9,tiers[ti-1][3]-1,y0,'in',1);wall(white,s,d0-.3,y0-1.5,y0+.9,'in',1);strip(white,s,d0-.3,y0+.9,d0+.5,y0+.9,'up');strip(under,s,d0-.3,y0-1.5,d0+.9,y0-1.5,'down')}
   strip(under,s,d0+.9,y0-1.2,d1,y1-1.2,'down')})};
 stand('N',N3);stand('NE',E2);stand('NW',E2);stand('E',E2);stand('W',E2);stand('S',S1);stand('SE',S1);stand('SW',S1);

 /* ---------- roofs: clear sheets in front, metal behind, white edge ---------- */
 const roof=(k,d0,y0,d1,y1,cl,u0,u1)=>{const s=S[k],n=k.length>1?Math.round(s.len(d1)/8):s.len()/8,f=d=>y0+(y1-y0)*(d-d0)/(d1-d0),m=d0+(d1-d0)*cl;strip(clear,s,d0,y0,m,f(m),'up',n,0,2,u0,u1);strip(roofM,s,m,f(m),d1,y1,'up',n,0,4,u0,u1);strip(under,s,d0,y0-1.7,d1,y1-1.4,'down',1,0,1,u0,u1);wall(white,s,d0,y0-1.7,y0+.35,'in',1,1,u0,u1);wall(silver,s,d1,y1-1.5,y1+.3,'out',n,1,u0,u1);
  for(let i=0,c=k.length>1?6:Math.round(s.len()/4.2);i<c;i++){const u=(i+.5)/c,p=s.a(u,d0+.7),o=s.o(u);box(lampM,p[0],y0-2.05,p[1],1.9,.6,.7,Math.atan2(o[0],o[1]))}};
 roof('N',2,35.6,DN,41.6,.3);roof('NE',2,31.6,DN,38.4,.3);roof('NW',2,31.6,DN,38.4,.3);roof('E',2,31.6,DN,37,.3);roof('W',2,31.6,DN,37,.3);roof('S',3,17,42,18,.35);roof('SE',3,17,DC,18,.35);roof('SW',3,17,DC,18,.35);
 /* steps between roofs of different height, and the bare ends of the high stands */
 [-1,1].forEach(k=>{const x=k*X0;[1,-1].forEach(o=>quad(o>0?white:redC,[x,31.6,-ZN-2],[x,38.4,-ZN-DN],[x,41.6,-ZN-DN],[x,35.6,-ZN-2],[o*k,0,0]));quad(grey,[x,24,-ZN-37],[x,30,-ZN-55],[x,37,-ZN-57],[x,26,-ZN-37.5],[-k,0,0]);
  const e=k*(X0+24),f=k*(X0+DN),h=k*(X0+DC);quad(navy,[e,17,ZE],[f,17,ZE],[f,37,ZE],[e,33.6,ZE],[0,0,1],[[0,0],[5,0],[5,3],[0,3]]);quad(navy,[h,0,ZE],[f,0,ZE],[f,17,ZE],[h,17,ZE],[0,0,1],[[0,0],[2.4,0],[2.4,2],[0,2]]);quad(under,[e,14,ZE-.2],[f,30,ZE-.2],[f,37,ZE-.2],[e,33.6,ZE-.2],[0,0,-1])});

 /* ---------- white steelwork above the roofs ---------- */
 {const bay=113/12,Zb=-ZN-59,Zm=-ZN-50,Zf=-ZN-45;for(let i=0;i<=12;i++){const x=-X0+i*bay;beam(steel,[x,42.5,Zf],[x,51,Zm],.9);beam(steel,[x,42,Zb],[x,51,Zb],.9);beam(steel,[x,51,Zb],[x,51,Zm],.8);beam(steel,[x,42.5,Zf],[x,42,Zb],.7);beam(steel,[x,41,Zf],[x,36.4,-ZN-3],.75);beam(steel,[x,51,Zb],[x,42.5,Zf],.6);
   if(i<12){const y=x+bay;[[51,Zb],[51,Zm],[42.5,Zf],[42.3,Zb]].forEach(([h,z])=>beam(steel,[x,h,z],[y,h,z],.85));const a=i%2?x:y,b=i%2?y:x;beam(steel,[a,42.3,Zb],[b,51,Zb],.6);beam(steel,[a,42.5,Zf],[b,51,Zm],.6);beam(steel,[a,51,Zb],[b,51,Zm],.5)}}
  for(let i=0;i<=12;i+=2){const x=-X0+i*bay;beam(steel,[x,51,Zb],[x,40,Zb-5.6],.8);beam(steel,[x,40,Zb-5.6],[x,22,Zb-5.6],.9)}}
 [1,-1].forEach(k=>{const p=(d,y,z)=>[k*(X0+d),y,z],A=[62.6,22],B=[62.6,43],C=[58,51],D=[49,51],E=[34,36],G=[50,37.4],H=[62.6,36];
  [-28.5,0,28.5].forEach(z=>{[-6.6,6.6].forEach(w=>[[A,B],[B,C],[C,D],[D,E],[B,G],[C,G],[D,G],[H,G],[B,[54,47]],[E,[2.6,32.2]]].forEach(([a,b],i)=>beam(steel,p(...a,z+w),p(...b,z+w),i<4?1:.7)));[A,B,C,D,E,H].forEach(a=>beam(steel,p(...a,z-6.6),p(...a,z+6.6),.85));[[A,H],[H,B],[B,C],[C,D],[D,E]].forEach(([a,b])=>{beam(steel,p(...a,z-6.6),p(...b,z+6.6),.6);beam(steel,p(...a,z+6.6),p(...b,z-6.6),.6)})});
  [[60,38,.8],[60,42.4,.8],[52,37.8,.7]].forEach(([d,y,t])=>beam(steel,p(d,y,-ZN),p(d,y,ZE),t));for(let i=0;i<16;i++){const a=-ZN+i*5.15,b=a+5.15;beam(steel,p(60,i%2?38:42.4,a),p(60,i%2?42.4:38,b),.55);beam(steel,p(60,42.4,a),p(52,37.8,a),.5)}});
 {const y0=18.6,y1=22.4,z=ZS+39;[[y0,z],[y1,z],[y0,z-7]].forEach(([y,w])=>beam(steel,[-X0,y,w],[X0,y,w],.75));for(let i=0;i<20;i++){const a=-X0+i*5.65,b=a+5.65;beam(steel,[a,i%2?y1:y0,z],[b,i%2?y0:y1,z],.55);beam(steel,[a,y1,z],[a,y0,z-7],.5);if(i%2)beam(steel,[a,y0,z-7],[a,17.4,ZS+3.5],.6)}}
 ['NE','NW'].forEach(k=>{const s=S[k];for(let i=1;i<7;i++){const u=i/7;beam(steel,at(s,u,59,38.8),at(s,u,3,32.2),.7)}for(let i=0;i<14;i++)beam(steel,at(s,i/14,58,39.6),at(s,(i+1)/14,58,39.6),.8)});

 /* ---------- outside walls ---------- */
 /* north-east and north-west corners: green glass, black band, silver top; the pair of white fins with a glass stair between them */
 ['NE','NW'].forEach(k=>{const s=S[k];wall(dark,s,DN,0,3.6,'out');wall(glass,s,DN,3.6,24,'out',5,1.1);wall(dark,s,DN,24,29.6,'out');wall(silver,s,DN,29.6,38.6,'out',12);strip(conc,s,DN,3.8,DN+1.6,3.8,'up');wall(white,s,DN+1.6,3.1,3.8,'out');
  const o=s.o(.5),c=s.a(.5,0),t=[-o[1],o[0]],put=(d0,d1)=>(a,y,q)=>{const d=q===0?(d0+d1)/2:q>0?d1:d0;return[c[0]+o[0]*d+t[0]*a,y,c[1]+o[1]*d+t[1]*a]};
  [1,-1].forEach(m=>plate(silver,[[3.6,0],[13,0],[12.7,30],[11,43.6],[3.6,52]].map(([a,y])=>[a*m,y]),put(59.4,65.4),[o[0],0,o[1]]));
  const w=put(60,63.6);quad(glass,w(-3.6,0,1),w(3.6,0,1),w(3.6,46,1),w(-3.6,46,1),[o[0],0,o[1]],[[0,0],[.75,0],[.75,4],[0,4]]);quad(silver,w(-3.6,46,1),w(3.6,46,1),w(3.6,46,-1),w(-3.6,46,-1),[0,1,0]);for(let i=0;i<9;i++)beam(white,w(i%2?3.2:-3.2,2+i*4.9,1),w(i%2?-3.2:3.2,6.9+i*4.9,1),.45)});
 /* north: brick foot, grey bands, red upper wall, four stair towers with red heads, the sign above them all */
 {const z=-ZN-DN-1,Zt=-ZN-67;box(brick,0,2.2,z,116,4.4,1);box(grey,0,12,z+.1,116,15.4,1,0,8);for(let i=0;i<3;i++)box(white,0,7+i*4.2,z-.35,116,1,.5);box(redC,0,28.8,z,116,18.4,1.2,0,6);box(dark,0,26.4,z-.5,116,3,.4);box(silver,0,39.3,z+.3,114,2.9,.8,0,8);
  [[-50.5,18.6],[-16.4,9],[13.6,9],[47,21.6]].forEach(([x,w])=>{box(brick,x,1.6,(z+Zt)/2,w,3.2,z-Zt);box(grey,x,14,(z+Zt)/2,w,21.8,z-Zt,0,8);box(redC,x,30.4,(z+Zt)/2-.4,w+1,11.4,z-Zt+.8,0,6)});
  box(glass,-1.4,10,z-1.6,20.6,13,2);box(redC,-1.4,20,z-1.8,20.8,6.4,2,0,6);panel(board('KHÁN ĐÀI BẮC'),-1.4,20,z-2.86,19,3,0,-1);panel(letters('3S STADIUM','#d8232c'),0,43.4,-ZN-65.6,46,6.4,0,-1)}
 /* east: the curved glass front with the big red letters, dark gallery above it, slate panels at both ends */
 {const px=[[123,-34],[123.3,-25],[125,-13],[126,0],[125,13],[123.3,25],[123,34]],y=24;px.forEach((p,i)=>{if(!i)return;const q=px[i-1],o=[(p[1]-q[1]),0,-(p[0]-q[0])],w=Math.hypot(p[0]-q[0],p[1]-q[1])/24,u=i-1;quad(dark,[q[0]-1,0,q[1]],[p[0]-1,0,p[1]],[p[0]-1,5.4,p[1]],[q[0]-1,5.4,q[1]],o);quad(glass,[q[0],5.4,q[1]],[p[0],5.4,p[1]],[p[0],y,p[1]],[q[0],y,q[1]],o,[[u*w,0],[u*w+w,0],[u*w+w,.8],[u*w,.8]]);quad(pale,[117,y+.05,q[1]],[117,y+.05,p[1]],[p[0]+.4,y+.05,p[1]],[q[0]+.4,y+.05,q[1]],[0,1,0]);quad(white,[q[0]+.4,y-1,q[1]],[p[0]+.4,y-1,p[1]],[p[0]+.4,y+.6,p[1]],[q[0]+.4,y+.6,q[1]],o);
    quad(white,[q[0]-1,5.4,q[1]],[p[0]-1,5.4,p[1]],[p[0]+3.4,5.9,p[1]],[q[0]+3.4,5.9,q[1]],[0,1,0]);quad(white,[q[0]+3.4,5.1,q[1]],[p[0]+3.4,5.1,p[1]],[p[0]+3.4,5.9,p[1]],[q[0]+3.4,5.9,q[1]],o);quad(under,[q[0]-1,5.1,q[1]],[p[0]-1,5.1,p[1]],[p[0]+3.4,5.1,p[1]],[q[0]+3.4,5.1,q[1]],[0,-1,0]);box(white,p[0]+2.4,2.6,p[1],.6,5.2,.6)});
  for(let i=-5;i<=5;i++)box(i%3?glass:redC,123.6+1.6*(1-Math.abs(i)/7),2,i*5.6,.5,4,3.4);
  [-1,1].forEach(k=>{quad(navy,[117,0,k*34],[123,0,k*34],[123,y,k*34],[117,y,k*34],[0,0,k]);box(navy,118.4,14,k*38.6,3,28,9.2,0,8)});box(dark,117,30.4,1.8,.8,12.8,82.4);for(let i=0;i<4;i++)box(grey,117.6,26+i*2.6,1.8,.5,.5,82.4);panel(letters('3S STADIUM','#d8232c'),124.8,27.6,0,42,5.6,1,0)}
 /* west: three slate blocks and glazed bays between them */
 {box(dark,-117,30.4,1.8,.8,12.8,82.4);for(let i=0;i<4;i++)box(grey,-117.6,26+i*2.6,1.8,.5,.5,82.4);box(glass,-118.4,13,0,3.4,22,86);box(pale,-119,24.3,0,5,.6,86);box(brick,-119,1.6,0,4.4,3.2,86);[[33.6,19],[0,10],[-33.6,19]].forEach(([z,w])=>{box(navy,-120.6,12.2,z,7.2,24.4,w,0,8);box(brick,-120.8,1.7,z,7.4,3.4,w+.2)});panel(board('KHÁN ĐÀI TÂY'),-124.4,19.6,33.6,17,2.8,-1,0);panel(letters('3S GROUP','#d8232c'),-122,28.2,0,34,5,-1,0)}
 /* south: one low tier, brick foot, a band of windows, the name in red facing the street */
 {const z=ZS+DS,w=118;box(brick,0,2.3,z-4,w,4.6,8);box(navy,0,9.4,z-4.2,w,9.6,7.8,0,8);box(glass,0,8.4,z-.3,w-8,3.6,.6,0,24);box(silver,0,15.9,z-4,w+.6,3.6,8.6,0,8);box(pale,0,17.9,z-4,w,.5,8);panel(letters('SÂN VẬN ĐỘNG 3S','#d8232c',1280,128),0,15.8,z+.42,38,3.6,0,1);for(let i=-6;i<=6;i++)box(i%2?dark:redC,i*8.6,1.9,z+.1,4.4,3.8,.5);box(white,0,4.7,z+1.1,w,.5,2.6);
  [-1,1].forEach(k=>{box(navy,k*62,9,z-7,8,18,10,0,8);box(glass,k*62,9.6,z-1.8,5.4,11,.6)});
  ['SE','SW'].forEach(k=>{const s=S[k],g=()=>.5-Math.asin(g2/DC)/(PI/2),h=()=>.5+Math.asin(g2/DC)/(PI/2),L=k==='SE'?[[()=>0,g],[h,()=>1]]:[[()=>0,()=>1]];L.forEach(([a,b])=>{wall(brick,s,DC,0,4.6,'out',1,1,a,b);wall(navy,s,DC,4.6,14.4,'out',8,1.2,a,b)});if(L.length>1)wall(navy,s,DC,GH,14.4,'out',2,1,g,h);wall(silver,s,DC,14.4,18.2,'out',8)})}
 /* the way in: from the plaza under the south-east corner down to the grass */
 {const s=S.SE,o=s.o(.5),t=[-o[1],o[0]],p=(d,b,y)=>[X0+o[0]*d+t[0]*b,y,ZS+o[1]*d+t[1]*b];quad(pave,p(-8,-g2,.38),p(DC+8,-g2,.38),p(DC+8,g2,.38),p(-8,g2,.38),[0,1,0]);
  [1,-1].forEach(k=>{quad(redC,p(GD,k*g2,0),p(DC,k*g2,0),p(DC,k*g2,GH+1),p(GD,k*g2,GH+1),[-t[0]*k,0,-t[1]*k],[[0,0],[2,0],[2,1],[0,1]]);box(white,...p(DC+.3,k*(g2+.5),GH/2),1,GH,1,PI/4)});quad(under,p(GD,-g2,GH),p(DC,-g2,GH),p(DC,g2,GH),p(GD,g2,GH),[0,-1,0]);quad(concD,p(GD,-g2,GH),p(GD,g2,GH),p(GD,g2,11),p(GD,-g2,11),[-o[0],0,-o[1]]);
  panel(board('CỔNG VÀO SÂN'),...p(DC+1.1,0,GH+1.5),13.4,2.6,o[0],o[1]);quad(white,p(DC,-g2-1,GH),p(DC+3,-g2-1,GH+.3),p(DC+3,g2+1,GH+.3),p(DC,g2+1,GH),[0,1,0])}

 /* ---------- by the touchline: advertising boards, benches, goals, corner flags, stand names under the roofs ---------- */
 const ads=plain(2048,48,x=>{const l=[['3S GROUP','#c4252e','#fff'],['3S MEDIA','#10161f','#FE9E1D'],['3S WORK','#c4252e','#fff'],['3S STUDIO','#10161f','#7fe3ea'],['3S ADS','#c4252e','#fff'],['3S TECH','#10161f','#7ec98a'],['3S ACADEMY','#c4252e','#fff'],['3S VIRTUAL OFFICE','#10161f','#fff']];l.forEach(([t,b,c],i)=>{x.fillStyle=b;x.fillRect(i*256,0,256,48);x.fillStyle=c;x.textAlign='center';x.textBaseline='middle';fit(x,t,32,800,230);x.fillText(t,i*256+128,26)})});ads.side=THREE.DoubleSide;ads.map.wrapS=THREE.RepeatWrapping;
 const strips=(a,b,to)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1])/64;quad(ads,[a[0],.35,a[1]],[b[0],.35,b[1]],[b[0],1.75,b[1]],[a[0],1.75,a[1]],to,[[0,0],[L,0],[L,1],[0,1]])};strips([-54,-37.8],[54,-37.8],[0,0,1]);strips([49,39.4],[-54,39.4],[0,0,-1]);strips([55.4,-36],[55.4,32],[-1,0,0]);strips([-55.4,37],[-55.4,-36],[1,0,0]);
 [-1,1].forEach(k=>{box(brick,k*13,1.3,40.6,13,2.1,1.6);box(dark,k*13,3,40.8,13,.4,3);for(let i=0;i<7;i++)box(redC,k*13-5.4+i*1.8,1.6,39.9,1.1,1,.9);
  const x=k*52.5;[-3.66,3.66].forEach(z=>{beam(white,[x,.3,z],[x,2.8,z],.26);beam(white,[x+k*2,.3,z],[x+k*.8,2.8,z],.12);beam(white,[x,2.8,z],[x+k*.8,2.8,z],.12)});beam(white,[x,2.8,-3.66],[x,2.8,3.66],.26);beam(white,[x+k*2,.4,-3.66],[x+k*2,.4,3.66],.12);[-34,34].forEach(z=>{beam(white,[x,.3,z],[x,1.9,z],.12);box(redC,x-k*.5,1.7,z,.9,.6,.08)})});
 const net=new THREE.MeshBasicMaterial({map:tx(canvas(64,64,x=>{x.strokeStyle='#fff';x.lineWidth=3;for(let i=0;i<=64;i+=8){x.beginPath();x.moveTo(i,0);x.lineTo(i,64);x.moveTo(0,i);x.lineTo(64,i);x.stroke()}}),[1,1]),transparent:true,opacity:.6,depthWrite:false,side:THREE.DoubleSide});
 [-1,1].forEach(k=>{const x=k*52.5,a=x+k*.8,b=x+k*2;quad(net,[b,.35,-3.66],[b,.35,3.66],[a,2.8,3.66],[a,2.8,-3.66],[k,0,0],[[0,0],[3,0],[3,1],[0,1]]);quad(net,[x,2.8,-3.66],[x,2.8,3.66],[a,2.8,3.66],[a,2.8,-3.66],[0,1,0]);[-3.66,3.66].forEach(z=>quad(net,[x,.35,z],[b,.35,z],[a,2.8,z],[x,2.8,z],[0,0,z]))});
 panel(board('KHÁN ĐÀI BẮC · 3S GROUP','#f4f6f6','#c4252e'),0,34.95,-ZN-1.93,34,1.7,0,1);panel(board('KHÁN ĐÀI NAM','#f4f6f6','#c4252e'),0,16.35,ZS+2.93,24,1.7,0,-1);panel(board('KHÁN ĐÀI TÂY','#f4f6f6','#c4252e'),-X0-1.93,30.95,2,24,1.7,1,0);panel(board('KHÁN ĐÀI ĐÔNG','#f4f6f6','#c4252e'),X0+1.93,30.95,2,24,1.7,-1,0);

 /* ---------- put together ---------- */
 const build=(parent,scene,px,pz,k)=>{const g=new THREE.Group();g.position.set(px,0,pz);g.scale.setScalar(k);parent.add(g);
  const thin=new Set([lampM,net,ads,pave,conc,pitchM]);bags.forEach((b,m)=>{const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));const o=new THREE.Mesh(q,m);o.castShadow=!thin.has(m)&&!m.isMeshBasicMaterial;o.receiveShadow=true;if(m===net)o.renderOrder=3;g.add(o)});bags.clear();
  const live=new THREE.Group();live.userData.dyn=1;live.position.copy(g.position);live.scale.copy(g.scale);scene.add(live);
  /* supporters: body and head, moved by the graphics chip. uJ = joy after a goal, uV = a wave that runs round the ground */
  const uJ={value:0},uV={value:-9},cm=new THREE.MeshStandardMaterial({roughness:1,envMapIntensity:0});cm.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n#ifdef USE_COLOR\ntotalEmissiveRadiance*=vColor;\n#endif');s.uniforms.uW=wind;s.uniforms.uJ=uJ;s.uniforms.uV=uV;s.vertexShader='uniform float uW,uJ,uV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n{vec3 q=instanceMatrix[3].xyz;float a=q.x*1.3+q.z*2.1+q.y,w=atan(q.z,q.x)-uV;w=atan(sin(w),cos(w));transformed.y+=.13*abs(sin(uW*1.9+a))+uJ*.75*abs(sin(uW*7.+a))+.85*exp(-w*w*26.)*step(-8.,uV);transformed.x+=.07*sin(uW*1.1+a*1.7);}\n#endif')};
  const bg=new THREE.LatheGeometry([[0,0],[.52,.05],[.6,.75],[.34,1.2],[0,1.28]].map(p=>new THREE.Vector2(...p)),5),hg=new THREE.IcosahedronGeometry(.36,0);hg.computeVertexNormals();{const p=hg.attributes.position,n=hg.attributes.normal;for(let i=0;i<p.count;i++){const l=Math.hypot(p.getX(i),p.getY(i),p.getZ(i));n.setXYZ(i,p.getX(i)/l,p.getY(i)/l,p.getZ(i)/l)}}
  const body=new THREE.InstancedMesh(bg,cm,people.length),head=new THREE.InstancedMesh(hg,cm,people.length),mt=new THREE.Matrix4(),col=new THREE.Color(),RED=[0xd8343c,0xc7262e,0xb01f28,0xe04a50,0xd8343c,0xc7262e,0xf0ece6,0x2a2f3a],AWAY=[0xf0c63a,0xf0c63a,0x24468c,0xf5e6a0],SKN=[0xf1c9a5,0xe0ac7e,0xc68642,0x8d5524,0xffdbac],HAIR=[0x2b2220,0x4a3225,0x6b4a2f,0x1d1d22,0xc7262e];
  for(let i=people.length-1;i>0;i--){const j=rnd()*(i+1)|0;[people[i],people[j]]=[people[j],people[i]]}/* in any order, so the first part of the list is a thinner crowd everywhere */
  /* the lower north stand holds up the company's name */
  const tw=192,th=30,tc=canvas(tw,th,x=>{x.fillStyle='#000';x.fillRect(0,0,tw,th);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font=`800 35px ${F}`;/* one letter to a block of seats, so that no aisle cuts through it */[...'3S GROUP'].forEach((c,i)=>{x.save();x.translate(i*24+12,th*.55);x.scale(18.5/Math.max(9,x.measureText(c).width),1);x.fillText(c,0,0);x.restore()})}).getContext('2d').getImageData(0,0,tw,th).data;
  people.forEach(([x,y,z,o,s,ti,r,u],i)=>{const n=s==='N'&&!ti,on=n&&tc[((th-1-(r*th|0))*tw+(u*tw|0))*4]>110,away=s==='E'&&u>.78;body.setMatrixAt(i,mt.makeTranslation(x,y,z));head.setMatrixAt(i,mt.makeTranslation(x-o[0]*.08,y+1.5,z-o[1]*.08));body.setColorAt(i,col.copy(lin(on?0xffffff:n?RED[rnd()*3|0]:away?AWAY[rnd()*4|0]:RED[rnd()*8|0])));head.setColorAt(i,col.copy(lin(on?0xffffff:rnd()<.45?HAIR[rnd()*5|0]:SKN[rnd()*5|0])))});
  [body,head].forEach(q=>{q.frustumCulled=false;q.receiveShadow=true;live.add(q)});
  /* score screen under the north-west roof */
  const sc=cv(512,256),st=tx(sc),sm=new THREE.Mesh(new THREE.PlaneGeometry(17,8.5),new THREE.MeshBasicMaterial({map:st,toneMapped:false}));{const p=S.NW.a(.5,10);sm.position.set(p[0],27.4,p[1]);sm.rotation.order='YXZ';sm.rotation.y=PI/4;sm.rotation.x=.12;live.add(sm);const f=new THREE.Mesh(new THREE.BoxGeometry(18,9.4,.8),M(0x1b2027));f.position.z=-.5;sm.add(f)}
  const draw=(a,b,min,msg)=>{const x=sc.getContext('2d');x.fillStyle='#0c111d';x.fillRect(0,0,512,256);x.fillStyle='#c4252e';x.fillRect(0,0,512,54);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';fit(x,msg||'3S STADIUM',34,800,480);x.fillText(msg||'3S STADIUM',256,29);x.font=`800 104px ${F}`;x.fillText(a+' – '+b,256,138);x.font=`700 34px ${F}`;x.fillStyle='#ff9aa0';x.fillText('3S',70,140);x.fillStyle='#f0c63a';x.fillText('FC',442,140);x.fillStyle='#7fe3ea';x.fillText(min+"'",256,222);st.needsUpdate=true};draw(0,0,1);
  const ball=new THREE.Mesh(new THREE.IcosahedronGeometry(.42,1),M(0xffffff));ball.position.y=.8;live.add(ball);

  const {G,pl,play}=match(),view={wave:12,shown:''};
  /* put(i, x, z, turn, step) draws person i in world measures */
  const step=(dt,put,still)=>{if(!still){for(let r=Math.min(.25,dt);r>0;r-=.05)play(Math.min(.05,r));const m=Math.min(90,G.min|0),t=G.a+'|'+G.b+'|'+m+'|'+(G.cel>0);if(t!==view.shown){view.shown=t;draw(G.a,G.b,m,G.cel>0?'VÀO! '+(G.star.j?'FC':'3S')+' GHI BÀN':'')}
   /* every now and then a wave runs round the stands */
   view.wave-=dt;if(view.wave<0){uV.value=view.wave<-9?-9:PI-(-view.wave/9)*PI*2.2;if(view.wave<-9)view.wave=22+Math.random()*26}uJ.value+=(G.joy-uJ.value)*Math.min(1,dt*5);ball.position.set(G.x,G.y,G.z);ball.rotation.x+=dt*5}pl.forEach((p,i)=>put(i,px+p.x*k,pz+p.z*k,p.r,p.ph,Math.hypot(p.vx,p.vz)))};
  const inside=(X,Z,q)=>{if(Math.abs(X)<X0-.5-q&&Z>-ZN+.4+q&&Z<ZS-.4-q)return false;const a=(X-X0+Z-ZS)*Q,b=(X-X0-Z+ZS)*Q;if(a>-9&&a<DC+q+8&&Math.abs(b)<g2-q)return false;
   const dx=Math.max(Math.abs(X)-X0,0);if(Z>ZE){const d=Math.hypot(dx,Z-ZS);return d<(Math.abs(X)<66?DS:DC)+q}if(Z<-ZN){const dz=-Z-ZN,d=Math.hypot(dx,dz),t=dx&&dz?Math.abs(Math.atan2(dx,dz)-PI/4):1;return d<(Math.abs(X)<61?67.6:t<.23?66.5:DN+1.6)+q}return dx<(X>0?(Math.abs(Z)<35?70:63):68)+q};
  const lane=(X,Z,a0,a1)=>{const a=(X-X0+Z-ZS)*Q;return a>a0&&a<a1&&Math.abs(X-X0-Z+ZS)*Q<g2+1};
  const far=d=>{const n=Math.round(people.length*(d>260?.3:d>150?.55:1));if(body.count!==n){body.count=n;head.count=n}head.visible=d<420};
  return{group:g,live,x:px,z:pz,k,G,far,people:people.length,players:pl.length,step,hit:(x,z,r)=>inside((x-px)/k,(z-pz)/k,r/k),over:(x,z)=>{const X=(x-px)/k,Z=(z-pz)/k;return Math.abs(X)<128&&Z>-110&&Z<95&&inside(X,Z,0)||Math.abs(X)<X0&&Z>-ZN&&Z<ZS},
   rim:RIM.filter((p,i)=>i%3===0||i>RIM.length-2).map(([a,b])=>[px+a*k,pz+b*k]),field:[[-52.5,-34],[52.5,-34],[52.5,34],[-52.5,34]].map(([a,b])=>[px+a*k,pz+b*k]),
   /* n = 0 day … 1 night */
   night:n=>{glass.emissiveIntensity=n*.95;pitchM.emissiveIntensity=n*.62;lampM.emissiveIntensity=.1+n*3.3;signs.forEach(m=>m.emissiveIntensity=n);cm.emissive.setHex(0xffffff).multiplyScalar(n*.62);seatM.emissive.setHex(0x3a0a0d).multiplyScalar(n);[clear,white,steel].forEach((m,i)=>m.emissive.setHex([0x59646c,0x30343a,0x1c2026][i]).multiplyScalar(n))},
   /* how far the camera may stand from a person at f, looking along f → c, without a stand or a roof coming in between; in the tunnel it has to stay low */
   room:(f,c,max)=>{const X=(f[0]-px)/k,Z=(f[2]-pz)/k;if(!(Math.abs(X)<X0&&Z>-ZN&&Z<ZS))return max;const d=[c.x-f[0],c.y-f[1],c.z-f[2]],l=Math.hypot(...d)||1;for(let t=2.6;t<max;t+=.3){const x=X+d[0]/l*t/k,z=Z+d[2]/l*t/k;if((x<-X0+1||x>X0-1||z<-ZN+1||z>ZS-1)&&!lane(x,z,-9,200))return Math.max(2.6,t-.3)}return max},
   low:(f,c)=>lane((f[0]-px)/k,(f[2]-pz)/k,-2,DC+5)||lane((c.x-px)/k,(c.z-pz)/k,-2,DC+5)}};
 const signs=new Set();bags.forEach((b,m)=>{if(m.alphaTest&&m.emissiveMap===m.map)signs.add(m)});
 return{build}};
root.Arena3S.match=match;
/* the real ground in metres, for the drawing above and for the check that every proportion is kept */
root.Arena3S.REAL={pitch:[105,68],north:{height:42,rows:3,back:107},east:{height:37,edge:126},west:{height:37,edge:-124},south:{height:18,back:91},fins:52,overall:[250,198]};
})(typeof window!=='undefined'?window:globalThis);
