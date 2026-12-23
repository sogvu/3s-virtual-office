/* 3S Office art kit: procedural people, cars, trees, office furniture and PBR textures (no external assets). */
(function(){'use strict';
window.Art3S=function(THREE,o){
const V3=THREE.Vector3,aniso=o.aniso||4,low=!!o.small;
let sd=o.seed||7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const lin=h=>new THREE.Color(h).convertSRGBToLinear();

/* ---------- textures ---------- */
/* tileable value noise: per = lattice cells per tile */
const vnoise=per=>{const g=new Float32Array(per*per);for(let i=0;i<g.length;i++)g[i]=rnd();return(u,v)=>{u*=per;v*=per;const i=Math.floor(u),j=Math.floor(v);let a=u-i,b=v-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const q=(x,y)=>g[((y%per+per)%per)*per+((x%per+per)%per)];return mix(mix(q(i,j),q(i+1,j),a),mix(q(i,j+1),q(i+1,j+1),a),b)}};
const fbm=(per,n=4)=>{const L=[];for(let k=0;k<n;k++)L.push(vnoise(per<<k));return(u,v)=>{let s=0,a=.5,t=0;for(const f of L){s+=f(u,v)*a;t+=a;a*=.5}return s/t}};
const mkTex=(c,srgb=true)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=aniso;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
/* pixel painter: f(u,v) -> [r,g,b(0..255),height] ; returns {map,nor} */
const paint=(n,f,str,wantMap=true)=>{const a=cv(n,n),x=a.getContext('2d'),im=x.createImageData(n,n),H=new Float32Array(n*n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=f(i/n,j/n,i,j),k=(j*n+i)*4;im.data[k]=q[0];im.data[k+1]=q[1];im.data[k+2]=q[2];im.data[k+3]=255;H[j*n+i]=q[3]}
 x.putImageData(im,0,0);const r={c:a,map:wantMap?mkTex(a):null};
 if(str){const b=cv(n,n),y=b.getContext('2d'),m=y.createImageData(n,n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const h=(p,q)=>H[((q+n)%n)*n+((p+n)%n)],dx=(h(i+1,j)-h(i-1,j))*str,dy=(h(i,j+1)-h(i,j-1))*str,l=1/Math.sqrt(dx*dx+dy*dy+1),k=(j*n+i)*4;m.data[k]=(-dx*l*.5+.5)*255;m.data[k+1]=(dy*l*.5+.5)*255;m.data[k+2]=(l*.5+.5)*255;m.data[k+3]=255}y.putImageData(m,0,0);r.nor=mkTex(b,false)}
 return r};
const N=low?256:512,T={},lazy={
 /* oak veneer: grain runs along u */
 oak(){const f=fbm(4,4),g=vnoise(8),s=vnoise(64);return paint(N,(u,v)=>{const w=f(u,v)*.35+v*7,r=Math.abs((w+g(u*.5,v)*.6)%1-.5)*2,p=s(u*.25,v*4),k=.62+.3*r*.5+.14*p-.1*(p>.86?1:0);return[196*k+22,150*k+14,104*k+8,k*.6]},1.1)},
 walnut(){const f=fbm(4,4),g=vnoise(8),s=vnoise(64);return paint(N,(u,v)=>{const w=f(u,v)*.4+v*6,r=Math.abs((w+g(u*.5,v)*.7)%1-.5)*2,p=s(u*.25,v*4),k=.5+.42*r*.6+.16*p;return[122*k+16,80*k+10,54*k+8,k*.6]},1.1)},
 /* herringbone-free plank floor, 8 rows with staggered joints */
 plank(){const f=fbm(8,3),s=vnoise(128),off=[...Array(8)].map(()=>rnd()),tn=[...Array(24)].map(()=>rnd());return paint(N,(u,v)=>{const r=Math.floor(v*8),uu=(u+off[r])%1,c=Math.floor(uu*3),du=(uu*3)%1,dv=(v*8)%1,e=Math.min(du*N/3,(1-du)*N/3,dv*N/8,(1-dv)*N/8),gap=e<1.6?0:1,t=tn[r*3+c],w=Math.abs((f(u*.5,v*1.5)*5+t*7)%1-.5)*2,k=(.68+.16*t+.14*w+.1*s(u*.12,v))*(gap?1:.42);return[198*k+16,152*k+10,108*k+6,gap*.8+w*.12]},1.6)},
 /* large-format porcelain tile with soft veins, 2x2 tiles per texture */
 porcelain(){const f=fbm(3,5),g=fbm(5,4);return paint(N,(u,v)=>{const a=(u*2)%1,b=(v*2)%1,e=Math.min(a,1-a,b,1-b)*N/2,j=e<1.5?0:1,w=1-Math.abs(f(u,v)-.5)*2,vein=Math.pow(cl(w),18)*.10,k=(.93-.07*g(u,v)-vein)*(j?1:.72);return[232*k,230*k,226*k,j]},.9)},
 carpet(){const f=fbm(8,3),s=vnoise(N>>1);return paint(N,(u,v)=>{const t=(Math.floor(u*2)+Math.floor(v*2))%2,a=(u*2)%1,b=(v*2)%1,e=Math.min(a,1-a,b,1-b)*N/2<1?0.8:1,l=(t?Math.sin(u*Math.PI*2*48):Math.sin(v*Math.PI*2*48))*.05,q=s(u,v),k=(.72+.2*q+l+(f(u,v)-.5)*.16)*e;return[k*255,k*255,k*255,q]},1.5)},
 fabric(){const s=vnoise(N>>1),f=fbm(6,3);return paint(256,(u,v)=>{const a=Math.sin(u*Math.PI*2*32),b=Math.sin(v*Math.PI*2*32),w=(Math.floor(u*32)+Math.floor(v*32))%2?Math.abs(a):Math.abs(b),k=.74+.2*w+.08*s(u,v)+(f(u,v)-.5)*.1;return[k*255,k*255,k*255,w]},1.2)},
 /* knitted mesh used on ergonomic chair backs */
 mesh(){return paint(128,(u,v)=>{const a=Math.sin(u*Math.PI*2*16),b=Math.sin(v*Math.PI*2*16+(Math.floor(u*16)%2)*Math.PI),h=cl(a*b*1.6+.25),k=1-.75*h;return[k*255,k*255,k*255,k]},1)},
 plaster(){const f=fbm(6,5),s=vnoise(128);return paint(N,(u,v)=>{const q=f(u,v),k=.955+.045*q;return[k*255,k*255,k*253,q*.9+s(u,v)*.35]},1.0)},
 concrete(){const f=fbm(3,6),s=vnoise(200>N/2?N/2:200);return paint(N,(u,v)=>{const q=f(u,v),p=s(u,v),k=.72+.28*q-(p>.965?.16:0);return[k*250,k*250,k*248,q-(p>.965?.5:0)]},1.1)},
 bark(){const f=fbm(4,4),g=vnoise(16);return paint(256,(u,v)=>{const w=Math.abs((u*14+f(u,v*.5)*3.2)%1-.5)*2,q=g(u,v*2),h=cl(w*1.5-.2)*(.7+.3*q),k=.32+.62*h;return[118*k+14,96*k+11,74*k+8,h]},2.6)},
 grass(){const f=fbm(4,5),s=vnoise(N>>1),s2=vnoise(N>>2);return paint(N,(u,v)=>{const q=f(u,v),p=s(u,v),r=s2(v,u),k=.55+.5*p*.8+.25*(q-.5),y=cl(q*1.3-.35)*.4;return[(74+y*70)*k+r*14,(112+y*36)*k+r*18,(44+y*18)*k+r*4,p]},1.6)},
 asphalt(){const f=fbm(4,5),s=vnoise(N>>1);return paint(N,(u,v)=>{const q=f(u,v),p=s(u,v),k=.75+.35*p+.25*(q-.5)-(p<.1?.2:0);return[66*k,69*k,73*k,p]},1.5)}
};
const tex=k=>T[k]||(T[k]=lazy[k]());
/* leaf-cluster cards: soft alpha twigs with many small leaves */
const leafCard=(kind)=>{const n=low?256:512,c=cv(n,n),x=c.getContext('2d'),pal={green:['#3f6b2c','#4f8036','#2f5a25','#66943f','#77a548','#3a6a2f'],deep:['#2a5630','#356b3a','#234a2a','#478048','#2f6238'],red:['#c8391f','#e05a2a','#a82a1c','#f07a3a','#d94a24'],violet:['#8d6cc4','#a585d8','#7454ad','#b99ae4','#9a78cf'],lime:['#7da33c','#93b84c','#6a8f33','#a7c95e','#86ac42']}[kind]||['#3f6b2c'];
 const leaf=(px,py,a,L,W,col)=>{x.save();x.translate(px,py);x.rotate(a);const g=x.createLinearGradient(0,-W,0,W);g.addColorStop(0,col);g.addColorStop(.5,col);g.addColorStop(1,'rgba(10,26,8,1)');x.fillStyle=col;x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(L*.45,-W,L,0);x.quadraticCurveTo(L*.45,W,0,0);x.fill();x.globalAlpha=.28;x.fillStyle='#0c1c08';x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(L*.45,W,L,0);x.lineTo(0,0);x.fill();x.globalAlpha=.35;x.strokeStyle='#e8f2c8';x.lineWidth=Math.max(.8,n/420);x.beginPath();x.moveTo(0,0);x.lineTo(L*.92,0);x.stroke();x.restore()};
 for(let b=0;b<15;b++){const a0=b/15*Math.PI*2+rnd()*.4,L=n*(.30+rnd()*.14);x.strokeStyle='#4a3a22';x.lineWidth=n/170;x.beginPath();x.moveTo(n/2,n/2);const ex=n/2+Math.cos(a0)*L,ey=n/2+Math.sin(a0)*L;x.lineTo(ex,ey);x.stroke();
  for(let k=0;k<13;k++){const t=.12+k/13*.95,px=n/2+Math.cos(a0)*L*t,py=n/2+Math.sin(a0)*L*t,s=k%2?1:-1;leaf(px,py,a0+s*(.75+rnd()*.5),n*(.075+rnd()*.045),n*(.022+rnd()*.012),pal[rnd()*pal.length|0])}}
 return solidEdge(c)};
/* spread leaf colour into transparent texels so mip-maps do not get dark halos */
const solidEdge=c=>{const n=c.width,h=c.height,x=c.getContext('2d'),bg=cv(n,h),y=bg.getContext('2d');for(const r of [24,12,6,3,1])for(let k=0;k<6;k++){const a=k/6*6.283;y.drawImage(c,Math.cos(a)*r,Math.sin(a)*r)}y.drawImage(c,0,0);const A=x.getImageData(0,0,n,h),Bd=y.getImageData(0,0,n,h);for(let i=0;i<A.data.length;i+=4){if(A.data[i+3]<250){const q=Bd.data[i+3]>40;A.data[i]=q?Bd.data[i]:60;A.data[i+1]=q?Bd.data[i+1]:90;A.data[i+2]=q?Bd.data[i+2]:40;A.data[i+3]=Math.max(A.data[i+3],2)}}x.putImageData(A,0,0);return c};
const needleCard=()=>{const n=256,c=cv(n,n),x=c.getContext('2d');x.lineCap='round';const br=(x0,y0,x1,y1,w)=>{x.strokeStyle='#54412a';x.lineWidth=w;x.beginPath();x.moveTo(x0,y0);x.lineTo(x1,y1);x.stroke();const a=Math.atan2(y1-y0,x1-x0),L=Math.hypot(x1-x0,y1-y0);for(let k=0;k<L/2.2;k++){const t=k/(L/2.2),px=x0+(x1-x0)*t,py=y0+(y1-y0)*t;[-1,1].forEach(s=>{x.strokeStyle=['#1f4a30','#2b5e3a','#3a7046','#234f33'][rnd()*4|0];x.lineWidth=2;const b=a+s*(.7+rnd()*.3),l=n*.055*(1-t*.4);x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(b)*l,py+Math.sin(b)*l);x.stroke()})}};
 br(n/2,2,n/2,n-12,4);for(let i=0;i<9;i++){const t=.08+i*.095,L=n*.44*(1-t*.75);[-1,1].forEach(s=>br(n/2,n*t,n/2+s*L*.86,n*t+L*.6,2.5))}return solidEdge(c)};
const frondCard=()=>{const w=512,h=128,c=cv(w,h),x=c.getContext('2d');for(let k=0;k<70;k++){const t=k/70,px=6+t*(w-20),L=h*.49*Math.pow(Math.sin(Math.PI*Math.min(1,t*.86+.12)),.6);[-1,1].forEach(s=>{x.fillStyle=['#4d7f36','#5b9040','#3f6e2e','#6ba04a'][rnd()*4|0];x.beginPath();x.moveTo(px-2.5,h/2);x.quadraticCurveTo(px+L*.25,h/2+s*L*.55,px+L*.62,h/2+s*L);x.quadraticCurveTo(px+L*.4,h/2+s*L*.5,px+4.5,h/2);x.fill()})}x.strokeStyle='#8a9a4a';x.lineWidth=4;x.beginPath();x.moveTo(0,h/2);x.lineTo(w-8,h/2);x.stroke();return solidEdge(c)};
const leafC={},cardTex=k=>leafC[k]||(leafC[k]=(()=>{const t=new THREE.CanvasTexture(k==='needle'?needleCard():k==='frond'?frondCard():leafCard(k));t.encoding=THREE.sRGBEncoding;t.anisotropy=aniso;return t})());
const wind={value:0};
const foliage={};
const leafMat=(kind,tint=0xffffff)=>foliage[kind+tint]||(foliage[kind+tint]=(()=>{const t=cardTex(kind),m=new THREE.MeshStandardMaterial({map:t,color:tint,alphaTest:.42,side:THREE.DoubleSide,roughness:.82,metalness:0,envMapIntensity:.45,vertexColors:true});
 m.onBeforeCompile=s=>{s.uniforms.uW=wind;s.vertexShader='uniform float uW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{float a=uW*1.3+position.x*.35+position.z*.27;float k=.022*(uv.y+.3);transformed.x+=sin(a)*k+sin(a*2.7+position.y*2.)*k*.5;transformed.z+=cos(a*.9)*k;}');
  /* light leaks through leaves; keep normals facing the viewer side consistent so both faces shade the same */
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.10,.13,.04);')};
 m.userData.noAO=1;m.userData.depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:t,alphaTest:.42,side:THREE.DoubleSide});return m})());

/* ---------- geometry helpers ---------- */
const v=new V3(),v2=new V3(),nm=new THREE.Matrix3();let LQ=0;/* 1 while building low-detail templates */
const qs=(n,k,m)=>LQ?Math.max(m,Math.round(n*k)):n;
class Acc{constructor(){this.p=[];this.n=[];this.u=[];this.t=[];this.s=[];this.a=[];this.i=[]}
 add(g,tag=0,rough=.8,kind=0,m=null,shade=1){const P=g.attributes.position,Nn=g.attributes.normal,U=g.attributes.uv,b=this.p.length/3;if(m)nm.getNormalMatrix(m);
  for(let k=0;k<P.count;k++){v.fromBufferAttribute(P,k);v2.fromBufferAttribute(Nn,k);if(m){v.applyMatrix4(m);v2.applyMatrix3(nm).normalize()}this.p.push(v.x,v.y,v.z);this.n.push(v2.x,v2.y,v2.z);this.u.push(U?U.getX(k):0,U?U.getY(k):0);this.t.push(typeof tag==='function'?tag(v.x,v.y,v.z):tag);this.s.push(typeof shade==='function'?shade(v.x,v.y,v.z,v2):shade);this.a.push(rough,kind)}
  if(g.index)for(let k=0;k<g.index.count;k++)this.i.push(b+g.index.getX(k));else for(let k=0;k<P.count;k++)this.i.push(b+k);return this}
 build(){const f=(a,n)=>new THREE.BufferAttribute(new Float32Array(a),n);return{pos:f(this.p,3),nor:f(this.n,3),uv:f(this.u,2),ar:f(this.a,2),idx:new THREE.BufferAttribute(new Uint32Array(this.i),1),t:this.t,s:this.s}}}
const TM4=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new THREE.Matrix4().compose(new V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new V3(sx,sy,sz));
/* template + palette -> geometry that shares positions and owns only its colours */
const inst=(tp,pal)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',tp.pos);g.setAttribute('normal',tp.nor);g.setAttribute('uv',tp.uv);g.setAttribute('aR',tp.ar);g.setIndex(tp.idx);const n=tp.t.length,c=new Float32Array(n*3);for(let k=0;k<n;k++){const q=pal[tp.t[k]]||pal[0],s=tp.s[k];c[k*3]=q.r*s;c[k*3+1]=q.g*s;c[k*3+2]=q.b*s}g.setAttribute('color',new THREE.BufferAttribute(c,3));if(!tp.bs){g.computeBoundingSphere();tp.bs=g.boundingSphere}g.boundingSphere=tp.bs;return g};
/* closed loops -> smooth skin */
const skin=(rows,caps=3)=>{const m=rows[0].length,p=[],u=[],ix=[];rows.forEach((r,j)=>{for(let i=0;i<=m;i++){const q=r[i%m];p.push(q[0],q[1],q[2]);u.push(i/m,j/(rows.length-1))}});const W=m+1;
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<m;i++){const a=j*W+i,b=a+1,c=a+W,d=c+1;ix.push(a,b,c,b,d,c)}
 const g=new THREE.BufferGeometry();const side=p.length/3;
 const cap=(r,top)=>{const b=p.length/3;let cx=0,cy=0,cz=0;r.forEach(q=>{cx+=q[0]/m;cy+=q[1]/m;cz+=q[2]/m});p.push(cx,cy,cz);u.push(.5,.5);r.forEach(q=>{p.push(q[0],q[1],q[2]);u.push(.5,.5)});for(let i=0;i<m;i++){const a=b+1+i,c=b+1+(i+1)%m;top?ix.push(b,a,c):ix.push(b,c,a)}};
 if(caps&1)cap(rows[0],false);if(caps&2)cap(rows[rows.length-1],true);
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();
 const N0=g.attributes.normal;for(let j=0;j<rows.length;j++){const a=j*W,b=a+m;v.set(N0.getX(a)+N0.getX(b),N0.getY(a)+N0.getY(b),N0.getZ(a)+N0.getZ(b)).normalize();N0.setXYZ(a,v.x,v.y,v.z);N0.setXYZ(b,v.x,v.y,v.z)}return g};
/* keys [y,rx,rz,cx,cz] interpolated smoothly; f may push points around */
const keyAt=(K,y)=>{let i=0;while(i<K.length-2&&y>K[i+1][0])i++;const a=K[i],b=K[i+1],p=K[Math.max(0,i-1)],q=K[Math.min(K.length-1,i+2)],t=cl((y-a[0])/((b[0]-a[0])||1)),t2=t*t,t3=t2*t;return[1,2,3,4].map(k=>{const A=a[k]||0,Bb=b[k]||0,ta=(Bb-(p[k]||0))/((b[0]-p[0])||1)*(b[0]-a[0]),tb=((q[k]||0)-A)/((q[0]-a[0])||1)*(b[0]-a[0]);return(2*t3-3*t2+1)*A+(t3-2*t2+t)*ta+(-2*t3+3*t2)*Bb+(t3-t2)*tb})};
const loft=(K,seg,steps,e=2,f=null,caps=3)=>{seg=qs(seg,.45,6);steps=qs(steps,.45,Math.min(steps,3));const y0=K[0][0],y1=K[K.length-1][0],rows=[];for(let j=0;j<=steps;j++){const y=y0+(y1-y0)*j/steps,[rx,rz,cx,cz]=keyAt(K,y),r=[];for(let i=0;i<seg;i++){const a=-Math.PI+i/seg*Math.PI*2,s=Math.sin(a),c=Math.cos(a),pw=z=>Math.sign(z)*Math.pow(Math.abs(z),2/e);let q=[cx+rx*pw(s),y,cz+rz*pw(c)];if(f)q=f(q,a,y)||q;r.push(q)}rows.push(r)}return skin(rows,caps)};
/* (theta 0..tMax, phi) surface */
const dome=(fn,ws,hs,t0,t1)=>{ws=qs(ws,.34,8);hs=qs(hs,.4,6);const p=[],u=[],ix=[],W=ws+1;for(let j=0;j<=hs;j++)for(let i=0;i<=ws;i++){const q=fn(t0+(t1-t0)*j/hs,-Math.PI+i/ws*Math.PI*2);p.push(q[0],q[1],q[2]);u.push(i/ws,1-j/hs)}for(let j=0;j<hs;j++)for(let i=0;i<ws;i++){const a=j*W+i,b=a+1,c=a+W,d=c+1;ix.push(a,c,b,b,c,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();const Nn=g.attributes.normal;for(let j=0;j<=hs;j++){const a=j*W,b=a+ws;v.set(Nn.getX(a)+Nn.getX(b),Nn.getY(a)+Nn.getY(b),Nn.getZ(a)+Nn.getZ(b)).normalize();Nn.setXYZ(a,v.x,v.y,v.z);Nn.setXYZ(b,v.x,v.y,v.z)}if(t0===0)for(let i=0;i<=ws;i++)Nn.setXYZ(i,0,1,0);return g};
const sph=(r,w=10,h=8)=>new THREE.SphereGeometry(r,qs(w,.5,5),qs(h,.5,4)),box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),cyl=(a,b,h,s=12)=>new THREE.CylinderGeometry(a,b,h,s);
const tube=(pts,r,seg=8,rs=6)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new V3(...p))),qs(seg,.35,2),r,qs(rs,.6,3),false);
/* weld by position, smooth across faces closer than `deg` */
const crease=(g0,deg)=>{const g=g0.index?g0.toNonIndexed():g0,P=g.attributes.position,n=P.count,F=[],cs=Math.cos(deg*Math.PI/180),mp=new Map(),a=new V3(),b=new V3(),c=new V3();
 for(let i=0;i<n;i+=3){a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,i+1);c.fromBufferAttribute(P,i+2);b.sub(a);c.sub(a);const f=b.clone().cross(c);F.push(f);for(let k=0;k<3;k++){const ky=Math.round(P.getX(i+k)*2e3)+'_'+Math.round(P.getY(i+k)*2e3)+'_'+Math.round(P.getZ(i+k)*2e3);let l=mp.get(ky);if(!l)mp.set(ky,l=[]);l.push(i+k)}}
 const U=F.map(f=>f.clone().normalize()),Nn=new Float32Array(n*3);mp.forEach(l=>l.forEach(i=>{const u=U[i/3|0];v.set(0,0,0);l.forEach(j=>{const w=j/3|0;if(U[w].dot(u)>cs)v.add(F[w])});v.normalize();Nn[i*3]=v.x;Nn[i*3+1]=v.y;Nn[i*3+2]=v.z}));g.setAttribute('normal',new THREE.BufferAttribute(Nn,3));return g};

/* one shared material for people / detailed props: vertex colour + per-vertex roughness, >0 = skin glow, <0 = metal */
const bodyM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,envMapIntensity:.62});
bodyM.onBeforeCompile=s=>{s.vertexShader='attribute vec2 aR;varying vec2 vAR;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAR=aR;');
 s.fragmentShader='varying vec2 vAR;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=vAR.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=max(0.,-vAR.y);').replace('#include <aomap_fragment>','#include <aomap_fragment>\n{float sk=max(0.,vAR.y);float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);reflectedLight.indirectDiffuse+=diffuseColor.rgb*sk*(vec3(.10,.03,.02)+vec3(.30,.12,.08)*fr);}')};

/* ---------- people ---------- */
/* palette slots */
const K={skin:0,hair:1,top:2,shirt:3,pants:4,shoe:5,white:6,iris:7,black:8,lips:9,accent:10,metal:11,sole:12,card:13};
const faceX=(y)=>{const t=Math.max(0,-y);return .0765*(1-.30*Math.pow(t,1.5))};
const gau=(x,y,a,b,s)=>Math.exp(-((x-a)*(x-a)+(y-b)*(y-b))/(2*s*s));
const headPt=(th,ph)=>{const cy=Math.cos(th),st=Math.pow(Math.max(0,Math.sin(th)),.84),sx=st*Math.sin(ph),sz=st*Math.cos(ph),t=Math.max(0,-cy);let x=faceX(cy)*sx,Y=(cy>0?.112:.118)*cy,z=sz>0?.092*sz*(1-.08*t):.101*sz*(1-.36*t);z+=.012*sm(.25,1,t);
 if(sz>0){const ax=Math.abs(x);z-=.0075*gau(ax,Y,.031,.009,.0125);z+=.0042*Math.exp(-Math.pow((Y-.031)/.009,2))*Math.exp(-Math.pow(x/.045,2));z+=.0045*gau(x,Y,0,-.057,.017);z+=.0065*gau(x,Y,0,-.1,.014);z+=.0035*gau(ax,Y,.042,-.02,.015);z-=.002*gau(ax,Y,.05,-.05,.016)}return[x,Y,z]};
const faceZ=(x,y)=>{const c=cl(y/.118,-1,1),th=Math.acos(c),s=cl(x/(faceX(c)*Math.max(.05,Math.pow(Math.sin(th),.84))),-1,1);return headPt(th,Math.asin(s))[2]};
const TPL={},tp=(k,f)=>{k=(LQ?'~':'')+k;return TPL[k]||(TPL[k]=f())};
const strandS=(ph,th,k)=>.55+.75*Math.abs(Math.sin(ph*k+Math.sin(th*5)*1.4))*(.7+.3*Math.sin(ph*k*2.7+th*9));
const hairLim=(a,h=.335)=>a<.75?(h+(.335-h)*.35*sm(.1,.75,a))*Math.PI:a<1.25?mix(h+(.335-h)*.35,.50,sm(.75,1.25,a))*Math.PI:a<1.75?mix(.50,.60,sm(1.25,1.75,a))*Math.PI:mix(.60,.71,sm(1.75,2.5,a))*Math.PI;
const headT=(style)=>tp('head'+style,()=>{const A=new Acc();
 A.add(dome(headPt,30,24,0,Math.PI),K.skin,.56,1,null,(x,y,z)=>{const ax=Math.abs(x);return 1-.22*sm(-.085,-.118,y)*(z<.07?1:.3)-.16*gau(ax,y,.031,.006,.012)*(z>0?1:0)+.03*gau(ax,y,.044,-.03,.02)});
 const buzz=style==='buzz',lng=style==='long'||style==='bob',tied=style==='bun'||style==='pony',side=style==='side',curl=style==='curly';
 const HL=style==='bob'?.34:style==='long'?.285:tied?.27:buzz?.262:.258;const T0=buzz?.0055:tied?.0095:lng?.016:curl?.026:.021;
 A.add(dome((th,ph)=>{const a=Math.abs(ph),b=headPt(th,ph),L=hairLim(a,HL)-(style==='short'&&a<.6?.03*Math.sin(ph*9+1):0),k=sm(0,buzz?.06:.17,L-th),up=Math.cos(th),l=Math.hypot(...b)||1;let d=T0*(buzz||tied||lng?1:mix(.42,1,sm(-.05,.75,up)));
   if(!buzz&&!tied&&!lng&&!curl)d+=.013*Math.exp(-Math.pow((th-.20*Math.PI)/.2,2))*(a<1?1:0)*(1-a*.6);if(side)d+=.008*Math.sin(ph-.5)*up;if(lng||side)d-=.006*Math.exp(-Math.pow((ph-(side?.45:.12))/.07,2))*(up>.3?1:0);
   if(curl)d+=.006*Math.sin(ph*11+th*7)*Math.sin(th*13);d+=(buzz?.0008:.0024)*Math.sin(ph*15+Math.sin(th*5)*1.6)+(buzz?0:.0012)*Math.sin(ph*9-th*11);d=k>0?d*k:-.006*sm(0,.12,th-L);return[b[0]*(1+d/l),b[1]*(1+d/l),b[2]*(1+d/l)]},60,24,0,.80*Math.PI),K.hair,.52,0,null,(x,y,z)=>strandS(Math.atan2(x,z),Math.acos(cl(y/.13,-1,1)),17));
 if(lng){const bot=style==='bob'?-.105:-.215,rows=[];for(let j=0;j<=10;j++){const t=j/10,y=mix(bot,.05,t),o1=[],i1=[],spread=1-.12*Math.sin(t*3);for(let i=0;i<=18;i++){const a=1.02+i/18*(2*Math.PI-2.04),w=.0035*Math.sin(a*13+y*30),r=1-.10*Math.pow(1-t,2)*(style==='bob'?-.6:1),px=Math.sin(a),pz=Math.cos(a);const fr=sm(.95,1.5,Math.min(a,6.2832-a));o1.push([px*(.0905+w)*r*spread,y+.02*(1-t)*(1-fr),pz*(.110+w)*r-.008]);i1.push([px*(.074-.02*(1-t))*r*spread,y,pz*(.09-.02*(1-t))*r-.008])}rows.push([...o1,...i1.reverse()])}
  A.add(skin(rows,3),K.hair,.5,0,null,(x,y,z)=>strandS(Math.atan2(x,z),y*8,15))}
 if(style==='bun'){A.add(dome((th,ph)=>{const r=.043+.003*Math.sin(ph*5+th*6);return[r*Math.sin(th)*Math.sin(ph),r*.85*Math.cos(th),r*Math.sin(th)*Math.cos(ph)]},16,10,0,Math.PI),K.hair,.5,0,TM4(0,.098,-.083),(x,y,z)=>strandS(Math.atan2(x,z+.083),y*20,9))}
 if(style==='pony'){A.add(loft([[-.22,.004,.004,0,-.150],[-.17,.017,.015,0,-.152],[-.08,.026,.022,0,-.146],[0,.025,.022,0,-.132],[.045,.014,.013,0,-.104]],12,14,2,(q,a,y)=>[q[0]*(1+.1*Math.sin(a*5)),y,q[2]]),K.hair,.5,0,null,(x,y,z)=>strandS(Math.atan2(x,z+.14),y*9,7))}
 /* ears */
 if(!lng)[-1,1].forEach(s=>{A.add(sph(1,10,8),K.skin,.58,1,TM4(s*.0765,-.006,-.008,.12,s*.35,s*-.08,.0075,.031,.0185),.93);A.add(sph(1,8,6),K.skin,.7,1,TM4(s*.0805,-.004,-.004,.12,s*.35,s*-.08,.005,.019,.010),.62)});
 return A.build()});
const faceT=(gl,phones)=>tp('face'+gl+phones,()=>{const A=new Acc(),f0=faceZ(0,-.02);
 /* nose */
 A.add(loft([[-.0365,.0035,.004,0,f0+.002],[-.0325,.0105,.0125,0,f0+.003],[-.026,.0118,.0185,0,f0+.002],[-.014,.0078,.0135,0,f0+.001],[0,.0058,.0085,0,faceZ(0,0)],[.016,.0045,.003,0,faceZ(0,.016)]],12,12),K.skin,.5,1,null,(x,y)=>y<-.033?.7:1);
 [-1,1].forEach(s=>{A.add(sph(1,8,6),K.skin,.55,1,TM4(s*.0105,-.0275,f0+.006,0,0,0,.0062,.0062,.008),.95);A.add(sph(1,6,5),K.black,.9,0,TM4(s*.0055,-.0352,f0+.010,0,0,0,.003,.0016,.0042));
  const ex=s*.0315,ey=.0085,ez=faceZ(.0315,.0085)-.0066,R=.0136;
  A.add(sph(R,14,10),K.white,.22,0,TM4(ex,ey,ez),(x,y)=>1-.35*sm(.002,.011,y-ey));
  A.add(new THREE.SphereGeometry(R+.0004,14,3,0,Math.PI*2,0,.47),K.iris,.12,0,TM4(ex-s*.0006,ey,ez,Math.PI/2),1);A.add(new THREE.SphereGeometry(R+.0007,10,2,0,Math.PI*2,0,.21),K.black,.05,0,TM4(ex-s*.0006,ey,ez,Math.PI/2));A.add(sph(.0011,5,4),K.white,.1,0,TM4(ex+.0026,ey+.0034,ez+R),1.6);
  A.add(new THREE.SphereGeometry(R+.0014,14,6,0,Math.PI*2,0,Math.PI/2),K.skin,.55,1,TM4(ex,ey,ez,-.33),.88);A.add(new THREE.SphereGeometry(R+.0011,14,6,0,Math.PI*2,0,Math.PI/2),K.skin,.55,1,TM4(ex,ey,ez,Math.PI+.46),.93);
  A.add(new THREE.TorusGeometry(R+.0014,.0009,4,14,Math.PI),K.black,.6,0,TM4(ex,ey,ez,Math.PI/2-.33));
  const bp=[];for(let k=0;k<=5;k++){const u=k/5,x=.0135+u*.036,y=.0305+.0042*Math.sin(u*2.5)-.0035*u*u;bp.push([s*x,y,faceZ(x,y)+.0012])}A.add(tube(bp,.0026,10,5),K.hair,.85,0,null,.85)});
 /* mouth */
 A.add(sph(1,12,6),K.lips,.42,.6,TM4(0,-.0628,faceZ(0,-.063)-.0012,0,0,0,.0178,.0050,.0062));A.add(sph(1,12,6),K.lips,.45,.6,TM4(0,-.0552,faceZ(0,-.055)-.0016,0,0,0,.0198,.0039,.0062),.88);A.add(tube([[-.0215,-.0572,faceZ(.0215,-.057)],[-.01,-.0590,faceZ(.01,-.059)+.0032],[0,-.0588,faceZ(0,-.059)+.0040],[.01,-.0590,faceZ(.01,-.059)+.0032],[.0215,-.0572,faceZ(.0215,-.057)]],.0009,10,4),K.black,.8,0,null,1);
 if(gl){[-1,1].forEach(s=>{const z=faceZ(.0315,.0085)+.0115;A.add(new THREE.TorusGeometry(.0205,.0015,6,22),K.metal,.3,-.3,TM4(s*.0325,.0065,z,0,s*.12,0,1.08,.88,1));A.add(tube([[s*.054,.012,z-.004],[s*.0765,.012,.045],[s*.0815,.010,-.012]],.0013,8,4),K.metal,.3,-.3)});A.add(tube([[-.0115,.010,faceZ(0,.01)+.010],[0,.0125,faceZ(0,.01)+.0135],[.0115,.010,faceZ(0,.01)+.010]],.0013,6,4),K.metal,.3,-.3)}
 if(phones){A.add(new THREE.TorusGeometry(.107,.0085,8,24,Math.PI),K.black,.45,0,TM4(0,.022,-.004,0,0,0,.93,1.22,1.7));[-1,1].forEach(s=>{A.add(cyl(.034,.036,.026,18),K.black,.5,0,TM4(s*.095,-.002,-.004,0,0,Math.PI/2));A.add(cyl(.025,.025,.004,16),K.accent,.35,0,TM4(s*.1095,-.002,-.004,0,0,Math.PI/2))})}
 return A.build()});
const TK={m:[[-.105,.105,.088,0,-.004],[-.06,.150,.112,0,-.006],[0,.163,.116,0,-.004],[.05,.156,.108,0,0],[.11,.149,.103,0,.002],[.19,.151,.103,0,.002],[.29,.167,.113,0,.002],[.37,.181,.117,0,0],[.435,.193,.108,0,-.006],[.472,.178,.092,0,-.012],[.503,.128,.078,0,-.014],[.525,.088,.068,0,-.013],[.548,.063,.058,0,-.012]],
 f:[[-.105,.105,.090,0,-.006],[-.06,.156,.118,0,-.012],[0,.166,.120,0,-.010],[.05,.150,.105,0,-.002],[.12,.127,.090,0,.004],[.19,.130,.092,0,.006],[.27,.146,.108,0,.014],[.345,.158,.121,0,.018],[.415,.168,.100,0,.0],[.455,.156,.084,0,-.012],[.49,.110,.070,0,-.014],[.515,.075,.060,0,-.013],[.542,.056,.051,0,-.012]]};
const surfZ=(k,x,y,e=2.35)=>{const[rx,rz,,cz]=keyAt(k,y),u=cl(Math.abs(x)/rx,0,.995);return cz+rz*Math.pow(1-Math.pow(u,e),1/e)};
/* strip lying on the chest: left/right edge functions of y */
const patch=(k,y0,y1,xl,xr,off,nx=6,ny=8)=>{nx=qs(nx,.4,1);ny=qs(ny,.4,2);nx=qs(nx,.4,1);ny=qs(ny,.4,2);nx=qs(nx,.4,1);ny=qs(ny,.4,2);nx=qs(nx,.4,1);ny=qs(ny,.4,2);nx=qs(nx,.4,1);ny=qs(ny,.4,2);nx=qs(nx,.4,1);ny=qs(ny,.4,2);nx=qs(nx,.4,1);ny=qs(ny,.4,2);nx=qs(nx,.4,1);ny=qs(ny,.4,2);nx=qs(nx,.4,1);ny=qs(ny,.4,2);nx=qs(nx,.4,1);ny=qs(ny,.4,2);nx=qs(nx,.4,1);ny=qs(ny,.4,2);nx=qs(nx,.4,1);ny=qs(ny,.4,2);nx=qs(nx,.4,1);ny=qs(ny,.4,2);nx=qs(nx,.4,1);ny=qs(ny,.4,2);nx=qs(nx,.4,1);ny=qs(ny,.4,2);nx=qs(nx,.4,1);ny=qs(ny,.4,2);const p=[],u=[],ix=[];for(let j=0;j<=ny;j++){const y=mix(y0,y1,j/ny);for(let i=0;i<=nx;i++){const x=mix(xl(y),xr(y),i/nx);p.push(x,y,surfZ(k,x,y)+off);u.push(i/nx,j/ny)}}for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;ix.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g};
const torsoT=(sx,kind,badge)=>tp('torso'+sx+kind+badge,()=>{const A=new Acc(),k=TK[sx],loose=kind==='hoodie'?.012:kind==='blazer'?.009:kind==='tee'||kind==='polo'?.004:.005;
 A.add(loft(k.filter(r=>r[0]<.06),20,7,2.35),K.pants,.88,0,null,(x,y)=>.75+.25*sm(-.1,-.02,y));
 if(kind==='shirt'){A.add(loft([[.028,...keyAt(k,.028).map((q,i)=>i<2?q+.004:q)],[.056,...keyAt(k,.056).map((q,i)=>i<2?q+.004:q)]],22,1,2.35),K.black,.5,0);A.add(box(.03,.022,.006),K.metal,.3,-.8,TM4(0,.042,surfZ(k,0,.042)+.006))}
 const hem=kind==='blazer'?-.055:kind==='shirt'?.054:kind==='hoodie'?.0:.01;
 A.add(loft([[hem,...keyAt(k,hem).map((q,i)=>i<2?q+loose+.004:q)],...k.filter(r=>r[0]>hem+.03).map(r=>[r[0],r[1]+loose*(r[0]<.45?1:.5),r[2]+loose*(r[0]<.45?1:.5),0,r[4]])],26,22,2.35,(q,a,y)=>{const w=(kind==='hoodie'?.0035:.0022)*(sm(.36,.1,y)+.3*sm(.2,.42,y));const d=w*Math.sin(y*85+Math.sin(a*3)*2.2)*(.4+.6*Math.abs(Math.sin(a)));return[q[0]*(1+d*5),y,q[2]*(1+d*5)]},2),K.top,kind==='blazer'?.78:.86,0,null,(x,y,z)=>(.80+.20*sm(.0,.22,y))*(1-.25*sm(.13,.17,Math.abs(x))*sm(.44,.30,y)*sm(.1,.25,y)));
 /* neck */
 A.add(loft([[.485,.058,.056,0,-.012],[.53,.051,.052,0,-.010],[.575,.0485,.052,0,-.004],[.64,.050,.056,0,-.002]],16,6,2,null,0),K.skin,.6,1,null,(x,y,z)=>.62+.38*sm(.63,.53,y));
 const col=(tag,h,r,op)=>{const rows=[];const f=sx==='f'?.92:1;for(const [y,q] of [[.505,.083*f],[.522,.079*f],[h-.012,r*f],[h-.016,(r-.005)*f],[.52,.052*f]]){const l=[];for(let i=0;i<22;i++){const a=-Math.PI+i/22*Math.PI*2,fr=Math.max(0,Math.cos(a));l.push([Math.sin(a)*q*.96,y-op*fr*fr,-.012+Math.cos(a)*q])}rows.push(l)}A.add(skin(rows,0),tag,.84,0,null,.95)};
 if(kind==='blazer'){const V=y=>.052*sm(.21,.50,y);A.add(patch(k,.20,.525,y=>-V(y)-.004,y=>V(y)+.004,loose+.0025),K.shirt,.8,0);col(K.shirt,.566,.0605,.026);
  [-1,1].forEach(s=>{const a=y=>s*(V(y)),b=y=>s*(V(y)+.036*sm(.19,.33,y)*(1-.35*sm(.44,.52,y)));A.add(patch(k,.19,.522,s>0?a:b,s>0?b:a,loose+.0075,3,10),K.top,.72,0,null,.82)});
  A.add(tube([[-.004,.20,surfZ(k,0,.2)+loose+.002],[-.006,.07,surfZ(k,0,.07)+loose+.002],[-.004,-.05,surfZ(k,0,-.04)+loose+.003]],.0014,8,4),K.black,.9,0);[.185,.115].forEach(y=>A.add(cyl(.0075,.0075,.004,10),K.black,.35,0,TM4(.012,y,surfZ(k,0,y)+loose+.004,Math.PI/2)));
  if(badge==='tie'){A.add(patch(k,.205,.50,y=>-.011-.010*sm(.42,.24,y),y=>.011+.010*sm(.42,.24,y),loose+.006,3,8),K.accent,.45,0);A.add(sph(1,8,6),K.accent,.45,0,TM4(0,.506,surfZ(k,0,.49)+.004,0,0,0,.016,.013,.011))}
  A.add(patch(k,.335,.350,()=>.075,()=>.118,loose+.004,3,1),K.top,.7,0,null,.6)}
 else if(kind==='shirt'){col(K.top,.562,.0615,.034);A.add(patch(k,.05,.50,()=>-.011,()=>.011,loose+.0022,2,10),K.top,.8,0,null,.93);for(let i=0;i<6;i++){const y=.09+i*.072;A.add(cyl(.0045,.0045,.003,8),K.white,.3,0,TM4(0,y,surfZ(k,0,y)+loose+.004,Math.PI/2))}A.add(patch(k,.30,.375,()=>.052,()=>.112,loose+.002,3,3),K.top,.85,0,null,.90)}
 else if(kind==='polo'){col(K.top,.556,.0625,.036);A.add(patch(k,.37,.50,()=>-.012,()=>.012,loose+.0025,2,4),K.top,.8,0,null,.86);[.40,.44].forEach(y=>A.add(cyl(.004,.004,.003,8),K.white,.3,0,TM4(0,y,surfZ(k,0,y)+loose+.004,Math.PI/2)))}
 else if(kind==='tee'){A.add(new THREE.TorusGeometry(.064,.0055,6,22),K.top,.85,0,TM4(0,sx==='f'?.512:.522,-.011,Math.PI/2+.16,0,0,sx==='f'?.9:1,1,1.2),.86)}
 else if(kind==='hoodie'){A.add(new THREE.TorusGeometry(.076,.025,8,22),K.top,.9,0,TM4(0,sx==='f'?.500:.512,-.030,Math.PI/2+.40,0,0,1,1,1.3),.88);A.add(patch(k,.05,.175,y=>-.095+.03*sm(.08,.17,y),y=>.095-.03*sm(.08,.17,y),loose+.008,6,4),K.top,.9,0,null,.88);[-1,1].forEach(s=>A.add(tube([[s*.024,.485,surfZ(k,.024,.47)+.026],[s*.027,.43,surfZ(k,.027,.43)+.018],[s*.026,.36,surfZ(k,.026,.36)+.016]],.0024,8,5),K.white,.7,0))}
 if(badge==='card'){[-1,1].forEach(s=>{const x0=s*.058;A.add(patch(k,.265,.515,y=>mix(0,x0,sm(.26,.53,y))-.0045,y=>mix(0,x0,sm(.26,.53,y))+.0045,loose+.0085,1,9),K.accent,.6,0)});const z=surfZ(k,0,.23)+loose+.010;A.add(box(.054,.076,.003),K.card,.35,0,TM4(0,.222,z,-.06));A.add(box(.054,.018,.0036),K.accent,.35,0,TM4(0,.251,z-.0015,-.06));A.add(box(.022,.026,.0036),K.skin,.5,0,TM4(-.010,.222,z+.0002,-.06),.8);A.add(box(.016,.003,.0036),K.black,.5,0,TM4(.014,.226,z,-.06));A.add(box(.016,.003,.0036),K.black,.5,0,TM4(.014,.217,z,-.06))}
 return A.build()});
/* arms hang along -y; palms face back so they turn down when the elbow bends forward */
const uarmT=(sx,sl,bulk)=>tp('ua'+sx+sl+bulk,()=>{const A=new Acc(),q=sx==='f'?.86:1,b=bulk;
 const S0=[[-.288,.0405*q+b,.0405*q+b],[-.22,.0425*q+b,.043*q+b],[-.13,.0475*q+b,.050*q+b],[-.06,.0535*q+b,.057*q+b],[-.01,.0515*q+b,.058*q+b],[.018,.040*q+b,.050*q+b],[.036,.022,.030],[.042,.006,.010]];
 if(sl==='short'){A.add(loft([[-.292,.036*q,.036*q],[-.2,.039*q,.040*q],[-.1,.043*q,.045*q]],14,6,2,null,1),K.skin,.6,1);A.add(loft([[-.155,.053*q+b,.054*q+b],[-.10,.0535*q+b,.056*q+b],...S0.slice(3)],16,10,2,null,2),K.top,.86,0,null,(x,y)=>.86+.14*sm(-.15,-.05,y))}
 else A.add(loft(S0,16,16,2,(p,a,y)=>{const d=.0016*Math.sin(y*95+Math.sin(a*2)*2);return[p[0]+d*Math.sin(a),y,p[2]+d*Math.cos(a)]}),K.top,.85,0,null,(x,y)=>.88+.12*sm(-.25,-.1,y));
 return A.build()});
const farmT=(sx,sl,bulk,watch)=>tp('fa'+sx+sl+bulk+watch,()=>{const A=new Acc(),q=sx==='f'?.86:1,b=bulk;
 const fk=[[-.252,.0215*q,.0185*q],[-.225,.0225*q,.0195*q],[-.16,.029*q,.028*q],[-.07,.0375*q,.0375*q],[0,.0365*q,.0365*q],[.03,.022,.022]];
 A.add(loft(sl==='short'?fk:fk.slice(0,4),14,12),K.skin,.58,1);
 if(sl!=='short')A.add(loft([[sl==='roll'?-.10:-.228,(sl==='roll'?.040:.0275)*q+b,(sl==='roll'?.040:.0265)*q+b],[sl==='roll'?-.075:-.205,(sl==='roll'?.0415:.0290)*q+b,(sl==='roll'?.0415:.0285)*q+b],[-.06,.0405*q+b,.0405*q+b],[0,.0405*q+b,.0405*q+b],[.034,.024,.024]],16,12,2,(p,a,y)=>{const d=.0014*Math.sin(y*110+Math.sin(a*2)*2);return[p[0]+d*Math.sin(a),y,p[2]+d*Math.cos(a)]}),K.top,.85,0);
 if(sl==='cuff')A.add(loft([[-.238,.0265*q+b,.0255*q+b],[-.215,.027*q+b,.026*q+b]],14,1),K.shirt,.8,0);
 if(watch){A.add(loft([[-.246,.0245*q,.0215*q],[-.232,.0245*q,.0215*q]],14,1),K.black,.5,0);A.add(cyl(.0155,.0155,.007,16),K.metal,.25,-.8,TM4(0,-.239,.0235*q,Math.PI/2));A.add(cyl(.0125,.0125,.0075,16),K.black,.1,0,TM4(0,-.239,.0238*q,Math.PI/2))}
 return A.build()});
const handT=(side,sx)=>tp('hand'+side+sx,()=>{const A=new Acc(),q=sx==='f'?.9:1;
 A.add(loft([[-.322,.034*q,.0095],[-.305,.0385*q,.0125],[-.28,.037*q,.0145],[-.255,.0265*q,.0155],[-.238,.021*q,.0175]],14,8,2.5),K.skin,.58,1);
 if(LQ){A.add(box(.062*q,.10,.016),K.skin,.58,1,TM4(0,-.35,-.006));return A.build()}
 [[-.0275,.056,.0074],[-.0092,.066,.0080],[.0092,.069,.0082],[.027,.063,.0079]].forEach(([x,L,r],i)=>{const X=x*q*-side;A.add(tube([[X,-.314,0],[X*1.04,-.314-L*.5,-.004],[X*1.02,-.314-L*.95,-.017-.003*(3-i)]],r*q,6,7),K.skin,.56,1);A.add(sph(r*q*.98,7,6),K.skin,.56,1,TM4(X*1.02,-.314-L*.95,-.017-.003*(3-i)))});
 const s=-side;A.add(tube([[s*.024*q,-.262,-.002],[s*.044*q,-.284,-.012],[s*.047*q,-.318,-.022]],.0092*q,6,7),K.skin,.56,1);A.add(sph(.009*q,7,6),K.skin,.56,1,TM4(s*.047*q,-.318,-.022));return A.build()});
const thighT=sx=>tp('th'+sx,()=>new Acc().add(loft([[-.458,.0525,.0545],[-.40,.0545,.0575],[-.26,.066,.069],[-.1,.0785,.083],[0,.082,.089],[.045,.068,.076],[.08,.02,.025]],16,14,2.1,(p,a,y)=>{const d=.0018*Math.sin(y*60+Math.sin(a*2)*2.4);return[p[0]+d*Math.sin(a),y,p[2]+d*Math.cos(a)]}),K.pants,.88,0,null,(x,y)=>.84+.16*sm(0,-.2,y)).build());
const shinT=(sx,shoe)=>tp('sh'+sx+shoe,()=>{const A=new Acc(),n=shoe==='sneak';A.add(loft([[-.425,.0485,.053,0,-.002],[-.40,.0475,.052,0,-.002],[-.25,.0495,.053,0,-.006],[-.1,.054,.0585,0,-.007],[0,.0525,.0545],[.035,.034,.036]],16,14,2.1,(p,a,y)=>{const d=.0022*Math.sin(y*70+Math.sin(a*2)*2.4)*sm(-.15,-.4,y);return[p[0]+d*Math.sin(a),y,p[2]+d*Math.cos(a)]}),K.pants,.88,0,null,(x,y)=>.86+.14*sm(-.42,-.3,y));
 A.add(cyl(.032,.034,.06,12),n?K.white:K.black,.9,0,TM4(0,-.425,-.004));
 const sh=(tag,k,y0,r,sd=1)=>{const g=loft(k,14,14,2.5);A.add(g,tag,r,0,new THREE.Matrix4().makeRotationX(Math.PI/2).premultiply(new THREE.Matrix4().makeTranslation(0,y0,0)),sd)};
 /* loft axis y -> foot length z, ring z -> height */
 sh(K.shoe,[[-.078,.020,.022,0,.004],[-.066,.035,.036,0,-.006],[-.02,.038,.043,0,-.012],[.03,.041,.034,0,-.004],[.09,.047,.024,0,.005],[.14,.041,.018,0,.010],[.166,.018,.008,0,.016]],-.450,n?.7:.32);
 sh(n?K.white:K.sole,[[-.082,.026,.010],[-.06,.039,.011],[.0,.040,.011],[.09,.050,.011],[.145,.043,.011],[.170,.020,.009]],-.4775,n?.75:.7);
 if(n)for(let i=0;i<3;i++)A.add(box(.036,.003,.006),K.white,.8,0,TM4(0,-.4215-i*.0055,.034+i*.018,.42));return A.build()});
const SKN=[0xd3a083,0xc48f70,0x95694f,0xdcae93,0xad7f62],HRC=[0x17100c,0x241812,0x38241a,0x0d0c0e,0x4a3020,0x6b452c],TOPC=[0xc9ced4,0x7f97b2,0x222d3a,0x55665a,0xb5a994,0x34435f,0x672c2e,0xd4d6da,0x282b30,0x8c7e66],PNT=[0x1d2633,0x2b2f36,0x3b3a37,0x27354a,0x6f624d,0x1a1c20];
/* build a jointed person. o:{style,skin,hair,glasses,seed,accent,outfit,badge,phones} -> joints match the pose code */
const person=o=>{const sd0=o.seed||0,h=n=>{const s=Math.sin((sd0+1)*(n*12.9898+4.1))*43758.5453;return s-Math.floor(s)};
 const fem=o.style==='long'||o.style==='bun'||o.style==='pony'||o.style==='bob',sx=fem?'f':'m';let st=o.style;if(st==='short'){const q=h(1);st=q<.36?'short':q<.72?'side':'curly'}if(st==='long'&&h(2)<.45)st='bob';
 const kind=o.outfit||['shirt','polo','tee','hoodie','shirt','polo','blazer'][Math.floor(h(3)*7)],sl=kind==='blazer'?'cuff':kind==='polo'||kind==='tee'?'short':kind==='shirt'?(h(4)<.5?'roll':'long'):'long',bulk=kind==='hoodie'?.007:kind==='blazer'?.004:.001;
 const acc=lin(o.accent||0xfe9e1d),top=lin(o.top!=null?o.top:kind==='polo'&&h(5)<.6?o.accent:kind==='blazer'?[0x232a35,0x2f3640,0x4a4038][Math.floor(h(5)*3)]:TOPC[Math.floor(h(6)*TOPC.length)]);if(kind==='polo'&&o.top==null)top.lerp(lin(0x20252c),.42);
 const pal=[lin(SKN[o.skin%5]),lin(HRC[o.hair%6]),top,lin(h(7)<.7?0xd3d7dc:0x93abc8),lin(o.pants!=null?o.pants:PNT[Math.floor(h(8)*PNT.length)]),lin(kind==='blazer'||kind==='shirt'?[0x15110f,0x2e1c12][h(9)<.6?0:1]:[0xcfcfcc,0x2a2d33,0x465468][Math.floor(h(9)*3)]),lin(0xd6d1ca),lin([0x2a160c,0x1d120c,0x3c2414][o.hair%3]),lin(0x0c0b0c),lin(fem?0xb5504c:0xa9695a),acc,lin(h(10)<.5?0x2a2a2d:0xb08d4a),lin(0x141210),lin(0xf4f5f7)];
 pal[9].lerp(pal[0],fem?.25:.5);
 const g=new THREE.Group(),inner=new THREE.Group();g.add(inner);const Q={g,inner,det:[],lo:[]},one=(p,t)=>{const m=new THREE.Mesh(inst(t,pal),bodyM);m.castShadow=false;m.receiveShadow=true;p.add(m);return m},M=(p,f,d)=>{if(o.low){if(d!==2){LQ=1;one(p,f());LQ=0}return}Q.det.push(one(p,f()));if(o.lod&&d!==2){LQ=1;const m=one(p,f());LQ=0;m.visible=false;Q.lo.push(m)}},J=(p,x,y,z)=>{const q=new THREE.Group();q.position.set(x,y,z);p.add(q);return q};
 const badge=o.badge||'card',shoe=kind==='blazer'||kind==='shirt'?'dress':'sneak';
 Q.torso=J(inner,0,.93,0);M(Q.torso,()=>torsoT(sx,kind,badge));
 Q.head=J(Q.torso,0,.69,0);const hs=1.02+h(11)*.05;Q.head.scale.set(hs*(.97+h(12)*.07),hs*(.98+h(13)*.05),hs);M(Q.head,()=>headT(st));M(Q.head,()=>faceT(!!o.glasses,!!o.phones),2);
 [-1,1].forEach(s=>{const sh=J(Q.torso,(fem?.153:.176)*s,fem?.438:.452,-.008);M(sh,()=>uarmT(sx,sl,bulk));const el=J(sh,0,-.28,0);M(el,()=>farmT(sx,sl,bulk,s<0&&h(14)<.6?1:0));M(el,()=>handT(s,sx));Q['sh'+s]=sh;Q['el'+s]=el;
  const hp=J(inner,.086*s,.93,0);M(hp,()=>thighT(sx));const kn=J(hp,0,-.44,0);M(kn,()=>shinT(sx,shoe));Q['hp'+s]=hp;Q['kn'+s]=kn});
 Q.fem=fem;return Q};
/* merge a posed person to a few triangles buffers for static figures */
const POSES={sit:Q=>{Q.inner.position.y=-.46;[-1,1].forEach(s=>{Q['hp'+s].rotation.set(-1.5,.07*s,0);Q['kn'+s].rotation.x=1.5;Q['sh'+s].rotation.set(-.5,0,-.14*s);Q['el'+s].rotation.x=-1.0});Q.torso.rotation.x=.08;Q.head.rotation.x=.1},
 stand:(Q,r)=>{[-1,1].forEach(s=>{Q['sh'+s].rotation.set(-.06-r()*.3,0,-.10*s);Q['el'+s].rotation.x=-.2-r()*1.1;Q['hp'+s].rotation.set((r()-.5)*.12,.1*s,.02*s)});Q.head.rotation.y=(r()-.5)*.7}};
const figure=(o,pose)=>{const Q=person(Object.assign({low:1},o));POSES[pose](Q,rnd);Q.g.updateMatrixWorld(true);const gs=[];Q.g.traverse(m=>{if(!m.isMesh)return;const a=m.geometry.clone();a.applyMatrix4(m.matrixWorld);gs.push(a)});return THREE.BufferGeometryUtils.mergeBufferGeometries(gs,false)};
/* light instanced pedestrians: parts tinted per instance */
const ped=()=>{LQ=1;const r=ped0();LQ=0;return r};
const ped0=()=>{const w=[new THREE.Color(1,1,1)],pal=[...Array(14)].map(()=>w[0]);pal[K.black]=new THREE.Color(.1,.1,.1);pal[K.metal]=pal[K.black];pal[K.shoe]=new THREE.Color(.35,.35,.35);pal[K.sole]=pal[K.white]=new THREE.Color(.8,.8,.8);
 const pick=(t,tag)=>{/* keep only triangles whose tag matches */const ix=[],I=t.idx;for(let i=0;i<I.count;i+=3)if(tag(t.t[I.getX(i)]))ix.push(I.getX(i),I.getX(i+1),I.getX(i+2));return Object.assign({},t,{idx:new THREE.BufferAttribute(new Uint32Array(ix),1),bs:null})};
 const I=(t)=>inst(t,pal),tr=torsoT('m','tee','none');
 return{torso:I(pick(tr,q=>q===K.top)),hips:I(pick(tr,q=>q===K.pants)),neck:I(pick(tr,q=>q===K.skin)),head:I(pick(headT('short'),q=>q===K.skin)),hair:I(pick(headT('short'),q=>q===K.hair)),hairL:I(pick(headT('long'),q=>q===K.hair)),ua:I(uarmT('m','long',.001)),fa:I(pick(farmT('m','long',.001,0),q=>q===K.top)),hand:I(handT(1,'m')),thigh:I(thighT('m')),shin:I(shinT('m','sneak'))}};

/* ---------- cars ---------- */
const mergeG=gs=>{const a=gs.map(g=>{const q=g.index?g.toNonIndexed():g;Object.keys(q.attributes).forEach(k=>{if(!['position','normal','uv'].includes(k))q.deleteAttribute(k)});if(!q.attributes.uv)q.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(q.attributes.position.count*2),2));q.clearGroups();return q});return THREE.BufferGeometryUtils.mergeBufferGeometries(a,false)};
const CARS={
 sedan:{hw:.915,xf:1.40,xr:-1.38,low:[[2.18,.25],[2.29,.40],[2.31,.56],[2.24,.68],[2.02,.765],[1.5,.85],[.98,.905],[-.4,.945],[-1.62,.975],[-2.12,.955],[-2.27,.88],[-2.31,.66],[-2.29,.42],[-2.2,.27]],
  gl:[[1.04,.885],[.28,1.345],[-.1,1.405],[-.52,1.41],[-.98,1.35],[-1.80,.96]],fw:[[.80,.945],[.235,1.30],[-.20,1.345],[-.20,.955]],rw:[[-.30,.955],[-.30,1.345],[-.86,1.305],[-1.30,1.09],[-1.36,.985]],doors:[.88,-.25,-1.20],handles:[-.10,-1.04]},
 suv:{hw:.955,xf:1.42,xr:-1.38,low:[[2.16,.30],[2.27,.44],[2.30,.70],[2.24,.86],[2.04,.945],[1.5,1.0],[1.08,1.03],[-.4,1.06],[-1.9,1.09],[-2.22,1.06],[-2.29,.8],[-2.27,.46],[-2.18,.31]],
  gl:[[1.10,1.01],[.50,1.55],[.1,1.655],[-.9,1.665],[-1.72,1.60],[-2.10,1.08]],fw:[[.86,1.07],[.44,1.50],[-.16,1.59],[-.16,1.07]],rw:[[-.26,1.07],[-.26,1.59],[-1.02,1.60],[-1.02,1.08]],rw2:[[-1.12,1.09],[-1.12,1.59],[-1.62,1.545],[-1.86,1.13]],doors:[.92,-.21,-1.10],handles:[-.06,-.94],rails:1},
 hatch:{hw:.885,xf:1.26,xr:-1.26,low:[[1.92,.25],[2.02,.42],[2.03,.62],[1.95,.76],[1.70,.86],[1.30,.93],[1.0,.965],[-.4,1.0],[-1.55,1.03],[-1.86,1.0],[-1.97,.80],[-1.98,.45],[-1.9,.28]],
  gl:[[1.06,.95],[.36,1.44],[-.05,1.52],[-.8,1.525],[-1.34,1.46],[-1.80,1.02]],fw:[[.84,1.01],[.32,1.395],[-.16,1.46],[-.16,1.01]],rw:[[-.26,1.01],[-.26,1.46],[-.88,1.46],[-1.24,1.36],[-1.40,1.06]],doors:[.86,-.21,-1.06],handles:[-.06,-.92]},
 sport:{hw:.965,xf:1.42,xr:-1.36,low:[[2.2,.20],[2.34,.34],[2.33,.47],[2.2,.58],[1.8,.70],[1.3,.79],[.86,.83],[-.5,.87],[-1.5,.93],[-2.08,.945],[-2.24,.86],[-2.27,.6],[-2.25,.36],[-2.15,.24]],
  gl:[[.98,.80],[.12,1.195],[-.22,1.24],[-.58,1.235],[-1.05,1.13],[-1.86,.92]],fw:[[.72,.865],[.10,1.145],[-.24,1.185],[-.62,1.17],[-.62,.885]],rw:[[-.72,.89],[-.72,1.155],[-1.02,1.09],[-1.40,.945]],doors:[.74,-.62],handles:[-.46]}};
const carGeo=type=>{const c=CARS[type],b=.06,Rw=.36,yW=.335,hw=c.hw;const pts=a=>a.map(p=>new THREE.Vector2(p[0],p[1]));
 const y0=.24,dl=Math.asin((yW-y0)/Rw),sh=new THREE.Shape(),L=c.low,xR=L[L.length-1][0];sh.moveTo(c.xf+Rw*Math.cos(dl),y0);sh.lineTo(L[0][0],L[0][1]);sh.splineThru(pts(L.slice(1)));sh.lineTo(c.xr-Rw*Math.cos(dl),y0);sh.absarc(c.xr,yW,Rw,Math.PI+dl,-dl,true);sh.lineTo(c.xf-Rw*Math.cos(dl),y0);sh.absarc(c.xf,yW,Rw,Math.PI+dl,-dl,true);
 const belt=x=>{let y=L[0][1];for(let i=0;i<L.length-1;i++)if((x<=L[i][0]&&x>=L[i+1][0]))y=mix(L[i][1],L[i+1][1],(L[i][0]-x)/(L[i][0]-L[i+1][0]));return y};
 /* plan taper at nose/tail + slight tuck under */
 const wide=(x,y)=>1-.17*Math.pow(sm(1.35,2.35,Math.abs(x)),1.4)-.05*sm(.55,.22,y)-.045*sm(.62,1.05,y);
 const body=new THREE.ExtrudeGeometry(sh,{depth:hw*2-b*2,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:3,curveSegments:10});body.translate(0,0,-(hw-b));{const P=body.attributes.position;for(let i=0;i<P.count;i++)P.setZ(i,P.getZ(i)*wide(P.getX(i),P.getY(i)))}
 const gy0=c.gl[0][1],top=Math.max(...c.gl.map(p=>p[1])),zAt=y=>hw*.905*(1-.235*cl((y-gy0)/(top-gy0),0,1.1));
 const lean=(g,z0)=>{const P=g.attributes.position;for(let i=0;i<P.count;i++)P.setZ(i,P.getZ(i)*zAt(P.getY(i))/(z0));return g};
 const gs=new THREE.Shape(pts(c.gl)),glass=new THREE.ExtrudeGeometry(gs,{depth:1.94,bevelEnabled:false,curveSegments:4});glass.translate(0,0,-.97);lean(glass,1);
 const paintG=[crease(body,42)],off=.014,ex=c.gl.map(p=>[p[0],p[1]+off]);
 /* painted side frames with window openings */
 [-1,1].forEach(s=>{const f=new THREE.Shape(pts([[c.gl[0][0]+.03,gy0-.03],...ex.slice(0,1),...ex.slice(1),[c.gl[c.gl.length-1][0]-.03,c.gl[c.gl.length-1][1]-.03]]));[c.fw,c.rw,c.rw2].forEach(w=>{if(w)f.holes.push(new THREE.Path(pts(w)))});const g=new THREE.ExtrudeGeometry(f,{depth:.045,bevelEnabled:false});g.translate(0,0,s>0?.968:-1.013);lean(g,1);paintG.push(crease(g,30))});
 /* roof skin across the car */
 {const r=c.gl.slice(1,-1),up=r.map(p=>[p[0],p[1]+off]),dn=r.map(p=>[p[0],p[1]-.02]).reverse();const rs=new THREE.Shape(pts([...up,...dn]));const g=new THREE.ExtrudeGeometry(rs,{depth:2.0,bevelEnabled:false});g.translate(0,0,-1);lean(g,1);paintG.push(crease(g,35))}
 const A=new Acc(),blk=0,ch=1,wh=2,gr=3,sideZ=(x,y)=>hw*wide(x,y),fx=L[1][0],rx=L[L.length-2][0],yb=(L[1][1]+L[2][1])/2,yr=(L[L.length-2][1]+L[L.length-3][1])/2;
 [-1,1].forEach(s=>{A.add(box(c.xf-c.xr-.94,.10,.05),blk,.75,0,TM4((c.xf+c.xr)/2,.25,s*(hw*.955)));
  c.doors.forEach((x,i)=>{const yt=belt(x)-.03,y1=i===c.doors.length-1&&x<-1?.62:.32;A.add(box(.007,yt-y1,.006),blk,.9,0,TM4(x,(yt+y1)/2,s*(sideZ(x,.6)+.0005),s*-.03))});
  c.handles.forEach(x=>A.add(box(.17,.024,.022),ch,.25,-.9,TM4(x,belt(x)-.105,s*(sideZ(x,.8)+.012))));
  A.add(sph(1,10,8),blk,.35,0,TM4(.80,gy0+.10,s*(hw+.075),0,s*.2,0,.075,.062,.10));A.add(box(.05,.03,.12),blk,.6,0,TM4(.83,gy0+.055,s*(hw-.02)));
  A.add(box((c.gl[0][0]-c.gl[c.gl.length-1][0])*.9,.012,.012),ch,.25,-.9,TM4((c.gl[0][0]+c.gl[c.gl.length-1][0])/2-.05,(gy0+c.gl[c.gl.length-1][1])/2+.028,s*(zAt(gy0)*1.012+.012),0,0,Math.atan2(gy0-c.gl[c.gl.length-1][1],c.gl[0][0]-c.gl[c.gl.length-1][0])));
  if(c.rails)A.add(box(1.7,.03,.035),ch,.3,-.8,TM4(-.6,top+.05,s*zAt(top)*.92));
  [c.xf,c.xr].forEach(x=>A.add(cyl(.375,.375,.30,24),blk,.95,0,TM4(x,yW+.02,s*(hw-.24),Math.PI/2),.55))});
 A.add(box(.05,.17,1.0),blk,.35,0,TM4(fx-.005,yb+.03,0,0,0,.06));for(let i=0;i<4;i++)A.add(box(.054,.008,.94),ch,.3,-.8,TM4(fx+.001,yb-.03+i*.04,0,0,0,.06));A.add(box(.06,.09,1.35),blk,.8,0,TM4(fx-.055,.31,0));A.add(box(.06,.13,1.3),blk,.8,0,TM4(rx+.045,.34,0));
 A.add(box(.02,.11,.46),wh,.5,0,TM4(fx+.028,yb-.07,0));A.add(box(.02,.11,.46),wh,.5,0,TM4(rx-.012,yr-.10,0));[-.55,.55].forEach(z=>A.add(cyl(.035,.035,.08,10),ch,.25,-.9,TM4(rx+.0,.285,z,0,0,Math.PI/2)));
 [-1,1].forEach(s=>A.add(box(.02,.028,.5),blk,.8,0,TM4(c.gl[0][0]-.02,gy0+.03,s*.33,0,s*.05,.4)));if(type==='sport'){A.add(box(.30,.028,1.62),blk,.35,0,TM4(-2.02,1.13,0,0,0,.06));[-.55,.55].forEach(z=>A.add(box(.09,.2,.03),blk,.4,0,TM4(-2.0,1.03,z)))}
 const pal=[lin(0x15171a),lin(0xc9ced4),lin(0xf2f2ee),lin(0x555b63)],detail=inst(A.build(),pal);
 const hx=x=>x-.0,head=mergeG([-1,1].flatMap(s=>{const z=s*sideZ(fx,.6)*.80,y=belt(L[3][0])-.055;return[box(.05,.035,.36).applyMatrix4(TM4(L[3][0]-.012,y+.02,z,0,-s*.32,.1)),cyl(.045,.045,.05,14).applyMatrix4(TM4(L[3][0]+.035,y-.045,z-s*.09,0,0,Math.PI/2)),cyl(.045,.045,.05,14).applyMatrix4(TM4(L[3][0]+.015,y-.045,z+s*.05,0,0,Math.PI/2))]}));
 const ty=L[L.length-4][1]-.10,tail=mergeG([-1,1].map(s=>box(.05,.075,.46).applyMatrix4(TM4(rx+.022,ty,s*sideZ(rx,.7)*.66,0,s*.16,0))));
 return{paint:mergeG(paintG),glass:mergeG([crease(glass,30)]),detail,head,tail,xf:c.xf,xr:c.xr,track:hw-.125}};
const wheelGeo=()=>{const A=new Acc(),pr=[[.215,-.105],[.30,-.112],[.326,-.095],[.335,-.06],[.335,.06],[.326,.095],[.30,.112],[.215,.105]].map(p=>new THREE.Vector2(p[0],p[1])),t=new THREE.LatheGeometry(pr,26);A.add(t,0,.92,0,TM4(0,0,0,Math.PI/2));
 A.add(cyl(.222,.222,.17,24),0,.6,0,TM4(0,0,0,Math.PI/2),1.6);[-1,1].forEach(s=>{A.add(new THREE.TorusGeometry(.212,.013,6,26),1,.25,-.9,TM4(0,0,s*.10));A.add(cyl(.045,.05,.03,14),1,.25,-.9,TM4(0,0,s*.098,Math.PI/2));A.add(cyl(.13,.13,.012,20),2,.4,-.8,TM4(0,0,s*.0865,Math.PI/2));
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2;[-.12,.12].forEach(d=>A.add(box(.022,.185,.02),1,.25,-.9,TM4(-Math.sin(a+d*.6)*.122,Math.cos(a+d*.6)*.122,s*.10,0,0,a+d)))}});
 return inst(A.build(),[lin(0x17181a),lin(0xc3c9d0),lin(0x5a5f66)])};

/* ---------- trees ---------- */
/* card facing `dir`, normals blown outward from the crown so foliage shades like a volume */
const cards=(list)=>{const p=[],n=[],u=[],c=[],q=new THREE.Quaternion(),a=new V3(),m=new THREE.Matrix4();list.forEach(k=>{q.setFromUnitVectors(new V3(0,0,1),k.d.clone().normalize());const r=new THREE.Quaternion().setFromAxisAngle(new V3(0,0,1),k.r||0);q.multiply(r);const w=k.w/2,h=k.h/2,P=[[-w,-h],[w,-h],[w,h],[-w,h]].map(z=>a.set(z[0],z[1],0).applyQuaternion(q).add(k.p).clone()),UV=[[0,0],[1,0],[1,1],[0,1]];[0,1,2,0,2,3].forEach(i=>{const s=P[i],N0=s.clone().sub(k.c);N0.y+=k.up||.35;N0.normalize();p.push(s.x,s.y,s.z);n.push(N0.x,N0.y,N0.z);u.push(...UV[i]);const g=k.g;c.push(g,g,g)})});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g};
const ballCards=(blobs,per,size)=>{const L=[],cen=new V3();blobs.forEach(b=>cen.add(new V3(b[0],b[1]-.25,b[2]).multiplyScalar(1/blobs.length)));blobs.forEach(b=>{const n=Math.round(per*b[3]*b[3]*2.2)+4;for(let i=0;i<n;i++){const y=1-(i+.5)/n*1.75,r=Math.sqrt(Math.max(0,1-y*y)),a=i*2.39996+rnd()*.6,d=new V3(Math.cos(a)*r,y,Math.sin(a)*r),k=.66+rnd()*.38,p=d.clone().multiplyScalar(b[3]*k).add(new V3(b[0],b[1],b[2]));const nd=d.clone().add(new V3((rnd()-.5)*1.5,(rnd()-.2)*1.1,(rnd()-.5)*1.5));const s=size*(.8+rnd()*.5);L.push({p,d:nd,r:rnd()*6.28,w:s,h:s,c:cen,g:(.50+.5*sm(-.7,.8,y))*(.55+.45*sm(.6,1,k))*(.88+rnd()*.24)})}});return cards(L)};
const treeV=[],TREES=low?3:5;
const treeT=i=>treeV[i]||(treeV[i]=(()=>{const n=5+(rnd()*3|0),bl=[[0,2.35,0,.74]];for(let k=0;k<n;k++){const a=k/n*6.283+rnd()*.7,r=.5+rnd()*.25;bl.push([Math.cos(a)*r,1.75+rnd()*.75,Math.sin(a)*r,.48+rnd()*.2])}
 const bend=(rnd()-.5)*.22,tr=[loft([[-.05,.155,.155],[.06,.108,.108],[.35,.082,.082,bend*.2],[1,.066,.066,bend*.7],[1.75,.042,.042,bend],[2.3,.014,.014,bend]],9,10,2,(q,a,y)=>[q[0]*(1+.14*Math.sin(a*3+y*2)*sm(.5,-.05,y)),y,q[2]*(1+.14*Math.sin(a*3+y*2)*sm(.5,-.05,y))],0)];
 bl.slice(1).forEach(b=>{const y0=1.0+rnd()*.35;tr.push(tube([[bend*.7,y0,0],[b[0]*.45+bend*.5,mix(y0,b[1],.6),b[2]*.45],[b[0]*.9,b[1]+.05,b[2]*.9]],.021,5,5))});
 return{leaf:ballCards(bl,low?9:13,.74),trunk:mergeG(tr)}})());
const pineT=()=>tp('pine',()=>{const L=[],cen=new V3(0,1.6,0);for(let t=0;t<9;t++){const y=.75+t*.30,R=.98*(1-t/9.6),n=Math.max(5,Math.round(11-t*.8));for(let i=0;i<n;i++){const a=i/n*6.283+t*.7+rnd()*.2,dir=new V3(Math.cos(a),0,Math.sin(a));for(const tilt of [0,1]){/* card plane contains the branch direction, drooping */const p=dir.clone().multiplyScalar(R*.5);p.y=y-R*.13;L.push({p,a,R,y,tilt,g:.62+.38*rnd()})}}}
 const P=[],Nn=[],U=[],C=[];L.forEach(k=>{const d=new V3(Math.cos(k.a),-.32,Math.sin(k.a)).normalize(),s=new V3(-Math.sin(k.a),k.tilt?.9:-.25,Math.cos(k.a)).normalize(),o0=new V3(0,k.y+.03,0),w=k.R*.46;const q=[[-1,0],[1,0],[1,1],[-1,1]].map(z=>o0.clone().addScaledVector(s,z[0]*w).addScaledVector(d,z[1]*k.R*1.08)),UV=[[0,1],[1,1],[1,0],[0,0]];[0,1,2,0,2,3].forEach(i=>{const n=q[i].clone().sub(new V3(0,k.y-.5,0)).normalize();P.push(q[i].x,q[i].y,q[i].z);Nn.push(n.x,n.y,n.z);U.push(...UV[i]);const g=k.g*(i===0||i===1||i===3?.72:1.05);C.push(g,g,g)})});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return{leaf:g,trunk:mergeG([loft([[-.05,.12,.12],[.1,.085,.085],[1.6,.05,.05],[3.35,.006,.006]],8,6,2,null,0)])}});
const shrubV=[];const shrubT=i=>shrubV[i]||(shrubV[i]=ballCards([[0,.12,0,.2],[.07,.17,.05,.13],[-.08,.15,-.04,.14]],low?60:90,.21));
const palmT=()=>tp('palm',()=>{const p=[],n=[],u=[],c=[],ix=[],H=7.35;for(let j=0;j<17;j++){const a=j*2.39996,lift=.75-1.15*(j/17),Ln=2.7+rnd()*.6,W=.46,S=9,b=p.length/3;for(let i=0;i<=S;i++){const t=i/S,r=t*Ln*(1-.12*t),y=H+lift*r*.75-.17*r*r*(.8+.5*(j/17)),fold=.16*Math.sin(Math.PI*Math.min(1,t*1.1));for(const s of [-1,0,1]){const w=s*W;p.push(Math.cos(a)*r-Math.sin(a)*w,y-Math.abs(s)*fold,Math.sin(a)*r+Math.cos(a)*w);const q=new V3(Math.cos(a)*r*.25-Math.sin(a)*s*.35,1,Math.sin(a)*r*.25+Math.cos(a)*s*.35).normalize();n.push(q.x,q.y,q.z);u.push(t,(s+1)/2);const g=(.6+.45*t)*(1-.25*(j/17));c.push(g,g,g)}}
  for(let i=0;i<S;i++)for(let s=0;s<2;s++){const k=b+i*3+s;ix.push(k,k+1,k+3,k+1,k+4,k+3)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);
 const tr=[loft([[-.05,.24,.24],[.15,.17,.17],[1,.135,.135],[6.9,.105,.105],[7.4,.12,.12]],10,30,2,(q,a,y)=>{const k=1+.07*Math.abs(Math.sin(y*9));return[q[0]*k,y,q[2]*k]},2)];for(let j=0;j<4;j++)tr.push(sph(.12,8,6).applyMatrix4(TM4(Math.cos(j*1.6)*.19,7.12,Math.sin(j*1.6)*.19)));return{leaf:g.toNonIndexed(),trunk:mergeG(tr)}});
/* potted plant leaf: folded, arched, glossy */
const leafT=(L,W,arch)=>tp('lf'+L+W+arch,()=>{const p=[],u=[],ix=[],S=6;for(let i=0;i<=S;i++){const t=i/S,w=W*Math.pow(Math.sin(Math.PI*Math.min(1,t*.93+.05)),.8),z=arch*t*t*L,y=t*L*(1-.12*arch*t);for(const s of [-1,0,1]){p.push(s*w,y,z+Math.abs(s)*w*.35);u.push((s+1)/2,t)}}for(let i=0;i<S;i++)for(let s=0;s<2;s++){const k=i*3+s;ix.push(k,k+1,k+3,k+1,k+4,k+3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g});
const leafSkin=()=>T.lsk||(T.lsk=(()=>{const c=cv(64,256),x=c.getContext('2d');const g=x.createLinearGradient(0,0,64,0);g.addColorStop(0,'#3d7a44');g.addColorStop(.5,'#5c9a55');g.addColorStop(1,'#3d7a44');x.fillStyle=g;x.fillRect(0,0,64,256);x.strokeStyle='rgba(205,228,170,.55)';x.lineWidth=2.4;x.beginPath();x.moveTo(32,0);x.lineTo(32,256);x.stroke();x.lineWidth=1;for(let y=10;y<256;y+=17){x.beginPath();x.moveTo(0,y-15);x.lineTo(32,y);x.lineTo(64,y-15);x.stroke()}return mkTex(c)})());

/* ---------- office chair ---------- */
const chairT=()=>tp('chair',()=>{const fr=[],mt=[],seat=[],back=[];const bx=(w,h,d,m)=>box(w,h,d).applyMatrix4(m);
 for(let i=0;i<5;i++){const a=i/5*6.283+.3,s=Math.sin(a),c=Math.cos(a);fr.push(tube([[0,.095,0],[s*.13,.088,c*.13],[s*.275,.058,c*.275]],.019,5,6));fr.push(cyl(.028,.028,.018,12).applyMatrix4(TM4(s*.285-c*.014,.03,c*.285+s*.014,0,a+Math.PI/2,Math.PI/2)));fr.push(cyl(.028,.028,.018,12).applyMatrix4(TM4(s*.285+c*.014,.03,c*.285-s*.014,0,a+Math.PI/2,Math.PI/2)))}
 fr.push(cyl(.034,.04,.13,14).applyMatrix4(TM4(0,.15,0)));mt.push(cyl(.02,.02,.2,12).applyMatrix4(TM4(0,.3,0)));fr.push(bx(.2,.045,.24,TM4(0,.392,0)));fr.push(tube([[.1,.4,.05],[.2,.398,.06],[.255,.396,.06]],.007,4,5));
 /* seat cushion: superellipse slab with waterfall front */
 {const rows=[];for(const [y,k] of [[.405,.90],[.418,.975],[.445,1],[.470,.985],[.486,.93],[.492,.80],[.490,.5]]){const r=[];for(let i=0;i<28;i++){const a=-Math.PI+i/28*Math.PI*2,p=z=>Math.sign(z)*Math.pow(Math.abs(z),2/3.6),x=p(Math.sin(a))*.262*k,z=.035+p(Math.cos(a))*.255*k;r.push([x,y-.030*sm(.16,.30,z)-.010*(1-Math.pow(x/.262,2))*(y>.48?1:0),z])}rows.push(r)}seat.push(skin(rows,3))}
 /* curved mesh back in a frame */
 const bz=(x,y)=>-.262-.10*sm(.60,1.12,y)+.045*Math.exp(-Math.pow((y-.66)/.09,2))+.9*x*x*(1-.35*sm(.8,1.1,y)),bw=y=>.225-.035*sm(.86,1.12,y)-.03*sm(.62,.52,y);
 {const p=[],u=[],ix=[],nx=10,ny=12;for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const y=mix(.535,1.105,j/ny),x=mix(-1,1,i/nx)*bw(y);p.push(x,y,bz(x,y));u.push(x*3.2,y*3.2)}for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;ix.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();back.push(g)}
 {const pt=[];for(let i=0;i<=7;i++){const y=mix(.54,1.09,i/7),x=bw(y);pt.push([x,y,bz(x,y)])}for(let i=0;i<=4;i++){const x=mix(.16,-.16,i/4);pt.push([x,1.115,bz(x,1.115)])}for(let i=7;i>=0;i--){const y=mix(.54,1.09,i/7),x=-bw(y);pt.push([x,y,bz(x,y)])}for(let i=0;i<=3;i++){const x=mix(-.15,.15,i/3);pt.push([x,.525,bz(x,.525)])}pt.push(pt[0]);fr.push(tube(pt,.0125,54,6))}
 fr.push(tube([[0,.39,-.1],[0,.40,-.25],[0,.50,-.315],[0,.72,-.29],[0,.86,-.335]],.021,14,6));fr.push(tube([[-.2,.665,bz(.2,.665)-.012],[0,.665,-.268],[.2,.665,bz(.2,.665)-.012]],.017,8,6));
 [-1,1].forEach(s=>{fr.push(tube([[s*.13,.40,.02],[s*.285,.405,.01],[s*.305,.46,0],[s*.300,.655,-.005]],.0145,10,6));fr.push(new THREE.BoxGeometry(.075,.026,.25,2,1,4).applyMatrix4(TM4(s*.298,.672,.03,-.03,s*.06)))});
 return{fr:mergeG(fr),mt:mergeG(mt),seat:mergeG(seat),back:mergeG(back)}});
return{low:f=>{LQ=1;try{return f()}finally{LQ=0}},rnd,tex,cardTex,leafMat,wind,bodyM,person,figure,ped,carGeo,wheelGeo,treeT,TREES,pineT,palmT,shrubT,leafT,leafSkin,chairT,inst,Acc,K,TM4,loft,tube,box,cyl,sph,mergeG,crease,lin,mkTex,skin,SKN,HRC,TOPC,PNT}}})();
