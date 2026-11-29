// 온라인 연결 보강: STUN·TURN 서버를 여러 개 쓰고, 신호 서버와 끊기면 자동으로 다시 붙습니다.
(function(){const P0=window.Peer;if(!P0)return;
 const ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun2.l.google.com:19302']},{urls:'stun:stun.cloudflare.com:3478'},
  {urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478','turn:eu-0.turn.peerjs.com:3478?transport=tcp','turn:us-0.turn.peerjs.com:3478?transport=tcp'],username:'peerjs',credential:'peerjsp'},
  {urls:['turn:openrelay.metered.ca:80','turn:openrelay.metered.ca:443','turn:openrelay.metered.ca:443?transport=tcp','turns:openrelay.metered.ca:443'],username:'openrelayproject',credential:'openrelayproject'}];
 // 휴대폰 데이터(통신사 NAT)끼리 연결용 TURN: Metered 무료 계정의 앱 이름·API 키를 넣으면 자동으로 받아 씁니다.
 const MAPP='pointomok',MKEY='be2c7c949ac9dd26c69bdf0fbc32ea1c5805';
 if(MAPP&&MKEY){let got=0;const use=a=>{if(Array.isArray(a)&&a.length&&!got){got=1;ICE.unshift(...a)}};try{use(JSON.parse(localStorage.getItem('pomok-turn')||'null'))}catch(e){}
  fetch('https://'+MAPP+'.metered.live/api/v1/turn/credentials?apiKey='+MKEY).then(r=>r.json()).then(a=>{if(!Array.isArray(a))return;if(got){ICE.splice(0,ICE.length-ICE.slice(-4).length)}got=0;use(a);try{localStorage.setItem('pomok-turn',JSON.stringify(a))}catch(e){}}).catch(()=>{})}
 function Peer(id,opt){if(id&&typeof id==='object'){opt=id;id=undefined}
  opt=Object.assign({debug:0,pingInterval:4000,config:{iceServers:ICE,sdpSemantics:'unified-plan'}},opt||{});
  const p=id!==undefined?new P0(id,opt):new P0(opt);let tries=0;
  p.on('disconnected',()=>{const again=()=>{if(p.destroyed||!p.disconnected||tries>20)return;tries++;try{p.reconnect()}catch(e){}setTimeout(again,3000)};setTimeout(again,800)});
  p.on('open',()=>{tries=0});
  const oc=p.connect.bind(p);p.connect=(rid,o)=>oc(rid,Object.assign({reliable:true},o||{}));
  return p}
 Peer.prototype=P0.prototype;window.Peer=Peer})();
