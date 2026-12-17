// 축제 AI 매치: 로비에 '바로 시작' 버튼을 넣고, 주소 끝이 #ai 이면 방 UI 없이 즉시 AI 대결을 시작합니다.
// 게임마다 솔로 시작 버튼이 달라서(보통/악마1명/혼자연습 등) 우선순위로 찾아 누릅니다.
(function(){
 // 임시: true면 로비/버튼 없이 게임을 열자마자 바로 AI 대전 시작(온라인 비활성). 되돌리려면 false.
 const KIOSK=true;
 function target(){
  return document.querySelector('[data-fest]')
   ||document.querySelector('[data-ai="normal"]')
   ||document.querySelector('[data-ai="1"]')
   ||document.getElementById('bSolo')
   ||document.querySelector('[data-ai]');
 }
 function ensureName(){try{const n=document.getElementById('nick');if(n&&!(n.value||'').trim()){const sv=localStorage.getItem('pomok-name');n.value=(sv&&sv.trim())||'도전자';}}catch(e){}}
 function startAI(){const t=target();if(t){ensureName();t.click();}}
 function lobbyBox(t){
  const nick=document.getElementById('nick');
  if(nick){const mb=nick.closest('.mbox');if(mb)return mb;}
  const lob=document.querySelector('#mLobby .mbox');if(lob)return lob;
  const m=t&&t.closest('.modal');return m?m.querySelector('.mbox'):null;
 }
 function inject(){
  const t=target();if(!t)return;
  const box=lobbyBox(t);
  if(!box||box.querySelector('.festbtn'))return;
  const b=document.createElement('button');b.className='btn g wide festbtn';b.type='button';
  b.textContent='🎪 축제 AI 매치 · 바로 시작';b.style.margin='2px 0';b.onclick=startAI;
  const anchor=box.querySelector('.field')||box.querySelector('h2');
  if(anchor)anchor.insertAdjacentElement('afterend',b);else box.insertBefore(b,box.firstChild);
 }
' function go(){
  inject();
  const hashAI=location.hash==='#ai'||location.hash==='#fest';
  if(hashAI)history.replaceState(null,'',location.pathname);
  if((KIOSK||hashAI)&&target())setTimeout(startAI,80);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
