/* 3S isometric illustration kit: flat palette, low-poly people, plants, trees and city props. Overrides parts of Art3S. */
(function(){'use strict';
window.Iso3S=function(THREE,ART){
const {Acc,K,inst,loft,box,cyl,mergeG,lin}=ART,V3=THREE.Vector3;
let sd=23;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const T4=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new THREE.Matrix4().compose(new V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new V3(sx,sy,sz));
const C={navy:0x22344e,navyD:0x18263b,wood:0xe3ae72,woodD:0xb67d46,brown:0x8d5938,floor:0xdcbd94,slat:0xc08a52,white:0xf1f0ec,cream:0xeadcc4,pot:0xdcd9d1,carpet:0x7f8b94,steel:0x8fa3ad,glass:0xbfe3ea,
 grass:0x7dbb8c,grassD:0x5f9f6e,road:0x3c4657,walk:0xbcc7cd,plaza:0xc6cfd3,mint:0x5fe0cf,teal:0x3b716b,blue:0x3a6496,purple:0x9a86de,trunk:0x7b4a2d,soil:0x6a4630};

/* ---------- textures: nothing but flat colour ---------- */
const one=document.createElement('canvas');one.width=one.height=8;{const x=one.getContext('2d');x.fillStyle='#3c4657';x.fillRect(0,0,8,8)}
const tex=()=>({map:null,nor:null,c:one});

/* ---------- foliage ---------- */
const LC={green:0x4f9c50,deep:0x33794a,lime:0x6fb057,needle:0x2f6f52,red:0xe0825a,violet:0xa58be0,frond:0x4a9755,dao:0xf29ab8,mai:0xf4c63a},LM={};
const leafMat=k=>LM[k]||(LM[k]=new THREE.MeshStandardMaterial({color:lin(LC[k]||LC.green),roughness:1,metalness:0,envMapIntensity:0,flatShading:true,side:THREE.DoubleSide}));
const G={},memo=(k,f)=>G[k]||(G[k]=f());
const blobs=L=>mergeG(L.map(([x,y,z,r])=>{const g=new THREE.IcosahedronGeometry(r,1),P=g.attributes.position;for(let i=0;i<P.count;i++){const a=P.getX(i),b=P.getY(i),c=P.getZ(i),n=1+.07*Math.sin(a*9/r+x*5)*Math.cos(c*7/r+z*3);P.setXYZ(i,a*n,b*n*.86,c*n)}g.translate(x,y,z);return g}));
const TREES=5,treeT=i=>memo('tree'+i,()=>{const L=[[0,2.5,0,.72]];const n=4;for(let k=0;k<n;k++){const a=k/n*6.283+i*.6,r=.5+rnd()*.14;L.push([Math.cos(a)*r,2.02+rnd()*.3,Math.sin(a)*r,.5+rnd()*.14])}
 return{leaf:blobs(L),trunk:mergeG([cyl(.07,.11,1.9,6).applyMatrix4(T4(0,.95,0)),cyl(.03,.05,.7,5).applyMatrix4(T4(.18,1.6,0,0,0,-.6)),cyl(.03,.05,.7,5).applyMatrix4(T4(-.16,1.55,.08,0,0,.6))])}});
const pineT=()=>memo('pine',()=>({leaf:mergeG([[1.05,1.4,1.35],[.84,1.25,2.1],[.6,1.1,2.8]].map(([r,h,y])=>new THREE.ConeGeometry(r,h,8).applyMatrix4(T4(0,y,0,0,y)))),trunk:cyl(.08,.12,1,6).applyMatrix4(T4(0,.5,0))}));
const palmT=()=>memo('palm',()=>{const t=treeT(1);return{leaf:t.leaf.clone().scale(1.75,1.75,1.75),trunk:t.trunk.clone().scale(1.75,1.75,1.75)}});
/* a broad folded leaf: two facets each side of the midrib, bent outwards */
const blade=(L,W,bend)=>{const S=3,p=[],P=(t,s)=>{const w=W*[.35,1,.8,0][Math.round(t*S)],y=L*t*(1-.18*bend*t),z=L*bend*t*t;return[s*w,y+Math.abs(s)*w*.12,z+Math.abs(s)*w*.42]};
 for(let i=0;i<S;i++){const a=i/S,b=(i+1)/S;[-1,1].forEach(s=>{const q=[P(a,0),P(b,0),P(a,s),P(b,s)];p.push(...q[0],...q[2],...q[1],...q[2],...q[3],...q[1])})}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();return g};
const cluster=(n,L,W,b0,b1,r0)=>{const A=[];for(let i=0;i<n;i++){const k=i/n,a=i*2.4+rnd()*.4,l=L*(.72+.28*(1-k)+rnd()*.14);A.push(blade(l,W*(.85+rnd()*.3),b0+(b1-b0)*k).applyMatrix4(T4(Math.sin(a)*r0,0,Math.cos(a)*r0,.12+.3*k,a)))}return mergeG(A)};
const shrubT=i=>memo('sh'+i%4,()=>cluster(9,.36,.055,.15,.8,.03));
const plantT=i=>memo('pl'+i%3,()=>({a:cluster(8,1.02,.135,.12,.62,.07),b:cluster(7,.86,.125,.3,.95,.1)}));
const leafT=(L,W)=>memo('lf'+L+W,()=>blade(L,W,.3));

/* ---------- people: soft, rounded, big-headed figures built from smooth shells; every joint overlaps the next so bends stay seamless ---------- */
const SK=[0xf3c7a4,0xe8b088,0xa9744f,0xf8d6ba,0xc98f66],BL=[0xf09a8a,0xe58a72,0x9c5842,0xf6a79a,0xc07253],HR=[0x2b2120,0x42291f,0x6b4430,0x231f28,0x8a5a3a,0x3a2a2c],
 SHIRT=[0xb9d5ee,0xa9dcc4,0xcfc4ee,0xf4efe4,0xf7c9b6,0xf3dc9f,0xa8c4e6,0xeef1f4,0xf4bccb,0x9ed3d6],SUIT=[0x2b4a68,0x37605f,0x6d5346,0x36415c],PANT=[0x35466a,0x47536e,0x5b5268,0x2f3d5e,0x7a6a58];
/* joint positions: hip above the floor, knee, ankle, shoulder, elbow, wrist, head */
const JT={hip:.665,knee:.285,ankle:.285,shX:.172,shY:.322,elbow:.200,wrist:.190,head:.452};
const mt=(k,f)=>memo('p'+QL+k,()=>{const A=new Acc();f(A);return A.build()});
let QL=1;const sg=n=>Math.max(6,Math.round(n*QL)),PI=Math.PI,cl=x=>x<0?0:x>1?1:x,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const key=(K,x)=>{let i=0;while(i<K.length-2&&x>K[i+1][0])i++;const a=K[i],b=K[i+1],t=sm(a[0],b[0],x);return a[1]+(b[1]-a[1])*t};
const el=(A,tag,x,y,z,a,b,c,o={})=>A.add(new THREE.SphereGeometry(1,sg(o.w||12),sg(o.h||9)),tag,1,o.k||0,T4(x,y,z,o.rx||0,o.ry||0,o.rz||0,a,b,c));
/* tapered capsule along y with round ends; fx, fz flatten it */
const limb=(A,tag,rows,seg=12,fx=1,fz=1,k=0,m=null)=>{const p=[],n=QL<.8?2:3,a=rows[0],b=rows[rows.length-1];for(let i=0;i<=n;i++){const q=i/n*PI/2;p.push(new THREE.Vector2(Math.max(.0004,Math.sin(q)*a[1]),a[0]-Math.cos(q)*a[1]*(a[2]||1)))}
 for(let j=1;j<rows.length-1;j++)p.push(new THREE.Vector2(rows[j][1],rows[j][0]));for(let i=0;i<=n;i++){const q=i/n*PI/2;p.push(new THREE.Vector2(Math.max(.0004,Math.cos(q)*b[1]),b[0]+Math.sin(q)*b[1]*(b[2]||1)))}
 const M0=T4(0,0,0,0,0,0,fx,1,fz);A.add(new THREE.LatheGeometry(p,sg(seg)),tag,1,k,m?m.multiply(M0):M0)};
/* torso outline [y, half width, half depth, z]; also used to lay lapels, ties and lanyards on the cloth */
const TOP=f=>f?[[-.005,.160,.140],[.03,.178,.158],[.11,.176,.160],[.21,.172,.150],[.30,.176,.134],[.360,.158,.112],[.415,.090,.076]]:[[-.005,.166,.142],[.03,.184,.162],[.11,.188,.167],[.21,.188,.156],[.30,.190,.140],[.360,.170,.116],[.415,.094,.078]];
const at=(R,y)=>[1,2].map(i=>key(R.map(r=>[r[0],r[i]]),y));
const onT=(R,a,y,d)=>{const [x,z]=at(R,y),s=Math.sin(a),c=Math.cos(a);return[s*(x+d),y,c*(z+d)]};
/* cloth strip lying on the torso: centre angle and half width change with height */
const strip=(A,R,tag,y0,y1,ca,hw,d,n=6)=>{const p=[],ix=[],N=sg(n);for(let j=0;j<=N;j++){const y=y0+(y1-y0)*j/N,c=ca(j/N),h=hw(j/N);for(let i=0;i<3;i++)p.push(...onT(R,c+(i-1)*h,y,d))}for(let j=0;j<N;j++)for(let i=0;i<2;i++){const a=j*3+i;ix.push(a,a+1,a+3,a+1,a+4,a+3)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();A.add(g,tag,1,0)};
const pelvis=f=>mt('pv'+f,A=>{A.add(loft([[-.085,.05,.07],[-.072,.115,.105],[-.035,.160,.138],[.01,.170,.146],[.06,.164,.140],[.10,.10,.09]],sg(16),sg(8),2.3),K.pants,1,0)});
const torso=(f,kind,badge)=>mt('t'+f+kind+badge,A=>{const R=TOP(f),suit=kind==='suit';
 A.add(loft([[-.02,.12,.10],...R,[.435,.035,.035]],sg(18),sg(13),2.2),K.top,1,0);
 A.add(new THREE.TorusGeometry(1,.075,5,sg(18)),K.top,1,0,T4(0,.022,0,PI/2,0,0,at(R,.022)[0]*1.0,at(R,.022)[1]*1.0,.17));
 limb(A,K.skin,[[.38,.054],[.49,.052]],10,1,1,.5);
 if(kind==='hood'){A.add(new THREE.TorusGeometry(.078,.034,8,sg(18)),K.top,1,0,T4(0,.418,-.010,PI/2-.22));el(A,K.top,0,.365,-.112,.100,.080,.050);A.add(loft([[.040,.095,.040],[.055,.108,.050],[.10,.104,.050],[.140,.074,.044],[.150,.05,.03]],sg(12),5,2.6),K.top,1,0,T4(0,0,.118),.93)}
 else if(suit){strip(A,R,K.shirt,.18,.405,()=>0,t=>.02+.46*t,.004,7);[-1,1].forEach(s=>strip(A,R,K.black,.165,.395,t=>s*(.05+.46*t),t=>.05+.15*Math.sin(Math.min(1,t*1.25)*PI*.8),.009,7));[.060,.125].forEach(y=>{const q=onT(R,.05,y,.004);el(A,K.metal,q[0],q[1],q[2],.011,.011,.006,{w:6,h:5})})}
 else{A.add(new THREE.TorusGeometry(.066,.017,6,sg(16)),K.shirt,1,0,T4(0,.412,.004,PI/2-.16));if(kind==='shirt'){strip(A,R,K.shirt,.01,.385,()=>0,()=>.055,.004,8);[.08,.17,.26].forEach(y=>{const q=onT(R,0,y,.007);el(A,K.metal,q[0],q[1],q[2],.008,.008,.004,{w:6,h:5})})}}
 if(badge==='tie'){strip(A,R,K.accent,.115,.360,()=>0,t=>.13-.055*t,.014,5);const q=onT(R,0,.368,.014);el(A,K.accent,q[0],q[1],q[2],.021,.022,.014)}
 if(badge==='card'){[-1,1].forEach(s=>strip(A,R,K.accent,.195,.395,t=>s*(.03+.46*t),()=>.042,.010,6));const q=onT(R,0,.158,.014);A.add(box(.066,.084,.010),K.card,1,0,T4(q[0],q[1],q[2],-.05));A.add(box(.066,.022,.012),K.accent,1,0,T4(q[0],q[1]+.031,q[2]+.0005,-.05));A.add(box(.030,.026,.012),K.iris,1,0,T4(q[0],q[1]-.006,q[2]+.0008,-.05))}});
/* head: joint at the top of the neck, face to +z. One function shapes the skull, the hair follows the same surface */
const HC=.212,skull=(x,y,z,k=1)=>{const low=Math.max(0,-y),ch=Math.exp(-(((y+.42)/.40)**2)),rx=1+.075*ch,ry=low?Math.pow(low,.94)*-1:y;return[x*.224*rx*k,HC+(y>0?y*.224:ry*.200)*k,(z>0?z*.196*(1+.03*ch):z*.212*(1-.10*low))*k+.008]};
const shellG=(w,h,f)=>{const g=new THREE.SphereGeometry(1,sg(w),sg(h)),P=g.attributes.position;for(let i=0;i<P.count;i++){const q=f(P.getX(i),P.getY(i),P.getZ(i));P.setXYZ(i,q[0],q[1],q[2])}g.computeVertexNormals();const N=g.attributes.normal,W=sg(w)+1,H=sg(h);for(let j=0;j<=H;j++){const a=j*W,b=a+W-1,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l)}return g};
const EY=.196,EX=.080,face=(x,y)=>{/* depth of the face surface at x, y */const uy=(y-HC)/(y>HC?.224:.202),ux=x/.236;return Math.sqrt(Math.max(.02,1-uy*uy-ux*ux))*.199+.008};
const headA=(A,o)=>{A.add(shellG(22,16,(x,y,z)=>skull(x,y,z)),K.skin,1,.5);
 [-1,1].forEach(s=>{el(A,K.skin,s*.219,.190,-.008,.022,.040,.032,{w:8,h:7,k:.5});
  const bx=s*(EX+.006),by=.262+o.bh;A.add(new THREE.TorusGeometry(.034,.0065,5,sg(8),1.5),K.hair,1,0,T4(bx,by-.034,face(bx,by)+.004,-.12,s*.30,PI/2-.75+s*o.bt));
  el(A,K.iris,s*.128,.142,face(.128,.142)-.004,.036,.024,.010,{w:10,h:6,ry:s*.62})});
 el(A,K.skin,0,.166,face(0,.166)+.004,.016,.012,.013,{w:8,h:6,k:.9});
};
const MY=.120,mouthG=o=>mt('mo'+o.open+o.mw,A=>{const z=face(0,MY);if(o.open)A.add(new THREE.SphereGeometry(1,sg(10),sg(6),0,PI*2,PI/2,PI/2),K.lips,1,0,T4(0,.010,z-.002,-.12,0,0,.030,.026,.009));else A.add(new THREE.TorusGeometry(o.mw,.0052,5,sg(10),1.9),K.lips,1,0,T4(0,o.mw*.86,z+.002,-.10,0,-PI/2-.95))});
const eyesG=()=>mt('ey',A=>[-1,1].forEach(s=>{const z=face(EX,EY);el(A,K.black,s*EX,0,z-.001,.0235,.033,.013,{w:11,h:8,ry:s*.34});el(A,K.white,s*EX+.007,.012,z+.0105,.0088,.0100,.0045,{w:7,h:6});el(A,K.white,s*EX-.008,-.012,z+.0100,.0046,.0050,.003,{w:6,h:5})}));
/* hairline height (in skull units) against the angle from the face: front, temple, ear, nape */
const HL={short:[[0,.50],[.45,.44],[.85,.34],[1.12,.02],[1.35,-.05],[1.6,.14],[1.95,-.25],[2.4,-.50],[3.15,-.55]],buzz:[[0,.52],[.7,.46],[1.05,.16],[1.3,.02],[1.6,.16],[1.95,-.2],[2.4,-.46],[3.15,-.5]],
 bang:[[0,.27],[.6,.24],[.85,.16],[1.05,-.34],[1.4,-.55],[2,-.7],[3.15,-.75]],pull:[[0,.46],[.5,.40],[.85,.24],[1.1,-.02],[1.45,.02],[1.8,-.2],[2.4,-.55],[3.15,-.62]]};
const hairA=(A,st)=>{const fem=st==='long'||st==='bob',up=st==='pony'||st==='bun',line=HL[st==='buzz'?'buzz':fem?'bang':up?'pull':'short'],vol=st==='buzz'?.035:st==='curly'?.07:fem?.115:up?.075:.095;
 A.add(shellG(30,20,(x,y,z)=>{const az=Math.atan2(x,z);let th=key(line,Math.abs(az));if(st==='side')th+=.10*Math.sin(az*1.2)*sm(1.2,.2,Math.abs(az));if(up)th+=.07*Math.sin(az*1.6)*sm(1.1,.2,Math.abs(az));if(fem)th+=.035*Math.cos(az*7);if(st==='short')th+=.05*Math.cos(az*6+.8)*sm(1,.3,Math.abs(az));
  const on=sm(th-.05,th+.09,y),rr=Math.sqrt(Math.max(0,1-y*y)),g2=(c,w)=>Math.exp(-(((az-c)/w)**2)),puff=st==='short'?(.085*g2(.55,.5)+.065*g2(-.45,.42))*sm(.35,.62,y)*rr:st==='side'?(.15*g2(.62,.62)+.05*g2(-.7,.4))*sm(.30,.62,y)*rr:up?.075*g2(.5,.6)*sm(.35,.62,y)*rr:0,top=sm(.1,.95,y)*(st==='buzz'?.0:.045),k=1+(-.11+(vol+top+puff*1.3+.11)*on);return skull(x,y,z,k)}),K.hair,1,0,null,(x,y,z)=>1+.42*Math.exp(-(((y-.372)/.030)**2))*sm(-.12,.10,z));
 const c=(x,y,z,a,b,d,o)=>el(A,K.hair,x,y,z,a,b,d,Object.assign({w:12,h:9},o));
 if(st==='short'){A.add(new THREE.TorusGeometry(.040,.010,6,sg(9),2.0),K.hair,1,0,T4(-.030,.458,-.01,0,.5,.1))}
 if(st==='curly'){const n=22;for(let i=0;i<n;i++){const y=1-i/n*1.05,a=i*2.4,r=Math.sqrt(Math.max(0,1-y*y));if(Math.cos(a)*r>.55&&y<.42)continue;const q=skull(Math.sin(a)*r,y,Math.cos(a)*r,1.06);c(q[0],q[1],q[2],.062,.058,.062,{w:8,h:7})}}
 if(fem){[-1,1].forEach(s=>{c(s*.198,st==='bob'?.115:.10,.030,.040,st==='bob'?.125:.150,.070,{rz:s*(st==='bob'?-.10:.04)})});if(st==='bob')c(0,.115,-.110,.205,.150,.120)}
 if(up){[-1,1].forEach(s=>c(s*.207,.155,.075,.018,.075,.026,{rz:s*.06}))}
 if(st==='bun'){c(0,.462,-.070,.090,.080,.086,{w:14,h:11});A.add(new THREE.TorusGeometry(.062,.016,6,sg(14)),K.accent,1,0,T4(0,.410,-.055,PI/2-.25))}
 if(st==='pony')A.add(new THREE.TorusGeometry(.036,.015,6,sg(12)),K.accent,1,0,T4(0,.330,-.222,.5))};
const extraA=(A,gl,ph)=>{if(gl){[-1,1].forEach(s=>{A.add(new THREE.TorusGeometry(.047,.0062,6,sg(18)),K.black,1,0,T4(s*(EX+.004),EY,face(EX,EY)+.018,0,s*.24));limb(A,K.black,[[-.085,.005],[.085,.005]],5,1,1,0,T4(s*.212,EY+.008,.080,PI/2,s*-.34))});A.add(new THREE.TorusGeometry(.036,.0058,5,sg(6),1.6),K.black,1,0,T4(0,EY-.016,face(0,EY)+.020,0,0,.77))}
 if(ph){A.add(new THREE.TorusGeometry(.250,.017,7,sg(20),PI),K.black,1,0,T4(0,.215,-.012));[-1,1].forEach(s=>{el(A,K.accent,s*.246,.195,-.006,.030,.058,.054,{w:12,h:9});el(A,K.black,s*.230,.195,-.006,.024,.050,.047,{w:10,h:8})})}};
/* hair that hangs loose swings on its own joint */
const tailG=st=>mt('tl'+st,A=>{if(st==='pony'){limb(A,K.hair,[[-.225,.024,1.6],[-.16,.058],[-.08,.066],[0,.040]],11,1,.88,0,T4(0,0,-.022,.18))}else{A.add(loft([[-.355,.06,.022],[-.33,.150,.050],[-.22,.186,.064],[-.06,.200,.080],[.08,.190,.090],[.17,.10,.06]],sg(16),sg(9),2.4),K.hair,1,0)}});
const uarm=(k)=>mt('ua'+k,A=>{limb(A,K.top,k==='tee'?[[-.120,.066,.35],[-.06,.066],[0,.067]]:[[-JT.elbow,.052],[-.10,.060],[0,.066]],11);if(k==='tee')limb(A,K.skin,[[-JT.elbow,.044],[-.05,.048]],11,1,1,.5)});
const farm=(k,watch)=>mt('fa'+k+watch,A=>{if(k==='long'){limb(A,K.top,[[-.168,.045,.5],[-.09,.050],[0,.051]],12);A.add(new THREE.TorusGeometry(.040,.012,6,sg(14)),K.shirt,1,0,T4(0,-.176,0,PI/2));limb(A,K.skin,[[-.20,.030],[-.15,.032]],9,1,1,.5)}else{limb(A,K.skin,[[-.195,.034],[-.09,.042],[0,.044]],11,1,1,.5);if(k==='roll')A.add(new THREE.TorusGeometry(.044,.013,6,sg(14)),K.top,1,0,T4(0,-.026,0,PI/2))}if(watch&&k!=='long')A.add(new THREE.TorusGeometry(.037,.011,6,sg(14)),K.black,1,0,T4(0,-.158,0,PI/2))});
const hand=s=>mt('hd'+s,A=>{el(A,K.skin,0,-.046,.004,.034,.054,.043,{w:10,h:7,k:.5});el(A,K.skin,-s*.026,-.034,.030,.014,.027,.015,{w:6,h:5,rx:-.55,rz:-s*.35,k:.5})});
const thigh=()=>mt('th',A=>limb(A,K.pants,[[-JT.knee,.075],[-.16,.087],[-.02,.098]],13,1,1.06));
const shin=()=>mt('sn',A=>{limb(A,K.pants,[[-.235,.068,.35],[-.13,.071],[0,.075]],13);A.add(new THREE.TorusGeometry(.065,.013,5,sg(12)),K.pants,1,0,T4(0,-.238,0,PI/2));limb(A,K.sole,[[-.285,.042],[-.22,.044]],9)});
/* football kit: shorts, bare knees, long socks */
const kitThigh=()=>mt('thk',A=>{limb(A,K.pants,[[-.17,.092,.3],[-.02,.100]],13,1,1.06);limb(A,K.skin,[[-JT.knee,.066],[-.10,.074]],11,1,1,.5)}),kitShin=()=>mt('snk',A=>{limb(A,K.top,[[-.265,.052],[-.17,.064],[-.09,.062,.4]],12);limb(A,K.skin,[[-.12,.056],[0,.066]],11,1,1,.5)});
/* shoe: ankle joint at the origin, sole at y -.09 */
const shoe=()=>mt('sh',A=>{A.add(shellG(12,8,(x,y,z)=>[x*.066*(1+.12*z),Math.max(-.032,y*(z>0?.052-.012*z:.060))-.040,z*.112+.034]),K.shoe,1,0);A.add(shellG(12,5,(x,y,z)=>[x*.070*(1+.12*z),y*.018-.075,z*.118+.034]),K.sole,1,0);el(A,K.sole,0,-.012,.074,.026,.010,.020,{w:6,h:4,rx:.45})});
const personM=ART.bodyM.clone();personM.onBeforeCompile=ART.bodyM.onBeforeCompile;personM.flatShading=false;personM.envMapIntensity=0;personM.side=THREE.DoubleSide;personM.roughness=1;
const bodyM=ART.bodyM;bodyM.flatShading=true;bodyM.envMapIntensity=0;bodyM.side=THREE.DoubleSide;
const person=o=>{const q0=QL;if(o.low)QL=.66;try{const s0=o.seed||0,h=n=>{const s=Math.sin((s0+1)*(n*12.9898+4.1))*43758.5453;return s-Math.floor(s)},fem=['long','bun','pony','bob'].includes(o.style)?1:0;
 let st=o.style;if(st==='short'){const q=h(1);st=q<.45?'short':q<.72?'side':'curly'}
 const kit=o.outfit==='kit',suit=o.outfit==='blazer'||(o.outfit==null&&h(3)<.14),kind=kit?'tee':suit?'suit':h(4)<.34?'shirt':h(4)<.66?'hood':'tee',sl=suit||kind==='hood'?'long':kind==='shirt'?'roll':'tee',badge=o.badge||(suit&&h(2)<.6?'tie':'card');
 const top=lin(o.top!=null?o.top:suit?SUIT[h(6)*4|0]:SHIRT[h(6)*SHIRT.length|0]),W=lin(0xfbfaf6),si=(o.skin||0)%5;
 const pal=[];pal[K.skin]=lin(SK[si]);pal[K.hair]=lin(HR[(o.hair||0)%6]);pal[K.top]=top;pal[K.shirt]=suit?W:top.clone().lerp(W,.55);pal[K.pants]=lin(o.pants!=null?o.pants:suit&&h(8)<.7?0x2d3a50:PANT[h(8)*5|0]);pal[K.shoe]=lin(suit?0x2a2426:[0x39404f,0xf3efe6,0x7b5238,0xd9604a,0x3f7f86][h(9)*5|0]);pal[K.white]=lin(0xffffff);pal[K.iris]=lin(BL[si]);pal[K.black]=suit?top.clone().multiplyScalar(.66):lin(0x272b36);pal[K.lips]=lin([0x9a463c,0x8e3f34,0x5f2c22,0xa84e47,0x743529][si]);pal[K.accent]=lin(o.accent||0xfe9e1d);pal[K.metal]=lin(0xc9ced4);pal[K.sole]=W;pal[K.card]=W;
 const hp=pal.slice();hp[K.black]=lin(0x2a2024);const g=new THREE.Group(),inner=new THREE.Group();g.add(inner);const Q={g,inner,det:[],lo:[],hip:JT.hip},M=(p,t,pl)=>{const m=new THREE.Mesh(inst(t,pl||pal),personM);m.castShadow=false;m.receiveShadow=true;p.add(m);return m},J=(p,x,y,z)=>{const q=new THREE.Group();q.position.set(x,y,z);p.add(q);return q};
 const wd=.95+h(12)*.17,hs=1+h(11)*.05;Q.wd=wd;
 Q.pel=J(inner,0,JT.hip,0);M(Q.pel,pelvis(fem)).scale.set(wd,1,wd);Q.torso=J(Q.pel,0,0,0);M(Q.torso,torso(fem,kind,badge)).scale.set(wd,1,wd);Q.head=J(Q.torso,0,JT.head,0);Q.head.scale.setScalar(hs);
 const fo={bh:(h(15)-.5)*.010,bt:(h(16)-.5)*.16,open:h(17)<.28?1:0,mw:.030+(h(18)*3|0)*.004},fk=[fo.open,fo.mw,(h(15)*3|0),(h(16)*3|0)].join('_');fo.bh=((h(15)*3|0)-1)*.004;fo.bt=((h(16)*3|0)-1)*.07;
 M(Q.head,mt('hd'+st+fk.slice(-3)+(o.glasses?1:0)+(o.phones?1:0),A=>{headA(A,fo);hairA(A,st);extraA(A,o.glasses,o.phones)}),hp);
 Q.eyes=J(Q.head,0,EY,0);M(Q.eyes,eyesG(),hp);Q.mo=J(Q.head,0,MY,0);M(Q.mo,mouthG(fo),hp);
 if(st==='pony'){Q.tail=J(Q.head,0,.332,-.232);M(Q.tail,tailG(st),hp)}else if(st==='long'){Q.tail=J(Q.head,0,.20,-.120);M(Q.tail,tailG(st),hp)}
 [-1,1].forEach(s=>{const sh=J(Q.torso,JT.shX*(fem?.93:1)*wd*s,JT.shY,-.004);M(sh,uarm(sl));const e=J(sh,0,-JT.elbow,0);M(e,farm(sl,s<0&&h(14)<.5?1:0));const w=J(e,0,-JT.wrist,0);M(w,hand(s));Q['sh'+s]=sh;Q['el'+s]=e;Q['wr'+s]=w;
  const q=J(Q.pel,(.088*wd)*s,-.012,0);M(q,kit?kitThigh():thigh());const kn=J(q,0,-JT.knee,0);M(kn,kit?kitShin():shin());const f=J(kn,0,-JT.ankle,0);M(f,shoe());Q['hp'+s]=q;Q['kn'+s]=kn;Q['ft'+s]=f});
 /* only joints move; the shells hang on them unchanged */g.traverse(m=>{if(m.isMesh){m.updateMatrix();m.matrixAutoUpdate=false}});Q.fem=fem;return Q}finally{QL=q0}};
const POSES={sit:Q=>{Q.inner.position.y=.485-JT.hip;[-1,1].forEach(s=>{Q['hp'+s].rotation.set(-1.5,.10*s,0);Q['kn'+s].rotation.x=1.45;Q['ft'+s].rotation.x=.05;Q['sh'+s].rotation.set(-.62,0,.10*s);Q['el'+s].rotation.x=-1.15});Q.torso.rotation.x=.06;Q.head.rotation.x=.04},
 stand:Q=>{[-1,1].forEach(s=>{Q['sh'+s].rotation.set(-.06-rnd()*.3,0,.13*s);Q['el'+s].rotation.x=-.25-rnd()*.9;Q['hp'+s].rotation.set((rnd()-.5)*.10,.12*s,.02*s)});Q.head.rotation.y=(rnd()-.5)*.7;Q.head.rotation.z=(rnd()-.5)*.14},
 run:Q=>{const f=rnd()<.5?1:-1;[-1,1].forEach(s=>{const a=s*f;Q['hp'+s].rotation.set(-a*.65,0,.02*s);Q['kn'+s].rotation.x=a>0?.35:1.05;Q['sh'+s].rotation.set(a*.7,0,.14*s);Q['el'+s].rotation.x=-1.2});Q.torso.rotation.x=.14}};
const figure=(o,pose)=>{const Q=person(o);POSES[pose](Q);Q.g.updateMatrixWorld(true);const gs=[];Q.g.traverse(m=>{if(!m.isMesh)return;const a=m.geometry.clone();a.applyMatrix4(m.matrixWorld);gs.push(a)});return THREE.BufferGeometryUtils.mergeBufferGeometries(gs,false)};
/* parts for the instanced passers-by: white, tinted per person */
const ped=()=>{const q0=QL;QL=.55;try{const w=new THREE.Color(1,1,1),pal=Array(14).fill(w),pl=pal.slice();pl[K.black]=pl[K.shoe]=pl[K.lips]=new THREE.Color(.16,.15,.17);pl[K.iris]=new THREE.Color(1,.72,.66);pl[K.sole]=new THREE.Color(.95,.95,.95);
 const pick=(t,f)=>{const ix=[],I=t.idx;for(let i=0;i<I.count;i+=3)if(f(t.t[I.getX(i)]))ix.push(I.getX(i),I.getX(i+1),I.getX(i+2));return Object.assign({},t,{idx:new THREE.BufferAttribute(new Uint32Array(ix),1),bs:null})},I=t=>inst(t,pl),tr=torso(0,'plain','none');
 const hd=mt('pedhead',A=>{headA(A,{bh:0,bt:0,open:0,mw:.032});[-1,1].forEach(s=>el(A,K.black,s*EX,EY,face(EX,EY),.024,.033,.013,{ry:s*.34}))}),hr=k=>mt('pedhair'+k,A=>{hairA(A,k);if(k==='long')A.add(loft([[-.355,.06,.022],[-.33,.150,.050],[-.22,.186,.064],[-.06,.200,.080],[.08,.190,.090],[.17,.10,.06]],10,6,2.4),K.hair,1,0,T4(0,.20,-.12))});
 const lower=mt('pedshin',A=>{limb(A,K.pants,[[-.235,.068,.35],[-.13,.071],[0,.075]],10);A.add(shellG(12,8,(x,y,z)=>[x*.066*(1+.12*z),Math.max(-.045,y*.054)-.040-JT.ankle,z*.112+.034]),K.shoe,1,0)});
 return{torso:I(pick(tr,q=>q===K.top||q===K.shirt)),hips:I(pelvis(0)),neck:I(pick(tr,q=>q===K.skin)),head:I(pick(hd,q=>q!==K.hair)),hair:I(hr('short')),hairL:I(hr('long')),ua:I(uarm('long')),fa:I(pick(farm('long',0),q=>q!==K.skin)),hand:I(hand(1)),thigh:I(thigh()),shin:I(lower)}}finally{QL=q0}};

/* ---------- soft movement ----------
   Every joint follows a target pose through its own damped spring, so starting, stopping, sitting down and turning all ease in and carry through.
   Steps are laid on top from the walking distance, which keeps the feet in time with the ground. Channels:
   0 height 1 side sway 2-4 hips 5-7 chest 8-10 head, then per side: shoulder x, shoulder z, elbow, wrist, thigh x, thigh z, knee, foot */
const CH=27,SD=[[-1,11],[1,19]],OMG=new Float32Array(CH),ZET=new Float32Array(CH),tg=new Float32Array(CH),gt=new Float32Array(CH),out=new Float32Array(CH);
[[0,7.5,.92],[1,5,1],[2,7,.9],[3,7,.9],[4,6,.9],[5,6.5,.78],[6,6,.8],[7,6,.8],[8,6,.72],[9,5.5,.86],[10,5,.75]].forEach(([i,o,z])=>{OMG[i]=o;ZET[i]=z});
SD.forEach(([,b])=>[[8,.68],[7,.75],[8.5,.62],[9,.55],[9,.9],[8,.9],[9,.9],[9,.8]].forEach(([o,z],k)=>{OMG[b+k]=o;ZET[b+k]=z}));
/* standing at rest: breathing, slow weight shift, relaxed arms */
const rest=(a,T,k=1)=>{const br=Math.sin(T*1.75),sw=(Math.sin(T*.62)+.5*Math.sin(T*.37+1.3))*k;a[0]=br*.0025*k;a[1]=sw*.013;a[2]=0;a[3]=Math.sin(T*.31)*.04*k;a[4]=sw*.022;a[5]=.02+br*.010*k;a[6]=-Math.sin(T*.31)*.03*k;a[7]=-sw*.028;a[8]=.02+Math.sin(T*.51+2)*.03*k;a[9]=0;a[10]=sw*.020+Math.sin(T*.43)*.035*k;
 for(const [s,b] of SD){a[b]=-.05+br*.018*k+Math.sin(T*.62-.7+s*.5)*.035*k;a[b+1]=s*(.17+br*.014*k);a[b+2]=-.30+Math.sin(T*.5+s)*.05*k;a[b+3]=-.10;const re=Math.max(0,s*sw)*.10;a[b+4]=-re*.7;a[b+5]=s*.02-a[4];a[b+6]=.03+re*1.3;a[b+7]=-re*.6}};
/* walking or running cycle added to a pose; w = 0..1 how much of it shows */
const step=(a,ph,w,run)=>{if(w<=.001)return;const sn=Math.sin(ph),cs=Math.cos(ph),A=run?.72:.50;
 a[0]+=w*((run?.045:.020)*Math.cos(2*ph)-(run?.03:.012));a[1]-=w*.018*cs;a[3]-=w*.12*sn;a[4]-=w*.034*cs;a[5]+=w*(run?.17:.045);a[6]+=w*.21*sn;a[7]+=w*.046*cs;a[8]+=w*(-.03+.022*Math.cos(2*ph+.6)-(run?.08:0));a[9]-=w*.09*sn;a[10]-=w*.018*cs;
 for(const [s,b] of SD){const p=s>0?ph:ph+PI,S=Math.sin(p),f=.5+.5*Math.cos(p-.28),k=f*f;a[b]+=w*((run?.75:.44)*Math.sin(p-.28)+(run?.10:.02));a[b+1]+=w*s*(.02+.02*S);a[b+2]-=w*((run?1.0:.08)+.17*(1-Math.sin(p-.75)));a[b+3]+=w*.14*Math.sin(p-1.2);
  a[b+4]+=w*(-A*S-(run?.20:.07));a[b+5]+=w*.034*cs;a[b+6]+=w*(.06+(run?1.35:.92)*k);a[b+7]+=w*(.16*S-.22*k+.05)}};
const put=(Q,a)=>{Q.inner.position.set(a[1],a[0],0);Q.pel.rotation.set(a[2],a[3],a[4]);Q.torso.rotation.set(a[5],a[6],a[7]);Q.head.rotation.set(a[8],a[9],a[10]);
 for(const [s,b] of SD){Q['sh'+s].rotation.set(a[b],0,a[b+1]);Q['el'+s].rotation.x=a[b+2];Q['wr'+s].rotation.x=a[b+3];Q['hp'+s].rotation.set(a[b+4],s*(Q.hy||.10),a[b+5]);Q['kn'+s].rotation.x=a[b+6];Q['ft'+s].rotation.x=a[b+7]}};
/* figures without memory (visitors, the player): resting pose plus steps */
const stride=(Q,ph,am,run,T)=>{rest(out,T==null?ph*.2:T,1-Math.min(1,am)*.7);step(out,ph,am,run);put(Q,out);if(Q.tail)Q.tail.rotation.x=.06+am*(.14+.08*Math.sin(2*ph-1));blink(Q,T==null?ph*.2:T)};
const blink=(Q,T)=>{const c=T/3.7+(Q.bs||(Q.bs=Q.wd*97%7)),q=(c-Math.floor(c))*3.7,two=Math.floor(c)%3===0,b=x=>x<0||x>.20?1:x<.07?1-x/.07*.92:.08+(x-.07)/.13*.92;Q.eyes.scale.y=Math.min(b(q),two?b(q-.30):1)};
/* small things people do now and then; each writes a pose that fades in and out over the current one */
const GES={stretch:{d:3.2,sit:1,stand:1,f:(a,u)=>{const w=Math.sin(u*PI*6)*.03;a[5]-=.16;a[8]-=.24;a[10]+=.07;for(const [s,b] of SD){a[b]=-2.75+w;a[b+1]=s*.34;a[b+2]=-.50;a[b+3]=.2}}},
 chin:{d:5.2,sit:1,f:(a,u,T)=>{a[5]+=.07;a[7]-=.05;a[8]+=.07;a[10]=-.12+.03*Math.sin(T*.9);const b=19;a[b]=-.98;a[b+1]=-.16;a[b+2]=-2.02;a[b+3]=.25}},
 look:{d:3.4,sit:1,stand:1,f:(a,u)=>{a[9]+=.75*Math.sin(u*PI*2);a[10]+=.07*Math.sin(u*PI*2+.6);a[6]+=.14*Math.sin(u*PI*2-.3)}},
 tilt:{d:2.8,sit:1,stand:1,f:(a,u)=>{a[10]+=.20;a[8]-=.04}},
 hop:{d:1.5,stand:1,f:(a,u)=>{const j=Math.abs(Math.sin(u*PI*3));a[0]+=.050*j;for(const [s,b] of SD){a[b]-=.35*j;a[b+1]+=s*.22*j;a[b+2]-=.5;a[b+4]-=.16*(1-j);a[b+6]+=.32*(1-j)}}},
 wave:{d:2.6,stand:1,sit:1,f:(a,u)=>{const b=19,w=Math.sin(u*PI*9);a[b]=-.35;a[b+1]=2.35+.24*w;a[b+2]=-.35;a[b+3]=0;a[10]-=.08;a[7]-=.05}}};
const IDLE={sit:['stretch','chin','look','tilt','chin'],stand:['look','tilt','stretch','hop','look']};
/* S: mode sit|stand, w walking 0..1, ph step phase, typing, talk, meet, look (head turn or null), turn (rad/s), sy seat height, lap (no desk in front: hands rest on the legs), calm (reduced motion) */
const move=(Q,S,dt,t)=>{const T=t+Q.wd*57,m=S.calm?0:1,sit=S.mode==='sit';if(!Q.A){Q.A=new Float32Array(CH);Q.V=new Float32Array(CH);Q.tl=[0,0,0,0];Q.gn=T+3+Q.wd*97%9;Q.fresh=1}
 rest(tg,T,m);const a=tg,br=Math.sin(T*1.75)*m,g1=Math.sin(T*2.1)*m,g2=Math.sin(T*1.37+1)*m;
 if(sit){a[0]=S.sy+br*.002;a[1]=0;a[3]=0;a[4]=0;a[6]=Math.sin(T*.29)*.05*m;a[7]=Math.sin(T*.41)*.022*m;a[5]=S.typing?.07:S.meet?.03:-.02;a[5]+=br*.012;
  for(const [s,b] of SD){const kick=S.typing?.03:.10;a[b]=S.typing?-.70:(S.lap?-.36:-.60)+.07*Math.sin(Q.wd*61+s*2)+br*.015;a[b+1]=S.typing?-s*.06:s*.03;a[b+2]=(S.typing?-1.00:-1.12)+.03*Math.sin(T*2.3+s*1.3)*m*(S.typing?1:0);a[b+3]=S.typing?(.13*Math.sin(T*6.6+s*1.7)+.08*Math.sin(T*10.3+s))*m-.05:.02;a[b+4]=-1.42;a[b+5]=s*.05;a[b+6]=1.36+(S.typing?.05:.13)*Math.sin(Q.wd*83+s*1.5)+kick*Math.sin(T*.95+s*1.2)*m;a[b+7]=.10+.08*Math.sin(T*.95+s*1.2-.6)*m}
  if(S.typing){a[8]=.09+.02*Math.sin(T*2.3)*m;a[9]=Math.sin(T*.8)*.12*m}}
 if(S.talk){const L=.5+.5*Math.sin(T*.47),R=19,l=11,up=sit?-.72:-.52;a[R]=up+.20*g1;a[R+1]=.20+.13*g2;a[R+2]=-1.20+.26*Math.sin(T*2.1+.9)*m;a[R+3]=.24*Math.sin(T*2.1+1.8)*m;a[l]+=(up+.1-a[l])*L*.8+.10*g2*L;a[l+1]-=.10*L;a[l+2]-=.75*L*(sit?0:1);a[l+3]=.18*g2*L;a[6]+=.07*g2;a[8]+=.045*Math.sin(T*2.5)*m;a[10]+=.05*g1}
 else if(S.look!=null){const n=Math.max(0,Math.sin(T*.55+Q.wd*9));a[8]+=.075*Math.sin(T*4.4)*n*n*m;a[10]+=.05*Math.sin(T*.7)*m}
 if(S.look!=null){a[9]=S.look*.82;a[6]+=S.look*.18}else if(!S.typing&&!S.talk&&S.w<.2)a[9]+=(Math.sin(T*.33)*.22+Math.sin(T*.21+2)*.14)*m;
 /* gestures */
 if(S.hello&&!Q.gk&&!S.calm){Q.gk='wave';Q.gs=T}if(!Q.gk&&T>Q.gn&&S.w<.05&&m){const quiet=!S.typing&&!S.talk;if(quiet){const l=IDLE[sit?'sit':'stand'];Q.gk=l[(T*7.3|0)%l.length];if(S.look!=null&&Q.gk!=='tilt')Q.gk='tilt';Q.gs=T}else Q.gn=T+4}
 if(Q.gk){const G=GES[Q.gk],u=(T-Q.gs)/G.d;if(u>=1||S.w>.35||!G[sit?'sit':'stand']||S.typing&&Q.gk!=='wave'){Q.gk=null;Q.gn=T+7+(T*3.1%14)}else{gt.set(a);G.f(gt,u,T);const e=sm(0,.20,u)*sm(1,.78,u);for(let i=0;i<CH;i++)a[i]+=(gt[i]-a[i])*e}}
 /* leaning: forward while getting up or down, into the curve while turning */
 a[5]+=Math.min(.42,Math.abs(Q.V[0])*.42);const tn=Math.max(-.12,Math.min(.12,-S.turn*.035))*S.w;a[7]+=tn;a[9]+=Math.max(-.45,Math.min(.45,S.turn*.12));
 const n=dt>.026?2:1,h=dt/n;if(Q.fresh){Q.A.set(a);Q.V.fill(0);Q.fresh=0}else for(let j=0;j<n;j++)for(let i=0;i<CH;i++){const o=OMG[i];Q.V[i]+=(o*o*(a[i]-Q.A[i])-2*ZET[i]*o*Q.V[i])*h;Q.A[i]+=Q.V[i]*h}
 out.set(Q.A);step(out,S.ph,S.w,0);Q.hy=sit?.12:.10;put(Q,out);Q.torso.scale.set(1+br*.004,1+br*.007,1+br*.010);
 if(Q.tail){const q=Q.tl,x=.05+S.w*(.16+.12*Math.sin(2*S.ph-1.1))-out[8]*.7,z=-out[10]*.8-Q.V[9]*.10-S.turn*.05;q[1]+=(46*(x-q[0])-6.4*q[1])*dt;q[0]+=q[1]*dt;q[3]+=(38*(z-q[2])-5.2*q[3])*dt;q[2]+=q[3]*dt;Q.tail.rotation.set(Math.max(-.06,Math.min(.7,q[0])),0,Math.max(-.5,Math.min(.5,q[2])))}
 blink(Q,T);if(S.talk){const o=Math.abs(Math.sin(T*8.3)*.7+Math.sin(T*5.1)*.4)*m;Q.mo.scale.set(1-.12*o,1+1.15*o,1)}else if(Q.mo.scale.y!==1)Q.mo.scale.set(1,1,1)};

/* ---------- furniture shells ---------- */
const chairT=()=>memo('chair',()=>{const fr=[box(.05,.42,.05).applyMatrix4(T4(0,.27,0)),box(.06,.34,.05).applyMatrix4(T4(0,.62,-.265,-.10))];for(let i=0;i<5;i++){const a=i/5*6.283;fr.push(box(.05,.045,.30).applyMatrix4(T4(Math.sin(a)*.15,.075,Math.cos(a)*.15,0,a)));fr.push(box(.055,.055,.055).applyMatrix4(T4(Math.sin(a)*.29,.03,Math.cos(a)*.29,0,a)))}
 [-1,1].forEach(s=>{fr.push(box(.045,.035,.26).applyMatrix4(T4(s*.265,.66,-.02)));fr.push(box(.035,.18,.04).applyMatrix4(T4(s*.265,.56,-.06)))});fr.push(box(.47,.56,.055).applyMatrix4(T4(0,.86,-.262,-.10)));
 return{fr:mergeG(fr),mt:box(.08,.03,.08).applyMatrix4(T4(0,.44,0)),seat:box(.50,.085,.48).applyMatrix4(T4(0,.485,0)),back:mergeG([box(.37,.45,.02).applyMatrix4(T4(0,.862,-.300,-.10)),box(.37,.45,.02).applyMatrix4(T4(0,.862,-.226,-.10))])}});
Object.assign(ART,{personM,JT,move,stride,rest,tex,leafMat,treeT,TREES,pineT,palmT,shrubT,plantT,leafT,person,figure,ped,chairT,low:f=>f(),blade});

/* ---------- city props; k = builder helpers from the page ---------- */
const props=k=>{const {add,B,C:Cy,PL,M,tx,cv,txt}=k,white=M(C.white),navy=M(C.navy),steel=M(0xdfe4e6),P={};
 /* text panel: navy plate with a light border */
 P.sign=(p,x,y,z,w,h,a,b,o={})=>{const W=Math.round(Math.min(1024,w*(o.ppm||150))),H=Math.round(W*h/w),c=cv(W,H),q=c.getContext('2d'),F='"Be Vietnam Pro",system-ui,sans-serif';q.fillStyle=o.bg||'#17253a';q.fillRect(0,0,W,H);q.strokeStyle=o.line||'#7fe3ea';q.lineWidth=Math.max(2,H*.022);if(!o.nob)q.strokeRect(H*.07,H*.07,W-H*.14,H*.86);
  q.textAlign='center';q.textBaseline='middle';const ft=(t,s,wt,mx)=>{q.font=`${wt} ${s}px ${F}`;const m=q.measureText(t).width;if(m>mx){s*=mx/m;q.font=`${wt} ${s}px ${F}`}};
  q.fillStyle=o.ca||'#fff';ft(a,H*(b?.36:.5),800,W*.84);q.fillText(a,W/2,H*(b?.41:.53));if(b){q.fillStyle=o.cb||o.line||'#7fe3ea';ft(b,H*.17,700,W*.82);q.fillText(b,W/2,H*.72)}
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=o.rot||0;p.add(g);if(!o.flat)add(g,B(w+.06,h+.06,.12),navy,0,0,-.065);const m=new THREE.Mesh(PL(w,h),new THREE.MeshBasicMaterial({map:tx(c),toneMapped:false}));m.position.z=.004;g.add(m);return g};
 /* football ground, seats and crowd in one colour family */
 P.stadium=(p,x,z)=>{const g=new THREE.Group();g.position.set(x,0,z);p.add(g);const Wd=27,Dp=17,red=M(0xc7262e),redD=M(0x8e1a22),conc=M(0xcfd6d9);
  const pc=cv(1024,640),q=pc.getContext('2d');for(let i=0;i<14;i++){q.fillStyle=i%2?'#3f9a4d':'#4dab5a';q.fillRect(i*1024/14,0,1024/14+1,640)}q.strokeStyle='#f3f7f3';q.lineWidth=5;q.strokeRect(40,40,944,560);q.beginPath();q.moveTo(512,40);q.lineTo(512,600);q.stroke();q.beginPath();q.arc(512,320,82,0,7);q.stroke();q.fillStyle='#f3f7f3';q.beginPath();q.arc(512,320,6,0,7);q.fill();
  [[40,1],[984,-1]].forEach(([a,s])=>{q.strokeRect(Math.min(a,a+s*150),160,150,320);q.strokeRect(Math.min(a,a+s*58),235,58,170);q.beginPath();q.arc(a+s*104,320,72,s>0?-.88:Math.PI-.88,s>0?.88:Math.PI+.88);q.stroke()});
  const f=add(g,PL(Wd,Dp),M(0xffffff,{map:tx(pc)}),0,.12,0,false);f.rotation.x=-Math.PI/2;add(g,B(Wd+13,.1,Dp+13),conc,0,.05,0,false);
  const seat=(len,x0,z0,rot,rows,label)=>{const s=new THREE.Group();s.position.set(x0,0,z0);s.rotation.y=rot;g.add(s);for(let r=0;r<rows;r++)add(s,B(len+r*1.25,.42,.66),r%2?red:redD,0,.65+r*.42,-r*.62,false);
   add(s,B(len,.9,.12),red,0,.5,.36);const h=.9+rows*.42;add(s,B(len+rows*1.3,h,.25),conc,0,h/2,-rows*.62-.12);
   P.crowd.push([s,len,rows]);if(label)P.sign(s,0,.5,.43,Math.min(len*.62,13),.86,label,null,{bg:'#c7262e',nob:1,flat:1});return s};P.crowd=[];
  const n=seat(Wd+1,0,-Dp/2-1.1,0,8,'3S STADIUM');seat(Wd+1,0,Dp/2+1.1,Math.PI,3,null);seat(Dp+1,-Wd/2-1.1,0,Math.PI/2,6,null);seat(Dp+1,Wd/2+1.1,0,-Math.PI/2,3,null);
  /* outer lettering on the low stand and the roof over the main one */
  P.sign(g,0,1.15,Dp/2+3.25,15,1.5,'SÂN VẬN ĐỘNG 3S',null,{bg:'#c7262e',nob:1,flat:1});
  {const y=5.9;add(n,B(Wd+11,.16,4.2),steel,0,y,-3.4);for(let i=-5;i<=5;i++){add(n,B(.12,.12,4.4),white,i*3.4,y+.62,-3.4,false);[-1.9,0,1.9].forEach(d=>add(n,B(.1,.6,.1),white,i*3.4,y+.33,-3.4+d,false))}[-1.9,0,1.9].forEach(d=>add(n,B(Wd+11,.12,.12),white,0,y+.66,-3.4+d,false));for(let i=-4;i<=4;i+=2)add(n,Cy(.12,.12,y,6),steel,i*4,y/2,-5.3);
   P.sign(n,-9,y-.95,-1.2,6.2,1.6,'3S 4 - 1 FC',null,{bg:'#10161f',nob:1})}
  /* crowd: round little supporters in instanced rows; the graphics chip makes them bob, so it costs nothing per frame */
  const pts=[];g.updateMatrixWorld(true);P.crowd.forEach(([s,len,rows])=>{for(let r=0;r<rows;r++)for(let a=-len/2-r*.55;a<len/2+r*.55;a+=.46)if(rnd()<.8)pts.push([s,a+(rnd()-.5)*.12,.65+r*.42+.42,-r*.62+.02])});
  const cm=new THREE.MeshStandardMaterial({roughness:1,envMapIntensity:0});cm.onBeforeCompile=s=>{s.uniforms.uW=ART.wind;s.vertexShader='uniform float uW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n{float a=instanceMatrix[3].x*2.3+instanceMatrix[3].z*3.1;transformed.y+=.045*abs(sin(uW*1.9+a));transformed.x+=.022*sin(uW*1.1+a*1.7);}\n#endif')};
  const prof=[[0,-.21],[.125,-.20],[.150,-.10],[.145,.04],[.105,.15],[.045,.20]].map(q=>new THREE.Vector2(q[0],q[1])),im=new THREE.InstancedMesh(new THREE.LatheGeometry(prof,7),cm,pts.length),hd=new THREE.InstancedMesh(new THREE.SphereGeometry(.128,8,6),cm,pts.length),hh=new THREE.InstancedMesh(new THREE.SphereGeometry(.154,8,4,0,Math.PI*2,0,Math.PI*.50),cm,pts.length),rq=new THREE.Matrix4().makeRotationX(-.42),m=new THREE.Matrix4(),w=new THREE.Matrix4(),col=new THREE.Color();
  pts.forEach(([s,a,y,b],i)=>{w.copy(s.matrixWorld).multiply(m.makeTranslation(a,y,b));im.setMatrixAt(i,w);im.setColorAt(i,col.copy(lin([0xd8343c,0xc7262e,0xb01f28,0xf0ece6,0xd8343c,0x2a2f3a][rnd()*6|0])));w.copy(s.matrixWorld).multiply(m.makeTranslation(a,y+.29,b));hd.setMatrixAt(i,w);hd.setColorAt(i,col.copy(lin(SK[rnd()*5|0])));w.multiply(rq);hh.setMatrixAt(i,w);hh.setColorAt(i,col.copy(lin(rnd()<.18?0xc7262e:HR[rnd()*6|0])))});
  [im,hd,hh].forEach(q=>{q.frustumCulled=false;q.userData.dyn=1;k.scene.add(q)});
  /* goals and players */
  const net=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.28,depthWrite:false,side:THREE.DoubleSide});
  [-1,1].forEach(s=>{const X=s*(Wd/2-1.05);[-1.4,1.4].forEach(d=>add(g,B(.09,1.3,.09),white,X,.77,d));add(g,B(.09,.09,2.9),white,X,1.42,0);const t=add(g,PL(2.8,1.3),net,X+s*.7,.77,0,false);t.rotation.y=Math.PI/2;const u=add(g,PL(.7,2.8),net,X+s*.35,1.42,0,false);u.rotation.x=-Math.PI/2});
  const A=[[-12,0],[-8,-4],[-8.5,3.5],[-3.5,-2],[-2,4],[1,-5],[3.5,1],[7,-2.5]],D=[[12,0],[9,3.5],[8.5,-5],[4.5,-.5],[4,5],[-.8,1.6],[-4.8,1.4],[-5.8,-4.6]];
  [[A,0xc7262e,0xf2f2ef],[D,0xf0c63a,0x24468c]].forEach(([T,a,b],j)=>T.forEach(([px,pz],i)=>{const fg=add(g,memo('pls'+j+i%3,()=>figure({style:['short','buzz','side'][i%3],skin:i%5,hair:i%6,seed:i+j*9,top:a,pants:b,badge:'none',outfit:'kit'},i?'run':'stand')),personM,px,.13,pz,true);fg.rotation.y=(j?-1:1)*Math.PI/2+(rnd()-.5)*1.6;fg.scale.setScalar(1.2)}));
  add(g,new THREE.IcosahedronGeometry(.16,1),white,1.6,.3,.6);return g};
 /* bronze striker on a round plinth */
 P.statue=(p,x,z)=>{const g=new THREE.Group();g.position.set(x,0,z);p.add(g);const dk=M(0x23272e);add(g,Cy(2.5,2.6,.3,28),dk,0,.15,0);add(g,Cy(2.1,2.2,.75,28),dk,0,.62,0);add(g,Cy(2.14,2.14,.06,28),M(0xe2b04a),0,1.0,0);const f=add(g,figure({style:'short',seed:3,badge:'none',outfit:'kit'},'run'),M(0xb9854a,{flatShading:false}),0,1.05,0);f.scale.setScalar(2.75);f.rotation.y=.5;add(g,new THREE.IcosahedronGeometry(.36,1),M(0xb9854a),.9,1.4,1.3);return g};
 /* roof: solar panels, timber deck, pergola */
 P.roof=(p,y,w,d)=>{const g=new THREE.Group();g.position.y=y;p.add(g);add(g,B(w+2.6,.5,d+2.6),navy,0,.0,0);add(g,B(w-1,.12,d-1),M(0xcdd5d8),0,.28,0);
  const sc=cv(256,160),q=sc.getContext('2d');q.fillStyle='#24468c';q.fillRect(0,0,256,160);q.strokeStyle='#6f93d6';q.lineWidth=2;for(let i=0;i<=8;i++){q.beginPath();q.moveTo(i*32,0);q.lineTo(i*32,160);q.stroke()}for(let i=0;i<=5;i++){q.beginPath();q.moveTo(0,i*32);q.lineTo(256,i*32);q.stroke()}q.strokeStyle='#dfe7f2';q.lineWidth=8;q.strokeRect(0,0,256,160);const sm=M(0xffffff,{map:tx(sc)});
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){const s=new THREE.Group();s.position.set(-w/2+3.4+i*4.3,.62,-d/2+3.2+j*3.9);s.rotation.x=.16;g.add(s);add(s,B(3.8,.1,3),white,0,0,0);const t=add(s,PL(3.7,2.9),sm,0,.06,0,false);t.rotation.x=-Math.PI/2}
  const X=w/2-5.6,Z=.4,wd=M(C.wood),wD=M(C.woodD);add(g,B(9,.14,11),wd,X,.4,Z);[[-3.4,-3],[3.4,-3],[-3.4,2.4],[3.4,2.4]].forEach(([a,b])=>add(g,B(.2,2.7,.2),navy,X+a,1.75,Z+b));[-3,2.4].forEach(b=>add(g,B(7.6,.2,.24),wD,X,3.15,Z+b));for(let i=0;i<13;i++)add(g,B(.24,.18,6.8),wD,X-3.6+i*.6,3.34,Z-.3);
  add(g,B(4.6,.5,.7),M(C.teal),X,.72,Z-2.3);add(g,B(4.6,.6,.2),M(C.teal),X,1.05,Z-2.65);[[-4,-4.7],[4,-4.7],[-4,4.7],[4,4.7],[0,4.7]].forEach(([a,b])=>k.tree(g,X+a,Z+b,.72,.46));
  [[0,(d+1.9)/2,w+1.9,.06],[0,-(d+1.9)/2,w+1.9,.06],[(w+1.9)/2,0,.06,d+1.9],[-(w+1.9)/2,0,.06,d+1.9]].forEach(([a,b,c,e])=>{add(g,B(c,.07,e),navy,a,1.25,b,false);add(g,B(c,.04,e),navy,a,.78,b,false);const n=Math.round(Math.max(c,e)/2.6);for(let i=0;i<=n;i++)add(g,B(.07,1,.07),navy,c>e?-c/2+c*i/n:a,.75,c>e?b:-e/2+e*i/n,false)});return g};
 return P};
return{C,props,blade,plantT}}})();
