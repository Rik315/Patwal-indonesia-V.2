'use strict';
const render=new T.WebGLRenderer({canvas:$('view'),antialias:!!cfg.detail,powerPreference:'high-performance'});
render.shadowMap.type=T.PCFSoftShadowMap;
const fleet=group(scene),marker=group(scene),cab=group(cam);scene.add(cam);
const steerWheel=group(cab,0,-.34,-.595);
const beams=group(scene),headlight=add(beams,new T.SpotLight(0xfff7d5,340,52,.49,.46),0,1.05,2.42);
headlight.target=add(beams,new T.Object3D(),0,0,22);
const beacon=add(beams,new T.PointLight(0x224aff,0,9),0,2.3,0);
shape(marker,new T.CylinderGeometry(2.9,2.9,9,32,1,true),new T.MeshBasicMaterial({color:0x44f6c6,transparent:true,opacity:.31,side:T.DoubleSide}),0,4.5,0);
sign(marker,'TUJUAN',0,5,0,4,1,'white','#075b40',pi);
const arrow=group(scene);
for(let s of [-1,1])box(arrow,lit(0x58ffe7),s*.47,.058,0,.29,.052,1.56).rotation.y=-s*.72;
const blue=0x1c66ff;
let game=null,car,paused=false,cine=false,orbit=-.58,drag=null,clock=0,last=0,acc=0,feedTime=0,engine=null,unpause=false;
const fmt=n=>n.toLocaleString('id-ID'),esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icons=['<path d="M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13Z"/><circle cx="12" cy="9" r="3"/>','<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2M9 15l3 4 3-4"/>','<path d="M3 16v-5l3-6h12l3 6v5H3Zm0-5h18M5 16v3m14-3v3M6 13h2m8 0h2"/>','<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>'];
function chooseRole(p){cfg.pat=p;if(!p&&emergency())cfg.mission=0;menu()}
function menu(){
 save();game=null;paused=false;cine=false;clearKeys();mute();$('home').hidden=false;$('hud').hidden=$('back').hidden=true;fleet.clear();cab.visible=marker.visible=arrow.visible=false;beams.visible=false;
 $('identity').innerHTML='<b>'+esc(cfg.name)+'</b><small>Tingkat '+(1+Math.floor(cfg.xp/300))+' · '+cfg.xp+' XP · Rp '+fmt(cfg.cash)+'</small>';
 $('tag').textContent=cfg.pat?'Petugas Patwal':'Sopir Pejabat';
 $('pat').className=cfg.pat?'on':'';$('vip').className=!cfg.pat?'on':'';
 let m=missions[cfg.mission],v=vehicle(),list=[['Tujuan',m[0],cfg.mission===5?'Keliling kota tanpa batas waktu':(m[1].length-1)*block-56+' m dari Wisma Negara'],[cfg.pat?'Pengawalan':'Penumpang',...(emergency()?[unit(),'Prioritas darurat']:people[cfg.vip])],['Kendaraan',v[0],(cfg.pat?'Putih biru':'Hitam metalik')+' · '+plate()],['Suasana',...skies[cfg.sky]]];
 $('choices').innerHTML=list.map(([a,b,c],i)=>'<button class="choice" onclick="panel('+i+')"><svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+icons[i]+'</svg><span>'+a+'<strong>'+b+'</strong><small>'+c+'</small></span></button>').join('');
 car=makeCar(v,cfg.pat,0x141d29,plate(),true);fleet.add(car);car.position.set(3.5,0,38);orbit=-.58;weather();resize()
}
function cinema(){cine=!cine;$('home').hidden=cine;$('back').hidden=!cine;if(!cine)orbit=-.58;resize()}
let shownOrbit,shownAspect,shownSky,shownModel;
function resize(){
 shownModel=null;
 const rect=$('showroom').getBoundingClientRect(),w=game||cine?innerWidth:rect.width,h=game||cine?innerHeight:rect.height;
 render.setPixelRatio(Math.min(devicePixelRatio,cfg.detail?1.5:1,Math.sqrt((cfg.detail?2600000:960000)/(w*h))));render.setSize(w,h);render.shadowMap.enabled=!!cfg.detail;cam.aspect=w/h;cam.updateProjectionMatrix()
}
function full(){if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>panel('help'));else panel('help')}
function boxDialog(title,html){
 clearKeys();if(game){paused=true;mute()}
 $('content').innerHTML='<h2>'+title+'</h2>'+html;
 $('dlg').querySelector('.done').hidden=!!game?.done;
 if(!$('dlg').open)$('dlg').showModal()
}
function closeBox(){if(game?.done)return;$('dlg').close();paused=false;last=performance.now();if(!game)menu()}
function panel(k){
 if(typeof k==='number'){
 let options=[missions,people,fleets[cfg.pat],skies][k],cur=[cfg.mission,cfg.vip,cfg.car[cfg.pat],cfg.sky][k];
 if(k===1&&cfg.pat)options=[...people,['Ambulans','Koridor menuju IGD'],['Damkar','Kendaraan pemadam']];if(k===1&&emergency())cur=cfg.mission+1;
 boxDialog(['Pilih perjalanan','Pilih rombongan','Garasi','Waktu dan cuaca'][k],options.map((o,i)=>k===0&&!cfg.pat&&[3,4].includes(i)?'':'<button class="'+(cur===i?'selected':'')+'" onclick="choose('+k+','+i+')">'+o[0]+'<small>'+(k===0?o[2]:k===2?o[1]+' · '+o[5]+' km/j':o[1])+'</small></button>').join(''));return
 }
 if(k==='profil')boxDialog('Profil pengemudi','<label>Nama panggilan<input maxlength="18" value="'+esc(cfg.name)+'" onchange="cfg.name=this.value.trim()||cfg.name;save()"></label><p>Tiap 300 XP menaikkan tingkatmu. Catatan tersimpan di browser ini.</p>');
 if(k==='rank')boxDialog('Papan peringkat lokal',cfg.history.map((o,i)=>'<p>'+(i+1)+'. '+esc(o.name)+' · '+o.score+' poin<br><small>'+esc(o.trip)+' · '+o.time+' dtk</small></p>').join('')||'<p>Selesaikan perjalanan untuk mencatat waktu dan skor.</p>');
 if(k==='help')boxDialog('Cara main','<p>Ikuti panah toska dan jalur di peta. Berhenti di dalam penanda tujuan. Patwal membuka jalan untuk rombongan. Sopir VIP menjaga kenyamanan dan mengikuti motor di depan.</p><p>WASD / panah untuk berkendara. S untuk rem lalu mundur, Spasi untuk berhenti. C berganti kamera, H klakson, R radio, P jeda, B kembali ke jalur. G mengaktifkan bantuan berkendara di rute misi.</p><p>Patwal • 1 sirene, 2 tot-tot, 3 air horn, 4 TOA, 5 wut-wut, L strobo. VIP • Q/E sein, X hazard.</p><p>HP • Gunakan tombol layar dan putar ke posisi mendatar. Geser layar saat memakai kamera luar.</p>');
 if(k==='settings')boxDialog('Pengaturan','<label>Volume<input type="range" min="0" max="1" step=".05" value="'+cfg.sound+'" oninput="cfg.sound=+this.value;save()"></label><label>Kepadatan lalu lintas<input type="range" min="10" max="85" step="5" value="'+cfg.density+'" oninput="cfg.density=+this.value;save()"></label>'+[['detail','Grafis tinggi'],['assist','Bantu luruskan setir'],['voices','Suara percakapan perangkat'],['subs','Teks percakapan']].map(([key,label])=>'<label><input type="checkbox" style="display:inline;width:auto" '+(cfg[key]?'checked':'')+' onchange="cfg.'+key+'=+this.checked;save();resize()"> '+label+'</label>').join('')+'<small>Kepadatan berlaku saat berangkat berikutnya. Untuk mengubah antialias, muat ulang setelah memilih grafis.</small>');
 if(k==='news')boxDialog('Pengumuman','<p>Lintas Kota • Versi uji 1.0</p><p>Pilih Petugas Patwal untuk membuka misi ambulans dan damkar. Gunakan Jelajah bebas untuk berlatih. Semua nama pejabat dan rute adalah fiksi.</p>');
 if(k==='credit')boxDialog('Kredit','<p>PATWAL INDONESIA • Proyek Rik</p><p>Model 3D dan tekstur dibuat secara prosedural. Mesin grafis Three.js r160, lisensi MIT. Menu terinspirasi referensi yang diberikan pengguna.</p>');
 if(k==='pause')boxDialog('Perjalanan dijeda','<button onclick="closeBox()">Lanjutkan</button><button onclick="resetCar(game);closeBox()">Kembali ke jalur</button><button onclick="panel(\'settings\')">Pengaturan</button><button onclick="startGame()">Mulai ulang</button><button onclick="exitGame()">Menu utama</button>');
 if(k==='r'||k==='4'){
 let opts=k==='4'?['Mohon beri jalan di sebelah kanan.','Harap menepi dengan tertib.','Terima kasih atas kerja samanya.','Minggir sekarang!']:game.pat?['Jalur depan aman.','Kurangi kecepatan.','Bersiap tiba di tujuan.']:['Mohon perlambat pengawalan.','Jarak aman, lanjutkan.','Bagaimana kondisi jalan?'];
 boxDialog(k==='4'?'Pengeras suara':'Radio konvoi',opts.map((txt,i)=>'<button onclick="transmit('+i+','+(k==='4')+')">'+txt+'</button>').join(''))
 }
}
function choose(k,i){
 if(k===0)cfg.mission=i;if(k===1){if(i>=4)cfg.mission=i-1;else{cfg.vip=i;if(emergency())cfg.mission=0}}
 if(k===2)cfg.car[cfg.pat]=i;if(k===3)cfg.sky=i;closeBox()
}
function transmit(i,toa){
 let txt=$('content').querySelectorAll('button')[i].textContent;closeBox();chirp(740,.13);
 if(toa){game.warning=game.time+5;if(i===3)game.score-=5;notify(txt,'TOA')}
 else{notify(txt,'Anda');game.reply=game.time+2;game.answer=(game.pat?['Diterima, kami mengikuti.','Siap, kecepatan dikurangi.','Baik, terima kasih.']:['Siap, kami perlambat.','Diterima, tetap di jalur.','Lalu lintas terpantau padat.'])[i];game.slow=game.time+((!game.pat&&i===0)||(game.pat&&i===1)?10:0)}
}
function notify(txt,who){
 if(cfg.subs||who==='Sistem'){const n=document.createElement('div');n.textContent=who+' • '+txt;$('feed').append(n);if($('feed').childElementCount>2)$('feed').firstChild.remove();feedTime=clock+4}
 if(who!=='Sistem'&&cfg.voices&&cfg.sound&&window.speechSynthesis){
 let v=speechSynthesis.getVoices().find(v=>v.lang.startsWith('id'));if(v){let u=new SpeechSynthesisUtterance(txt);u.voice=v;u.lang=v.lang;u.volume=cfg.sound;u.pitch=who==='Warga'?1.16:.93;speechSynthesis.speak(u)}}
}
function audioStart(){
 if(engine){engine.ctx.resume();return}
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;let ctx=new AC(),bus=ctx.createGain();bus.connect(ctx.destination);
 let channels=['triangle','sawtooth','square','triangle','sine'].map(type=>{let o=ctx.createOscillator(),gain=ctx.createGain();o.type=type;gain.gain.value=0;o.connect(gain);gain.connect(bus);o.start();return {o,gain}});
 engine={ctx,bus,channels}
}
function mute(){if(engine)engine.bus.gain.value=0;window.speechSynthesis?.cancel()}
function chirp(f,t,end=f,delay=0){
 if(!engine)return;let {ctx,bus}=engine,o=ctx.createOscillator(),g=ctx.createGain(),s=ctx.currentTime+delay;o.frequency.value=f;o.frequency.setValueAtTime(f,s);o.frequency.exponentialRampToValueAtTime(end,s+t);
 g.gain.setValueAtTime(.17,s);g.gain.exponentialRampToValueAtTime(.001,s+t);o.connect(g);g.connect(bus);o.start(s);o.stop(s+t)
}
function sound(g){
 if(!engine)return;let {ctx,bus,channels}=engine,t=ctx.currentTime;bus.gain.value=cfg.sound*(g.cam===1?.55:1);
 let f=[0,940+375*sin(t*2.7),950+328*sin(t*18),Math.floor(t*3)%2?655:886][g.siren];
 [[45+Math.abs(g.v)*3.8,.14],[f||230,f?.085:0],[325,keys.h?.105:0],[172,keys['3']&&g.pat?.32:0],[g.evac?(g.evac.type?(sin(t*7)>0?592:764):984+344*sin(t*9)):814+261*sin(t*5),g.evac?.24/(1+dist(g,g.evac)/13):!g.pat&&!g.free?.085/(1+Math.abs(g.lead-g.s)/14):0]].forEach(([hz,v],i)=>{let c=channels[i];c.o.frequency.setTargetAtTime(hz,t,.02);c.gain.gain.setTargetAtTime(v,t,.018)})
}
function clearKeys(){for(let k in keys)keys[k]=false;document.querySelectorAll('.held').forEach(n=>n.classList.remove('held'))}
function exitGame(){$('dlg').close();menu()}
function startGame(){
 $('dlg').close();audioStart();clearKeys();mute();game=createGame();let g=game;paused=cine=false;orbit=0;acc=0;
 $('home').hidden=true;$('hud').hidden=false;$('air').hidden=!g.pat;$('feed').replaceChildren();
 $('goal').textContent=missions[cfg.mission][0]+'  ·  '+(g.pat?'Patwal':'Sopir VIP');
 let opts=[['c','Kamera'],['p','Jeda'],['r','Radio'],['b','Ke jalur'],...(g.pat?[['1','Sirene'],['l','Strobo'],['2','Tot-tot'],['5','Wut-wut'],['4','TOA']]:[['q','Sein kiri'],['e','Sein kanan'],['x','Hazard']]),...g.free?[]:[['g','Otomatis']]];
 $('tools').innerHTML=opts.map(([k,t])=>'<button id="btn'+k+'" onclick="action(\''+k+'\')">'+t+'</button>').join('');
 fleet.clear();fleet.add(car);car.visible=true;
 for(let a of g.traffic){a.mesh=makeCar(a.spec,false,[0xc8c6bf,0xb73126,0x27786c,0x3b516d,0xe9b236,0x878a91][Math.floor(random()*6)]);fleet.add(a.mesh)}
 for(let a of g.convoy){a.mesh=makeCar(a.spec,a.escort,emergency()&&!a.escort?(cfg.mission===3?0xfdfdfd:0xda2115):0x131821,a.escort?'PWL  02':emergency()?'B  119':'RI  '+[1,12,32,16][cfg.vip],true);fleet.add(a.mesh)}
 const goal=g.at(g.len);marker.position.set(goal.x,0,goal.z);marker.rotation.y=goal.h;arrow.visible=marker.visible=!g.free;
 setupCab(g);beams.visible=true;resize();trafficStep(g,0);follow(g,0);last=performance.now();
 notify(g.free?'Silakan jelajahi kota.':g.pat?'Buka jalur, kami mengikuti.':'Ikuti motor pengawal di depan.',g.pat?'Komando':'Patwal')
}
function setupCab(g){
 cab.traverse(m=>{
  if(!m.isMesh||[boxGeo,ballGeo,diskGeo].includes(m.geometry))return;
  m.geometry.dispose()
 });
 cab.clear();cab.visible=false;
 if(g.spec[1]==='bike'){
 rod(cab,alloy,[-.44,-.29,-.48],[.44,-.29,-.48],.025);box(cab,ink,0,-.26,-.58,.35,.17,.09);sign(cab,'PATWAL',0,-.245,-.529,.24,.068,'#6ae1fe','#132437');
 for(let s of [-1,1]){rod(cab,ink,[s*.31,-.31,-.51],[s*.41,-.13,-.58],.015);oval(cab,alloy,s*.43,-.12,-.58,.106,.06,.032)}
 }else{
 box(cab,ink,.31,-.388,-.805,2.12,.285,.558);
 box(cab,0x393941,.31,-.35,-.517,2.12,.025,.02);
 box(cab,0x1f232b,0,-.262,-.68,.39,.155,.101);
 for(let s of [-1,1]){let dial=cyl(cab,0x45516a,.093*s,-.24,-.615,.078,.017);dial.rotation.x=pi/2;rod(cab,tail,[.093*s,-.24,-.6],[.093*s+.033,-.19,-.6],.005)}
 sign(cab,'LINTAS  FM',.408,-.275,-.508,.241,.092,'#8ae4fd','#19212e');
 for(let x of [-.525,1.26])rod(cab,ink,[x,-.37,-.98],[x*.81,.431,-.55],.052);
 box(cab,ink,.38,.167,-.752,.318,.084,.039);box(cab,alloy,.38,.167,-.726,.302,.073,.014);
 steerWheel.clear();cab.add(steerWheel);shape(steerWheel,new T.TorusGeometry(.155,.018,10,48),ink,0,0,0);box(steerWheel,ink,0,0,0,.311,.037,.018);oval(steerWheel,ink,0,0,.012,.071,.054,.026);box(steerWheel,alloy,0,0,.04,.027,.027,.01).rotation.z=pi/4
 }}
function action(k){
 let g=game;if(!g||paused||g.done)return;
 if(k==='p'||k==='escape')return panel('pause');
 if(k==='c'){g.cam=(g.cam+1)%4;orbit=0;notify(['Kejar','Kokpit','Sinematik','Udara'][g.cam],'Sistem')}
 if(k==='b')resetCar(g);
 if(k==='g'&&!g.free){if(!g.auto&&dist(g,g.at(g.s))>8)resetCar(g);g.auto=!g.auto;if(g.auto&&g.pat){g.lights=true;g.siren=1}}
 if(k==='r'||k==='4'&&g.pat)panel(k);
 if(g.pat){
 if(k==='l')g.lights=!g.lights;
 if(k==='1'){g.siren=(g.siren+1)%4;g.lights=!!g.siren;notify(['Sirene mati','Wail','Yelp','Hi-lo'][g.siren],'Sistem')}
 if(k==='2'||k==='5'){for(let d of [0,.205])k==='2'?chirp(540,.145,470,d):chirp(430,.194,1330,d);g.warning=g.time+2}
 }else if('qex'.includes(k)&&k.length===1)g.indicator=g.indicator===k?0:k
}
function finish(g){
 let score=Math.round(clamp(g.score*.65+g.comfort*.35-Math.max(0,g.time-g.len/8)*.23,0,100)),cash=score*(g.usedAssist?625:1250);
 cfg.history.push({name:cfg.name,trip:missions[cfg.mission][0]+(g.usedAssist?' • Bantuan':''),score,time:Math.round(g.time)});cfg.history.sort((a,b)=>b.score-a.score||a.time-b.time);cfg.history.length=Math.min(10,cfg.history.length);
 cfg.xp+=score;cfg.cash+=cash;save();
 boxDialog('Tiba di tujuan','<p>'+missions[cfg.mission][0]+' · '+Math.round(g.time)+' detik</p><p>Skor '+score+'/100 · '+g.hits+' benturan<br>Kenyamanan '+Math.round(g.comfort)+'%<br>+'+score+' XP · Rp '+fmt(cash)+'</p><button onclick="startGame()">Ulangi misi</button><button onclick="exitGame()">Menu utama</button>')
}
function mapDraw(g){
 let c=$('map').getContext('2d');c.clearRect(0,0,320,320);c.save();c.translate(160,160);c.rotate(g.h);c.scale(-.69,-.69);c.translate(-g.x,-g.z);
 function line(x,z,a,b,color,w){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,z);c.lineTo(a,b);c.stroke()}
 for(let i=-3;i<=4;i++){line(i*block,-310,i*block,630,'#467076',17);line(-470,i*block,470,i*block,'#467076',17)}
 if(!g.free){let p=g.path;c.beginPath();c.moveTo(p[0].x,p[0].z);for(let i=1;i<p.length;i+=3)c.lineTo(p[i].x,p[i].z);c.lineWidth=9;c.strokeStyle='#46f7ba';c.stroke();c.fillStyle='#ffd332';c.fillRect(p.at(-1).x-10,p.at(-1).z-10,20,20)}
 if(g.evac){c.fillStyle='#ff3349';c.fillRect(g.evac.x-7,g.evac.z-7,14,14)}
 for(let a of g.convoy){c.fillStyle='#ff9b24';c.fillRect(a.x-6,a.z-6,12,12)}
 c.restore();c.fillStyle='white';c.beginPath();c.moveTo(160,138);c.lineTo(175,176);c.lineTo(160,169);c.lineTo(145,176);c.fill()
}
function hud(g){
 let s=g.s,q=g.at(s),a=g.at(s+13),d=dist(g,q),nav='Jelajah bebas';
 if(!g.free){
 let next=angle(g.at(s+47).h-q.h);
 nav=d>10?'Keluar rute • B untuk kembali':g.len-s<9?'Berhenti di penanda':(Math.abs(next)>.35?(next>0?'↰ Kiri':'↱ Kanan'):'↑ Lurus')+' · '+Math.ceil(g.len-s)+' m';
 arrow.position.set(a.x,0,a.z);arrow.rotation.y=a.h;arrow.visible=g.len-s>6;
 }
 $('nav').textContent=nav+(g.stop?' • Merah':'');
 $('stats').textContent=Math.floor(g.time)+' dtk · '+Math.round(g.score)+' poin · '+(g.pat?['Siaga','Wail','Yelp','Hi-lo'][g.siren]:'Nyaman '+Math.round(g.comfort)+'%');
 $('km').textContent=Math.round(g.v*3.6);
 for(let k of ['q','e','x','g','1','l'])$('btn'+k)?.classList.toggle('on',!!({g:g.auto,'1':g.siren,l:g.lights}[k]||g.indicator===k));
 mapDraw(g)
}
function viewGame(g){
 const p=g.h,at=(x,y,z)=>V(g.x+cos(p)*x+sin(p)*z,y,g.z-sin(p)*x+cos(p)*z);
 car.position.set(g.x,0,g.z);car.rotation.set(0,g.h,g.spec[1]==='bike'?-g.turn*clamp(Math.abs(g.v)*.03,0,.39):0,'YXZ');
 beams.position.copy(car.position);beams.rotation.y=g.h;headlight.visible=cfg.sky>=2;beacon.intensity=g.lights&&cfg.detail?33:0;beacon.color.set(Math.floor(g.time*8)%2?0xec1415:blue);
 flash(car,g.lights,g.time);
 for(let [name,key] of [['left','q'],['right','e'],['brake','']]){
 let lamp=car.getObjectByName(name);
 if(lamp)lamp.visible=key?(g.indicator===key||g.indicator==='x')&&Math.floor(g.time*2.8)%2===0:!!(keys.s||keys[' '])
 }
 if(g.evac){
 let e=g.evac;
 if(!e.mesh){e.mesh=makeCar(e.spec,false,e.type?0xda2115:0xffffff,'B 119',true);fleet.add(e.mesh);g.emergencyMesh=e.mesh}
 e.mesh.position.set(e.x,0,e.z);e.mesh.rotation.y=e.h;flash(e.mesh,true,g.time);
 }else if(g.emergencyMesh){fleet.remove(g.emergencyMesh);g.emergencyMesh=null}
 for(let a of [...g.convoy,...g.traffic]){
 a.mesh.visible=dist(a,g)<(cfg.detail?163:93);if(!a.mesh.visible)continue;
 a.mesh.position.set(a.x,0,a.z);a.mesh.rotation.y=a.h;
 if(a.escort!==undefined)flash(a.mesh,a.escort||emergency(),g.time)
 }
 car.visible=g.cam!==1;cab.visible=!car.visible;steerWheel.rotation.z=g.turn*.81;
 let pos,target;cam.fov=cam.aspect<1?81:62;
 if(g.cam===1){let x=g.spec[1]==='bike'?0:-.375;pos=at(x,g.spec[1]==='bike'?1.77:g.spec[4]*.814,.22);target=at(x,1,24)}
 else if(g.cam===3){pos=at(0,30,-9);target=at(0,0,6)}
 else{let a=g.cam===2?g.time*.3+orbit:pi+orbit,r=g.cam===2?8.7:7.3+Math.abs(g.v)*.037;
 pos=at(sin(a)*r,g.cam===2?2.32:3.57,cos(a)*r);target=at(0,1.08,g.cam===2?0:3.6)}
 cam.position.copy(pos);cam.lookAt(target);cam.updateProjectionMatrix();
 updateCity(g.x,g.z,g.time);if(clock>feedTime)$('feed').replaceChildren();
 let ix=Math.round(g.x/block),iz=Math.round(g.z/block);
 if((ix+iz)%2!==0&&Math.hypot(ix*block-g.x,iz*block-g.z)<30&&g.whistle!==ix+','+iz){
 g.whistle=ix+','+iz;chirp(2350,.21,2700);notify(g.stop?'Tahan dulu, jalur silang!':'Silakan jalan, tetap hati-hati.','Petugas')
 }
 if(g.reply&&g.time>g.reply){notify(g.answer,g.pat?'Rombongan':'Patwal');g.reply=0;chirp(740,.13)}
 hud(g);sound(g)
}
function showroom(){
 let v=vehicle(),bike=v[1]==='bike',wide=cam.aspect>1.28,a=orbit+(cine?clock*.24:0),r=(bike?5.25:8.65)*Math.max(1,1.25/cam.aspect);
 cam.fov=wide?34:39;
 cam.position.set(3.5+r*sin(a),bike?1.74:2.38,38+r*cos(a));cam.lookAt(3.5,wide?1.07:1.29,38);
 cam.setViewOffset(cam.aspect*1000,1000,-cam.aspect*(wide?74:52),-65,cam.aspect*1000,1000);
 flash(car,cfg.pat,clock);updateCity(3.5,38,clock)
}
function frame(now){
 let dt=clamp((now-last)*.001,0,.12);last=now;clock+=dt;
 if(!paused){
 if(!game&&!cine&&!cfg.pat&&shownOrbit===orbit&&shownAspect===cam.aspect&&shownSky===cfg.sky&&shownModel===car){
  requestAnimationFrame(frame);return
 }
 shownOrbit=orbit;shownAspect=cam.aspect;shownSky=cfg.sky;shownModel=car;
 if(game){cam.clearViewOffset();acc+=dt;while(acc>=1/60){step(game,1/60);acc-=1/60}viewGame(game);if(game.done)finish(game)}
 else showroom();
 render.render(scene,cam)
 }
 requestAnimationFrame(frame)
}
const normalize=k=>({ArrowLeft:'a',ArrowRight:'d',ArrowUp:'w',ArrowDown:'s'}[k]||k.toLowerCase());
window.addEventListener('keydown',e=>{if(!game||paused)return;let k=normalize(e.key);if(k===' '||k==='escape'||e.key.startsWith('Arrow'))e.preventDefault();keys[k]=true;if(!e.repeat)action(k)});
window.addEventListener('keyup',e=>keys[normalize(e.key)]=false);
window.addEventListener('blur',()=>{clearKeys();if(game&&!paused)panel('pause')});
$('dlg').addEventListener('cancel',e=>{e.preventDefault();closeBox()});
document.querySelectorAll('[data-hold]').forEach(b=>{
 let k=b.dataset.hold;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[k]=true;b.classList.add('held')};
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>{keys[k]=false;b.classList.remove('held')};b.oncontextmenu=e=>e.preventDefault()
});
$('view').onpointerdown=e=>{drag=e.clientX;$('view').setPointerCapture(e.pointerId)};
$('view').onpointermove=e=>{if(drag!==null){orbit+=(e.clientX-drag)*.009;drag=e.clientX}};
$('view').onlostpointercapture=()=>drag=null;
window.addEventListener('resize',resize);
buildCity();menu();$('loading').hidden=true;requestAnimationFrame(frame)
