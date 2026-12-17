// 축제 AI 매치: 로비에 '바로 시작' 버튼을 넣고, 주소 끝이 #ai 이면 방 UI 없이 즉시 AI(보통) 대결을 시작합니다.
(function(){
 function pickBtn(){return document.querySelector('[data-ai="normal"]')||document.querySelector('[data-ai]');}
 function ensureName(){try{const n=document.getElementById('nick');if(n&&!(n.value||'').trim()){const sv=localStorage.getItem('pomok-name');n.value=(sv&&sv.trim())||'도전자';}}catch(e){}}
 function startAI(){const b=pickBtn();if(b){ensureName();b.click();}}
 function inject(){
  const box=document.querySelector('.modal .mbox');if(!box||box.querySelector('.festbtn'))return;
  const b=document.createElement('button');b.className='btn g wide festbtn';b.type='button';
  b.textContent='🎪 축제 AI 매치 · 바로 시작';b.style.margin='2px 0 2px';
  b.onclick=startAI;
  const anchor=box.querySelector('.field')||box.querySelector('h2');
  if(anchor)anchor.insertAdjacentElement('afterend',b);else box.insertBefore(b,box.firstChild);
 }
 function go(){
  inject();
  if(location.hash==='#ai'||location.hash==='#fest'){history.replaceState(null,'',location.pathname);setTimeout(startAI,80);}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
