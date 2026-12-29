'use strict';
const V=(...v)=>new T.Vector3(...v), boxGeo=new T.BoxGeometry(), ballGeo=new T.SphereGeometry(1,16,12),diskGeo=new T.CylinderGeometry(1,1,1,24),matCache=new Map();
function paint(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function gradient(ctx,h,stops){let g=ctx.createLinearGradient(0,0,0,h);stops.forEach(([s,c])=>g.addColorStop(s,c));return g}
const env=new T.CubeTexture(Array.from({length:6},(_,i)=>paint(256,256,(c,w,h)=>{
 c.fillStyle=i===2?'#e6f4ff':i===3?'#343332':gradient(c,h,[[0,'#87b5e5'],[.36,'#ffffff'],[.5,'#bdd1ea'],[.51,'#273640'],[1,'#78818a']]);c.fillRect(0,0,w,h);
 if(i!=2&&i!=3)for(let a=0;a<34;a++){c.fillStyle=a%4?'#202e36':'#606c6f';c.fillRect(random()*256,72+random()*57,random()*28,68)}
}).image));env.colorSpace=T.SRGBColorSpace;env.needsUpdate=true;
function material(col){
 if(typeof col!=='number')return col;
 if(!matCache.has(col))matCache.set(col,new T.MeshLambertMaterial({color:col}));
 return matCache.get(col)
}
const shiny=(color,r=.32)=>new T.MeshPhongMaterial({color,envMap:env,combine:T.MixOperation,reflectivity:r,shininess:95,specular:0x888888,side:T.DoubleSide});
const lit=color=>new T.MeshBasicMaterial({color}),ink=0x11151a,alloy=shiny(0xaaaaad,.65),glass=shiny(0x101925,.18),led=lit(0xf5fdff),tail=lit(0xb50919),rubber=0x17191b;
function add(parent,m,x=0,y=0,z=0){m.position.set(x,y,z);parent.add(m);return m}
const group=(p,...v)=>add(p,new T.Group(),...v);
function shape(p,g,c,x,y,z,a=1,b=1,d=1){const m=add(p,new T.Mesh(g,material(c)),x,y,z);m.scale.set(a,b,d);return m}
function box(p,c,x,y,z,w,h,d){return shape(p,boxGeo,c,x,y,z,w,h,d)}
function oval(p,c,x,y,z,w,h,d){return shape(p,ballGeo,c,x,y,z,w,h,d)}
function cyl(p,c,x,y,z,r,h){return shape(p,diskGeo,c,x,y,z,r,h,r)}
function rod(p,c,a,b,r){let v=V(...a),u=V(...b),d=u.clone().sub(v),m=cyl(p,c,...v.lerp(u,.5).toArray(),r,d.length());m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m}
function sign(p,t,x,y,z,w,h,fg='#fff',bg='#172135',angle=0){
 const key=[t,fg,bg,w/h].join('/');
 if(!matCache.has(key)){
 let map=paint(512,128,(c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);c.strokeStyle=fg;c.lineWidth=3;c.strokeRect(6,6,500,116);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.font='bold 84px Arial';c.fillText(t,256,68,480)});
 matCache.set(key,new T.MeshBasicMaterial({map}))
 }
 let m=shape(p,new T.PlaneGeometry(w,h),matCache.get(key),x,y,z);m.rotation.y=angle;return m
}
// Bake fixed parts in local coordinates. Preserve normals, UVs and material boundaries.
function bake(p){
 p.updateWorldMatrix(true,true);
 const inv=p.matrixWorld.clone().invert(),sets=new Map();
 p.traverse(m=>{if(!m.isMesh)return;let a=sets.get(m.material);if(!a){a={pos:[],nor:[],uv:[],ids:[]};sets.set(m.material,a)}
 let tr=inv.clone().multiply(m.matrixWorld),nm=new T.Matrix3().getNormalMatrix(tr),g=m.geometry,b=g.attributes,start=a.pos.length/3,q=V();
 for(let i=0;i<b.position.count;i++){q.fromBufferAttribute(b.position,i).applyMatrix4(tr);a.pos.push(q.x,q.y,q.z);q.fromBufferAttribute(b.normal,i).applyNormalMatrix(nm);a.nor.push(q.x,q.y,q.z);a.uv.push(b.uv?.getX(i)||0,b.uv?.getY(i)||0)}
 for(let i=0;i<(g.index?.count??b.position.count);i++)a.ids.push(start+(g.index?g.index.getX(i):i))
 });
 p.clear();for(let [mat,a] of sets){let g=new T.BufferGeometry();for(let [n,b,s] of [['position',a.pos,3],['normal',a.nor,3],['uv',a.uv,2]])g.setAttribute(n,new T.Float32BufferAttribute(b,s));g.setIndex(a.ids);let m=shape(p,g,mat,0,0,0);m.castShadow=m.receiveShadow=true}
 return p
}
const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(128,128,c=>{let g=c.createRadialGradient(64,64,14,64,64,64);g.addColorStop(0,'#000c');g.addColorStop(.6,'#0007');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,128,128)})});
function shadow(p,w,d){shape(p,new T.PlaneGeometry(w,d),shade,0,.018,0).rotation.x=-pi/2}
// Cross sections along the chassis, each with its own taper and belt line.
function loft(p,m,profiles){
 const a=[],idx=[];let n;
 profiles.forEach(([z,w,b,t,k=.91],i)=>{
 let h=t-b,pts=[[-.9,b],[-.98,b+.07*h],[-1,b+.25*h],[-.99,b+.76*h],[-k,t-.04*h],[-k*.86,t],[0,t+.026*h],[k*.86,t],[k,t-.04*h],[.99,b+.76*h],[1,b+.25*h],[.98,b+.07*h],[.9,b]];
 n=pts.length;pts.forEach(([x,y],j)=>{a.push(x*w,y,z);if(i){let l=i*n+j,r=i*n+(j+1)%n;idx.push(l-n,l,r,r,r-n,l-n)}})
 });
 let last=a.length/3-n;for(let j=1;j<n-1;j++)idx.push(0,j,j+1,last,last+j+1,last+j);
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(idx);g.computeVertexNormals();return shape(p,g,m,0,0,0)
}
function tire(p,x,y,z,r,w,detail){
 let h=group(p,x,y,z);cyl(h,rubber,0,0,0,r,w).rotation.z=pi/2;
 cyl(h,alloy,0,0,0,r*.67,w+.008).rotation.z=pi/2;
 cyl(h,ink,0,0,0,r*.6,w+.012).rotation.z=pi/2;
 if(detail)for(let j=0;j<7;j++){let s=group(h);s.rotation.x=j*pi/3.5;box(s,alloy,0,r*.3,0,w+.02,r*.64,r*.105).rotation.x=.21}
 cyl(h,alloy,0,0,0,r*.18,w+.033).rotation.z=pi/2;
 return h
}
function rider(p,pol){
 const coat=pol?0xdde7e9:0x218457;
 oval(p,coat,0,1.33,-.11,.255,.38,.18).rotation.x=.19;
 oval(p,0xe1b77e,0,1.73,-.02,.137,.17,.145);oval(p,pol?0xffffff:ink,0,1.8,-.04,.17,.175,.19);oval(p,glass,0,1.77,.072,.154,.11,.124);
 for(let s of [-1,1]){
 rod(p,coat,[s*.2,1.55,-.07],[s*.285,1.29,.1],.076);rod(p,coat,[s*.285,1.29,.1],[s*.32,1.23,.4],.062);
 rod(p,ink,[s*.13,1,-.25],[s*.25,.75,.16],.107);rod(p,ink,[s*.25,.75,.16],[s*.26,.39,-.07],.085);oval(p,ink,s*.26,.36,.02,.1,.08,.17)}
 if(pol){
 oval(p,0xaccb2a,0,1.317,-.129,.265,.316,.19);
 box(p,ink,0,1.144,-.13,.445,.086,.354);
 for(let s of [-1,1])rod(p,roadWhite,[s*.153,1.55,-.247],[s*.159,1.178,-.279],.022)
 }
 if(pol)sign(p,'POLISI',0,1.4,-.323,.35,.098,'white','#173784',pi)
}
const models=new Map();
function makeCar(spec,pol=false,color=0x101722,id='',detail=false){
 let key=[spec[0],pol,color,id,detail].join('|');if(models.has(key))return models.get(key).clone();
 let root=new T.Group(),p=group(root),[name,type,L,W,H]=spec,w=W/2,l=L/2,bike=type==='bike',van=type==='van',sedan=type==='sedan',truck=type==='truck',bus=type==='bus',rescue=special.includes(spec),body=shiny(pol?0xe9f1f6:color,pol?.11:.155);
 shadow(root,W*1.75,L*1.36);
 if(bike){
 for(let j of [-1,1]){
 const arc=shape(p,new T.TorusGeometry(.381,.043,8,24,pi*.73),body,0,.33,j*.735);
 arc.rotation.set(.38,pi/2,0,'XYZ');arc.scale.z=2.22
 }
 if(detail){
 for(let side of [-1,1]){
  rod(p,alloy,[side*.252,.331,-.929],[side*.246,.343,-.17],.056);
  rod(p,ink,[side*.253,.36,-.16],[side*.254,.712,.27],.035);
  oval(p,body,side*.208,.753,.312,.11,.309,.225);
  oval(p,pol?0x114db7:ink,side*.201,1.036,.67,.125,.108,.07);
  oval(p,ink,side*.14,.988,.762,.148,.099,.044);
  oval(p,ink,side*.316,1.224,.382,.082,.067,.085);
  rod(p,0xdcdfe7,[side*.135,1.52,-.252],[side*.164,1.2,-.278],.023)
 }
 if(pol){sign(p,'POLISI',0,1.156,.655,.345,.095,'white','#1644a5');box(p,0x103fa3,0,1.804,-.222,.241,.044,.018)}
 }
 for(let s of [-1,1]){
 tire(p,0,.338,s*.735,.338,.146,detail);rod(p,alloy,[s*.11,.32,.735],[s*.11,1.27,.36],.036);
 rod(p,ink,[0,.35,-.73],[0,.54,.09],.068);
 box(p,body,s*.286,.77,-.66,.213,.38,.53);
 box(p,pol?0x104bb5:ink,s*.29,.78,-.67,.22,.085,.54);
 rod(p,ink,[0,1.17,.39],[.36*s,1.23,.39],.03);oval(p,body,.36*s,1.24,.51,.101,.062,.09);
 oval(p,led,.132*s,.999,.808,.12,.059,.035)
 }
 oval(p,ink,0,.58,0,.24,.33,.45);oval(p,body,0,.93,.22,.258,.24,.36);
 oval(p,body,0,1,.53,W*.357,.255,.274);
 oval(p,glass,0,1.27,.56,.241,H*.19,.055).rotation.x=-.31;
 oval(p,ink,0,.91,-.394,.19,.082,.41);box(p,tail,0,.8,-.954,.3,.09,.05);
 if(pol){box(p,body,0,1.074,-.79,.56,.31,.38);sign(p,'PATWAL',0,1.07,-.983,.45,.115,'white','#193e9d',pi);rod(p,ink,[.224,1,-.8],[.224,1.8,-.8],.014)}
 rider(p,pol);if(id)sign(p,id,0,.616,-.96,.33,.112,'white','#111',pi)
 }else{
 const r=truck||bus?.485:sedan?.327:.407,base=H*(sedan?.675:.605),f=van||truck||bus?.88:.49,rear=sedan?-.53:-.94;
 loft(p,body,[[-l,w*.86,.39,base*.95],[-l*.962,w*.975,.29,base],[-l*.805,w,.255,base*1.012],[l*.58,w,.27,base],[l*.855,w*.991,.295,base*.984],[l*.98,w*.922,.343,base*.942],[l,w*.845,.415,base*.91]]);
 loft(p,glass,[[l*rear,w*.93,base*.955,base+.071],[l*(rear+(sedan?.245:.087)),w*.955,base*.964,H*.946,.85],[l*(f-(sedan?.337:van?.24:.182)),w*.944,base*.96,H*.952,.84],[l*f,w*.9,base*.966,base+.058]]);
 const z1=rear+(sedan?.245:.087),z2=f-(sedan?.337:van?.24:.182);
 loft(p,body,[[z1*l-.043,w*.745,H*.935,H*.955],[z1*l+.16,w*.833,H*.935,H*.99],[z2*l-.16,w*.825,H*.935,H*.99],[z2*l+.04,w*.741,H*.934,H*.956]]);
 if(truck)box(p,body,0,H*.654,-l*.292,W*.985,H*.725,L*.683);
 if(detail){
 for(let t of [-1,1]){
  rod(p,body,[t*w*.31,base+.03,l*.48],[t*w*.42,base*.971,l*.928],.02);
  rod(p,ink,[t*w*.04,base+.09,l*f+.02],[t*w*.747,base+.09,l*f+.02],.013)
 }
 box(p,ink,0,.298,l*.989,W*.826,.073,.11);
 box(p,ink,0,base*.665,-l*.992,W*.39,.247,.088);
 }
 for(let s of [-1,1]){
 for(let j of [-1,1]){
 let z=l*.654*j;
 oval(p,ink,s*w*.953,r,z,.069,r*1.14,r*1.13);tire(p,s*(w-.074),r,z,r,.258,detail);
 if(detail){let arch=new T.Mesh(new T.TorusGeometry(r*1.103,.039,8,24,pi),material(ink));arch.rotation.y=pi/2;add(p,arch,s*(w+.009),r,z)}
 }
 rod(p,alloy,[s*w*.956,base,l*rear],[s*w*.956,base,l*f],.018);
 rod(p,body,[s*w*.92,base,l*f],[s*w*.79,H*.95,z2*l],.043);
 rod(p,body,[s*w*.922,base,l*rear],[s*w*.793,H*.95,z1*l],.063);
 for(let z=z1*l+.55;z<z2*l-.25;z+=1.03)rod(p,ink,[s*w*.989,base,z],[s*w*.904,H*.953,z],.069);
 box(p,ink,s*w*.985,.313,0,.082,.108,L*.55);
 for(let z of [-.99,.09])box(p,alloy,s*w,base*.89,z,.037,.045,.218);
 if(pol){box(p,0x0e45a4,s*w,.675,0,.024,.285,L*.48);sign(p,'POLISI',s*(w+.017),.68,0,1.04,.242,'white','#1140a1',s*pi/2)}
 if(rescue||van||bus)box(p,rescue?0xd32125:0xf4c121,w*s,base*.78,0,.032,.112,L*.84);
 rod(p,ink,[s*w*.88,base+.02,l*f-.22],[s*(w+.1),base+.115,l*f-.23],.042);
 oval(p,body,s*(w+.128),base+.149,l*f-.23,.165,.084,.105);
 let lamp=group(p,s*w*.715,base*.79,l*1.001);lamp.rotation.y=s*.39;
 box(lamp,ink,0,0,0,w*.484,.202,.105);
 box(lamp,led,0,-.026,.06,w*.45,.038,.02);
 for(let j=-1;j<=1;j++)box(lamp,led,j*w*.122,.039,.061,.076,.058,.022);
 box(p,tail,w*s*.682,base*.8,-l*.989,w*.453,.144,.059).rotation.y=-s*.26;
 box(p,led,s*w*.73,.447,l*.99,.123,.049,.054);
 if(detail&&!sedan)rod(p,alloy,[s*w*.65,H+.027,z1*l+.1],[s*w*.65,H+.027,z2*l-.1],.027);
 }
 box(p,ink,0,base*.739,l,W*.528,base*.388,.051);
 box(p,ink,0,.406,l,W*.637,.134,.06);
 for(let j=-2;j<=2;j++)box(p,alloy,0,base*(.74+j*.084),l+.032,W*(.513+j*.012),.031,.033);
 box(p,alloy,0,base*.738,l+.052,.124,.124,.032).rotation.z=pi/4;
 box(p,alloy,0,base*.823,-l-.012,w*1.08,.036,.029);
 box(p,ink,0,.334,-l*.979,W*.89,.152,.102);
 if(id)for(let s of [-1,1])sign(p,id,0,s===1?.499:base*.66,s*(l+.068),.503,.148,'#fff',pol?'#16294a':'#a40918',s===1?0:pi);
 if(bus||rescue)sign(p,name,0,H*.875,-l-.02,W*.79,.32,'white','#96312a',pi);
 if(truck&&rescue)for(let s of [-1,1]){box(p,alloy,s*w,H*.609,-1,.034,1.35,3.56);rod(p,alloy,[s*.33,H*1.04,-l],[s*.33,H*1.04,l*.5],.052)}
 }
 bake(p);
 if(detail&&!bike){
 for(let side of [-1,1]){
  const indicator=box(root,lit(0xffaa00),side*w*.716,H*(sedan?.675:.605)*.763,-l*1.012,w*.397,.052,.047);
  indicator.name=side>0?'left':'right';indicator.visible=false;
 }
 let brake=box(root,lit(0xff3418),0,H*.915,-l*(sedan?.536:.946),w*.61,.041,.048);brake.name='brake';brake.visible=false
 }
 if(pol||rescue){
 for(let s of [-1,1]){
 const m=box(root,lit(s<0?0x1748ff:0xff1510),s*(bike?.158:.29),bike?1.284:H+.13,bike?-.79:.034,bike?.245:.554,.13,.254);m.name=s<0?'blue':'red'
 }}
 models.set(key,root);return root.clone()
}
function flash(car,on,t){
 for(let k of ['blue','red']){let b=car.getObjectByName(k);if(b)b.visible=on&&((Math.floor(t*8)%2===0)===(k==='blue'))}
}
