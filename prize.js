/* 푸드트럭 도장 — AI를 이기면 피스 2개 */
(function(){
 if(window.showPrize)return;
 var css=`
 #pzOv{position:fixed;inset:0;z-index:9999;display:none;place-items:center;padding:18px;
  background:rgba(8,5,6,.82);backdrop-filter:blur(4px);font-family:"Nanum Myeongjo","Hahmlet",serif}
 #pzOv.on{display:grid;animation:pzFade .25s ease}
 @keyframes pzFade{from{opacity:0}to{opacity:1}}
 #pzOv .pzBox{width:min(420px,94vw);background:linear-gradient(180deg,#241a12,#17110c);
  border:2px solid #e9c46a;border-radius:16px;padding:26px 22px 22px;text-align:center;
  box-shadow:0 30px 80px rgba(0,0,0,.6),inset 0 0 0 1px #5a4a2a;color:#ece4dc}
 #pzOv .pzSeal{width:116px;height:116px;margin:4px auto 10px;border:4px double #e05a4a;border-radius:50%;
  display:grid;place-items:center;color:#e05a4a;transform:rotate(-12deg);
  font-weight:900;line-height:1.05;font-size:22px;letter-spacing:1px;box-shadow:0 0 0 3px #e05a4a22;animation:pzPop .4s cubic-bezier(.2,1.4,.5,1)}
 @keyframes pzPop{0%{transform:rotate(-12deg) scale(.2);opacity:0}100%{transform:rotate(-12deg) scale(1);opacity:1}}
 #pzOv h2{margin:4px 0 2px;font-size:25px;font-weight:700;color:#e9c46a}
 #pzOv .pzSub{color:#a89c95;font-size:14px;margin:0 0 14px}
 #pzOv .pzSlots{display:flex;gap:14px;justify-content:center;margin:6px 0 14px}
 #pzOv .pzSlot{width:84px;height:104px;border:2px dashed #e9c46a;border-radius:12px;background:#140e0f;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
 #pzOv .pzSlot .pzCoin{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font-size:26px;
  background:radial-gradient(circle at 50% 38%,#f0c048 0 55%,#b8860b 56%);border:3px solid #e9c46a;box-shadow:0 2px 3px #0007}
 #pzOv .pzSlot small{font-size:11px;color:#a89c95}
 #pzOv .pzMsg{font-size:15px;line-height:1.6;margin:0 0 16px}
 #pzOv .pzMsg b{color:#e9c46a}
 #pzOv .pzBtn{display:block;width:100%;padding:12px;border-radius:10px;border:1px solid #d46b6f;
  background:linear-gradient(135deg,#b3343a,#7a1f25);color:#fff;font:inherit;font-weight:700;font-size:16px;cursor:pointer}`;
 var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

 window.showPrize=function(n){
  n=n||2;
  var el=document.getElementById('pzOv');
  if(!el){
   el=document.createElement('div');el.id='pzOv';
   el.innerHTML='<div class="pzBox">'
    +'<div class="pzSeal">AI<br>격파</div>'
    +'<h2>AI를 이겼어요!</h2>'
    +'<p class="pzSub">축하합니다 · 아래 피스를 부스에 보여주세요</p>'
    +'<div class="pzSlots"></div>'
    +'<p class="pzMsg">🎟️ <b>피스 '+n+'개</b> 획득!<br>부스에서 <b>푸드트럭 도장</b>을 받으세요 🚚</p>'
    +'<button class="pzBtn">확인</button></div>';
   document.body.appendChild(el);
   el.querySelector('.pzBtn').onclick=function(){el.classList.remove('on');};
   el.addEventListener('click',function(e){if(e.target===el)el.classList.remove('on');});
  }
  var slots='';for(var i=0;i<n;i++)slots+='<div class="pzSlot"><span class="pzCoin">🪙</span><small>피스</small></div>';
  el.querySelector('.pzSlots').innerHTML=slots;
  el.querySelector('.pzMsg').innerHTML='🎟️ <b>피스 '+n+'개</b> 획득!<br>부스에서 <b>푸드트럭 도장</b>을 받으세요 🚚';
  el.classList.add('on');
 };
})();
