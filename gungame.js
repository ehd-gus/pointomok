/* 총게임: 윷놀이 '총게임' 증강 — 체스 카우보이 4인 개인전 FPS.
   방장(또는 연습 모드)이 판정을 맡고, 각자 자기 캐릭터를 직접 조작합니다. */
(function(){
'use strict';
const ARENA=30,PR=.48,EYE=1.55,SPD=6.2,GRAV=24,JUMP=8.2;
const MAG=6,DMG=26,FIRE_DT=.3,RELOAD=1.35,RANGE=80,MAXHP=100,CAP=130;
const AIM_CONE=.13,BOSS_T=100,SLAM_CD=1,SLAM_R=5.6,SLAM_DMG=45;
const BOSS=()=>S&&(S.opt.mode==='boss'||S.opt.mode==='raid');const RAID=()=>S&&S.opt.mode==='raid';
const enemy=(p,q)=>p!==q&&(!BOSS()||!!p.boss!==!!q.boss);
const eyeOf=p=>p.boss?3.4:EYE;
const MINI_CD=16,MINI_HP=35,MINI_DMG=8;
let S=null;
const GUN={running:()=>!!S,id:()=>S&&S.opt.id};
window.GUN=GUN;GUN._dbg=()=>S&&S.ps.map(p=>[p.s,+p.x.toFixed(1),+p.z.toFixed(1),p.hp|0]);

function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function zoneR(t){if(S&&(S.opt.mode==='boss'||S.opt.mode==='raid'))return 99;return t<30?46:t>90?4:46-(t-30)/60*42}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const angDiff=(a,b)=>{let d=(a-b)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};

/* ---------- 맵 (4방향 대칭) ---------- */
function buildMap(seed){const r=rng(seed),boxes=[],pils=[];
 const q=[];for(let i=0;i<5;i++){const x=4+r()*22,z=4+r()*22;if(x>19&&z>19)continue;q.push({x,z,w:1.6+r()*3.2,d:1.6+r()*3.2,h:r()<.35?2.6:1.25})}
 const qp=[];for(let i=0;i<2;i++){const x=6+r()*16,z=6+r()*16;qp.push({x,z,r:.9+r()*.5,h:3.6})}
 for(const [sx,sz] of [[1,1],[-1,1],[1,-1],[-1,-1]]){q.forEach(b=>boxes.push({x:b.x*sx,z:b.z*sz,w:b.w,d:b.d,h:b.h}));qp.forEach(p=>pils.push({x:p.x*sx,z:p.z*sz,r:p.r,h:p.h}))}
 boxes.push({x:0,z:0,w:3,d:3,h:1.25});
 return{boxes,pils}}
function collide(p,map){const PR=p.r||.48;
 for(const b of map.boxes){if(p.y>=b.h-.05)continue;const hx=b.w/2+PR,hz=b.d/2+PR,dx=p.x-b.x,dz=p.z-b.z;
  if(Math.abs(dx)<hx&&Math.abs(dz)<hz){const ox=hx-Math.abs(dx),oz=hz-Math.abs(dz);
   if(p.y>b.h-.6&&p.vy<=0){p.y=b.h;p.vy=0;p.ground=b.h;continue}
   if(ox<oz)p.x=b.x+Math.sign(dx||1)*hx;else p.z=b.z+Math.sign(dz||1)*hz}}
 for(const c of map.pils){if(p.y>c.h)continue;const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),m=c.r+PR;if(d<m&&d>1e-4){p.x=c.x+dx/d*m;p.z=c.z+dz/d*m}}
 p.x=clamp(p.x,-ARENA+PR,ARENA-PR);p.z=clamp(p.z,-ARENA+PR,ARENA-PR)}
function groundAt(x,z,y,map){const PR=.48;let g=0;for(const b of map.boxes)if(Math.abs(x-b.x)<b.w/2+PR*.6&&Math.abs(z-b.z)<b.d/2+PR*.6&&y>=b.h-.3)g=Math.max(g,b.h);return g}
// 선분이 처음 장애물에 닿는 비율(0~1), 없으면 1
function rayBlock(o,d,len,map){let best=1;
 for(const b of map.boxes){let t0=0,t1=len;const mn=[b.x-b.w/2,0,b.z-b.d/2],mx=[b.x+b.w/2,b.h,b.z+b.d/2],oo=[o.x,o.y,o.z],dd=[d.x,d.y,d.z];let ok=true;
  for(let k=0;k<3;k++){if(Math.abs(dd[k])<1e-8){if(oo[k]<mn[k]||oo[k]>mx[k]){ok=false;break}continue}let a=(mn[k]-oo[k])/dd[k],c=(mx[k]-oo[k])/dd[k];if(a>c){const tt=a;a=c;c=tt}t0=Math.max(t0,a);t1=Math.min(t1,c);if(t0>t1){ok=false;break}}
  if(ok&&t0/len<best)best=t0/len}
 for(const c of map.pils){const fx=o.x-c.x,fz=o.z-c.z,A=d.x*d.x+d.z*d.z;if(A<1e-8)continue;const B=2*(fx*d.x+fz*d.z),C=fx*fx+fz*fz-c.r*c.r,D=B*B-4*A*C;if(D<0)continue;const t=(-B-Math.sqrt(D))/(2*A);if(t<0||t>len)continue;const y=o.y+d.y*t;if(y>c.h)continue;if(t/len<best)best=t/len}
 return best}
function los(a,b,map){const o={x:a.x,y:a.y+EYE,z:a.z},t={x:b.x,y:b.y+1.2,z:b.z},dx=t.x-o.x,dy=t.y-o.y,dz=t.z-o.z,L=Math.hypot(dx,dy,dz);return rayBlock(o,{x:dx/L,y:dy/L,z:dz/L},L,map)>=.999}
function dirOf(yaw,pitch){const c=Math.cos(pitch);return{x:-Math.sin(yaw)*c,y:Math.sin(pitch),z:-Math.cos(yaw)*c}}

/* ---------- 시작 ---------- */
GUN.start=function(opt){if(S)GUN.stop(true);
 const map=buildMap(opt.seed),sp=[[-24,-24],[24,24],[24,-24],[-24,24]];
 const boss=opt.mode==='boss'||opt.mode==='raid',raid=opt.mode==='raid';let ci=0;const ps=opt.ps.map((q,i)=>{const isB=boss&&q.s===opt.boss;const [x,z]=isB?[0,-20]:boss?[[-22,20],[22,20],[0,24],[-24,-6]][ci++%4]:sp[i%4];const bh=isB?(raid?Math.max(450,(opt.bossKind==='devil'?380:450)*(opt.ps.length-1)):260+360*(opt.ps.length-1)):MAXHP;const cw=opt.ps.length-1;return Object.assign({},q,{pw:isB&&!raid?{dmg:32+7*cw,rad:4.6+.45*cw,cd:Math.max(.7,1.15-.08*cw),spd:6.9+.25*cw}:null,boss:isB,dmg:0,rcd:3,kind:isB?(opt.bossKind||'pig'):'',r:isB?1.35:.48,hgt:isB?3.3:1.95,mhp:bh,scd:0,x,y:0,z,vy:0,yaw:Math.atan2(x,z),pitch:0,hp:bh,ammo:MAG,rel:0,cd:0,alive:true,stam:100,deadAt:0,kills:0,ground:0,
  tx:x,ty:0,tz:z,last:0,bot:{t:0,str:1,react:0,tgt:-1,stuck:0,side:0},sprint:false})});
 S={opt,map,ps,t:0,ev:[],out:[],sendT:0,inT:0,fires:[],me:ps.find(p=>p.s===opt.my),view:'fps',spec:0,ended:false,feed:[],raf:0,
  input:{mx:0,mz:0,jump:false,fire:false,sprint:false,reload:false},look:{yaw:0,pitch:0},lastF:performance.now(),hostNet:{}};
 if(S.me){S.look.yaw=S.me.yaw}
 buildDom();buildScene();bindInput();
 S.raf=requestAnimationFrame(loop)};
GUN.stop=function(now){if(!S)return;const s=S;S=null;cancelAnimationFrame(s.raf);s.unbind&&s.unbind();
 const rm=()=>{try{s.renderer.dispose()}catch(e){}s.root&&s.root.remove()};if(now)rm();else setTimeout(rm,0)};
// 방장: 결과가 반영되면 끝 화면을 잠깐 보여주고 닫기
GUN.finish=function(){if(!S)return;if(!S.ended)showEnd(S.order||[]);setTimeout(()=>GUN.stop(true),2600)};

/* ---------- 네트워크 ---------- */
GUN.recv=function(s,o){if(!S)return;
 if(S.opt.isHost){if(s<0||o.t!=='gi')return;const p=S.ps.find(q=>q.s===s);if(!p||p.ctrl!=='net'||!p.alive)return;
  const now=S.t;p.last=now;const nx=+o.x,ny=+o.y,nz=+o.z;if([nx,ny,nz].some(v=>!isFinite(v)))return;
  p.x=clamp(nx,-ARENA,ARENA);p.y=clamp(ny,0,6);p.z=clamp(nz,-ARENA,ARENA);p.yaw=+o.yaw||0;p.pitch=clamp(+o.pitch||0,-1.4,1.4);p.ammo=o.a|0;p.rel=o.r?1:0;if(o.sp)p.spq=1;
  if(Array.isArray(o.f))o.f.slice(0,3).forEach(f=>{if(p.cd>0)return;p.cd=FIRE_DT*.8;S.fires.push({s,yaw:+f[0]||0,pitch:+f[1]||0})});return}
 if(o.t!=='gs')return;
 S.t=o.T;S.zone=o.z;
 o.p.forEach(a=>{const p=S.ps.find(q=>q.s===a[0]);if(!p)return;const wasAlive=p.alive;p.hp=a[6];p.alive=!!a[7];
  if(p!==S.me){p.tx=a[1];p.ty=a[2];p.tz=a[3];p.yaw=a[4];p.pitch=a[5];p.ammo=a[8];p.rel=a[9]}
  else if(!p.alive&&wasAlive){p.deadAt=S.t}
  if(!p.alive&&wasAlive)p.deadAt=S.t});
 if(o.m){const ids=new Set(o.m.map(a=>a[0]));S.minis=(S.minis||[]).filter(m=>ids.has(m.id));o.m.forEach(a=>{let m=S.minis.find(x=>x.id===a[0]);if(!m){m={id:a[0],x:a[1],z:a[2],y:0,hp:1};S.minis.push(m)}m.tx=a[1];m.tz=a[2];m.yaw=a[3];m.hp=1})}
 (o.e||[]).forEach(e=>onEvent(e,true))};
function send(o){try{S.opt.send(o)}catch(e){}}

/* ---------- DOM / HUD ---------- */
function buildDom(){const r=document.createElement('div');r.id='gun';
 r.innerHTML=`<style>
#gun{position:fixed;inset:0;z-index:10000;background:#000;touch-action:none;user-select:none;-webkit-user-select:none;font-family:inherit;color:#fff;overflow:hidden}
#gun canvas{display:block;width:100%;height:100%}
#gun .g-x{position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px;pointer-events:none}
#gun .g-x:before,#gun .g-x:after{content:'';position:absolute;background:#fff;box-shadow:0 0 3px #000}
#gun .g-x:before{left:10px;top:2px;width:2px;height:18px}#gun .g-x:after{top:10px;left:2px;height:2px;width:18px}
#gun .g-x.lock:before,#gun .g-x.lock:after{background:#ff5a4a}
#gun .g-hit{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px;border:3px solid #ffd36a;border-radius:50%;opacity:0;transition:opacity .15s;pointer-events:none}
#gun .g-top{position:absolute;top:max(8px,env(safe-area-inset-top));left:0;right:0;display:flex;justify-content:center;gap:10px;font-weight:800;font-size:14px;pointer-events:none;text-shadow:0 1px 3px #000}
#gun .g-top span{background:#0008;padding:4px 10px;border-radius:9px}
#gun .g-feed{position:absolute;top:48px;right:10px;display:flex;flex-direction:column;gap:4px;align-items:flex-end;font-size:13px;pointer-events:none}
#gun .g-feed div{background:#000a;padding:3px 8px;border-radius:7px}
#gun .g-hud{position:absolute;left:12px;bottom:max(12px,env(safe-area-inset-bottom));pointer-events:none;font-weight:800;text-shadow:0 1px 3px #000}
#gun .g-hp{width:min(38vw,190px);height:14px;background:#000a;border-radius:7px;overflow:hidden;border:1px solid #fff4}
#gun .g-hp i{display:block;height:100%;background:linear-gradient(90deg,#3fd46a,#b8f06a);transition:width .2s}
#gun .g-st{width:min(38vw,190px);height:5px;background:#000a;border-radius:3px;overflow:hidden;margin-top:3px}#gun .g-st i{display:block;height:100%;background:#7ad0ff}
#gun .g-am{font-size:22px;margin-top:4px}
#gun .g-radar{position:absolute;top:44px;left:10px;width:96px;height:96px;border-radius:50%;background:#0009;border:1px solid #fff3;pointer-events:none}
#gun .g-radar b{position:absolute;width:8px;height:8px;margin:-4px;border-radius:50%;border:1px solid #000}
#gun .g-joy{position:absolute;left:0;bottom:0;width:45%;height:55%}
#gun .g-joyb{position:absolute;width:120px;height:120px;margin:-60px;border-radius:50%;border:2px solid #fff5;background:#fff1;display:none;pointer-events:none}
#gun .g-joyb i{position:absolute;left:50%;top:50%;width:50px;height:50px;margin:-25px;border-radius:50%;background:#fff6}
#gun .g-btns{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));width:200px;height:220px}
#gun .g-b{position:absolute;border-radius:50%;border:2px solid #fff6;background:#0007;color:#fff;font-size:22px;display:flex;align-items:center;justify-content:center;font-weight:900}
#gun .g-b.on{background:#7ad0ff66}
#gun .g-fire{right:0;bottom:30px;width:96px;height:96px;font-size:36px;background:#c0302888}
#gun .g-jump{right:104px;bottom:0;width:62px;height:62px}
#gun .g-rel{right:12px;bottom:140px;width:56px;height:56px;font-size:18px}
#gun .g-spr{right:112px;bottom:76px;width:56px;height:56px}
#gun .g-sp{right:0;bottom:148px;width:62px;height:62px;font-size:26px;background:#d0608a88}#gun .g-sp.cd{opacity:.4}
#gun .g-view{right:76px;bottom:156px;width:46px;height:46px;font-size:18px}
#gun .g-msg{position:absolute;left:50%;top:34%;transform:translateX(-50%);text-align:center;font-size:20px;font-weight:900;text-shadow:0 2px 6px #000;pointer-events:none;white-space:nowrap}
#gun .g-end{position:absolute;inset:0;background:#000c;display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;font-size:18px;font-weight:800}
#gun .g-end h2{margin:0 0 8px;font-size:30px}
#gun .g-dmg{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 90px #f00;opacity:0;transition:opacity .25s}
#gun .g-help{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);font-size:11px;opacity:.6;pointer-events:none;white-space:nowrap}
@media(pointer:fine){#gun .g-btns,#gun .g-joy{display:none}}@media(pointer:coarse){#gun .g-help{display:none}}
</style><canvas></canvas><div class="g-dmg"></div><div class="g-x"></div><div class="g-hit"></div>
<div class="g-top"><span id="gT">🔫 총게임</span><span id="gA"></span><span id="gZ"></span></div><div class="g-radar" id="gR"></div><div class="g-feed" id="gF"></div>
<div class="g-hud"><div class="g-hp"><i id="gH"></i></div><div class="g-st"><i id="gS"></i></div><div class="g-am" id="gM"></div></div>
<div class="g-msg" id="gMsg">🤠 체스 카우보이 총게임!<br><small>마지막까지 살아남은 순서대로 최종 순위</small></div>
<div class="g-joy" id="gJ"></div><div class="g-joyb" id="gJB"><i></i></div>
<div class="g-btns"><div class="g-b g-fire" id="bF">🔫</div><div class="g-b g-jump" id="bJ">⤒</div><div class="g-b g-rel" id="bR">R</div><div class="g-b g-spr" id="bS">🏃</div><div class="g-b g-view" id="bV">👁</div><div class="g-b g-sp" id="bQ" style="display:none">🐖</div></div>
<div class="g-help">PC: 클릭해서 시작 · WASD 이동 · 마우스 조준 · 클릭 사격 · R 장전 · Space 점프 · Shift 달리기 · V 시점</div>
<div class="g-end" id="gE"></div>`;
 document.body.appendChild(r);S.root=r;const q=id=>r.querySelector('#'+id);S.el={T:q('gT'),A:q('gA'),Z:q('gZ'),R:q('gR'),F:q('gF'),H:q('gH'),S:q('gS'),M:q('gM'),msg:q('gMsg'),E:q('gE'),x:r.querySelector('.g-x'),hit:r.querySelector('.g-hit'),dmg:r.querySelector('.g-dmg'),cv:r.querySelector('canvas')};
 if(S.opt.mode==='raid'){const bo=S.ps.find(p=>p.boss);S.el.msg.innerHTML=`⚔️ 레이드: ${esc(bo?bo.name:'')}<br><small>모두 힘을 합쳐 120초 안에 쓰러뜨리세요 · 피해량 1등은 MVP!</small>`;S.el.msg.dataset.boss=1}
 else if(S.opt.mode==='boss'){const bo=S.ps.find(p=>p.boss);const cw=S.ps.length-1,lv=`⚡ 카우보이 ${cw}명 → 돼지왕 ${cw}단계 강화 (체력 ${bo?bo.mhp:''} · 땅 찍기 ${bo&&bo.pw?bo.pw.dmg:''})`;S.el.msg.innerHTML=S.me&&S.me.boss?`🐗 당신은 돼지왕!<br><small>${lv}<br>카우보이를 모두 짓밟거나 100초 버티세요 · 🔫 땅 찍기 · 🐖(Q) 미니돼지 소환 · 🏃 돌진 · 👁 1/3인칭</small>`:`🐗 돼지왕 ${esc(bo?bo.name:'')} 등장!<br><small>${lv}<br>카우보이들과 힘을 합쳐 100초 안에 쓰러뜨리세요</small>`;S.el.msg.dataset.boss=1}
 S.ps.forEach(p=>{const b=document.createElement('b');b.style.background=p.col;S.el.R.appendChild(b);p.dot=b});
 setTimeout(()=>{if(S&&(S.el.msg.innerHTML.includes('체스 카우보이')||S.el.msg.dataset.boss)){S.el.msg.innerHTML='';delete S.el.msg.dataset.boss}},3200)}

/* ---------- 3D ---------- */
function tex(draw,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t}
function buildScene(){const T=THREE,mob=matchMedia('(pointer:coarse)').matches;
 const R=new T.WebGLRenderer({canvas:S.el.cv,antialias:!mob,powerPreference:'high-performance'});R.setPixelRatio(Math.min(devicePixelRatio,mob?1.5:2));R.shadowMap.enabled=!mob;R.shadowMap.type=T.PCFSoftShadowMap;
 R.outputEncoding=T.sRGBEncoding;S.renderer=R;
 const sc=new T.Scene();sc.background=new T.Color('#9fc6e8');sc.fog=new T.Fog('#b9d3ea',30,95);S.scene=sc;
 const cam=new T.PerspectiveCamera(72,1,.05,200);S.cam=cam;sc.add(cam);
 sc.add(new T.HemisphereLight('#dfefff','#5a4a3a',.75));const sun=new T.DirectionalLight('#fff3dd',1.05);sun.position.set(18,30,10);sun.castShadow=!mob;
 Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:80});sun.shadow.mapSize.set(1024,1024);sc.add(sun);
 // 체스판 바닥
 const fl=tex((g,w)=>{const n=8,s=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){g.fillStyle=(i+j)%2?'#7b5638':'#e7d3ae';g.fillRect(i*s,j*s,s,s)}g.strokeStyle='#0002';g.lineWidth=2;for(let i=0;i<=n;i++){g.beginPath();g.moveTo(i*s,0);g.lineTo(i*s,w);g.stroke();g.beginPath();g.moveTo(0,i*s);g.lineTo(w,i*s);g.stroke()}},512,512);
 const ground=new T.Mesh(new T.PlaneGeometry(ARENA*2,ARENA*2),new T.MeshStandardMaterial({map:fl,roughness:.85}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;sc.add(ground);
 const out=new T.Mesh(new T.PlaneGeometry(220,220),new T.MeshStandardMaterial({color:'#5d7f45',roughness:1}));out.rotation.x=-Math.PI/2;out.position.y=-.02;sc.add(out);
 // 테두리 벽
 const wm=new T.MeshStandardMaterial({color:'#3b2a20',roughness:.8});[[0,-ARENA,ARENA*2+1,1],[0,ARENA,ARENA*2+1,1],[-ARENA,0,1,ARENA*2+1],[ARENA,0,1,ARENA*2+1]].forEach(([x,z,w,d])=>{const m=new T.Mesh(new T.BoxGeometry(w,1.4,d),wm);m.position.set(x,.7,z);m.castShadow=m.receiveShadow=true;sc.add(m)});
 // 나무 상자
 const crate=tex((g,w,h)=>{g.fillStyle='#a8743f';g.fillRect(0,0,w,h);for(let i=0;i<6;i++){g.fillStyle=i%2?'#9a6835':'#b07c46';g.fillRect(0,i*h/6,w,h/6)}g.strokeStyle='#5a3a1a';g.lineWidth=10;g.strokeRect(5,5,w-10,h-10);g.beginPath();g.moveTo(5,5);g.lineTo(w-5,h-5);g.stroke()},128,128);
 const cm=new T.MeshStandardMaterial({map:crate,roughness:.8});
 S.map.boxes.forEach(b=>{const m=new T.Mesh(new T.BoxGeometry(b.w,b.h,b.d),cm);m.position.set(b.x,b.h/2,b.z);m.castShadow=m.receiveShadow=true;sc.add(m)});
 // 룩(성) 기둥
 const rm=new T.MeshStandardMaterial({color:'#d9d2c3',roughness:.6});
 S.map.pils.forEach(c=>{const g=new T.Group();const body=new T.Mesh(new T.CylinderGeometry(c.r*.92,c.r*1.08,c.h-.5,20),rm);body.position.y=(c.h-.5)/2;g.add(body);
  const top=new T.Mesh(new T.CylinderGeometry(c.r*1.15,c.r*1.15,.5,20),rm);top.position.y=c.h-.25;g.add(top);
  for(let k=0;k<6;k++){const a=k/6*Math.PI*2,t=new T.Mesh(new T.BoxGeometry(.32,.38,.32),rm);t.position.set(Math.cos(a)*c.r*.95,c.h+.18,Math.sin(a)*c.r*.95);g.add(t)}
  g.position.set(c.x,0,c.z);g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});sc.add(g)});
 // 자기장
 S.zoneM=new T.Mesh(new T.CylinderGeometry(1,1,14,64,1,true),new T.MeshBasicMaterial({color:'#ff3b5c',transparent:true,opacity:.17,side:T.DoubleSide,depthWrite:false}));S.zoneM.position.y=7;sc.add(S.zoneM);
 // 캐릭터
 S.ps.forEach(p=>{p.g=p.boss?(p.kind==='dragon'?makeDragon(p):p.kind==='devil'?makeDevil(p):makePig(p)):makeChar(p);sc.add(p.g)});if(BOSS())S.zoneM.visible=false;S.rings=[];
 // 1인칭 총
 const vm=makeGun();vm.scale.setScalar(.8);vm.position.set(.24,-.22,-.5);vm.rotation.y=Math.PI;cam.add(vm);S.vm=vm;
 S.flash=new T.PointLight('#ffcf6a',0,6);cam.add(S.flash);S.flash.position.set(.25,-.18,-.9);
 S.fx=[];const rs=()=>{const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};rs();S.rs=rs;addEventListener('resize',rs)}
function makeGun(){const T=THREE,g=new T.Group(),m=new T.MeshStandardMaterial({color:'#2b2b30',metalness:.7,roughness:.35}),w=new T.MeshStandardMaterial({color:'#6b3f1f',roughness:.7});
 const bar=new T.Mesh(new T.CylinderGeometry(.025,.025,.34,10),m);bar.rotation.x=Math.PI/2;bar.position.z=.2;g.add(bar);
 const cyl=new T.Mesh(new T.CylinderGeometry(.055,.055,.09,12),m);cyl.rotation.x=Math.PI/2;cyl.position.z=.02;g.add(cyl);
 const fr=new T.Mesh(new T.BoxGeometry(.06,.08,.18),m);fr.position.set(0,.01,.02);g.add(fr);
 const gr=new T.Mesh(new T.BoxGeometry(.05,.16,.07),w);gr.position.set(0,-.09,-.07);gr.rotation.x=-.35;g.add(gr);
 const fl=new T.Mesh(new T.SphereGeometry(.07,8,6),new T.MeshBasicMaterial({color:'#ffd25a',transparent:true,opacity:0}));fl.position.z=.4;g.add(fl);g.userData.fl=fl;return g}
function makeChar(p){const T=THREE,g=new T.Group(),col=new T.Color(p.col),body=new T.MeshStandardMaterial({color:col,roughness:.45,metalness:.1});
 const pts=[[0,0],[.5,0],[.5,.12],[.36,.2],[.3,.34],[.2,.9],[.3,1.0],[.3,1.06],[.16,1.12],[0,1.12]].map(([x,y])=>new T.Vector2(x,y));
 const pawn=new T.Mesh(new T.LatheGeometry(pts,22),body);g.add(pawn);
 const head=new T.Mesh(new T.SphereGeometry(.27,18,14),body);head.position.y=1.38;g.add(head);
 const hm=new T.MeshStandardMaterial({color:'#6b4422',roughness:.8});const brim=new T.Mesh(new T.CylinderGeometry(.5,.5,.04,22),hm);brim.position.y=1.58;g.add(brim);
 const crown=new T.Mesh(new T.CylinderGeometry(.22,.27,.26,18),hm);crown.position.y=1.72;g.add(crown);
 const band=new T.Mesh(new T.CylinderGeometry(.272,.272,.05,18),new T.MeshStandardMaterial({color:col}));band.position.y=1.62;g.add(band);
 const eye=new T.MeshBasicMaterial({color:'#111'});[-.09,.09].forEach(x=>{const e=new T.Mesh(new T.SphereGeometry(.035,8,6),eye);e.position.set(x,1.42,-.24);g.add(e)});
 const gun=makeGun();gun.position.set(.34,1.0,-.28);gun.rotation.y=Math.PI;g.add(gun);g.userData.gun=gun;
 // 이름표·체력
 const c=document.createElement('canvas');c.width=256;c.height=72;const t=new T.CanvasTexture(c);const sp=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,transparent:true}));sp.scale.set(1.9,.53,1);sp.position.y=2.25;sp.renderOrder=5;g.add(sp);
 g.userData.tag={c,t,hp:-1};g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function makePig(p){const T=THREE,g=new T.Group(),pink=new T.MeshStandardMaterial({color:'#f2a0b4',roughness:.55}),dk=new T.MeshStandardMaterial({color:'#d9778f',roughness:.6});
 const body=new T.Mesh(new T.SphereGeometry(1,24,18),pink);body.scale.set(1.25,1,1.55);body.position.y=1.55;g.add(body);
 const head=new T.Mesh(new T.SphereGeometry(.78,22,16),pink);head.position.set(0,2.25,-1.35);g.add(head);
 const sn=new T.Mesh(new T.CylinderGeometry(.36,.4,.3,18),dk);sn.rotation.x=Math.PI/2;sn.position.set(0,2.1,-2.1);g.add(sn);
 const nos=new T.MeshBasicMaterial({color:'#7a2a3c'});[-.13,.13].forEach(x=>{const n=new T.Mesh(new T.SphereGeometry(.07,8,6),nos);n.position.set(x,2.12,-2.26);g.add(n)});
 const eye=new T.MeshBasicMaterial({color:'#140808'});[-.35,.35].forEach(x=>{const e=new T.Mesh(new T.SphereGeometry(.09,8,6),eye);e.position.set(x,2.55,-1.95);g.add(e);const ear=new T.Mesh(new T.ConeGeometry(.28,.5,10),dk);ear.position.set(x*1.5,2.95,-1.2);ear.rotation.z=x>0?-.5:.5;g.add(ear)});
 [[-.7,-.8],[.7,-.8],[-.7,.8],[.7,.8]].forEach(([x,z])=>{const l=new T.Mesh(new T.CylinderGeometry(.28,.24,.9,12),dk);l.position.set(x,.45,z);g.add(l)});
 const gold=new T.MeshStandardMaterial({color:'#ffd34a',metalness:.8,roughness:.25,emissive:'#5a3c00'});const cr=new T.Mesh(new T.CylinderGeometry(.5,.55,.3,16,1,true),gold);cr.position.set(0,3.15,-1.3);g.add(cr);
 for(let k=0;k<6;k++){const a=k/6*Math.PI*2,t=new T.Mesh(new T.ConeGeometry(.1,.3,6),gold);t.position.set(Math.cos(a)*.5,3.42,-1.3+Math.sin(a)*.5);g.add(t)}
 const c=document.createElement('canvas');c.width=256;c.height=72;const tx=new T.CanvasTexture(c);const sp=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:false,transparent:true}));sp.scale.set(3,.85,1);sp.position.y=4.3;sp.renderOrder=5;g.add(sp);
 g.userData.tag={c,t:tx,hp:-1};g.userData.gun={rotation:{x:0},userData:{fl:{material:{opacity:0}}}};g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function makeMini(){const T=THREE,g=new T.Group(),pk=new T.MeshStandardMaterial({color:'#f6b3c4',roughness:.5}),dk=new T.MeshStandardMaterial({color:'#de7f98'});const b=new T.Mesh(new T.SphereGeometry(.42,14,10),pk);b.scale.set(1,.85,1.25);b.position.y=.5;g.add(b);const h=new T.Mesh(new T.SphereGeometry(.28,12,10),pk);h.position.set(0,.72,-.42);g.add(h);const sn=new T.Mesh(new T.CylinderGeometry(.12,.13,.1,10),dk);sn.rotation.x=Math.PI/2;sn.position.set(0,.68,-.7);g.add(sn);[-.1,.1].forEach(x=>{const e=new T.Mesh(new T.SphereGeometry(.035,6,5),new T.MeshBasicMaterial({color:'#200'}));e.position.set(x,.8,-.66);g.add(e);const ear=new T.Mesh(new T.ConeGeometry(.08,.16,8),dk);ear.position.set(x*1.6,.98,-.38);g.add(ear)});[[-.2,-.25],[.2,-.25],[-.2,.25],[.2,.25]].forEach(([x,z])=>{const l=new T.Mesh(new T.CylinderGeometry(.07,.07,.25,6),dk);l.position.set(x,.13,z);g.add(l)});g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function bossTag(g,y){const T=THREE,c=document.createElement('canvas');c.width=256;c.height=72;const tx=new T.CanvasTexture(c);const sp=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:false,transparent:true}));sp.scale.set(3.4,.95,1);sp.position.y=y;sp.renderOrder=5;g.add(sp);
 g.userData.tag={c,t:tx,hp:-1};g.userData.gun={rotation:{x:0},userData:{fl:{material:{opacity:0}}}};g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function makeDragon(p){const T=THREE,g=new T.Group(),sk=new T.MeshStandardMaterial({color:'#3f9a4a',roughness:.5}),bel=new T.MeshStandardMaterial({color:'#d8c27a',roughness:.6}),hn=new T.MeshStandardMaterial({color:'#f2ead6'});
 const body=new T.Mesh(new T.SphereGeometry(1.2,22,16),sk);body.scale.set(1,.95,1.7);body.position.y=1.9;g.add(body);const belly=new T.Mesh(new T.SphereGeometry(1.05,18,14),bel);belly.scale.set(.85,.8,1.5);belly.position.set(0,1.7,0);g.add(belly);
 const neck=new T.Mesh(new T.CylinderGeometry(.45,.65,1.6,14),sk);neck.position.set(0,3,-1.5);neck.rotation.x=.6;g.add(neck);const head=new T.Mesh(new T.BoxGeometry(.9,.75,1.4),sk);head.position.set(0,3.75,-2.2);g.add(head);
 [-.28,.28].forEach(x=>{const h=new T.Mesh(new T.ConeGeometry(.12,.6,8),hn);h.position.set(x,4.3,-1.9);h.rotation.x=-.5;g.add(h);const e=new T.Mesh(new T.SphereGeometry(.09,8,6),new T.MeshBasicMaterial({color:'#ffde3a'}));e.position.set(x,3.95,-2.85);g.add(e)});
 [-1,1].forEach(sd=>{const w=new T.Mesh(new T.BufferGeometry().setFromPoints([new T.Vector3(0,0,0),new T.Vector3(sd*3.2,1.2,.6),new T.Vector3(sd*2.6,-.2,1.6)]),new T.MeshStandardMaterial({color:'#2d6e35',side:T.DoubleSide}));w.geometry.computeVertexNormals();w.position.set(sd*.8,2.6,-.2);g.add(w);g.userData['w'+sd]=w});
 const tail=new T.Mesh(new T.ConeGeometry(.45,2.6,10),sk);tail.rotation.x=-Math.PI/2+.25;tail.position.set(0,1.4,2.6);g.add(tail);
 [[-.8,-.9],[.8,-.9],[-.8,.9],[.8,.9]].forEach(([x,z])=>{const l=new T.Mesh(new T.CylinderGeometry(.3,.25,1.1,10),sk);l.position.set(x,.55,z);g.add(l)});return bossTag(g,5)}
function makeDevil(p){const T=THREE,g=new T.Group(),rd=new T.MeshStandardMaterial({color:'#c0262c',roughness:.45}),dk=new T.MeshStandardMaterial({color:'#2a0a0c',roughness:.5}),gd=new T.MeshStandardMaterial({color:'#ffcf4a',metalness:.8,roughness:.3});
 const pts=[[0,0],[.9,0],[.9,.2],[.6,.4],[.55,1.6],[.75,2.2],[.5,2.5],[0,2.5]].map(([x,y])=>new T.Vector2(x,y));const body=new T.Mesh(new T.LatheGeometry(pts,22),dk);g.add(body);
 const head=new T.Mesh(new T.SphereGeometry(.6,20,16),rd);head.position.y=3;g.add(head);[-.3,.3].forEach(x=>{const h=new T.Mesh(new T.ConeGeometry(.14,.7,10),dk);h.position.set(x,3.6,-.05);h.rotation.z=x>0?-.35:.35;g.add(h);const e=new T.Mesh(new T.SphereGeometry(.08,8,6),new T.MeshBasicMaterial({color:'#fff36a'}));e.position.set(x*.6,3.05,-.55);g.add(e)});
 const st=new T.Mesh(new T.CylinderGeometry(.06,.06,3.4,8),gd);st.position.set(.95,1.9,-.3);g.add(st);[-.18,0,.18].forEach(x=>{const t=new T.Mesh(new T.ConeGeometry(.07,.45,6),gd);t.position.set(.95+x,3.75,-.3);g.add(t)});
 [-1,1].forEach(sd=>{const w=new T.Mesh(new T.BufferGeometry().setFromPoints([new T.Vector3(0,0,0),new T.Vector3(sd*1.9,1.2,.5),new T.Vector3(sd*1.5,-.6,.7)]),new T.MeshStandardMaterial({color:'#5a0d12',side:T.DoubleSide}));w.geometry.computeVertexNormals();w.position.set(sd*.4,2.3,.4);g.add(w)});
 g.scale.setScalar(1.15);return bossTag(g,4.4)}
function drawTag(p){const u=p.g.userData.tag;if(u.hp===p.hp)return;u.hp=p.hp;const g=u.c.getContext('2d');g.clearRect(0,0,256,72);
 g.font='bold 30px sans-serif';g.textAlign='center';g.fillStyle='#000a';g.fillText(p.name,129,32);g.fillStyle='#fff';g.fillText(p.name,128,30);
 g.fillStyle='#000a';g.fillRect(28,44,200,16);g.fillStyle=p.hp>50?'#4be37a':p.hp>25?'#f3c34a':'#f05a4a';g.fillRect(30,46,196*Math.max(0,p.hp)/(p.mhp||MAXHP),12);u.t.needsUpdate=true}
function tracer(a,b,col){const T=THREE,geo=new T.BufferGeometry().setFromPoints([new T.Vector3(a.x,a.y,a.z),new T.Vector3(b.x,b.y,b.z)]);
 const l=new T.Line(geo,new T.LineBasicMaterial({color:col||'#ffe08a',transparent:true,opacity:1}));S.scene.add(l);S.fx.push({o:l,t:.14,T:.14});
 const sp=new T.Mesh(new T.SphereGeometry(.09,6,5),new T.MeshBasicMaterial({color:'#ffd27a',transparent:true}));sp.position.set(b.x,b.y,b.z);S.scene.add(sp);S.fx.push({o:sp,t:.22,T:.22,grow:1})}

/* ---------- 입력 ---------- */
function bindInput(){const r=S.root,I=S.input,cv=S.el.cv,offs=[];const on=(el,ev,f,o)=>{el.addEventListener(ev,f,o);offs.push(()=>el.removeEventListener(ev,f,o))};
 const sens=.0026,tsens=.0058;
 // PC
 const keys={};on(window,'keydown',e=>{if(!S)return;keys[e.code]=1;if(e.code==='KeyR')I.reload=true;if(e.code==='Space'){I.jump=true;e.preventDefault()}if(e.code==='KeyV')toggleView();if(e.code==='KeyQ')I.sp=true;upd()});
 on(window,'keyup',e=>{keys[e.code]=0;upd()});
 const upd=()=>{I.mx=(keys.KeyD?1:0)-(keys.KeyA?1:0);I.mz=(keys.KeyS?1:0)-(keys.KeyW?1:0);I.sprint=!!(keys.ShiftLeft||keys.ShiftRight)||S.sprintT};
 on(cv,'mousedown',e=>{if(document.pointerLockElement!==cv){cv.requestPointerLock&&cv.requestPointerLock();return}I.fire=true});
 on(window,'mouseup',()=>{I.fire=false});
 on(window,'mousemove',e=>{if(document.pointerLockElement!==cv)return;S.look.yaw-=e.movementX*sens;S.look.pitch=clamp(S.look.pitch-e.movementY*sens,-1.35,1.35)});
 // 모바일: 조이스틱 + 화면 드래그 조준
 const J=r.querySelector('#gJ'),JB=r.querySelector('#gJB'),knob=JB.firstElementChild;let jid=null,jx=0,jy=0;const looks={};
 on(J,'touchstart',e=>{const t=e.changedTouches[0];jid=t.identifier;jx=t.clientX;jy=t.clientY;JB.style.display='block';JB.style.left=jx+'px';JB.style.top=jy+'px';e.preventDefault()},{passive:false});
 on(r,'touchmove',e=>{for(const t of e.changedTouches){if(t.identifier===jid){let dx=t.clientX-jx,dy=t.clientY-jy;const d=Math.hypot(dx,dy),m=50;if(d>m){dx*=m/d;dy*=m/d}knob.style.transform=`translate(${dx}px,${dy}px)`;I.mx=dx/m;I.mz=dy/m;if(d>48&&dy<-30&&!S.sprintT)I.sprint=true;else I.sprint=!!S.sprintT}
  else if(looks[t.identifier]){const L=looks[t.identifier];S.look.yaw-=(t.clientX-L.x)*tsens;S.look.pitch=clamp(S.look.pitch-(t.clientY-L.y)*tsens,-1.35,1.35);L.x=t.clientX;L.y=t.clientY}}e.preventDefault()},{passive:false});
 const tend=e=>{for(const t of e.changedTouches){if(t.identifier===jid){jid=null;JB.style.display='none';knob.style.transform='';I.mx=I.mz=0;I.sprint=!!S.sprintT}if(looks[t.identifier]){if(looks[t.identifier].fire)I.fire=false;delete looks[t.identifier]}}};
 on(r,'touchend',tend);on(r,'touchcancel',tend);
 on(cv,'touchstart',e=>{for(const t of e.changedTouches)looks[t.identifier]={x:t.clientX,y:t.clientY};if(S.spec!=null&&(!S.me||!S.me.alive))S.spec++;e.preventDefault()},{passive:false});
 const btn=(id,f)=>on(r.querySelector('#'+id),'touchstart',e=>{const t=e.changedTouches[0];f(t);e.preventDefault();e.stopPropagation()},{passive:false});
 btn('bF',t=>{I.fire=true;looks[t.identifier]={x:t.clientX,y:t.clientY,fire:true}});
 btn('bJ',()=>{I.jump=true});btn('bR',()=>{I.reload=true});btn('bV',()=>toggleView());btn('bQ',()=>{I.sp=true});
 btn('bS',()=>{S.sprintT=!S.sprintT;I.sprint=S.sprintT;r.querySelector('#bS').classList.toggle('on',S.sprintT)});
 on(window,'blur',()=>{for(const k in keys)keys[k]=0;I.fire=false;upd()});
 const rsz=S.rs;S.unbind=()=>{offs.forEach(f=>f());removeEventListener('resize',rsz);if(document.pointerLockElement)document.exitPointerLock()}}
function toggleView(){S.view=S.view==='fps'?'tps':'fps'}

/* ---------- 시뮬레이션 ---------- */
function movePlayer(p,I,dt){const sp=(p.boss?(p.kind==='dragon'?5.8:p.kind==='devil'?6.2:p.pw?p.pw.spd:7.4):SPD)*(I.sprint&&p.stam>5?(p.boss?(p.kind&&p.kind!=='pig'?1.3:1.75):1.6):1);
 if(I.sprint&&p.stam>0&&(I.mx||I.mz))p.stam=Math.max(0,p.stam-28*dt);else p.stam=Math.min(100,p.stam+16*dt);
 const s=Math.sin(p.yaw),c=Math.cos(p.yaw),mx=clamp(I.mx,-1,1),mz=clamp(I.mz,-1,1),L=Math.hypot(mx,mz)||1,k=Math.min(1,Math.hypot(mx,mz));
 const vx=((mx*c+mz*s)/L)*sp*k,vz=((-mx*s+mz*c)/L)*sp*k;p.x+=vx*dt;p.z+=vz*dt;
 if(p.kind==='dragon'){p.fly=p.fly||{h:7,t:0,sw:0};const F=p.fly;F.t+=dt;const ty=F.sw>0?0:7+Math.sin(F.t*1.3)*1.2;p.y+=(ty-p.y)*Math.min(1,dt*(F.sw>0?3.2:1.6));if(p.y<0)p.y=0;p.vy=0;I.jump=false;p.x=clamp(p.x,-ARENA+1.4,ARENA-1.4);p.z=clamp(p.z,-ARENA+1.4,ARENA-1.4);if(p.y<4)collide(p,S.map);return Math.hypot(vx,vz)}
 const g=groundAt(p.x,p.z,p.y,S.map);if(I.jump&&p.y<=g+.01){p.vy=JUMP}I.jump=false;
 p.vy-=GRAV*dt;p.y+=p.vy*dt;if(p.y<=g){p.y=g;p.vy=0}collide(p,S.map);return Math.hypot(vx,vz)}
function weapon(p,I,dt,local){p.cd=Math.max(0,p.cd-dt);p.scd=Math.max(0,(p.scd||0)-dt);if(p.boss){const f=I.fire&&p.cd<=0&&p.scd<=0;I.reload=false;if(f){p.cd=RAID()?1.5:p.pw?p.pw.cd:SLAM_CD;return{yaw:p.yaw,pitch:p.pitch}}return null}
 if(p.rel>0){p.rel-=dt;if(p.rel<=0){p.rel=0;p.ammo=MAG}return null}
 if((I.reload&&p.ammo<MAG)||p.ammo<=0){I.reload=false;p.rel=RELOAD;return null}I.reload=false;
 if(I.fire&&p.cd<=0&&p.ammo>0){p.cd=FIRE_DT;p.ammo--;return{yaw:p.yaw,pitch:p.pitch}}return null}
// 조준 보정: 시야 원뿔 안의 적을 잡음
function assist(p,yaw,pitch){const d=dirOf(yaw,pitch),o={x:p.x,y:p.y+EYE,z:p.z};let best=null,ba=AIM_CONE;
 if(S.minis&&!p.boss)for(const m of S.minis){if(m.hp<=0)continue;const tx=m.x-o.x,ty=.5-o.y,tz=m.z-o.z,L=Math.hypot(tx,ty,tz);if(L>40)continue;const a=Math.acos(clamp((tx*d.x+ty*d.y+tz*d.z)/L,-1,1));if(a<ba*1.3&&los(p,{x:m.x,y:-.7,z:m.z},S.map)){ba=a;best={x:m.x,y:-.65,z:m.z,boss:false,mini:1}}}
 for(const q of S.ps){if(!enemy(p,q)||!q.alive)continue;const tx=q.x-o.x,ty=q.y+(q.boss?1.8:1.15)-o.y,tz=q.z-o.z,L=Math.hypot(tx,ty,tz);if(L>RANGE)continue;
  const a=Math.acos(clamp((tx*d.x+ty*d.y+tz*d.z)/L,-1,1));const cone=ba*(L<8?1.6:1);if(a<cone&&los(p,q,S.map)){ba=a;best=q}}return best}
function bossShot(p,t){const o={x:p.x,y:p.y+(p.kind==='dragon'?3.4:2.6),z:p.z},tx=t.x+(Math.random()-.5)*1.4-o.x,ty=t.y+1.1-o.y,tz=t.z+(Math.random()-.5)*1.4-o.z,L=Math.hypot(tx,ty,tz),d={x:tx/L,y:ty/L,z:tz/L};
 const bl=rayBlock(o,d,L+2,S.map)*(L+2);let hit=null;if(bl>=L-.3){const fx=o.x+d.x*L-t.x,fz=o.z+d.z*L-t.z;if(Math.hypot(fx,fz)<.9)hit=t}const end=hit?{x:t.x,y:t.y+1.1,z:t.z}:{x:o.x+d.x*Math.min(bl,L),y:o.y+d.y*Math.min(bl,L),z:o.z+d.z*Math.min(bl,L)};
 const dm=p.kind==='devil'?11:15;const ev={k:'fire',s:p.s,a:[+o.x.toFixed(2),+o.y.toFixed(2),+o.z.toFixed(2)],b:[+end.x.toFixed(2),+end.y.toFixed(2),+end.z.toFixed(2)]};if(hit){hit.hp=Math.max(0,hit.hp-dm);ev.h=hit.s;if(hit.hp<=0)kill(hit,p,false)}pushEv(ev)}
function summon(p){if(!p.boss||p.kind!=='pig'||(p.mcd||0)>0||!p.alive)return;p.mcd=MINI_CD;S.minis=S.minis||[];S.mid=(S.mid||0)+1;const alive=S.minis.filter(m=>m.hp>0);if(alive.length>6)return;
 for(let i=0;i<3;i++){const a=p.yaw+(i-1)*.7;S.minis.push({id:S.mid*10+i,x:clamp(p.x-Math.sin(a)*2.4,-ARENA+1,ARENA-1),y:0,z:clamp(p.z-Math.cos(a)*2.4,-ARENA+1,ARENA-1),yaw:p.yaw,hp:MINI_HP,cd:.6,life:18,own:p.s})}
 pushEv({k:'summon',s:p.s})}
function miniStep(dt){if(!S.minis)return;S.minis.forEach(m=>{if(m.hp<=0)return;m.life-=dt;if(m.life<=0){m.hp=0;return}let t=null,td=1e9;S.ps.forEach(q=>{if(q.boss||!q.alive)return;const d=Math.hypot(q.x-m.x,q.z-m.z);if(d<td){td=d;t=q}});if(!t)return;
  const dx=t.x-m.x,dz=t.z-m.z;m.yaw=Math.atan2(-dx,-dz);if(td>1){const v=7.2*dt;m.x+=dx/td*v;m.z+=dz/td*v;const pp={x:m.x,y:0,z:m.z,vy:0,r:.35};collide(pp,S.map);m.x=pp.x;m.z=pp.z}
  m.cd-=dt;if(td<1.2&&m.cd<=0&&t.y<1.5){m.cd=1;t.hp=Math.max(0,t.hp-MINI_DMG);pushEv({k:'bite',h:t.s,x:+m.x.toFixed(1),z:+m.z.toFixed(1)});if(t.hp<=0)kill(t,S.ps.find(q=>q.s===m.own),false)}});S.minis=S.minis.filter(m=>m.hp>0)}
function slam(p){if(p.scd>0)return;const PW=p.pw;p.scd=RAID()?1.5:PW?PW.cd:SLAM_CD;const SR=PW?PW.rad:SLAM_R;const ev={k:'slam',s:p.s,x:+p.x.toFixed(2),z:+p.z.toFixed(2),r:+SR.toFixed(1)};const hits=[];S.ps.forEach(q=>{if(!enemy(p,q)||!q.alive)return;if(Math.hypot(q.x-p.x,q.z-p.z)<=SR&&q.y<p.y+3){q.hp=Math.max(0,q.hp-(RAID()?28:PW?PW.dmg:SLAM_DMG));hits.push(q.s);if(q.hp<=0)kill(q,p,false)}});ev.h=hits;pushEv(ev)}
function shoot(p,f){if(p.boss)return slam(p);const o={x:p.x,y:p.y+EYE,z:p.z};let d=dirOf(f.yaw,f.pitch);
 if(p.ctrl!=='bot'){const t=assist(p,f.yaw,f.pitch);if(t){const tx=t.x-o.x,ty=t.y+(t.boss?1.8:1.15)-o.y,tz=t.z-o.z,L=Math.hypot(tx,ty,tz);d={x:tx/L,y:ty/L,z:tz/L}}}
 const bl=rayBlock(o,d,RANGE,S.map)*RANGE;let hit=null,ht=bl;
 for(const q of S.ps){if(!enemy(p,q)||!q.alive)continue;const fx=o.x-q.x,fz=o.z-q.z,A=d.x*d.x+d.z*d.z;if(A<1e-8)continue;const qr=q.boss?1.3:.45;const B=2*(fx*d.x+fz*d.z),C=fx*fx+fz*fz-qr*qr,D=B*B-4*A*C;if(D<0)continue;
  const t=(-B-Math.sqrt(D))/(2*A);if(t<0||t>ht)continue;const y=o.y+d.y*t;if(y<q.y||y>q.y+(q.hgt||1.95))continue;ht=t;hit=q}
 let mh=null;if(S.minis&&!p.boss)S.minis.forEach(m=>{if(m.hp<=0)return;const fx=o.x-m.x,fz=o.z-m.z,A=d.x*d.x+d.z*d.z;if(A<1e-8)return;const B=2*(fx*d.x+fz*d.z),C=fx*fx+fz*fz-.5*.5,D=B*B-4*A*C;if(D<0)return;const t=(-B-Math.sqrt(D))/(2*A);if(t<0||t>ht)return;const y=o.y+d.y*t;if(y<0||y>1.1)return;ht=t;mh=m;hit=null});
 const end={x:o.x+d.x*ht,y:o.y+d.y*ht,z:o.z+d.z*ht};
 const ev={k:'shot',s:p.s,a:[+o.x.toFixed(2),+o.y.toFixed(2),+o.z.toFixed(2)],b:[+end.x.toFixed(2),+end.y.toFixed(2),+end.z.toFixed(2)]};
 if(hit){const head=!hit.boss&&end.y>hit.y+1.2;const dm=head?DMG*1.5:DMG;hit.hp=Math.max(0,hit.hp-dm);p.dmg=(p.dmg||0)+dm;ev.h=hit.s;ev.hd=head?1:0;if(hit.hp<=0)kill(hit,p,head)}
 if(mh){mh.hp-=DMG*1.2;ev.mh=1;if(mh.hp<=0)pushEv({k:'minid',id:mh.id})}
 pushEv(ev)}
function kill(q,by,head){if(!q.alive)return;q.alive=false;q.hp=0;q.deadAt=S.t;if(by)by.kills++;pushEv({k:'kill',s:q.s,by:by?by.s:-1,hd:head?1:0})}
function pushEv(e){S.out.push(e);onEvent(e,false)}
function onEvent(e,remote){
 if(e.k==='shot'){const p=S.ps.find(q=>q.s===e.s);if(remote&&p===S.me&&!S.opt.isHost){}else tracer({x:e.a[0],y:e.a[1]-.12,z:e.a[2]},{x:e.b[0],y:e.b[1],z:e.b[2]},p===S.me?'#fff2b0':'#ffb15a');
  if(p&&p.g){p.g.userData.flashT=.07}
  if(e.h!=null&&p===S.me){S.el.hit.style.opacity=1;S.el.hit.style.borderColor=e.hd?'#ff4a4a':'#ffd36a';setTimeout(()=>S&&(S.el.hit.style.opacity=0),140)}
  if(e.h!=null&&S.me&&e.h===S.me.s){S.el.dmg.style.opacity=.75;setTimeout(()=>S&&(S.el.dmg.style.opacity=0),220)}}
 if(e.k==='kill'){const q=S.ps.find(x=>x.s===e.s),by=S.ps.find(x=>x.s===e.by);if(q){q.alive=false;if(!q.deadAt)q.deadAt=S.t}
  feed(by?`${by.name} 🔫${e.hd?'💥':''} ${q?q.name:''}`:`☠️ ${q?q.name:''} 자기장 아웃`);
  if(q===S.me){S.el.msg.innerHTML=`💀 쓰러졌습니다<br><small>${by?by.name+'에게 당함':'자기장'} · 화면을 눌러 관전 대상 바꾸기</small>`}
  else if(by===S.me)msg(`🎯 ${q?q.name:''} 처치!`,1200)}
 if(e.k==='summon'){feed('🐖🐖🐖 미니돼지 소환!');if(S.me&&!S.me.boss)msg('🐖 미니돼지가 몰려온다! 쏴서 잡으세요',1400)}
 if(e.k==='swoop'){feed('🐉 드래곤 급강하!');if(S.me&&!S.me.boss)msg('🐉 급강하! 피하세요',900)}
 if(e.k==='bite'){if(S.me&&e.h===S.me.s){S.el.dmg.style.opacity=.6;setTimeout(()=>S&&(S.el.dmg.style.opacity=0),180)}}
 if(e.k==='minid'){if(S.minis){const m=S.minis.find(x=>x.id===e.id);if(m)m.hp=0}}
 if(e.k==='fire'){const T=THREE,pb=S.ps.find(q=>q.s===e.s);tracer({x:e.a[0],y:e.a[1],z:e.a[2]},{x:e.b[0],y:e.b[1],z:e.b[2]},pb&&pb.kind==='devil'?'#b05aff':'#ff5a1a');const ball=new T.Mesh(new T.SphereGeometry(.45,12,10),new T.MeshBasicMaterial({color:pb&&pb.kind==='devil'?'#c08aff':'#ffae3a',transparent:true}));ball.position.set(e.b[0],e.b[1],e.b[2]);S.scene.add(ball);S.fx.push({o:ball,t:.35,T:.35,grow:1});
  if(S.me&&e.h===S.me.s){S.el.dmg.style.opacity=.8;setTimeout(()=>S&&(S.el.dmg.style.opacity=0),240)}}
 if(e.k==='tele'){feed('😈 수석 악마 순간이동!')}
 if(e.k==='slam'){const T=THREE,m=new T.Mesh(new T.RingGeometry(.6,1,40),new T.MeshBasicMaterial({color:'#ff9a5a',transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(e.x,.08,e.z);S.scene.add(m);S.fx.push({o:m,t:.45,T:.45,ring:e.r||SLAM_R});
  const pb=S.ps.find(q=>q.s===e.s);if(pb&&pb.g)pb.g.userData.stomp=.3;if(S.me&&Math.hypot(S.me.x-e.x,S.me.z-e.z)<SLAM_R*2)S.shake=.35;
  if(S.me&&(e.h||[]).includes(S.me.s)){S.el.dmg.style.opacity=.85;setTimeout(()=>S&&(S.el.dmg.style.opacity=0),260)}
  if(pb===S.me&&(e.h||[]).length)msg(`💥 카우보이 ${(e.h||[]).length}명 짓밟음!`,900)}
 if(e.k==='end'){S.order=e.o;S.bw=e.bw;showEnd(e.o)}}
function feed(t){const d=document.createElement('div');d.textContent=t;S.el.F.prepend(d);setTimeout(()=>d.remove(),5000)}
function msg(t,ms){S.el.msg.innerHTML=t;clearTimeout(S.msgT);S.msgT=setTimeout(()=>{if(S&&(!S.me||S.me.alive))S.el.msg.innerHTML=''},ms)}

function botThink(p,dt){const b=p.bot,r=Math.random;b.t-=dt;const zr=zoneR(S.t);const I={mx:0,mz:0,jump:false,fire:false,sprint:false,reload:false};
 let tgt=null,td=1e9;for(const q of S.ps){if(!enemy(p,q)||!q.alive)continue;const d=Math.hypot(q.x-p.x,q.z-p.z),v=los(p,q,S.map);const sc=d-(v?20:0);if(sc<td){td=sc;tgt=q}}
 const dc=Math.hypot(p.x,p.z);let wantYaw=p.yaw,move=null;
 if(dc>zr-3){move=Math.atan2(p.x,p.z)}
 if(tgt){const dx=tgt.x-p.x,dz=tgt.z-p.z,d=Math.hypot(dx,dz),see=los(p,tgt,S.map);const face=Math.atan2(-dx,-dz);
  if(!p.boss&&S.minis&&S.minis.length){let mm=null,md=9;S.minis.forEach(m=>{if(m.hp<=0)return;const dd=Math.hypot(m.x-p.x,m.z-p.z);if(dd<md){md=dd;mm=m}});if(mm){const mf=Math.atan2(-(mm.x-p.x),-(mm.z-p.z));p.yaw+=clamp(angDiff(mf,p.yaw),-6*dt,6*dt);if(Math.abs(angDiff(p.yaw,mf))<.15&&p.cd<=0&&p.ammo>0&&r()<.6){I.fire=true;p.aimYaw=mf+(r()-.5)*.08;p.aimPitch=Math.atan2(.5-(p.y+EYE),md)}I.mz=.6;return{I,after:()=>{}}}}
  if(p.boss){wantYaw=face;move=face;I.sprint=d>8&&p.stam>30;
   if(p.kind==='dragon'){const F=p.fly||(p.fly={h:7,t:0,sw:0,nx:6});F.nx=(F.nx==null?6:F.nx)-dt;if(F.sw>0){F.sw-=dt;if(p.y<1.2&&p.scd<=0){I.fire=true;F.sw=Math.min(F.sw,.6)}}else if(F.nx<=0&&d<14){F.sw=3.2;F.nx=7+r()*4;pushEv({k:'swoop',s:p.s})}if(p.y>2)I.fire=false}if(p.kind!=='dragon'&&d<(p.pw?p.pw.rad:SLAM_R)-.6&&p.scd<=0)I.fire=true;
   if(RAID()){p.rcd-=dt;if(p.rcd<=0&&d>SLAM_R&&see){p.rcd=p.kind==='devil'?2.1:2.8;bossShot(p,tgt)}p.tcd=(p.tcd||6)-dt;if(p.kind==='devil'&&d>20&&p.tcd<=0){p.tcd=9;const a=Math.atan2(tgt.x,tgt.z);p.x=clamp(tgt.x-Math.sin(face)*6,-ARENA+2,ARENA-2);p.z=clamp(tgt.z-Math.cos(face)*6,-ARENA+2,ARENA-2);pushEv({k:'tele',s:p.s,x:+p.x.toFixed(2),z:+p.z.toFixed(2)})}}}
  else if(see){b.react=(b.tgt===tgt.s)?b.react+dt:0;b.tgt=tgt.s;wantYaw=face;
   if(b.t<=0){b.str=r()<.5?-1:1;b.t=1+r()*2;if(r()<.15)I.jump=true}
   if(move==null){const back=d<9?1:d>18?-1:0;I.mz=back;I.mx=b.str}
   const ady=Math.abs(angDiff(p.yaw,face));if(b.react>(tgt.boss?.3:.75)&&ady<(tgt.boss?.2:.09)&&p.cd<=0&&p.ammo>0&&d<50&&r()<(tgt.boss?.9:.35)){I.fire=true;const err=(r()-.5)*(.09+d*.006);p.aimYaw=face+err;p.aimPitch=Math.atan2(tgt.y+1.1-(p.y+EYE),d)+(r()-.5)*.05}
  }else{b.react=0;if(move==null)move=face+(b.stuck>0?b.side*1.3:0);if(p.ammo<MAG)I.reload=true;wantYaw=move;I.sprint=d>20&&p.stam>40}}
 if(move!=null){const rel=angDiff(move,p.yaw);I.mx=-Math.sin(rel);I.mz=-Math.cos(rel);wantYaw=tgt&&los(p,tgt,S.map)?wantYaw:move}
 const dy=angDiff(wantYaw,p.yaw);p.yaw+=clamp(dy,-5*dt,5*dt);
 const px=p.x,pz=p.z;return{I,after:()=>{const m=Math.hypot(p.x-px,p.z-pz);if((I.mx||I.mz)&&m<SPD*dt*.25){b.stuck=.8;b.side=b.side||(r()<.5?-1:1)}else{b.stuck=Math.max(0,b.stuck-dt);if(b.stuck<=0)b.side=0}}}}

function step(dt){S.t+=dt;const host=S.opt.isHost,me=S.me;
 if(me){me.yaw=S.look.yaw;me.pitch=S.look.pitch}
 if(me&&me.alive){movePlayer(me,S.input,dt);const f=weapon(me,S.input,dt,true);if(f){if(host)shoot(me,f);else if(me.boss)S.fires.push([+f.yaw.toFixed(4),+f.pitch.toFixed(4)]);else{S.fires.push([+f.yaw.toFixed(4),+f.pitch.toFixed(4)]);const o={x:me.x,y:me.y+EYE,z:me.z},d=dirOf(f.yaw,f.pitch),t=rayBlock(o,d,RANGE,S.map)*RANGE;tracer({x:o.x,y:o.y-.12,z:o.z},{x:o.x+d.x*t,y:o.y+d.y*t,z:o.z+d.z*t},'#fff2b0')}S.vm.userData.kick=1;S.vm.userData.fl.material.opacity=1;S.flash.intensity=2.4}}
 if(host){
  S.ps.forEach(p=>{if(!p.alive||p===me)return;
   if(p.ctrl==='net'&&S.t-p.last>6&&S.t>6)p.ctrl='bot';
   if(p.ctrl==='bot'){const B=botThink(p,dt);movePlayer(p,B.I,dt);B.after();const f=weapon(p,B.I,dt);if(f)shoot(p,{yaw:p.aimYaw!=null?p.aimYaw:p.yaw,pitch:p.aimPitch||0});}
   else{p.cd=Math.max(0,p.cd-dt);p.scd=Math.max(0,(p.scd||0)-dt)}});
  S.fires.forEach(f=>{const p=S.ps.find(q=>q.s===f.s);if(p&&p.alive)shoot(p,f)});S.fires=[];
  S.ps.forEach(p=>{if(p.boss){p.mcd=Math.max(0,(p.mcd||0)-dt);if(p.alive&&p.kind==='pig'&&p.mcd<=0&&(p===me?S.input.sp:p.ctrl==='bot'?S.t>6&&Math.random()<.01:p.spq)){summon(p)}p.spq=0}});if(me)S.input.sp=false;miniStep(dt);
  const zr=zoneR(S.t);S.zone=zr;S.ps.forEach(p=>{if(p.alive&&Math.hypot(p.x,p.z)>zr){p.hp-=11*dt;if(p.hp<=0)kill(p,null)}});
  const al=S.ps.filter(p=>p.alive);
  if(BOSS()&&!S.ended){const bo=S.ps.find(p=>p.boss),cw=S.ps.filter(p=>!p.boss&&p.alive);if(!bo||!bo.alive||!cw.length||S.t>(RAID()?120:BOSS_T)){S.ended=true;const bw=bo&&bo.alive;const others=S.ps.filter(p=>!p.boss).sort((a,b)=>(b.dmg||0)-(a.dmg||0)).map(p=>p.s);const order=bw?[bo.s].concat(others):others.concat(bo?[bo.s]:[]);pushEv({k:'end',o:order,bw:bw?1:0});setTimeout(()=>{S&&S.opt.onEnd(order)},2400)}}
  if(!BOSS()&&!S.ended&&(al.length<=1||S.t>CAP)){S.ended=true;const dead=S.ps.filter(p=>!p.alive).sort((a,b)=>b.deadAt-a.deadAt);const live=al.sort((a,b)=>b.hp-a.hp);const order=live.concat(dead).map(p=>p.s);
   pushEv({k:'end',o:order});setTimeout(()=>{S&&S.opt.onEnd(order)},2400)}
  S.sendT-=dt;if(S.opt.send&&(S.sendT<=0||S.out.some(e=>e.k!=='shot'))){S.sendT=1/15;
   send({t:'gs',T:+S.t.toFixed(2),z:+(S.zone||46).toFixed(2),p:S.ps.map(p=>[p.s,+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2),+p.yaw.toFixed(3),+p.pitch.toFixed(3),Math.ceil(p.hp),p.alive?1:0,p.ammo,p.rel>0?1:0]),m:(S.minis||[]).filter(m=>m.hp>0).map(m=>[m.id,+m.x.toFixed(1),+m.z.toFixed(1),+m.yaw.toFixed(2)]),e:S.out});S.out=[]}
  else if(!S.opt.send)S.out=[]}
 else{if(me&&me.boss){me.mcd=Math.max(0,(me.mcd||0)-dt);if(S.input.sp){if(me.mcd>0)S.input.sp=false;else me.mcd=MINI_CD}}S.inT-=dt;if(S.inT<=0||S.fires.length||S.input.sp){S.inT=1/20;if(me&&me.alive)send({t:'gi',x:+me.x.toFixed(2),y:+me.y.toFixed(2),z:+me.z.toFixed(2),yaw:+me.yaw.toFixed(3),pitch:+me.pitch.toFixed(3),a:me.ammo,r:me.rel>0?1:0,f:S.fires,sp:S.input.sp?1:0});S.input.sp=false;S.fires=[]}
  S.ps.forEach(p=>{if(p===me)return;const k=Math.min(1,dt*14);p.x+=(p.tx-p.x)*k;p.y+=(p.ty-p.y)*k;p.z+=(p.tz-p.z)*k})}}

/* ---------- 그리기 ---------- */
function draw(dt){const T=THREE,cam=S.cam,me=S.me;
 S.ps.forEach(p=>{const g=p.g;g.position.set(p.x,p.y,p.z);g.rotation.y=p.yaw;
  if(!p.alive){g.rotation.x=Math.max(-Math.PI/2,(g.rotation.x||0)-dt*4)}else g.rotation.x=0;
  const gu=g.userData.gun;gu.rotation.x=-p.pitch*.8;if(g.userData.flashT>0){g.userData.flashT-=dt;gu.userData.fl.material.opacity=1}else gu.userData.fl.material.opacity=0;
  if(p.kind==='dragon'){const f=Math.sin(S.t*(p.y>2?7:3))*.55;if(g.userData['w1'])g.userData['w1'].rotation.z=f;if(g.userData['w-1'])g.userData['w-1'].rotation.z=-f}
  drawTag(p);g.visible=!(p===me&&S.view==='fps'&&me.alive);
  p.dot.style.left=(48+p.x*1.45)+'px';p.dot.style.top=(48+p.z*1.45)+'px';p.dot.style.opacity=p.alive?1:.25});
 let focus=me&&me.alive?me:null;
 if(!focus){const al=S.ps.filter(p=>p.alive);if(al.length)focus=al[((S.spec%al.length)+al.length)%al.length]}
 if(focus===me&&S.view==='fps'){cam.position.set(me.x,me.y+(me.boss?3.3:EYE),me.z+(me.boss?0:0));if(me.boss){const fw=dirOf(me.yaw,0);cam.position.x+=fw.x*2.1;cam.position.z+=fw.z*2.1}cam.rotation.set(me.pitch,me.yaw,0,'YXZ');S.vm.visible=!me.boss;if(S.snout)S.snout.visible=!!me.boss}
 else{const f=focus||me||S.ps[0],yaw=focus===me?S.look.yaw:f.yaw,pitch=focus===me?S.look.pitch:0;const back=f.boss?7.5:3.4,c=Math.cos(pitch*.6);
  cam.position.set(f.x+Math.sin(yaw)*back*c+Math.cos(yaw)*.55,f.y+(f.boss?4.6:2.1)-Math.sin(pitch*.6)*2,f.z+Math.cos(yaw)*back*c-Math.sin(yaw)*.55);cam.rotation.set(pitch*.75-.12,yaw,0,'YXZ');S.vm.visible=false}
 if(S.shake>0){S.shake-=dt;cam.position.x+=(Math.random()-.5)*S.shake;cam.position.y+=(Math.random()-.5)*S.shake}
 S.ps.forEach(p=>{if(p.g&&p.g.userData.stomp>0){p.g.userData.stomp-=dt;p.g.position.y+=Math.sin(p.g.userData.stomp*20)*.15}});
 const vm=S.vm;vm.userData.kick=Math.max(0,(vm.userData.kick||0)-dt*8);vm.position.z=-.5+vm.userData.kick*.07;vm.rotation.x=vm.userData.kick*.25;
 if(me&&me.rel>0){vm.rotation.z=Math.sin((1-me.rel/RELOAD)*Math.PI)*.9}else vm.rotation.z=0;
 vm.userData.fl.material.opacity=Math.max(0,vm.userData.fl.material.opacity-dt*14);S.flash.intensity=Math.max(0,S.flash.intensity-dt*30);
 const zr=S.zone||zoneR(S.t);S.zoneM.scale.set(zr,1,zr);
 if(S.minis){S.miniG=S.miniG||{};const seen=new Set();S.minis.forEach(m=>{if(m.hp<=0)return;seen.add(m.id);let g=S.miniG[m.id];if(!g){g=makeMini();S.scene.add(g);S.miniG[m.id]=g}if(m.tx!=null){m.x+=(m.tx-m.x)*Math.min(1,dt*12);m.z+=(m.tz-m.z)*Math.min(1,dt*12)}g.position.set(m.x,Math.abs(Math.sin(S.t*12+m.id))*.15,m.z);g.rotation.y=m.yaw});
  for(const k in S.miniG)if(!seen.has(+k)){S.scene.remove(S.miniG[k]);delete S.miniG[k]}}
 for(let i=S.fx.length-1;i>=0;i--){const f=S.fx[i];f.t-=dt;const a=Math.max(0,f.t/f.T);f.o.material.opacity=a;if(f.grow)f.o.scale.setScalar(1+(1-a)*2);if(f.ring)f.o.scale.setScalar(.5+(1-a)*f.ring);if(f.t<=0){S.scene.remove(f.o);f.o.geometry.dispose();f.o.material.dispose();S.fx.splice(i,1)}}
 // 조준 표시
 let lock=false;if(me&&me.alive)lock=!!assist(me,me.yaw,me.pitch);S.el.x.classList.toggle('lock',lock);
 const al=S.ps.filter(p=>p.alive).length;S.el.A.textContent=`🤠 생존 ${al}/${S.ps.length}`;
 const left=Math.max(0,30-S.t);S.el.Z.textContent=left>0?`⏳ 자기장 ${Math.ceil(left)}초`:'🔴 자기장 줄어드는 중';
 if(BOSS()){const bo=S.ps.find(p=>p.boss);S.el.T.textContent=bo?`${bo.kind==='dragon'?'🐉':bo.kind==='devil'?'😈':'🐗'} ${bo.name} ${Math.ceil(Math.max(0,bo.hp))}/${bo.mhp}`:'';S.el.Z.textContent=`⏳ ${Math.max(0,Math.ceil((RAID()?120:BOSS_T)-S.t))}초`}
 {const q=S.root.querySelector('#bQ');if(q){const show=me&&me.boss&&me.kind==='pig'&&me.alive;q.style.display=show?'flex':'none';if(show){const cdv=Math.ceil(me.mcd||0);q.classList.toggle('cd',cdv>0);q.textContent=cdv>0?cdv:'🐖'}}}
 if(me){S.el.H.style.width=Math.max(0,me.hp/(me.mhp||MAXHP)*100)+'%';S.el.S.style.width=me.stam+'%';S.el.M.textContent=me.boss?(me.scd>0?'💥 땅 찍기 충전 중…':'💥 땅 찍기 준비! (🔫 버튼)'):me.rel>0?'🔄 장전 중…':`🔫 ${me.ammo} / ${MAG}`;
  if(me.alive&&Math.hypot(me.x,me.z)>zr&&!S.el.msg.innerHTML)S.el.msg.innerHTML='<small>⚠️ 자기장 밖! 가운데로 이동하세요</small>';
  else if(me.alive&&Math.hypot(me.x,me.z)<=zr&&S.el.msg.innerHTML.includes('자기장 밖'))S.el.msg.innerHTML=''}
 else S.el.M.textContent='👀 관전 중';
 S.renderer.render(S.scene,cam)}
function showEnd(order){if(!S)return;S.ended=true;const nm=s=>{const p=S.ps.find(q=>q.s===s);return p?p.name:'?'};
 if(RAID()){const bo=S.ps.find(p=>p.boss),bw=bo&&order[0]===bo.s;const nm2=s=>{const p=S.ps.find(q=>q.s===s);return p?p.name:'?'};const ps=S.ps.filter(p=>!p.boss).sort((a,b)=>(b.dmg||0)-(a.dmg||0));S.el.E.innerHTML=(bw?`<h2>💀 레이드 실패…</h2><div>${esc(bo.name)}이(가) 살아남았습니다 · 모두 앞선 말이 집으로</div>`:`<h2>🏆 레이드 성공!</h2><div>MVP ${esc(nm2(ps[0]&&ps[0].s))} 말 1개 골인 · 모두 앞선 말 3칸 전진</div>`)+ps.map((p,i)=>`<div>${i+1}. ${esc(p.name)} · 피해 ${Math.round(p.dmg||0)}</div>`).join('');S.el.E.style.display='flex';return}
 if(BOSS()){const bo=S.ps.find(p=>p.boss),bw=bo&&order[0]===bo.s;S.el.E.innerHTML=bw?`<h2>🐗 돼지왕 ${esc(bo.name)} 승리!</h2><div>${esc(bo.name)}의 말 2개가 즉시 골인합니다</div>`:`<h2>🤠 카우보이 승리!</h2><div>돼지왕 ${esc(bo?bo.name:'')}의 말이 3개 늘어납니다</div>`;S.el.E.style.display='flex';return}
 S.el.E.innerHTML=`<h2>🏆 ${esc(nm(order[0]))} 최후의 1인!</h2>${order.map((s,i)=>`<div>${i+1}등 · ${esc(nm(s))}</div>`).join('')}<small>총게임 순서대로 최종 순위가 정해집니다</small>`;S.el.E.style.display='flex'}
function esc(t){return String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function loop(now){if(!S)return;S.raf=requestAnimationFrame(loop);let dt=(now-S.lastF)/1000;S.lastF=now;if(dt>.1)dt=.1;
 try{step(dt);draw(dt)}catch(e){console.error(e)}}
})();
