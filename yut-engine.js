// 마법 윷놀이 규칙 엔진 v2 — 방장 화면에서만 실행하고, 결과 상태를 모두에게 보냅니다.
(function(root){
'use strict';
const PIECES=4,PICK_ROUNDS=[1,6,10];
const COLORS=['#d8443f','#3f7fd8','#3fae5c','#e0a92e'];
const CNAMES=['빨강','파랑','초록','노랑'];

/* ---- 판 ---- */
const POS={};
for(let i=0;i<20;i++){let x,y;
 if(i<=5){x=100;y=100-i*20}else if(i<=10){x=100-(i-5)*20;y=0}else if(i<=15){x=0;y=(i-10)*20}else{x=(i-15)*20;y=100}
 POS['o'+i]=[x,y]}
POS.a1=[83.33,16.67];POS.a2=[66.67,33.33];POS.C=[50,50];POS.a3=[33.33,66.67];POS.a4=[16.67,83.33];
POS.b1=[16.67,16.67];POS.b2=[33.33,33.33];POS.b3=[66.67,66.67];POS.b4=[83.33,83.33];
const NODES=Object.keys(POS);
const LINES=[['o0','o1','o2','o3','o4','o5'],['o5','o6','o7','o8','o9','o10'],['o10','o11','o12','o13','o14','o15'],['o15','o16','o17','o18','o19','o0'],
 ['o5','a1','a2','C','a3','a4','o15'],['o10','b1','b2','C','b3','b4','o0']];
const DIAG=['a1','a2','C','a3','a4','b1','b2','b3','b4'];
const ADJ={};NODES.forEach(n=>ADJ[n]=new Set());LINES.forEach(l=>{for(let i=1;i<l.length;i++){ADJ[l[i]].add(l[i-1]);ADJ[l[i-1]].add(l[i])}});
// 판을 반으로 접으면 칸이 절반만 남고 한 바퀴가 짧아집니다. (FG: 지금 계산 중인 게임)
let FG=null;
const HALF={
 up:{start:'o0',seq:['o1','o2','C','o13','o14','o15','o16','o17','o18','o19'],exit:['b3','b4']},
 down:{start:'o5',seq:['o4','o3','C','o12','o11','o10','o9','o8','o7','o6'],exit:['a2','a1']},
 left:{start:'o0',seq:['o1','o2','o3','o4','o5','o6','o7','C','o18','o19'],exit:['b3','b4'],corner:'o5',cut:['a1','a2']},
 right:{start:'o15',seq:['o14','o13','o12','o11','o10','o9','o8','C','o17','o16'],exit:['a3','a4'],corner:'o10',cut:['b1','b2']}};
Object.values(HALF).forEach(h=>{h.keep=new Set([h.start,...h.seq,...h.exit,...(h.cut||[])])});
const half=()=>FG&&FG.half?HALF[FG.half]:null;
function stepHalf(h,cur,prev,start){
 if(cur==='H')return h.seq[0];if(cur===h.start)return'FIN';
 if(h.corner&&cur===h.corner&&cur===start)return h.cut[0];
 let i=(h.cut||[]).indexOf(cur);if(i>=0)return i+1<h.cut.length?h.cut[i+1]:'C';
 i=h.exit.indexOf(cur);if(i>=0)return i+1<h.exit.length?h.exit[i+1]:'FIN';
 if(cur==='C'&&(cur===start||(h.cut&&prev===h.cut[h.cut.length-1])))return h.exit[0];
 i=h.seq.indexOf(cur);if(i>=0)return i+1<h.seq.length?h.seq[i+1]:'FIN';
 return'FIN'}
function backHalf(h,n){if(n===h.start)return h.seq[h.seq.length-1];let i=h.seq.indexOf(n);if(i>=0)return i?h.seq[i-1]:h.start;
 i=h.exit.indexOf(n);if(i>=0)return i?h.exit[i-1]:'C';i=(h.cut||[]).indexOf(n);if(i>=0)return i?h.cut[i-1]:h.corner;return n}
function nearKeep(h,n){if(h.keep.has(n))return n;const[x,y]=POS[n];let b=null,bd=1e9;h.keep.forEach(k=>{const[a,c]=POS[k],d=(a-x)**2+(c-y)**2;if(d<bd){bd=d;b=k}});return b}
function step(cur,prev,start){const h=half();if(h)return stepHalf(h,cur,prev,start);
 if(cur==='H')return'o1';
 if(cur[0]==='o'){const k=+cur.slice(1);if(k===5&&cur===start)return'a1';if(k===10&&cur===start)return'b1';if(k===19||k===0)return'FIN';return'o'+(k+1)}
 switch(cur){case'a1':return'a2';case'a2':return'C';case'a3':return'a4';case'a4':return'o15';case'b1':return'b2';case'b2':return'C';case'b3':return'b4';case'b4':return'FIN';
  case'C':return cur===start?'b3':prev==='a2'?'a3':'b3'}
 return'FIN'}
function walk(from,v){const path=[];let cur=from,prev=null;for(let i=0;i<v;i++){const n=step(cur,prev,from);path.push(n);if(n==='FIN')return path;prev=cur;cur=n}return path}
function backOf(p){if(p.prev&&p.prev!=='H')return p.prev;const n=p.n;const h=half();if(h)return backHalf(h,n);if(n[0]==='o'){const k=+n.slice(1);return'o'+((k+19)%20)}
 return{a1:'o5',a2:'a1',C:'a2',a3:'C',a4:'a3',b1:'o10',b2:'b1',b3:'C',b4:'b3'}[n]||n}
function nbr(x){const h=half();if(!h)return[...ADJ[x]];const out=new Set();try{const a=stepHalf(h,x,null,null);if(a!=='FIN')out.add(a);const b=backHalf(h,x);if(b!==x)out.add(b)}catch(e){}if(x==='C'||x===h.corner){const c=stepHalf(h,x,null,x);if(c!=='FIN')out.add(c)}return[...out]}
function distFin(n){if(n==='F')return 0;let cur=n,prev=null,d=0;while(d<40){const x=step(cur,prev,n);d++;if(x==='FIN')return d;prev=cur;cur=x}return d}

/* ---- 윷 ---- */
const KINDS=['빽도','도','개','걸','윷','모'],KV={'빽도':-1,'도':1,'개':2,'걸':3,'윷':4,'모':5};
const FLATS={'모':0,'빽도':1,'도':1,'개':2,'걸':3,'윷':4},BYFLATS=['모','도','개','걸','윷'];
const mk=(k,tag)=>({k,v:KV[k],tag:tag||''});

/* ---- 증강 (tag: g 범용 · start 1라운드 · mid 6라운드 · end 10라운드 / use: 직접 쓰는 횟수 / tg: 대상) ---- */
const AUGS=[
 // 범용
 {id:'cat',tag:'g',icon:'🐈',name:'고양이',d:'아무 능력도 없습니다. 대신 귀엽습니다. (고양이 계열: 3개를 모으면 승리)'},
 {id:'cat_all',tag:'g',icon:'🙀',name:'집사 모집',d:'이제 모든 플레이어는 선택지에 고양이가 나오면 반드시 고양이를 골라야 합니다. (고양이 계열)'},
 {id:'cat_me',tag:'g',icon:'😻',name:'고양이 홀릭',d:'내 선택지에 고양이가 나오면 반드시 고양이를 골라야 합니다. (고양이 계열)'},
 {id:'dogs',tag:'g',icon:'🐕',name:'개 풀기',d:'개 결과를 하나 얻습니다.',use:3},
 {id:'dogae',tag:'g',icon:'🐖',name:'도개 선택',d:'던질 때마다 도와 개 중에서 골라서 냅니다. 다른 결과는 나오지 않습니다.'},
 {id:'loan',tag:'g',icon:'💳',name:'대출',d:'지금 던지기 1번을 얻고, 다음 내 턴을 쉽니다.',use:2},
 {id:'dober',tag:'g',icon:'🦮',name:'도베르만',d:'이번 판에서 지금까지 낸 개 수만큼 모를 얻습니다. (최대 3)',use:1},
 {id:'modo',tag:'g',icon:'🎲',name:'모 아니면 도',d:'모와 도만 나옵니다. (모 45%, 도 55%)'},
 {id:'baduk',tag:'g',icon:'⚫',name:'바둑',d:'한 줄에 있는 내 말 무리 두 개 사이의 상대 말을 모두 잡고, 잡은 수만큼 더 던집니다.',use:1,tg:'two'},
 {id:'fix',tag:'g',icon:'🪄',name:'조작된 윷',d:'다음에 던질 결과를 내가 정합니다.',use:1,tg:'kind'},
 {id:'flip',tag:'g',icon:'🤏',name:'슬쩍',d:'아직 안 쓴 결과 하나에서 윷가락 하나를 뒤집습니다. (한 단계 위나 아래)',use:2,tg:'flip'},
 {id:'lonely',tag:'g',icon:'☝️',name:'외톨이',d:'다음에 던지면 도가 나옵니다.',use:3},
 {id:'jinmori',tag:'g',icon:'🥁',name:'장단',d:'걸이 2번 나올 때마다 개를 하나 더 얻습니다.'},
 {id:'shield',tag:'g',icon:'🫧',name:'보호막',d:'고른 내 말 무리가 한 번 잡혀도 살아남습니다.',use:1,tg:'own'},
 {id:'friend',tag:'g',icon:'🤝',name:'동료 방패',d:'내 말 무리가 잡힐 때 말 1개만 잡힙니다.'},
 {id:'fire',tag:'g',icon:'🔥',name:'화톳불',d:'고른 내 말 자리에 화톳불을 피웁니다. 다음에 내 말이 잡히면 집 대신 화톳불에서 다시 시작하고 불은 꺼집니다.',use:1,tg:'own'},
 {id:'sacri',tag:'g',icon:'🕯️',name:'희생',d:'판 위 내 말 하나를 스스로 집으로 보내고, 판 위의 다른 내 말 모두에 보호막을 씌웁니다.',use:1,tg:'own'},
 {id:'poop',tag:'g',icon:'💩',name:'똥',d:'얻는 즉시 빈칸 하나에 똥을 쌉니다. 상대 말이 지나가다 밟으면 그 칸에서 멈춥니다.'},
 {id:'sniper',tag:'g',icon:'🎯',name:'명사수',d:'턴마다 한 번, 던지기 1번을 써서 칸 하나를 조준합니다. 다음 내 턴이 시작되면 그 칸의 말이 모두 잡힙니다.',tg:'node',perTurn:1},
 {id:'assassin',tag:'g',icon:'🗡️',name:'자객',d:'내 말 무리에 자객을 숨깁니다. 그 칸을 지나가는 상대 말 무리는 잡히고 자객은 사라집니다.',use:2,tg:'own'},
 {id:'reaper',tag:'g',icon:'💀',name:'사신',d:'얻는 즉시 방(가운데)에 죽지 않는 사신이 나타납니다. 라운드가 끝날 때마다 가장 가까운 상대 말 쪽으로 1칸 가서 그 칸의 말을 잡습니다.'},
 {id:'redbtn',tag:'g',icon:'🔴',name:'빨간 버튼',d:'얻는 즉시 두 대각선(방 포함) 위의 말이 모두 잡힙니다. 내 말도 예외가 아닙니다.'},
 {id:'notme',tag:'g',icon:'🙈',name:'나만 아니면 돼',d:'얻는 즉시 무작위 상대 한 명의 판 위 말이 모두 잡힙니다.'},
 {id:'illusion',tag:'g',icon:'🐱',name:'착각',d:'상대 증강 하나를 3라운드 동안 고양이로 바꿉니다. (다 쓴 증강은 못 바꿈)',use:1,tg:'oppAug'},
 {id:'hit',tag:'g',icon:'🥏',name:'윷 맞히기',d:'상대 한 명에게 윷을 맞혀서, 그 사람의 턴 2번을 건너뛰게 합니다.',use:1,tg:'opp'},
 {id:'chaos',tag:'g',icon:'🌀',name:'혼돈의 말',d:'게임 내내 내 윷 결과로 상대 말도 움직일 수 있습니다. 상대 말이 도착한 칸에 있던 다른 말은 누구 것이든 잡힙니다. (상대 말로 잡으면 한 번 더 던지지 않음)'},
 {id:'swap',tag:'g',icon:'🔀',name:'자리 바꾸기',d:'판 위 내 말 무리 하나와 상대 말 무리 하나의 자리를 서로 바꿉니다.',use:1,tg:'swap'},
 {id:'reset',tag:'g',icon:'🔄',name:'리셋',d:'고르는 즉시 게임이 리셋됩니다. 모든 말(골인한 말 포함)이 집으로 돌아가고, 판 위 물건과 접힌 판도 원래대로 돌아옵니다. 증강은 그대로 남습니다.'},
 {id:'magnet',tag:'g',icon:'🧲',name:'자석',d:'판 위에 있는 모든 상대 말이 1칸씩 뒤로 끌려옵니다.',use:1},
 {id:'tele',tag:'g',icon:'✨',name:'순간이동',d:'고른 내 말 무리가 바로 3칸 앞으로 갑니다. 도착한 칸에 상대 말이 있으면 잡습니다.',use:1,tg:'own'},
 {id:'tornado',tag:'g',icon:'🌪️',name:'회오리',d:'판 위에 있는 모든 말 무리(내 말 포함)의 자리를 무작위로 섞습니다.',use:1},
 {id:'ice',tag:'g',icon:'🧊',name:'얼음',d:'상대 한 명을 고릅니다. 그 사람의 판 위 말은 다음 라운드가 끝날 때까지 움직일 수 없습니다.',use:1,tg:'opp'},
 {id:'clover',tag:'g',icon:'🍀',name:'네잎클로버',d:'빽도가 나오지 않습니다.'},
 {id:'rabbit',tag:'g',icon:'🐇',name:'토끼',d:'집에서 새로 출발하는 말은 1칸 더 갑니다.'},
 {id:'gift',tag:'g',icon:'🎁',name:'선물 상자',d:'판 위 빈 칸 3곳에 보상 상자를 놓습니다. 상자 칸에 멈춘 말은 3칸 더 갑니다. (누구든)',use:1},
 {id:'mirror',tag:'g',icon:'🪞',name:'거울 세계',d:'판을 거울에 비춘 것처럼 좌우로 뒤집습니다. 모든 말과 물건이 반대편 같은 자리로 옮겨집니다.',use:1},
 {id:'timemachine',tag:'g',icon:'⏳',name:'타임머신',d:'모든 말을 한 라운드 전 자리로 되돌립니다. (골인한 말은 그대로)',use:1},
 {id:'ghost',tag:'g',icon:'👻',name:'유령',d:'내 말이 잡히면, 잡은 상대 말 무리도 원한을 품은 유령에게 끌려가 함께 집으로 돌아갑니다.'},
 {id:'slot',tag:'g',icon:'🎰',name:'슬롯머신',d:'릴 3개를 돌립니다. 7️⃣7️⃣7️⃣ = 가장 앞선 내 말 무리가 즉시 골인 / 같은 그림 3개 = 모 2개 / 2개 = 개 1개 / 꽝',use:2},
 {id:'clone',tag:'g',icon:'👥',name:'분신술',d:'판 위 내 말을 고르면, 집에 있는 내 말 하나가 그 말의 분신으로 같은 칸에 나타납니다.',use:1,tg:'own'},
 {id:'lifeswap',tag:'g',icon:'🎭',name:'인생 교환',d:'상대 한 명과 판 위·집에 있는 말 자리를 통째로 맞바꿉니다. (골인한 말 수는 그대로)',use:1,tg:'opp'},
 {id:'murder',tag:'g',icon:'🔪',name:'나에게 윷놀이는 "살인"이다',d:'모두에게 체력 3이 생깁니다. 내가 상대 말을 잡을 때마다 그 상대는 잡힌 말 수만큼 피해를 입습니다. 체력이 0이 되면 탈락합니다.'},
 {id:'necro',tag:'g',icon:'🧟',name:'네크로맨서',d:'1회: 탈락한 플레이어나 이미 골인해 순위가 정해진 플레이어(1등 포함)를 부활시킵니다. 골인했던 플레이어는 말이 모두 집으로 돌아가 다시 시작합니다. 그 플레이어가 승리하면 나도 같이 승리합니다. 능력을 쓰지 않았다면 내 탈락을 한 번 자동으로 막습니다.',use:1,tg:'dead'},
 {id:'demon',tag:'g',icon:'👹',name:'마신 소환',d:'내 모든 일반 말을 광신도로 바꿉니다. 판 위의 광신도는 내 차례가 시작될 때마다 의식 코인을 1개씩 줍니다. 의식 코인 12개를 모으면 승리합니다.'},
 {id:'pelican',tag:'g',icon:'🦤',name:'변환: 펠리컨',d:'1회: 판 위 내 일반 말 하나를 펠리컨으로 바꿉니다. 펠리컨은 말을 잡으면 죽이지 않고 삼킵니다. 삼킨 채로 골인하면 삼킨 말의 주인을 탈락시킵니다. (펠리컨이 잡히면 삼킨 말은 풀려납니다)',use:1,tg:'own'},
 {id:'nunchi',tag:'start',icon:'👀',name:'눈치싸움',d:'다음 증강 선택 때 모두에게 같은 선택지가 나옵니다. 가장 많이 선택된 증강은 무효가 됩니다. 내가 고른 증강이 무효가 되지 않으면 내 말 2개를 골인시킵니다.'},
 {id:'pd',tag:'g',icon:'⛓️',name:'죄수의 딜레마',d:'1회: 원하는 플레이어 2명을 고릅니다(나 포함 가능). 두 사람은 몰래 협력/배신을 고릅니다. 둘 다 협력 = 둘 다 다음 턴에 걸 1개 / 한 명만 배신 = 배신자는 다음 턴에 모 2개, 협력자는 한 턴 쉼 / 둘 다 배신 = 둘 다 가장 앞선 말이 집으로',use:1,tg:'two_p'},
 {id:'bluff',tag:'g',icon:'🤫',name:'블러핑',d:'2회: 다음 윷 결과를 숨기고 원하는 값을 말합니다. 다른 플레이어들이 믿을지 판정합니다. 거짓이 들키면 그 값은 사라집니다. 진실을 거짓이라고 한 플레이어는 다음 턴을 건너뜁니다.',use:2},
 {id:'zombie',tag:'g',icon:'🧟‍♂️',name:'변환: 좀비',d:'1회: 판 위 내 일반 말 하나를 좀비로 바꿉니다. 좀비에게 잡힌 말은 좀비가 됩니다(좀비가 된 말도 다른 말을 잡으면 감염시킴). 전체 말의 절반 이상이 좀비가 되면 내가 승리합니다.',use:1,tg:'own'},
 {id:'cannon',tag:'g',icon:'💣',name:'변환: 포',d:'1회: 판 위 내 일반 말 하나를 장기의 포로 바꿉니다. 매 차례 한 번, 포는 말이 있는 칸 하나를 뛰어넘어 그 줄을 따라 원하는 만큼 일직선으로 갈 수 있습니다. 상대 말이 있는 칸에 서면 잡습니다.',use:1,tg:'own'},
 {id:'spin',tag:'g',icon:'🎡',name:'돌려돌려 돌림판',d:'판을 무작위로 90°/180°/270° 회전시킵니다. 모든 말과 물건이 함께 돌아갑니다. 결과가 마음에 안 들면 한 번 더 돌릴 수 있습니다.',use:2},
 {id:'overflow',tag:'g',icon:'🎋',name:'과유불급',d:'윷 6개를 던집니다. 앞면 0개 = 모, 1 = 도, 2 = 개, 3 = 걸, 4 = 개(지나치면 모자람), 5 = 윷, 6개 모두 앞면 = 탈락!'},
 {id:'queen',tag:'start',icon:'👑',name:'시작 변환: 중전마마',d:'말 하나가 중전마마가 되어 좌측 상단에서 시작합니다. 중전마마가 잡혀 목숨이 0이 되면 탈락하고, 내가 윷을 12번 던질 때까지 지키면 승리합니다. 중전마마는 골인할 수 없습니다. 다른 내 말이 골인할 때마다 목숨이 1개 늘어납니다. (처음 목숨 1)'},
 {id:'monster',tag:'start',icon:'👾',name:'시작 변환: 괴물',d:'골인할 수 없는 괴물 하나만 가지고 시작합니다. (한 바퀴를 돌면 다시 돕니다) 괴물이 말을 12개 잡으면 승리합니다. 괴물은 잡혀도 죽지 않지만, 잡힐 때마다 목표 개수가 1개씩 늘어납니다.'},
 {id:'star',tag:'start',icon:'⭐',name:'시작 변환: 1성',d:'말이 8개가 되고 모두 1성이 됩니다. 내 말끼리 업힐 때마다 하나로 합쳐지며 성급이 더해집니다. 8성을 만들면 승리합니다.'},
 {id:'flick',tag:'g',icon:'🥌',name:'알까기',d:'2회: 내 차례(윷을 던지기 전)를 써서 알까기를 합니다. 판 위 내 말 하나와 방향을 고르고 힘을 정해 튕깁니다. 힘(날아갈 칸 수)은 1칸 단위로 직접 정하고, 칸마다 어디에 멈출지 미리 보입니다. 줄을 따라 날아가다 처음 부딪힌 상대 말을 쳐내고 그 자리에 섭니다. 너무 세게 튕겨 판 밖으로 나가면 내 말이 집으로 돌아갑니다. (2회 사용 가능)',use:2,tg:'flick'},
 {id:'words',tag:'g',icon:'🔤',name:'단어콤보',d:'판의 모든 칸에 영어 알파벳 카드가 생깁니다. 말이 멈춘 칸의 알파벳을 1장씩 모아 영어 단어(3글자 이상)를 만들어 제출하세요. 먼저 제출한 사람(1빠)은 2빠가 나올 때까지 단어를 최대 3개까지 더 걸어두거나 취소할 수 있고, 2빠가 제출하면 🤖 AI 심판이 두 단어를 전투시킵니다. 이긴 사람은 바로 통과(골인), 진 사람은 카드를 모두 잃고 다시 모읍니다.'},
 {id:'dwit',tag:'g',icon:'🤫',name:'송현도: 뒷공부의 신',perTurn:1,tg:'kind',d:'매 턴 1회: 뒤에서 몰래 윷을 조작해 다음 결과를 내가 정합니다! 하지만 부작용이 있는 법… 조작할 때마다 선생님한테 들킬 수 있습니다(처음 15%, 쓸 때마다 +10%, 최대 60%). 들키면 🚨 조작 무효 + 판 위 내 말 전부 집으로 + 한 턴 쉬기, 들킬 확률은 15%로 초기화.'},
 {id:'allreset',tag:'g',icon:'🔄',name:'모두 리셋',use:1,d:'1회: 모든 것을 처음으로! 아직 게임 중인 모든 플레이어의 증강·말·라운드가 리셋되고 1라운드 증강부터 다시 고릅니다. (이미 순위가 정해진 플레이어는 그대로, 한 판에 한 번만)'},
 {id:'combo',tag:'start',icon:'🧮',name:'위치콤보',d:'판의 모든 칸에 숫자(1~9)·부호(+ − × ÷)·등호(=) 카드가 생기고 목표 숫자가 정해집니다. 모두가 말이 멈춘 칸의 카드를 1장씩 얻고, 먹은 칸은 새 카드로 채워집니다. 판에는 항상 등호(=) 카드가 1장 이상 있습니다. 등호 카드까지 모아서 「수식 = 목표 숫자」를 먼저 제출한 사람이 승리합니다.'},
 {id:'fold',tag:'g',icon:'📄',name:'판 접기',d:'윷판을 진짜로 반으로 접습니다. 접은 쪽 칸이 사라져서 판이 절반(한 바퀴 20칸 → 10칸)이 되고, 그쪽에 있던 말과 물건은 반대편으로 넘어갑니다. 넘어간 자리에 있던 상대 말은 깔려서 잡힙니다. 판은 한 번만 접을 수 있습니다.',use:1,tg:'fold'},
 {id:'redo',tag:'g',icon:'✋',name:'이의 있음',d:'고르는 즉시 이번 증강 선택을 새 선택지로 다시 합니다. 자리를 차지하지 않습니다.'},
 {id:'bystander',tag:'g',icon:'🎣',name:'어부지리',d:'내 턴이 아닐 때 다른 사람의 말이 2개 잡힐 때마다 개를 하나 받습니다. (다음 내 턴에 사용)'},
 {id:'vanguard',tag:'g',icon:'🚩',name:'선봉장',d:'내 말 하나가 선봉장이 됩니다. 선봉장이 판 위에 있는 동안 내 모든 이동이 1칸 늘어납니다.'},
 {id:'pawn',tag:'g',icon:'♟️',name:'폰',d:'집에 있는 내 말 하나가 폰이 됩니다. 폰은 직접 못 움직이지만, 내가 던질 때마다 1칸씩 나아갑니다.'},
 {id:'four',tag:'g',icon:'🧩',name:'사목',d:'내 말이 한 줄로 이어진 4칸을 차지하거나, 말 4개가 한 무리로 업히면 승리합니다.'},
 {id:'backwin',tag:'g',icon:'🐄',name:'소 뒷걸음질',d:'빽도로 상대 말을 잡으면 승리합니다.'},
 {id:'score',tag:'g',icon:'🎼',name:'악보',d:'이번 판에서 빽도·도·개·걸·윷·모를 모두 한 번 이상 내면 승리합니다.'},
 {id:'prophet',tag:'g',icon:'🔮',name:'예언',d:'플레이어 한 명과 윷 결과를 고릅니다. 그 사람이 다음에 던질 첫 결과가 맞으면 다음 내 턴에 모를 하나 받습니다.',use:2,tg:'predict'},
 // 사상가
 {id:'kant',tag:'g',icon:'🧐',name:'칸트: 정언명령',d:'2회: 이번 턴의 윷 결과를 모두 수단으로 바쳐 어마어마한 짓을 저지릅니다. 판 위 모든 상대 말이 집으로 돌아가고, 바친 칸 수의 합(최소 5)만큼 내 가장 앞선 말이 나아갑니다. 정언명령: 그 뒤 3라운드 동안 아무도 내 말을 잡을 수 없습니다. (사상가 · 3개 모으면 윤리의 왕)',use:2},
 {id:'aristo',tag:'g',icon:'🏛️',name:'아리스토텔레스: 폴리스',d:'인간은 폴리스적 동물! 라운드가 끝날 때 내 말이 3개 이상 업혀 있는 칸에는 자연적으로 폴리스(🏛️)가 세워집니다(최대 3곳, 영구). 상대 말은 폴리스를 지나가려면 성문 바로 앞 칸에서 한 번 멈춰야 하고(다음 이동 때 통과), 폴리스 칸에 딱 멈추면 공동체 밖으로 쫓겨나 집으로 돌아갑니다. (사상가 · 3개 모으면 윤리의 왕)'},
 {id:'renemy',tag:'g',icon:'🚨',name:'루소: 국가의 적',d:'1회: 상대 한 명을 국가의 적으로 선포합니다. 3라운드 동안 그 사람의 말은 시민이 아니라 적이라서, 다른 사람의 말이 지나가기만 해도 잡힙니다. 보호막·평화 협정도 소용없습니다. (사상가 · 3개 모으면 윤리의 왕)',use:1,tg:'opp'},
 {id:'general',tag:'g',icon:'🗳️',name:'루소: 일반의지',d:'1회: 일반의지가 사유재산을 정리합니다! 모든 사람의 골인한 말 수가 가장 적은 사람과 같아지고, 남는 말은 집으로 돌아갑니다. (사상가 · 3개 모으면 윤리의 왕)',use:1},
 {id:'becca',tag:'g',icon:'⛓️',name:'베카리아: 종신 노역형',d:'사형 말고 노역형! 내가 잡은 상대 말은 집으로 가지 않고 그 자리에서 쇠사슬에 묶인 노역수(⛓️)가 됩니다. 노역수는 3라운드 동안 움직이지 못하고, 나를 위해 길을 막습니다 — 다른 사람의 말은 그 칸을 지나가려면 멈춰야 합니다. (사상가 · 3개 모으면 윤리의 왕)'},
 {id:'bentham',tag:'g',icon:'👁️',name:'벤담: 판옵티콘',d:'모든 형벌은 그 자체로 악: 내 말은 잡혀도 2칸만 뒤로 물러납니다. 판옵티콘: 대각선(가운데 감시탑에서 보이는 칸)에 멈춘 상대 말은 감시당해 다음 라운드까지 움직이지 못합니다. 대신 나는 잡아도 한 번 더 못 던집니다. (사상가 · 3개 모으면 윤리의 왕)'},
 {id:'hobbes',tag:'g',icon:'🐺',name:'홉스: 만인의 투쟁',d:'얻는 즉시 3라운드 동안 자연 상태(전쟁)가 됩니다. 만인의 만인에 대한 투쟁 — 나를 뺀 모두는 자기 말끼리도 같은 칸에 서면 서로 잡아먹고, 누구든 상대 말을 잡으면 두 번 더 던집니다. 자기보존: 내 모든 말에 보호막 한 겹. (사상가 · 3개 모으면 윤리의 왕)'},
 {id:'locke',tag:'g',icon:'⚖️',name:'로크: 재판관은 나',d:'자연 상태의 집행권은 나에게! 내 말을 잡은 말에는 전과(⚖️)가 찍힙니다. 전과 찍힌 말이 내 말과 같은 줄(직선) 위에 놓이는 순간, 재판관인 내가 체포해 집으로 보냅니다. (사상가 · 3개 모으면 윤리의 왕)'},
 {id:'mencius',tag:'g',icon:'📿',name:'공자·맹자: 항산과 항심',d:'항산(恒産)이 있어야 항심(恒心)이 있습니다. 골인한 말(항산)이 쌓일수록 내 윷이 흔들리지 않습니다: 1개 이상 → 빽도가 도로, 2개 이상 → 도가 개로, 3개 이상 → 개가 걸로 바뀝니다. 덕치: 내가 잡은 상대에게 도를 하나 베풉니다. (사상가 · 3개 모으면 윤리의 왕)'},
 {id:'laozi',tag:'g',icon:'☯️',name:'노자: 무위자연',d:'인위적인 개입은 하지 않습니다. 나는 직접 쓰는 증강을 쓸 수 없습니다. 대신 다른 사람이 직접 쓰는 증강을 쓸 때마다 내 가장 앞선 말이 저절로 2칸 나아갑니다. (사상가 · 3개 모으면 윤리의 왕)'},
 {id:'mozi',tag:'g',icon:'🤲',name:'묵자: 겸애',d:'비공(非攻)·겸애(兼愛): 나는 상대 말을 잡지 않습니다. 대신 내 말이 상대 말과 같은 칸에 멈추면 겸애 교리를 전파해 그 말을 신도(🤲)로 만듭니다. 신도가 된 상대 말이 5개가 되면 승리합니다. (사상가 · 3개 모으면 윤리의 왕)'},
 {id:'thoreau',tag:'g',icon:'🌲',name:'소로: 월든',d:'1회: 월든 숲으로 은둔! 판 위 내 말이 모두 2라운드 동안 숲에 숨어 아무도 못 잡습니다. 돌아올 때는 원래 자리보다 3칸 앞에 나타납니다. 시민 불복종: 얼음·잠깐!·윷 맞히기·자석·함정은 양심에 따라 거부합니다. (사상가 · 3개 모으면 윤리의 왕)',use:1},
 {id:'rawls',tag:'g',icon:'🎭',name:'롤스: 무지의 베일',d:'1회: 무지의 베일! 모든 플레이어의 판 위·집에 있는 말 배치를 무작위로 섞어 나눠 줍니다(골인한 말은 그대로). 차등의 원칙: 라운드가 끝날 때마다 골인한 말이 가장 적은 사람이 다음 턴에 개를 받습니다(그게 나면 걸). (사상가 · 3개 모으면 윤리의 왕)',use:1},
 {id:'singer',tag:'g',icon:'💸',name:'싱어: 효율적 이타주의',d:'턴마다 한 번, 내 윷 결과 중 가장 큰 것을 골인한 말이 가장 적은 상대에게 기부합니다. 공리 계산 — 성공 가능성 50%: 성공하면 공리 점수 +1. 공리 점수 5점이면 세상을 가장 행복하게 만들어 승리합니다. (사상가 · 3개 모으면 윤리의 왕)',perTurn:1},
 {id:'sumin',tag:'g',icon:'🏫',name:'양수민',d:'1회: 신흥고를 떨어뜨립니다! 판의 절반(무작위 칸)에 🏫 낙하 예고가 뜨고, 한 바퀴 돌아 다음 내 차례가 오면 학교가 쿵 떨어집니다. 그때 그 칸에 말이 하나라도 있는 상대는 탈락! (내 말은 무사, 다른 사람들은 한 번씩 피할 기회가 있음)',use:1},
 {id:'laser',tag:'g',icon:'🔦',name:'레이저 포인터',d:'1회: 레이저를 쏩니다! 판 위의 모든 상대 말이 빨간 점을 쫓아 무작위 한 칸으로 우르르 몰려갑니다. (고양이 계열)',use:1},
 {id:'liquid',tag:'g',icon:'🫗',name:'고양이는 액체',d:'내 말이 잡히면 집에 가지 않고 녹아서 잡은 말에 스며듭니다. 그 말이 움직이면 같이 따라가고, 그 말이 골인하면 내 말도 같이 골인! (고양이 계열)'},
 {id:'schrod',tag:'g',icon:'📦',name:'슈뢰딩거의 고양이',d:'2회: 판 위 내 말 무리를 상자에 넣습니다(판에서 사라짐). 다음 라운드가 끝날 때 상자를 열면 50% 확률로 살아서 바로 골인, 50% 확률로 집으로! (고양이 계열)',use:2,tg:'own'},
 {id:'cup',tag:'g',icon:'🥛',name:'컵 떨구기',d:'턴마다 한 번: 고양이는 이유 없이 떨굽니다. 판 위의 말 하나(누구 것이든, 내 것일 수도!)를 무작위로 툭 쳐서 3칸 뒤로 떨어뜨립니다. (고양이 계열)',perTurn:1},
 {id:'zoomies',tag:'g',icon:'💨',name:'우다다',d:'내 턴이 시작될 때마다 40% 확률로 판 위 내 말 하나가 갑자기 우다다! 무작위로 1~5칸 달려갑니다(가다가 상대 말을 밟으면 잡음). (고양이 계열)'},
 {id:'fish',tag:'g',icon:'🐟',name:'생선 가게',d:'얻는 즉시 판 위 4칸에 생선 🐟이 놓입니다. 내 말이 생선 칸에 멈추면 냠! 한 번 더 던지고, 생선 3마리를 먹으면 승리! 상대 말이 멈추면 훔쳐 먹어 사라지고, 라운드마다 하나씩 다시 채워집니다. (고양이 계열)'},
 {id:'kitten',tag:'g',icon:'🐈',name:'냥줍 입양',d:'1회: 상대 한 명에게 길고양이 말을 입양시킵니다! 그 사람은 말이 하나 늘어나서 고양이 말까지 골인해야 이길 수 있습니다. (고양이 계열)',use:1,tg:'opp'},
 {id:'bully',tag:'g',icon:'😼',name:'냥아치',d:'1회: 상대 한 명을 집사로 삼습니다. 3라운드 동안 그 사람이 던져서 나온 도·개는 간식으로 상납되어 내 것이 됩니다(그 사람은 못 씀). (고양이 계열)',use:1,tg:'opp'},
 {id:'catgift',tag:'g',icon:'🎀',name:'고양이 대소동',d:'1회: 모든 상대에게 고양이를 한 마리씩 선물합니다! 받은 사람은 고양이 증강이 하나 생깁니다. 조심: 고양이 계열이 3개 모이면 그 사람이 이깁니다. (고양이 계열)',use:1},
 {id:'raiddragon',tag:'g',icon:'🐉',name:'레이드: 드래곤',use:1,d:'1회: 하늘을 날아다니는 🐉 드래곤 등장! 가끔 급강하해서 땅을 찍습니다. 윷놀이를 멈추고 아직 게임 중인 모두가 🤠 카우보이가 되어 힘을 합쳐 싸우는 3D 레이드(120초). 드래곤은 체력이 엄청 많고 불덩이를 뿜고 땅을 찍습니다. 성공하면 모두 앞선 말 3칸 전진 + 피해량 1등(MVP) 말 1개 즉시 골인, 실패하면 모두 앞선 말이 집으로.'},
 {id:'raiddevil',tag:'g',icon:'😈',name:'레이드: 수석 악마',use:1,d:'1회: 데블데블의 진짜 보스 😈 수석 악마 강림! 모두 🤠 카우보이가 되어 힘을 합쳐 싸우는 3D 레이드(120초). 수석 악마는 보라색 마탄을 빠르게 쏘고 멀리 있으면 순간이동해서 다가옵니다. 성공하면 모두 앞선 말 3칸 전진 + MVP 말 1개 즉시 골인, 실패하면 모두 앞선 말이 집으로.'},
 {id:'leadbar',tag:'g',icon:'✏️',name:'송현도: 샤프심 결계',use:1,d:'1회: 샤프심 결계 발동! 윷놀이를 멈추고 모두가 번갈아 가며 미니게임: 샤프심 2개 사이 좁은 틈으로 📒 노트를 손가락으로 끌어 빼내세요. 샤프심에 닿거나 너무 세게 당기면 뚝! 실패하면 다음 사람 차례(틈이 점점 좁아짐). 처음 성공한 사람이 📕 비법노트 = 다음 차례에 모 3개!'},
 {id:'hotbomb',tag:'g',icon:'🧨',name:'폭탄 돌리기',use:1,tg:'opp',d:'1회: 고른 상대에게 💣 폭탄을 넘기며 폭탄 돌리기 시작! 폭탄은 누구의 차례든 차례가 시작될 때마다 심지가 줄어들고(남은 길이는 아무도 모름, 4~9), 터지는 순간 들고 있던 사람의 판 위 말이 전부 집으로 가고 한 턴 쉽니다. 폭탄을 든 사람은 자기 차례에 한 번 다른 사람에게 넘길 수 있습니다. 차례가 먼 사람에게 넘기는 게 전략!'},
 {id:'honey',tag:'g',icon:'🍯',name:'허니콤보',use:1,d:'1회: 내 차례에 사용하면 모두 그 자리에 멈춰서 끝말잇기를 합니다! 차례마다 15초 안에 앞 단어의 끝 글자로 시작하는 2글자 이상 명사를 입력(두음법칙 가능·같은 단어 금지). 못 이으면 탈락, 마지막 1명까지. 꼴등(가장 먼저 탈락)은 게임에서 탈락, 1등은 말 1개가 즉시 골인합니다.'},
 {id:'slot',tag:'g',icon:'🎰',name:'슬롯콤보',d:'지속: 내 윷 결과가 슬롯머신 릴처럼 3칸씩 쌓입니다. 같은 결과 3연속이면 💰잭팟: 앞선 말 즉시 골인! 도→개→걸 / 개→걸→윷 / 걸→윷→모 순서로 나오면 🎰스트레이트: 한 번 더 던지기. 콤보가 터지면 릴이 비워집니다.'},
 {id:'hitcombo',tag:'g',icon:'🥊',name:'연타콤보',d:'지속: 상대 말을 잡을 때마다 콤보가 쌓입니다(잡지 못한 채 내 차례가 지나가면 0). 2콤보: 한 번 더 던지기! 3콤보: 💥콤보 피니시 — 판 위 모든 상대 말이 3칸 뒤로 날아갑니다(콤보 초기화).'},
 {id:'chain',tag:'g',icon:'⛓️',name:'체인콤보',d:'지속: 내 말을 2개 이상 업고 움직이면 체인으로 연결됩니다. 체인 말은 지나가는 칸의 상대 말까지 전부 잡고, 업은 말이 3개 이상이면 모든 결과 2칸 더 갑니다.'},
 {id:'comboking',tag:'x',icon:'🔥',name:'콤보의 왕',d:'콤보 증강 3개를 모아 콤보의 왕이 되었습니다!! 얻는 즉시 💥 콤보 폭발: 판 위 모든 상대 말 5칸 뒤로. 이후 모든 결과 1칸 더, 내 턴마다 한 번 더 던지기, 지나가는 칸의 상대 말도 전부 잡고, 아무도 나를 잡을 수 없습니다.'},
 {id:'cheatday',tag:'g',icon:'🍰',name:'송현도: 치팅 데이',use:1,d:'1회: "오늘은 치팅 데이!" 지금 차례부터 내 차례 3번 동안 모든 결과가 2배로 움직입니다(빽도 제외). 단, 부작용: 치팅 데이가 끝나면 폭식 후유증 — 판 위 내 말이 전부 5kg 찌고 식곤증으로 다음 차례를 한 번 쉽니다.'},
 {id:'sleep',tag:'g',icon:'😴',name:'송현도: 수업 시간 숙면',perTurn:1,d:'지속: 윷을 던지기 전에 "잠자기"를 누르면 이번 차례를 자면서 넘기고 꿈 게이지 +1. 게이지 3이 모이면 다음 차례에 번쩍 깨어나 앞선 말 6칸 전진 + 한 번 더 던지기! 단, 잘 때마다 20% 확률로 선생님한테 걸려 게이지 0 + 앞선 말 집으로.'},
 {id:'reroll',tag:'g',icon:'🎲',name:'송현도: 롤체 리롤',use:1,d:'1회: "리롤 간다!" 모든 상대의 증강 하나씩이 무작위 증강으로 바뀌고, 나는 새 증강 1개를 공짜로 얻습니다. 단, 부작용: 25% 확률로 티어 강등 — 내 증강 하나도 무작위로 바뀝니다.'},
 {id:'pigking',tag:'g',icon:'🐗',name:'송현도: 돼지왕',use:1,d:'1회: 내 차례에 사용하면 윷놀이를 잠깐 멈추고 보스전 시작! 나는 엄청 크고 강력한 🐷 돼지왕(체력 많음·땅 찍기 범위 공격·돌진, 상대 인원이 많을수록 체력·공격력·범위·속도가 더 세짐, 🐖 미니돼지 3마리 소환 특수공격, 1인칭/3인칭)이 되고, 나머지 모두는 🤠 카우보이가 되어 직접 조종하며 나를 물리쳐야 합니다(100초). 카우보이들이 돼지왕을 쓰러뜨리면 내 말이 3개 늘어나고, 돼지왕이 카우보이를 전멸시키거나 버티면 즉시 내 말 2개가 골인합니다.'},
 {id:'songdom',tag:'g',icon:'🌀',name:'송현도: 영역전개',use:1,d:'1회: "영역전개!" 윷판이 7×7 동물 체스판으로 바뀌고, 아직 게임 중인 모두가 동물로 변해 차례대로 직접 조종하며 싸웁니다. 나는 🐷 송현도 돼지(체력 3·주변 1칸+직선 2칸 돌진), 상대는 🐯호랑이·🐴말·🐘코끼리·🐻곰·🐰토끼 중 하나(체력 2, 체스처럼 각자 움직임이 다름). 상대 칸으로 가면 공격(체력 -1, 쓰러뜨리면 그 칸 차지). 끝까지 남은 동물이 승리: 승자는 앞선 말 5칸 전진, 나머지는 앞선 말이 집으로.'},
 {id:'songking',tag:'x',icon:'🐷',name:'송현도의 왕',perTurn:1,tg:'kind',d:'송현도 증강 3개를 모아 진짜 송현도가 강림했습니다!! 얻는 즉시 내 말이 전부 10kg 돼지 🐷로 변신하고(잡히면 튕겨냄·지나가며 깔아뭉갬) 상대 모두 한 턴 쉼. 이후 매 턴: 윷 결과를 직접 정하고(선생님한테 절대 안 걸림), 한 번 더 던지며, 모든 결과 1칸 더. 뒷공부·훔쳐보기도 다시는 걸리지 않고 손가락도 안 아픕니다.'},
 {id:'peek',tag:'g',icon:'👀',name:'송현도: 훔쳐보기',perTurn:1,d:'지속: 내 차례마다 다음에 나올 윷 결과를 미리 훔쳐봅니다(나만 보임). 마음에 안 들면 턴마다 1번 바꿀 수 있습니다(새 결과로 다시 훔쳐봄). 단, 바꿀 때마다 15% 확률로 걸려서 📓 데스노트에 이름이 적힙니다: 내 말 1개가 판 가운데에 끌려가 1턴 동안 갇히고, 이번 턴은 끝납니다.'},
 {id:'gungame',tag:'end',icon:'🔫',name:'총게임',d:'4인 게임·10라운드 마무리 전용! 얻는 즉시 윷놀이를 멈추고 아직 게임 중인 모든 플레이어가 🤠 체스 카우보이가 되어 직접 조작하는 총싸움(FPS)을 시작합니다. 마지막까지 살아남은 순서대로 최종 순위가 결정되고 게임이 끝납니다.'},
 {id:'diet',tag:'g',icon:'🍗',name:'다이어트 현도: 하겠냐',d:'"오늘부터 다이어트!" 내 턴이 시작될 때마다 다이어트에 도전합니다. 🥗 성공(20%): 판 위 내 말이 모두 3kg 빠지고 이번 턴 모든 결과 1칸 더! 🍗 실패(80%) "하겠냐?": 야식을 먹고 판 위 내 말이 모두 2kg 찝니다. (5kg 넘으면 잡혀도 튕겨내고, 10kg면 돼지로 변신해 능력을 얻습니다)'},
 {id:'songhd',tag:'g',icon:'🤕',name:'송현도: 롤체의 아픈 손가락',d:'롤체만 하면 손가락이 아파요… 💔 연패 보너스: 라운드가 끝날 때 내가 꼴찌(골인한 말이 가장 적음)면 연패 스택 +1, 내 턴이 시작될 때 스택에 따라 보상(1 도 · 2 개 · 3 걸 · 4 이상 윷)을 받습니다. 꼴찌를 벗어나면 스택 초기화. 🤕 아픈 손가락: 윷을 던질 때 15% 확률로 손가락이 미끄러져 빽도가 나옵니다. 👑 천세혁(롤체의 왕)이 판에 있으면 롤체 친구 버프로 연패 스택이 2배로 쌓입니다.'},
 {id:'jty',tag:'g',icon:'💥',name:'전태연: 호남제일고 폭파',d:'1회: 호남제일고가 폭파됩니다! 가운데 방과 그 주변 칸이 터져서 거기 있던 상대 말은 모두 집으로. 그 자리에서 기간제 교사 3명(👨‍🏫)의 반란이 시작됩니다: 라운드마다 교사들이 가장 가까운 상대 말을 향해 2칸씩 쫓아가 잡고, 교사 칸에 멈춘 상대 말도 잡힙니다. 기간제라서 4라운드 뒤 계약 만료로 사라집니다.',use:1},
 {id:'songkg',tag:'g',icon:'🐷',name:'송현도: 무거운 말',d:'내 말은 움직일 때마다 1kg씩 무거워집니다(말 위에 무게 표시). 5kg이 넘은 말은 상대가 잡으려 하면 튕겨내서, 오히려 잡으러 온 말이 2칸 뒤로 날아갑니다. 10kg이 되면 돼지 🐷로 변신! 돼지는 지나가는 칸의 상대 말을 모두 깔아뭉개 잡습니다. 잡혀서 집에 가면 무게는 0으로.'},
 {id:'palm',tag:'g',icon:'🫸',name:'장풍',d:'1회: 내 가장 앞선 말에서 앞쪽으로 장풍! 앞 2칸 안의 상대 말이 모두 집으로 날아갑니다. 이 증강을 얻을 때 1등 상대는 정석준, 2등 상대는 배기범이 됩니다(상대가 한 명이면 그 사람이 둘 다라서, 그 사람 말 2개 이상을 한 방에 날려야 함). 장풍 한 방에 정석준과 배기범을 모두 날려버리면 1타 강사에 올라 승리!',use:1},
 {id:'kingdh',tag:'x',icon:'👑',name:'윤리의 왕 김동현',d:'사상가 증강 3개를 모아 윤리의 왕 김동현이 강림했습니다!! 얻는 즉시 판 위 상대 말 전부 + 상대마다 골인한 말 2개씩 집으로 + 상대 모두 한 턴 쉼, 내 판 위 말은 5칸 전진. 이후 내 말은 모든 결과에서 1칸 더 가고, 아무도 내 말을 잡을 수 없으며, 내 턴마다 두 번 더 던집니다.'},
 {id:'newton',tag:'g',icon:'🍎',name:'뉴턴: 만유인력',d:'1회: 사과가 떨어지듯 판 위의 모든 말(누구 것이든)이 가운데 방으로 끌려 떨어집니다! 다음에 가운데에 멈추는 사람이 한꺼번에 잡을 수 있어요. (과학자 · 3개 모으면 과학의 왕)',use:1},
 {id:'tesla',tag:'g',icon:'⚡',name:'테슬라: 테슬라 코일',d:'내 말이 멈출 때마다 그 칸과 같은 줄(직선) 위에 있는 상대 말 하나에 번개가 튀어 2칸 뒤로 밀려납니다. (과학자 · 3개 모으면 과학의 왕)'},
 {id:'curie',tag:'g',icon:'☢️',name:'퀴리: 방사능',d:'1회: 내 말 무리 하나가 3라운드 동안 방사능을 띱니다. 라운드가 끝날 때마다 그 말과 같은 칸이나 바로 옆 칸에 있는 상대 말은 모두 집으로! (과학자 · 3개 모으면 과학의 왕)',use:1,tg:'own'},
 {id:'heis',tag:'g',icon:'❓',name:'하이젠베르크: 불확정성',d:'내 말의 위치는 확률로만 존재합니다. 상대가 내 말을 잡으려 하면 50% 확률로 사실 1칸 앞에 있었던 걸로 밝혀져 안 잡힙니다. (과학자 · 3개 모으면 과학의 왕)'},
 {id:'darwin',tag:'g',icon:'🐒',name:'다윈: 진화론',d:'적자생존! 내 말이 잡힐 때마다 진화 +1. 진화 3번이면 내 말이 진화를 마쳐 이후 모든 결과에서 1칸 더 갑니다. (과학자 · 3개 모으면 과학의 왕)'},
 {id:'einstein',tag:'g',icon:'🌌',name:'아인슈타인: 상대성이론',d:'1회: 시간 팽창! 3라운드 동안 내 시간만 빨라져서 내 턴마다 한 번 더 던집니다. (과학자 · 3개 모으면 과학의 왕)',use:1},
 {id:'galileo',tag:'g',icon:'🔭',name:'갈릴레이: 그래도 지구는 돈다',d:'이 증강이 있는 동안 라운드가 끝날 때마다 판 위의 모든 말(누구 것이든)이 1칸씩 저절로 앞으로 돕니다. (골인 직전에서는 멈춤) (과학자 · 3개 모으면 과학의 왕)'},
 {id:'edison',tag:'g',icon:'💡',name:'에디슨: 99% 노력',d:'천재는 1% 영감과 99% 노력! 내가 윷을 던질 때마다 노력 +1, 노력 8번마다 영감이 번쩍해서 모를 하나 얻습니다. (과학자 · 3개 모으면 과학의 왕)'},
 {id:'pasteur',tag:'g',icon:'🧫',name:'파스퇴르: 저온 살균',d:'1회: 판을 싹 살균합니다! 함정·보상·똥·불·폴리스·털실·생선·사신·기간제 교사·학교 낙하 예고 등 판 위의 모든 물체가 사라집니다. (과학자 · 3개 모으면 과학의 왕)',use:1},
 {id:'faraday',tag:'g',icon:'🧲',name:'패러데이: 전자기 유도',d:'내 말이 지나가는 칸마다 전기가 1씩 충전됩니다. 전기 6마다 다음 턴에 개를 하나 받습니다. (과학자 · 3개 모으면 과학의 왕)'},
 {id:'wegener',tag:'g',icon:'🌋',name:'베게너: 대륙 이동',d:'1회: 대륙이 갈라져 이동합니다! 판이 좌우로 뒤집혀 모든 말과 물체의 위치가 거울처럼 바뀝니다. (과학자 · 3개 모으면 과학의 왕)',use:1},
 {id:'turing',tag:'g',icon:'🤖',name:'튜링: 튜링 테스트',d:'1회: 상대 한 명이 기계인지 검사합니다. 그 사람이 다음에 던지는 3번은 기계처럼 항상 도만 나옵니다. (과학자 · 3개 모으면 과학의 왕)',use:1,tg:'opp'},
 {id:'fleming',tag:'g',icon:'🦠',name:'플레밍: 우연한 발견',d:'턴마다 한 번: 실험을 합니다. 30% 확률로 페니실린급 대발견 — 윷 1개! 70%는 곰팡이만 핌. (과학자 · 3개 모으면 과학의 왕)',perTurn:1},
 {id:'pavlov',tag:'g',icon:'🔔',name:'파블로프: 조건반사',d:'다른 사람이 윷이나 모를 던질 때마다 종소리가 울려 침이 고입니다… 그때마다 나는 다음 턴에 도를 하나 받습니다. (과학자 · 3개 모으면 과학의 왕)'},
 {id:'sciking',tag:'x',icon:'🫸',name:'과학의 왕 장풍',d:'과학자 증강 3개를 모아 과학의 왕 장풍이 강림했습니다!! 얻는 즉시 판 위 상대 말 전부를 장풍으로 날려 집으로 + 상대 모두 한 턴 쉼, 내 판 위 말은 5칸 전진. 이후 내 턴마다 자동 장풍(가장 앞선 내 말 앞 4칸의 상대 말 집으로), 모든 결과 1칸 더, 아무도 내 말을 못 잡고, 내 턴마다 한 번 더 던집니다.'},
 {id:'catking',tag:'x',icon:'🐕',name:'고양이의 왕',d:'고양이 계열 3마리를 모아 고양이의 왕이 되었습니다!! 내 말이 모두 개냥이🐕로 변해 학살을 시작합니다: 얻는 즉시 판 위 상대 말 전부 물어뜯겨 집으로, 상대 모두 한 턴 쉼. 이후 개냥이는 지나가는 칸의 상대 말까지 전부 잡아먹고, 모든 결과 1칸 더, 아무도 못 잡으며, 내 턴마다 한 번 더 던집니다.'},
 {id:'tft',tag:'g',icon:'👑',name:'천세혁: 롤체의 왕(2등)',d:'롤토체스의 왕(근데 2등)이 강림합니다! 얻는 즉시 골드 5. 💰 내가 던져서 도·개·걸이 나오면 1골드, 윷은 2골드, 모는 4골드. 상대 말을 잡으면 킬 골드 2. 라운드마다 2등의 설움(내가 1등이 아니면 +1). 🛒 턴마다 한 번 상점에서 윷 결과를 사서 바로 씁니다 (빽도·도 2 · 개 3 · 걸 4 · 윷 7 · 모 10골드). ⭐ 같은 결과를 3번 사면 3성 완성 — 그 결과를 3개 한 번에!',perTurn:1,tg:'kind'},
 {id:'chess',tag:'g',icon:'♟️',name:'천세혁: 체스판',d:'얻는 즉시 모든 사람의 말이 체스 말로 변합니다! 사람마다 ♚킹 1개와 ♛퀸·♜룩·♞나이트. ♚킹: 한 번에 최대 2칸만 가고, 잡히면 그 사람은 즉시 탈락! ♛퀸: 항상 1칸 더 갑니다. ♜룩: 지나가는 칸의 상대 말을 모두 쓸어서 잡습니다. ♞나이트: 도가 나오면 L자로 뛰어 3칸 갑니다.'},
 // 1라운드 전용
 {id:'exch',tag:'start',icon:'⚖️',name:'등가교환',d:'내 말이 3개가 되고 윷가락 3개로 던집니다. (윷은 안 나오고 모·걸이 잘 나옴)'},
 {id:'fast',tag:'start',icon:'⏩',name:'스피드 게임',d:'모든 플레이어의 말이 2개가 되고, 내 말은 도·개 자리에서 시작합니다.'},
 {id:'piggy',tag:'start',icon:'🎒',name:'업고 놀자',d:'내 말 모두가 업힌 채 도 자리에서 시작합니다.'},
 {id:'alone',tag:'start',icon:'👑',name:'유아독존',d:'판 위에 말 무리가 내 것 하나뿐이면 승리합니다.'},
 {id:'catlover',tag:'start',icon:'😺',name:'애묘인',d:'누구든 고양이 증강을 가지고 있으면 승리합니다. (고양이 계열)'},
 {id:'bear',tag:'start',icon:'🧄',name:'웅녀',d:'판 위 무작위 칸에 마늘 4개가 생깁니다. 내 말로 모두 밟으면 승리합니다.'},
 {id:'kim',tag:'start',icon:'🛺',name:'김첨지',d:'내 말 하나가 김첨지가 됩니다. 김첨지가 내 턴 6번 안에 골인하면 승리합니다.'},
 {id:'party',tag:'start',icon:'🎪',name:'함정 파티',d:'판에 함정 5개와 보상 3개가 생깁니다. 함정에 멈춘 상대 말은 집으로, 보상에 멈춘 말은 3칸 더 갑니다.'},
 // 6라운드 전용
 {id:'s777',tag:'mid',icon:'🎰',name:'777',d:'한 턴에 같은 결과가 3번 나오면 승리합니다.'},
 {id:'nofriend',tag:'mid',icon:'🥲',name:'나만 친구 없어',d:'이제부터 다른 모든 플레이어에게 한 번씩 잡히면 승리합니다.'},
 {id:'coup',tag:'mid',icon:'⚔️',name:'무신정변',d:'이제부터 상대 말을 4개 잡으면 승리합니다.'},
 {id:'treason',tag:'mid',icon:'🗝️',name:'역모',d:'나보다 골인한 말이 많은 사람의 말을 잡으면 한 번 더 던집니다.'},
 {id:'halt',tag:'mid',icon:'⛔',name:'잠깐!',d:'얻는 즉시 상대들의 가장 앞선 말 무리 하나를 2라운드 동안 못 움직이게 합니다.'},
 {id:'peace',tag:'mid',icon:'🕊️',name:'평화 협정',d:'나는 상대 말을 잡을 수 없고, 어떤 방법으로도 잡히지 않습니다.'},
 {id:'gambler',tag:'mid',icon:'🃏',name:'도박사',d:'다음에 상대 말을 잡을 사람을 예측합니다. (나 포함) 맞으면 다음 내 턴에 모 2개를 받습니다.',use:1,tg:'anyp'},
 // 10라운드 전용
 {id:'plan',tag:'end',icon:'📜',name:'계획대로',d:'이 판의 최종 순위를 1위부터 끝까지 예측합니다. 끝났을 때 순위가 모두 맞으면, 기존 순위를 모두 없애고 나 혼자 승리합니다.',use:1,tg:'order'},
 {id:'bronze',tag:'end',icon:'🥉',name:'동메달도 잘한 거야',d:'얻는 즉시 3위가 되어 판에서 빠집니다. (3명 이상일 때만 나옴)'},
 {id:'grail',tag:'end',icon:'🍷',name:'독이 든 성배',d:'던지기 3번을 얻습니다. 이번 턴에 모가 나오면 탈락합니다.',use:1},
 {id:'lastdance',tag:'end',icon:'💃',name:'라스트 댄스',d:'던지기 2번을 얻고 이번 턴 이동이 2배가 됩니다. 이번 턴이 끝나면 탈락합니다.',use:1},
 {id:'comeback',tag:'end',icon:'🎁',name:'역전 찬스',d:'무작위 범용 증강 4개를 얻습니다.'},
 {id:'echo',tag:'end',icon:'🔁',name:'메아리',d:'지금부터 모든 플레이어가 턴을 두 번씩 합니다.'},
 {id:'marathon',tag:'end',icon:'🏃',name:'마라토너',d:'집에 있는 내 말 하나가 마라토너가 됩니다. 마라토너가 골인하면 승리합니다.',use:1},
 {id:'duel',tag:'end',icon:'🤺',name:'승부다!',d:'상대 한 명을 고릅니다. 그 사람이 자기 턴 3번 안에 말을 골인시키지 못하면 탈락, 골인시키면 내가 탈락합니다.',use:1,tg:'opp'},
 {id:'domain',tag:'end',icon:'🌌',name:'영역 전개',d:'판 위 내 말 하나를 못 움직이게 묶습니다. 내 턴 2번 동안 살아남으면 승리, 잡히면 탈락합니다.',use:1,tg:'own'},
 {id:'cannibal',tag:'end',icon:'🍖',name:'카니발리즘',d:'내 말끼리 업히지 않고 서로 잡을 수 있습니다. 내 말을 잡으면 한 번 더 던집니다.'}];
const AUG={};AUGS.forEach(a=>AUG[a.id]=a);
const CATS=['cat','cat_all','cat_me','catlover','laser','liquid','schrod','cup','zoomies','fish','kitten','bully','catgift'];// 고양이 계열: 3개 모으면 시너지 승리 (착각으로 고양이가 된 증강도 셈)
const isCat=a=>CATS.includes(a.id)||!!(a.off&&a.until);
const TYPEICON={kitty:'🐈',van:'🚩',pawn:'♟️',kim:'🛺',mara:'🏃',cult:'🕯️',peli:'🦤'};

/* ---- 기본 ---- */
function rnd(G){G.seed=(Math.imul(G.seed^(G.seed>>>15),2246822519)+0x9e3779b9)>>>0;G.seed=(G.seed^(G.seed>>>13))>>>0;return G.seed/4294967296}
const pickR=(G,a)=>a[Math.floor(rnd(G)*a.length)];
function fx(G,t,n,c){G.fxN=(G.fxN||0)+1;G.fx=(G.fx||[]).concat([{t,n,c:c||1,id:G.fxN}]).slice(-8)}
function addLog(G,t){G.log.push(t);if(G.log.length>80)G.log.shift()}
function has(G,s,id){return G.seats[s].aug.some(a=>a.id===id&&!a.off)}
const alive=G=>G.seats.map((x,i)=>i).filter(i=>!G.seats[i].out&&!G.seats[i].done);
const onBoard=p=>p.n!=='H'&&p.n!=='F';
function schoolDrop(G){const Sc=G.school;G.school=null;Sc.n.forEach(n=>fx(G,'kill',n,1));addLog(G,`🏫 쿵!! ${G.seats[Sc.by].name}이(가) 떨어뜨린 신흥고가 낙하했습니다!`);alive(G).forEach(o=>{if(o===Sc.by||G.phase==='over')return;const x=G.seats[o];if(x.pieces.some(p=>onBoard(p)&&Sc.n.includes(p.n))){addLog(G,`🏫 ${x.name}의 말이 신흥고에 깔렸습니다!`);eliminate(G,o,'🏫 신흥고에 깔렸습니다 (양수민)')}});}
function lockeCheck(G){alive(G).forEach(L=>{if(!has(G,L,'locke'))return;const mine=G.seats[L].pieces.filter(onBoard).map(p=>p.n);if(!mine.length)return;G.seats.forEach((x,o)=>{if(o===L||x.out)return;x.pieces.forEach((q,k)=>{if(q.crim!==L||!onBoard(q))return;if(LINES.some(l=>l.includes(q.n)&&mine.some(n=>n!==q.n&&l.includes(n)))){sendHome(G,o,k);fx(G,'kill',q.n||'C',1);addLog(G,`⚖️ 재판관 ${G.seats[L].name}: ${x.name}의 전과자 말을 체포해 집으로 보냅니다!`)}})})})}
function frontK(G,o){const x=G.seats[o];let k=-1,d=99;x.pieces.forEach((p,i)=>{if(onBoard(p)&&distFin(p.n)<d){d=distFin(p.n);k=i}});return k}
function pushBack(G,o,g,n){const st=G.seats[o];let cur=st.pieces[g[0]].n;for(let i=0;i<n&&cur!=='H';i++){if(cur==='o0'){cur='H';break}cur=backOf({n:cur,prev:null})}g.forEach(k=>{const q=st.pieces[k];q.n=cur;q.prev=null});return cur}
function newPiece(){return{n:'H',prev:null,t:'',sh:0,lock:0,asn:0,dom:0}}
function newGame(players,seed){
 const G={v:2,seed:(seed>>>0)||1,seats:players.map((p,i)=>({name:p.name,ai:!!p.ai,color:COLORS[i],cname:CNAMES[i],
  pieces:Array.from({length:PIECES},newPiece),aug:[],offers:null,used:{},skip:0,bankRes:[],out:false,sticks:4,
  st:{kills:0,gae:0,geol:0,thrown:{},killedBy:[],coupBase:-1,nfOn:false,bys:0,kimTurns:0,turns:0}})),
  order:0,turn:0,round:1,turnNo:0,phase:'pick',results:[],throws:0,turnRes:[],traps:{},rewards:{},poop:{},garlic:null,fires:{},marks:[],reaper:null,
  echo:false,echoSecond:false,duels:[],log:[],winner:null,ranks:players.map(()=>null),plans:[],props:[],bets:[],pickRound:1,picked:{},ev:0,lastThrow:null,force:{},snTurn:{},dance:-1,grail:-1};
 G.order=G.turn=Math.floor(rnd(G)*players.length);
 addLog(G,'게임 시작! 1라운드 증강을 고르세요.');startPick(G);return G}
function startPick(G){G.phase='pick';G.pickRound=G.round;G.picked[G.round]=1;
 const tag=G.round===1?'start':G.round===6?'mid':'end';
 G.seats.forEach((st,s)=>{if(st.out||st.done){st.offers=null;return}st.offers=offersFor(G,s,tag)});
 if(G.nunchi&&!G.nunchi.on&&!G.nunchi.done){const by=G.nunchi.by;const base=offersFor(G,alive(G).includes(by)?by:alive(G)[0],tag).filter(x=>x!=='redo');
  G.nunchi.on=true;G.nunchi.picks={};G.seats.forEach(st=>{if(st.offers)st.offers=base.slice()});addLog(G,'👀 눈치싸움! 모두에게 같은 선택지가 나왔습니다. 가장 많이 고른 증강은 무효가 됩니다.')}
 if(G.seats.every(x=>!x.offers))return beginTurn(G)}
function comboNum(G){return String(1+Math.floor(rnd(G)*9))}
function comboCard(G){const r=rnd(G);return r<.05?'=':r<.7?comboNum(G):['+','-','×','÷'][Math.floor(rnd(G)*4)]}
function comboEq(G){const c=G.combo.cells;if(Object.values(c).includes('='))return;const ks=Object.keys(c);c[ks[Math.floor(rnd(G)*ks.length)]]='='}
function comboGet(G,s,n){if(!G.combo||!G.combo.cells[n])return;const st=G.seats[s];st.cards=st.cards||[];const c=G.combo.cells[n];st.cards.push(c);G.combo.cells[n]=comboCard(G);comboEq(G);addLog(G,`🧮 ${st.name}: 카드 「${c}」 획득`)}
function comboEval(cards,seq){if(!Array.isArray(seq)||!seq.length||seq.length>21)return null;if(cards[seq[seq.length-1]]==='='&&Number.isInteger(seq[seq.length-1]))seq=seq.slice(0,-1);if(!seq.length||seq.some(i=>cards[i]==='='))return null;const used=new Set();let str='',ops=0,prevNum=false;
 for(const i of seq){if(!Number.isInteger(i)||i<0||i>=cards.length||used.has(i))return null;used.add(i);const c=cards[i];
  if(/^[0-9]$/.test(c)){str+=c;prevNum=true}else{if(!prevNum)return null;str+={'+':'+','-':'-','×':'*','÷':'/'}[c];ops++;prevNum=false}}
 if(!prevNum||!ops)return null;const tk=str.match(/\d+|[-+*/]/g);
 const nums=[],opsA=[];tk.forEach((t,i)=>{if(i%2===0)nums.push(+t);else opsA.push(t)});
 let a=[nums[0]],o2=[];for(let i=0;i<opsA.length;i++){const op=opsA[i],b=nums[i+1];if(op==='*')a[a.length-1]*=b;else if(op==='/'){if(b===0)return null;a[a.length-1]/=b}else{o2.push(op);a.push(b)}}
 let v=a[0];for(let i=0;i<o2.length;i++)v=o2[i]==='+'?v+a[i+1]:v-a[i+1];return v}
function aiFormula(cards,target){const EQ=cards.indexOf('=');if(EQ<0)return null;const N=cards.map((c,i)=>/[0-9]/.test(c)?i:-1).filter(i=>i>=0),O=cards.map((c,i)=>/[-+×÷]/.test(c)?i:-1).filter(i=>i>=0);let tries=0;
 for(const a of N)for(const o of O)for(const b of N){if(b===a)continue;const sq=[a,o,b];if(comboEval(cards,sq)===target)return sq.concat(EQ)}
 for(const a of N)for(const o of O)for(const b of N){if(b===a)continue;for(const o2 of O){if(o2===o)continue;for(const c of N){if(c===a||c===b)continue;if(++tries>40000)return null;const sq=[a,o,b,o2,c];const v=comboEval(cards,sq);if(v!=null&&Math.abs(v-target)<1e-9)return sq.concat(EQ)}}}return null}
function comboSubmit(G,s,seq){const st=G.seats[s];if(!G.combo||st.out||st.done||G.phase==='over'||G.phase==='pick')return false;const v=Array.isArray(seq)&&seq.length&&(st.cards||[])[seq[seq.length-1]]==='='?comboEval(st.cards||[],seq):null;
 const txt=(seq||[]).map(i=>(st.cards||[])[i]).join(' ');if(v==null||Math.abs(v-G.combo.target)>1e-9){addLog(G,`🧮 ${st.name}: ${txt} — 틀렸습니다.`);G.ev++;return true}
 addLog(G,`🧮 ${st.name}: ${txt} = ${G.combo.target}!`);win(G,s,`🧮 위치콤보: ${txt} = ${G.combo.target}`);if(G.phase!=='over'&&G.turn===s)endTurn(G);G.ev++;return true}
/* ---- 단어콤보 ---- */
const LETW='eeeeeeeeeeeaaaaaaaaaiiiiiiiiooooooooonnnnnnrrrrrrttttttllllssssuuuudddgggbbccmmppffhhvvwwyykjxqz';
const LVAL={a:1,b:3,c:3,d:2,e:1,f:4,g:2,h:4,i:1,j:8,k:5,l:1,m:3,n:1,o:1,p:3,q:10,r:1,s:1,t:1,u:1,v:4,w:4,x:8,y:4,z:10};
let WSET=null;function wordSet(){if(WSET)return WSET;if(typeof YUT_WORDS!=='undefined')return WSET=YUT_WORDS;try{WSET=require('./yut-words.js')}catch(e){WSET=null}return WSET}
function isWord(w){const W=wordSet();return!!W&&/^[a-z]{3,8}$/.test(w)&&W.has(w)}
function letterCard(G){return LETW[Math.floor(rnd(G)*LETW.length)]}
function wordsGet(G,s,n){if(!G.words||!G.words.cells[n])return;const st=G.seats[s];st.letters=st.letters||[];const c=G.words.cells[n];st.letters.push(c);G.words.cells[n]=letterCard(G);addLog(G,`🔤 ${st.name}: 알파벳 「${c.toUpperCase()}」 획득`)}
const WTYPE={fire:'fire flame flames burn blaze lava heat sun hell torch fiery inferno dragon phoenix volcano bomb blast explode',water:'water sea ocean rain wave flood river lake storm tsunami ice snow frost whale',grass:'tree wood forest leaf plant root grass vine flower seed jungle oak',metal:'sword iron steel gun blade knife axe armor shield tank cannon spear arrow bullet rifle hammer',beast:'lion tiger bear wolf shark bull eagle snake cobra gorilla rhino beast monster horse dog cat',volt:'bolt laser zap power energy robot thunder storm electric lightning',holy:'god king queen angel hero saint light heaven holy prince knight wizard',dark:'death ghost demon devil night dark evil curse poison virus zombie doom skull vampire witch',tiny:'ant bug egg baby mouse cup toy pea dot bee fly tiny small mini kid'};
const WTN={fire:'🔥불',water:'🌊물',grass:'🌳풀',metal:'⚔️강철',beast:'🦁야수',volt:'⚡전기',holy:'👑신성',dark:'💀어둠',tiny:'🐜꼬마',normal:'🔤보통'};
const WBEAT={fire:['grass','metal','tiny'],water:['fire','metal'],grass:['water','beast'],metal:['beast','grass','tiny'],beast:['tiny','dark'],volt:['water','metal','beast'],holy:['dark','beast'],dark:['holy','grass','tiny'],tiny:[],normal:[]};
const WVERB={fire:'태워버렸습니다',water:'집어삼켰습니다',grass:'휘감아 버렸습니다',metal:'베어버렸습니다',beast:'물어뜯었습니다',volt:'감전시켰습니다',holy:'심판했습니다',dark:'저주했습니다',tiny:'간지럽혀 쓰러뜨렸습니다',normal:'때려눕혔습니다'};
const WTMAP={};for(const k in WTYPE)WTYPE[k].split(' ').forEach(w=>{if(!WTMAP[w])WTMAP[w]=k});
function wordType(w){if(WTMAP[w])return WTMAP[w];for(const k in WTMAP)if(k.length>=4&&w.includes(k))return WTMAP[k];return'normal'}
function wordPow(w){const t=wordType(w);let p=w.length*3;for(const c of w)p+=LVAL[c]||1;if(t!=='normal')p+=t==='tiny'?-4:6;return p}
function wordBattle(G,a,b){const A=G.seats[a.s],B=G.seats[b.s],ta=wordType(a.w),tb=wordType(b.w);let pa=wordPow(a.w),pb=wordPow(b.w);
 const adA=WBEAT[ta].includes(tb),adB=WBEAT[tb].includes(ta);if(adA)pa*=1.6;if(adB)pb*=1.6;pa*=0.85+rnd(G)*0.3;pb*=0.85+rnd(G)*0.3;
 const aw=pa>=pb,W=aw?a:b,L=aw?b:a,tw=aw?ta:tb,adv=aw?adA:adB;
 const line=`${W.w.toUpperCase()}(${WTN[tw]})이(가) ${L.w.toUpperCase()}을(를) ${WVERB[tw]}!${adv?' 상성 우위!':''} (전투력 ${Math.round(aw?pa:pb)} vs ${Math.round(aw?pb:pa)})`;
 return{W,L,line,A:{name:A.name,w:a.w.toUpperCase(),t:WTN[ta],p:Math.round(pa)},B:{name:B.name,w:b.w.toUpperCase(),t:WTN[tb],p:Math.round(pb)}}}
function wordSubmit(G,s,seq){const st=G.seats[s];if(!G.words||st.out||st.done||G.phase==='over'||G.phase==='pick')return false;const L=st.letters||[];
 if(!Array.isArray(seq)||seq.length<3||seq.length>8||new Set(seq).size!==seq.length||seq.some(i=>!Number.isInteger(i)||i<0||i>=L.length))return false;
 const w=seq.map(i=>L[i]).join('');const wt=G.words.wait;if(wt&&(G.seats[wt.s].out||G.seats[wt.s].done))G.words.wait=null;
 if(!isWord(w)){addLog(G,`🔤 ${st.name}: 「${w.toUpperCase()}」 — 사전에 없는 단어입니다.`);G.ev++;return true}
 const mine=G.words.wait&&G.words.wait.s===s;if(mine&&G.words.wait.ws.length>=3){addLog(G,`🔤 ${st.name}: 단어는 3개까지 걸어둘 수 있습니다.`);G.ev++;return true}
 st.letters=L.filter((c,i)=>!seq.includes(i));
 if(!G.words.wait||mine){if(mine)G.words.wait.ws.push(w);else G.words.wait={s,ws:[w]};addLog(G,`🔤 ${st.name}: 1빠 제출! (${w.length}글자${mine?`, 걸어둔 단어 ${G.words.wait.ws.length}개`:''}) 2빠 제출자를 기다립니다.`);G.ev++;return true}
 const W1=G.words.wait,tb=wordType(w);const ex=x=>wordPow(x)*(WBEAT[wordType(x)].includes(tb)?1.6:1)/(WBEAT[tb].includes(wordType(x))?1.6:1);const best=W1.ws.slice().sort((a,b)=>ex(b)-ex(a))[0];
 const bt=wordBattle(G,{s:W1.s,w:best},{s,w});G.words.wait=null;G.showN=(G.showN||0)+1;G.show={t:'wbattle',id:G.showN,a:bt.A,b:bt.B,aw:bt.W.s===W1.s,win:G.seats[bt.W.s].name,line:bt.line};
 addLog(G,`⚔️ 단어 배틀! ${bt.A.name}「${bt.A.w}」${W1.ws.length>1?`(걸어둔 ${W1.ws.length}개 중 최강)`:''} vs ${bt.B.name}「${bt.B.w}」 — 🤖 AI 심판: ${bt.line}`);
 const ls=G.seats[bt.L.s];ls.letters=[];addLog(G,`🔤 ${ls.name}: 패배… 카드를 모두 잃고 다시 모읍니다.`);
 win(G,bt.W.s,`🔤 단어콤보: 「${bt.W.w.toUpperCase()}」로 단어 배틀 승리!`);if(G.phase!=='over'&&G.turn===s&&(st.done||st.out))endTurn(G);G.ev++;return true}
/* ---- 송현도 영역전개: 동물 체스 ---- */
const DOMN=7,DANI={pig:{i:'🐷',n:'송현도 돼지',hp:3},tiger:{i:'🐯',n:'호랑이',hp:2},horse:{i:'🐴',n:'말',hp:2},ele:{i:'🐘',n:'코끼리',hp:2},bear:{i:'🐻',n:'곰',hp:2},rabbit:{i:'🐰',n:'토끼',hp:2}};
const D8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],D4=D8.slice(0,4),DX=D8.slice(4);
function domAt(D,x,y){if(x<0||y<0||x>=DOMN||y>=DOMN)return'out';if(D.rocks.some(r=>r[0]===x&&r[1]===y))return'rock';for(const k in D.a){const a=D.a[k];if(a.hp>0&&a.x===x&&a.y===y)return+k}return null}
function domMoves(G,s){const D=G.dom,me=D.a[s];if(!me||me.hp<=0)return[];const out=[],add=(x,y)=>{const t=domAt(D,x,y);if(t==='out'||t==='rock'||t===s)return'stop';if(!out.some(m=>m[0]===x&&m[1]===y))out.push([x,y,t==null?0:1]);return t==null?'go':'stop'};
 const slide=(dirs,n)=>dirs.forEach(([dx,dy])=>{for(let i=1;i<=n;i++)if(add(me.x+dx*i,me.y+dy*i)==='stop')break});
 const an=me.an;if(an==='pig'){slide(D8,1);slide(D4,2)}else if(an==='tiger')slide(D8,2);else if(an==='horse'){[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].forEach(([dx,dy])=>add(me.x+dx,me.y+dy))}
 else if(an==='ele'){slide(DX,3);slide(D4,1)}else if(an==='bear')slide(D4,3);else if(an==='rabbit'){slide(D8,1);D4.forEach(([dx,dy])=>add(me.x+dx*2,me.y+dy*2))}
 return out}
function domStart(G,s){const ps=alive(G);if(ps.length<2)return false;const pool=['tiger','horse','ele','bear','rabbit'];for(let i=pool.length-1;i>0;i--){const j=Math.floor(rnd(G)*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
 const sp=[[3,0],[3,6],[0,3],[6,3]],a={};let pi=0;ps.forEach((o,i)=>{const an=o===s?'pig':pool[pi++];a[o]={x:sp[i][0],y:sp[i][1],an,hp:DANI[an].hp}});
 const rocks=[];for(let t=0;t<40&&rocks.length<5;t++){const x=1+Math.floor(rnd(G)*5),y=1+Math.floor(rnd(G)*5);if(x===3&&y===3)continue;if(!rocks.some(r=>r[0]===x&&r[1]===y)&&!Object.values(a).some(v=>v.x===x&&v.y===y))rocks.push([x,y])}
 const ord=ps.slice(ps.indexOf(s)).concat(ps.slice(0,ps.indexOf(s)));G.dom={by:s,ord,cur:0,round:1,a,rocks,out:[],id:(G.domN=(G.domN||0)+1),last:null};
 G.showN=(G.showN||0)+1;G.show={t:'sdomain',id:G.showN,who:G.seats[s].name};addLog(G,`🌀 ${G.seats[s].name}: 영역전개!!! 윷판이 동물 체스판으로 바뀝니다. ${ps.map(o=>DANI[a[o].an].i+G.seats[o].name).join(' · ')}`);return true}
function domTurn(G){const D=G.dom;return D?D.ord[D.cur]:-1}
function domAct(G,s,x,y){const D=G.dom;if(!D||domTurn(G)!==s)return false;const m=domMoves(G,s).find(v=>v[0]===x&&v[1]===y);if(!m)return false;const me=D.a[s],nm=G.seats[s].name;
 if(m[2]){const o=domAt(D,x,y),ta=D.a[o];ta.hp--;D.last={s,o,x,y,hit:1};if(ta.hp<=0){D.out.push(o);me.x=x;me.y=y;addLog(G,`🌀 ${DANI[me.an].i}${nm}이(가) ${DANI[ta.an].i}${G.seats[o].name}을(를) 쓰러뜨렸습니다!`)}else addLog(G,`🌀 ${DANI[me.an].i}${nm} → ${DANI[ta.an].i}${G.seats[o].name} 공격! (남은 체력 ${ta.hp})`)}
 else{me.x=x;me.y=y;D.last={s,x,y}}
 const live=D.ord.filter(o=>D.a[o].hp>0);if(live.length<=1)return domEnd(G),true;
 let n=0;do{D.cur=(D.cur+1)%D.ord.length;if(D.cur===0)D.round++;n++}while(D.a[D.ord[D.cur]].hp<=0&&n<10);
 if(D.round>14)domEnd(G);G.ev++;return true}
function domEnd(G){const D=G.dom;const live=D.ord.filter(o=>D.a[o].hp>0).sort((p,q)=>D.a[q].hp-D.a[p].hp);const order=live.concat(D.out.slice().reverse());const w=order[0];G.dom=null;
 G.showN=(G.showN||0)+1;G.show={t:'domend',id:G.showN,who:G.seats[w].name,an:DANI[D.a[w].an].i};addLog(G,`🌀 영역 붕괴! 승자: ${DANI[D.a[w].an].i}${G.seats[w].name} — 앞선 말 5칸 전진, 나머지는 앞선 말이 집으로.`);
 order.slice(1).forEach(o=>{const k=frontK(G,o);if(k>=0)groupOf(G,o,k).forEach(i=>sendHome(G,o,i))});
 const ws=G.seats[w];let k=frontK(G,w),g;if(k>=0)g=groupOf(G,w,k);else{k=ws.pieces.findIndex(p=>p.n==='H');g=k>=0?[k]:[]}
 if(g.length&&G.phase!=='over'){const t0=G.throws,r0=G.results.slice();doMove(G,w,g,walk(ws.pieces[g[0]].n,5),false);G.throws=t0;G.results=r0}G.ev++}
function domAuto(G,s){if(domTurn(G)!==s)return false;const D=G.dom,ms=domMoves(G,s);if(!ms.length){let n=0;do{D.cur=(D.cur+1)%D.ord.length;if(D.cur===0)D.round++;n++}while(D.a[D.ord[D.cur]].hp<=0&&n<10);if(D.round>14)domEnd(G);G.ev++;return true}
 const atk=ms.filter(m=>m[2]).sort((a,b)=>D.a[domAt(D,a[0],a[1])].hp-D.a[domAt(D,b[0],b[1])].hp);if(atk.length)return domAct(G,s,atk[0][0],atk[0][1]);
 const en=D.ord.filter(o=>o!==s&&D.a[o].hp>0).map(o=>D.a[o]);let best=null,bd=1e9;ms.forEach(m=>{const d=Math.min(...en.map(e=>Math.max(Math.abs(e.x-m[0]),Math.abs(e.y-m[1]))))+rnd(G)*.5;if(d<bd){bd=d;best=m}});return domAct(G,s,best[0],best[1])}
function slotSpin(G,s,k){const st=G.seats[s];st.reel=(st.reel||[]).concat(k).slice(-3);const R=st.reel;if(R.length<3)return addLog(G,`🎰 ${st.name}: [${R.join(' | ')}]`);
 if(R[0]===R[1]&&R[1]===R[2]){st.reel=[];let kk=frontK(G,s);if(kk<0)kk=st.pieces.findIndex(p=>p.n==='H');G.showN=(G.showN||0)+1;G.show={t:'jackpot',id:G.showN,who:st.name,k};addLog(G,`🎰💰 ${st.name}: [${R.join(' | ')}] 잭팟!!! 말 1개가 즉시 골인합니다!`);if(kk>=0){const p=st.pieces[kk];p.n='F';p.prev=null;delete p.lock;finished(G,s,[kk])}return}
 const ORD=['도','개','걸','윷','모'],i=ORD.indexOf(R[0]);if(i>=0&&R[1]===ORD[i+1]&&R[2]===ORD[i+2]){st.reel=[];G.throws++;addLog(G,`🎰 ${st.name}: [${R.join(' → ')}] 스트레이트! 한 번 더 던집니다.`);return}
 addLog(G,`🎰 ${st.name}: [${R.join(' | ')}]`)}
/* ---- 허니콤보: 끝말잇기 ---- */
let KOD=null;function koDict(){if(KOD)return KOD;let A=null;if(typeof KO_WORDS!=='undefined')A=KO_WORDS;else if(typeof require==='function'){try{A=require('./ko-words.js')}catch(e){}}if(!A)return null;const set=new Set(A),by={};A.forEach(w=>{(by[w[0]]=by[w[0]]||[]).push(w)});return KOD={set,by,all:A}}
function dueum(c){const code=c.charCodeAt(0)-0xAC00;if(code<0||code>11171)return[c];const cho=Math.floor(code/588),jung=Math.floor(code%588/28),jong=code%28,mk=ch=>String.fromCharCode(0xAC00+ch*588+jung*28+jong);
 if(cho===5){if([2,6,7,12,17,20].includes(jung))return[c,mk(11)];if([0,1,8,11,13,18].includes(jung))return[c,mk(2)]}if(cho===2&&[6,12,17,20].includes(jung))return[c,mk(11)];return[c]}
function wcNeed(G){const w=G.wc.last;return dueum(w[w.length-1])}
function wcTurn(G){return G.wc?G.wc.ord[G.wc.cur]:-1}
function honeyStart(G,s){const D=koDict();const ps=alive(G);if(ps.length<2)return false;let first='사과';if(D){for(let t=0;t<50;t++){const w=D.all[Math.floor(rnd(G)*D.all.length)];if(w.length===2&&(D.by[w[1]]||[]).length>40){first=w;break}}}
 const ord=ps.slice(ps.indexOf(s)).concat(ps.slice(0,ps.indexOf(s)));G.wc={ord,cur:0,last:first,used:[first],chain:[[-1,first]],out:[],id:(G.wcN=(G.wcN||0)+1),rd:0,by:s,msg:''};
 G.showN=(G.showN||0)+1;G.show={t:'honey',id:G.showN,who:G.seats[s].name};addLog(G,`🍯 ${G.seats[s].name}: 허니콤보!!! 모두 멈춰서 끝말잇기 시작 — 첫 단어 「${first}」`);return true}
function wcNext(G){const W=G.wc;let n=0;do{W.cur=(W.cur+1)%W.ord.length;if(W.cur===0)W.rd++;n++}while(W.out.includes(W.ord[W.cur])&&n<10)}
function wcFail(G,s,why){const W=G.wc;W.out.push(s);W.msg=`❌ ${G.seats[s].name} 탈락 (${why})`;addLog(G,`🍯 ${G.seats[s].name}: ${why} → 끝말잇기 탈락!`);const live=W.ord.filter(o=>!W.out.includes(o));if(live.length<=1)return wcEnd(G);wcNext(G);G.ev++;return true}
function wcAct(G,s,w){const W=G.wc;if(!W||wcTurn(G)!==s)return false;w=String(w||'').trim();const D=koDict();
 if(!/^[가-힣]{2,8}$/.test(w)){W.msg=`⚠️ ${G.seats[s].name}: 한글 2글자 이상 단어를 입력하세요`;G.ev++;return true}
 const need=wcNeed(G);if(!need.includes(w[0])){W.msg=`⚠️ 「${w}」는 ${need.join('/')}(으)로 시작해야 합니다`;G.ev++;return true}
 if(W.used.includes(w)){W.msg=`⚠️ 「${w}」는 이미 나온 단어입니다`;G.ev++;return true}
 if(D&&!D.set.has(w)){W.msg=`⚠️ 「${w}」는 사전에 없습니다`;G.ev++;return true}
 W.used.push(w);W.chain.push([s,w]);W.last=w;W.msg=`✅ ${G.seats[s].name}: ${w}`;addLog(G,`🍯 ${G.seats[s].name}: 「${w}」`);wcNext(G);G.ev++;return true}
function wcAuto(G,s){const W=G.wc;if(!W||wcTurn(G)!==s)return false;const st=G.seats[s];if(!st.ai)return wcFail(G,s,'시간 초과');const D=koDict();if(!D)return false;
 if(rnd(G)<.05+W.rd*.05)return wcFail(G,s,'생각이 안 남');const cs=[];wcNeed(G).forEach(c=>(D.by[c]||[]).forEach(w=>{if(!W.used.includes(w))cs.push(w)}));if(!cs.length)return wcFail(G,s,'이을 단어가 없음');
 const two=cs.filter(w=>w.length===2),pool=two.length?two:cs;return wcAct(G,s,pool[Math.floor(rnd(G)*pool.length)])}
function wcEnd(G){const W=G.wc;const live=W.ord.filter(o=>!W.out.includes(o));const w=live[0],last=W.out[0];G.wc=null;G.showN=(G.showN||0)+1;G.show={t:'honeyend',id:G.showN,win:G.seats[w].name,lose:G.seats[last].name};
 addLog(G,`🍯 끝말잇기 끝! 1등 ${G.seats[w].name} (말 1개 골인) · 꼴등 ${G.seats[last].name} (탈락)`);
 const ws=G.seats[w];let k=frontK(G,w);if(k<0)k=ws.pieces.findIndex(p=>p.n==='H');if(k>=0&&G.phase!=='over'){const p=ws.pieces[k];p.n='F';p.prev=null;delete p.lock;finished(G,w,[k])}
 if(G.phase!=='over'&&!G.seats[last].out&&!G.seats[last].done)eliminate(G,last,'🍯 허니콤보 끝말잇기 꼴등');G.ev++;return true}
function sealAll(G,o,n){let c=0;G.seats[o].aug.forEach(a=>{if(!a.off&&AUG[a.id]&&AUG[a.id].tag!=='x'){a.off=1;a.sealUntil=G.round+n;c++}});return c}
function rerollOne(G,o){const st=G.seats[o];const cand=st.aug.map((a,i)=>i).filter(i=>{const a=st.aug[i];return!a.off&&AUG[a.id]&&AUG[a.id].tag!=='x'&&a.id!=='reroll'});if(!cand.length)return null;const i=cand[Math.floor(rnd(G)*cand.length)],old=st.aug[i].id;
 const pool=AUGS.filter(a=>a.tag==='g'&&!st.aug.some(b=>b.id===a.id)&&a.id!=='reroll'&&a.id!=='gungame');if(!pool.length)return null;const nw=pool[Math.floor(rnd(G)*pool.length)].id;st.aug.splice(i,1);gain(G,o,nw);return[old,nw]}
function bombPass(G,s,o){const B=G.bomb;if(!B||B.h!==s||G.turn!==s||!(G.phase==='throw'||G.phase==='move'))return false;const key=G.round+':'+G.turnN;if(B.pk===key)return false;const ot=G.seats[o];if(!ot||o===s||ot.out||ot.done)return false;
 B.h=o;B.pk=key;B.n=(B.n||0)+1;addLog(G,`💣 ${G.seats[s].name} → ${ot.name}: 폭탄을 넘겼습니다! ${B.fuse<=2?'치익치익!!':'치익…'}`);G.ev++;return true}
function bombTick(G){const B=G.bomb;if(!B)return;let h=B.h;if(G.seats[h].out||G.seats[h].done){const al=alive(G);if(al.length<2){G.bomb=null;return}h=B.h=al[0]}
 B.fuse--;if(B.fuse>0)return;const st=G.seats[h];let n=0;st.pieces.forEach((p,k)=>{if(onBoard(p)){fx(G,'kill',p.n,1);sendHome(G,h,k);n++}});st.skip=Math.max(st.skip||0,1);G.bomb=null;
 G.showN=(G.showN||0)+1;G.show={t:'bombboom',id:G.showN,who:st.name,n};addLog(G,`💥💣 쾅!!! 폭탄이 ${st.name}의 손에서 터졌습니다! 판 위 말 ${n}개 집으로 + 한 턴 쉼`)}
function leadTurn(G){return G.lead?G.lead.ord[G.lead.cur]:-1}
function leadAct(G,s,ok){const L=G.lead;if(!L||leadTurn(G)!==s)return false;const nm=G.seats[s].name;L.tries++;
 if(ok){G.lead=null;const st=G.seats[s];st.bankRes.push(mk('모','비법노트'),mk('모','비법노트'),mk('모','비법노트'));G.showN=(G.showN||0)+1;G.show={t:'leadend',id:G.showN,who:nm,ok:1};addLog(G,`📕 ${nm}: 샤프심 결계 돌파!!! 비법노트 획득 — 다음 차례에 모 3개!`);G.ev++;return true}
 L.last=`✏️💥 ${nm}: 샤프심 뚝!`;addLog(G,`✏️ ${nm}: 샤프심이 부러졌습니다! 실패`);L.gap=Math.max(44,L.gap-4);
 if(L.tries>=L.ord.length*2){G.lead=null;G.showN=(G.showN||0)+1;G.show={t:'leadend',id:G.showN,ok:0};addLog(G,`✏️ 아무도 비법노트를 꺼내지 못했습니다… 결계 해제`);G.ev++;return true}
 let n=0;do{L.cur=(L.cur+1)%L.ord.length;n++}while((G.seats[L.ord[L.cur]].out||G.seats[L.ord[L.cur]].done)&&n<10);G.ev++;return true}
function leadAuto(G,s){if(leadTurn(G)!==s)return false;const st=G.seats[s];if(!st.ai)return leadAct(G,s,false);return leadAct(G,s,rnd(G)<.3)}
function momoShow(G){G.showN=(G.showN||0)+1;G.show={t:'momo',id:G.showN}}
function gunEnd(G,order){if(!G.gun||!Array.isArray(order))return false;
 if(G.gun.mode==='raid'){const ps=G.gun.ps,nm=G.gun.bossName;G.gun=null;G.showN=(G.showN||0)+1;const fail=order[0]===99;
  const mv=fail?-1:order.find(o=>ps.includes(o));
  if(fail){ps.forEach(o=>{if(G.seats[o].out||G.seats[o].done)return;const k=frontK(G,o);if(k>=0)groupOf(G,o,k).forEach(i=>sendHome(G,o,i))});G.show={t:'raidend',id:G.showN,ok:0,boss:nm};addLog(G,`💀 레이드 실패… ${nm}이(가) 살아남았습니다. 모두 앞선 말이 집으로!`)}
  else{G.show={t:'raidend',id:G.showN,ok:1,boss:nm,mvp:G.seats[mv].name};addLog(G,`🏆 레이드 성공!!! ${nm} 격파! 모두 앞선 말 3칸 전진, MVP ${G.seats[mv].name} 말 1개 골인!`);
   ps.forEach(o=>{const x=G.seats[o];if(x.out||x.done||G.phase==='over')return;const k=frontK(G,o);if(k>=0){const g=groupOf(G,o,k),t0=G.throws,r0=G.results.slice();doMove(G,o,g,walk(x.pieces[g[0]].n,3),false);G.throws=t0;G.results=r0}});
   const x=G.seats[mv];if(G.phase!=='over'&&!x.done&&!x.out){let k=frontK(G,mv);if(k<0)k=x.pieces.findIndex(p=>p.n==='H');if(k>=0){const p=x.pieces[k];p.n='F';p.prev=null;delete p.lock;finished(G,mv,[k])}}}
  G.ev++;return true}
 if(G.gun.mode==='boss'){const b=G.gun.boss,st=G.seats[b],bw=order[0]===b;G.gun=null;G.showN=(G.showN||0)+1;
  if(bw){const ks=st.pieces.map((p,k)=>k).filter(k=>st.pieces[k].n!=='F').sort((x,y)=>(onBoard(st.pieces[y])?1:0)-(onBoard(st.pieces[x])?1:0)||distFin(st.pieces[x].n)-distFin(st.pieces[y].n)).slice(0,2);
   G.show={t:'pigend',id:G.showN,win:1,who:st.name};addLog(G,`🐗 돼지왕 ${st.name} 승리!!! 말 ${ks.length}개가 즉시 골인합니다.`);ks.forEach(k=>{const p=st.pieces[k];p.n='F';p.prev=null;delete p.lock});if(ks.length)finished(G,b,ks)}
  else{for(let i=0;i<3;i++)st.pieces.push(newPiece());G.show={t:'pigend',id:G.showN,win:0,who:st.name};addLog(G,`🤠 카우보이들이 돼지왕 ${st.name}을(를) 쓰러뜨렸습니다! ${st.name}의 말이 3개 늘어납니다.`)}
  G.ev++;return true}const ps=G.gun.ps;const seen=new Set();const ord=order.filter(s=>ps.includes(s)&&!seen.has(s)&&seen.add(s));ps.forEach(s=>{if(!seen.has(s))ord.push(s)});G.gun=null;
 ord.forEach((s,i)=>{if(G.phase!=='over')win(G,s,`🔫 총게임 ${i+1}위`)});addLog(G,`🔫 총게임 결과: ${ord.map((s,i)=>`${i+1}위 ${G.seats[s].name}`).join(', ')}`);G.ev++;return true}
function wordCancel(G,s,i){const st=G.seats[s],wt=G.words&&G.words.wait;if(!wt||wt.s!==s||G.phase==='over'||!Number.isInteger(i)||!wt.ws[i])return false;const w=wt.ws.splice(i,1)[0];st.letters=(st.letters||[]).concat([...w]);if(!wt.ws.length)G.words.wait=null;addLog(G,`🔤 ${st.name}: 제출 취소 — 알파벳 ${w.length}장을 돌려받았습니다.`);G.ev++;return true}
const AIW=new Map();
function aiWord(L){const key=L.slice().sort().join('');if(AIW.has(key))return AIW.get(key);const W=wordSet();let best=null,bp=0;if(W){const cnt={};for(const c of L)cnt[c]=(cnt[c]||0)+1;
 for(const w of W){if(w.length>L.length)continue;const c2={};let ok=true;for(const ch of w){c2[ch]=(c2[ch]||0)+1;if(c2[ch]>(cnt[ch]||0)){ok=false;break}}if(ok){const p=wordPow(w);if(p>bp){bp=p;best=w}}}}
 let seq=null;if(best){const used=new Set();seq=[...best].map(ch=>{const i=L.findIndex((c,k)=>c===ch&&!used.has(k));used.add(i);return i})}
 const r={w:best,p:bp,seq:best?seq.map(i=>L[i]).join(''):null};if(AIW.size>500)AIW.clear();AIW.set(key,r);return r}
function aiWordSeq(L,w){const used=new Set();return[...w].map(ch=>{const i=L.findIndex((c,k)=>c===ch&&!used.has(k));used.add(i);return i})}
function doReset(G,s){const ps=G.seats.map(x=>({name:x.name,ai:x.ai}));const F=newGame(ps,G.seed);const KEEP=new Set(['v','seed','seats','log','ev','showN','show','fxN','fx','ranks']);
 Object.keys(G).forEach(k=>{if(!KEEP.has(k))delete G[k]});Object.keys(F).forEach(k=>{if(!KEEP.has(k))G[k]=F[k]});
 G.seats.forEach((x,i)=>{if(x.out||x.done)return;const f=F.seats[i],keepSt=x.st;Object.keys(x).forEach(k=>delete x[k]);Object.assign(x,f,{st:keepSt,offers:null})});
 G.resetDone=true;G.round=1;G.picked={};G.order=G.turn=s;G.showN=(G.showN||0)+1;G.show={t:'reset',id:G.showN,who:G.seats[s].name};
 addLog(G,`🔄 ${G.seats[s].name}: 모두 리셋!!! 증강·말·라운드가 전부 처음으로 돌아갑니다. 1라운드 증강을 다시 고르세요.`);startPick(G)}
function mapBoard(G,f){const h=G.half?HALF[G.half]:null;const m=n=>{if(!POS[n])return n;const[x,y]=f(POS[n][0],POS[n][1]);const k=AT[Math.round(x)+','+Math.round(y)]||n;return h?nearKeep(h,k):k};
 G.seats.forEach(x=>x.pieces.forEach(p=>{if(onBoard(p)){p.n=m(p.n);p.prev=null}}));const mo=o=>{const r={};for(const k in o)r[m(k)]=o[k];return r};
 G.traps=mo(G.traps);G.rewards=mo(G.rewards);G.poop=mo(G.poop);G.fires=mo(G.fires);if(G.reaper)G.reaper.n=m(G.reaper.n);if(G.teachers)G.teachers.list=G.teachers.list.map(m);if(G.garlic)G.garlic.nodes=G.garlic.nodes.map(m)}
function zombieCheck(G){const own=alive(G).filter(o=>has(G,o,'zombie'));if(!own.length)return;let z=0,t=0;G.seats.forEach(x=>{if(x.out)return;x.pieces.forEach(p=>{t++;if(p.t==='zomb')z++})});
 if(t&&z*2>=t)win(G,own[0],`🧟‍♂️ 좀비가 전체 말의 절반을 넘었습니다! (${z}/${t})`)}
function poTargets(G,s,pi){const p=G.seats[s].pieces[pi];if(!p||p.t!=='po'||!onBoard(p))return[];const keep=G.half?HALF[G.half].keep:null;const occ=n=>{let r=null;G.seats.forEach((x,o)=>{if(x.out)return;x.pieces.forEach(q=>{if(q.n===n)r=r==null?o:r})});return r};
 const out=new Set();LINES.forEach(L=>{const i=L.indexOf(p.n);if(i<0)return;[1,-1].forEach(d=>{let j=i+d,jumped=false;while(j>=0&&j<L.length){const n=L[j];if(keep&&!keep.has(n))break;const o=occ(n);
  if(!jumped){if(o!=null)jumped=true}else{if(o==null)out.add(n);else{if(o!==s)out.add(n);break}}j+=d}})});return[...out]}
function poMove(G,s,pi,n){if(s!==G.turn||!['throw','move'].includes(G.phase))return false;const st=G.seats[s];if(G.poT&&G.poT[s]===G.turnNo)return false;if(!poTargets(G,s,pi).includes(n))return false;
 (G.poT=G.poT||{})[s]=G.turnNo;const g=groupOf(G,s,pi);g.forEach(k=>{st.pieces[k].n=n;st.pieces[k].prev=null});addLog(G,`💣 ${st.name}의 포가 뛰어넘었습니다!`);land(G,s,g,n,false);G.ev++;
 if(G.phase==='move'&&G.throws>0)G.phase='throw';return true}
function castVote(G,s,v){const V=G.vote;if(G.phase!=='vote'||!V||!V.voters.includes(s)||V.votes[s]!=null)return false;
 if(V.kind==='bluff'&&V.step===1){if(!KINDS.includes(v))return false}else if(V.kind==='bluff'){if(v!=='믿음'&&v!=='거짓')return false}else if(v!=='협력'&&v!=='배신')return false;
 V.votes[s]=v;G.ev++;if(V.voters.every(o=>V.votes[o]!=null||G.seats[o].out||G.seats[o].done))resolveVote(G);return true}
function resolveVote(G){const V=G.vote;
 if(V.kind==='bluff'&&V.step===1){V.decl=V.votes[V.s];const ot=alive(G).filter(o=>o!==V.s);addLog(G,`🤫 ${G.seats[V.s].name}: "${V.decl}!" — 믿을까요?`);
  if(!ot.length){V.votes={};V.voters=[];V.step=2;return resolveVote(G)}V.step=2;V.voters=ot;V.votes={};G.ev++;return}
 G.phase=V.ret;G.vote=null;
 if(V.kind==='bluff'){const st=G.seats[V.s],lie=V.decl!==V.real,dbt=V.voters.filter(o=>V.votes[o]==='거짓');let k=null;
  if(lie&&dbt.length)addLog(G,`🤫 거짓말이 들켰습니다! (실제: ${V.real}) 값이 사라집니다.`);
  else if(lie){k=V.decl;addLog(G,`🤫 아무도 의심하지 않았습니다. ${st.name}: ${V.decl} (실제: ${V.real})`)}
  else{k=V.real;addLog(G,`🤫 진짜였습니다! ${st.name}: ${V.real}`);dbt.forEach(o=>{G.seats[o].skip++;addLog(G,`⏸️ ${G.seats[o].name}: 진실을 의심해서 다음 턴을 건너뜁니다.`)})}
  if(k){G.results.push(mk(k,'블러핑'));G.turnRes.push(k);if(k==='윷'||k==='모')G.throws++}
  G.lastThrow={k:k||'꽝',extra:0,id:Math.random(),s:V.s,sticks:st.sticks};
  if(G.turn===V.s&&!st.out&&!st.done){if(G.throws<=0)toMove(G);else G.phase='throw'}G.ev++;return}
 const[a,b]=V.voters,va=V.votes[a],vb=V.votes[b],A=G.seats[a],B=G.seats[b];addLog(G,`⛓️ ${A.name}: ${va||'협력'} / ${B.name}: ${vb||'협력'}`);
 const front=o=>{const x=G.seats[o];let k=-1,d=99;x.pieces.forEach((p,i)=>{if(onBoard(p)&&distFin(p.n)<d){d=distFin(p.n);k=i}});if(k>=0){groupOf(G,o,k).forEach(i=>sendHome(G,o,i));addLog(G,`⛓️ ${x.name}의 가장 앞선 말이 집으로!`)}};
 if(va!=='배신'&&vb!=='배신'){[A,B].forEach(x=>x.bankRes.push(mk('걸','협력')));addLog(G,'⛓️ 둘 다 협력! 둘 다 다음 턴에 걸 1개.')}
 else if(va==='배신'&&vb==='배신'){front(a);front(b);addLog(G,'⛓️ 둘 다 배신!')}
 else{const bt=va==='배신'?A:B,co=va==='배신'?B:A;bt.bankRes.push(mk('모','배신'),mk('모','배신'));co.skip++;addLog(G,`⛓️ ${bt.name}의 배신! ${bt.name}은 다음 턴에 모 2개, ${co.name}은 한 턴 쉽니다.`)}
 const cur=G.seats[G.turn];if(cur.out||cur.done){endTurn(G);return}if(G.phase==='throw'&&G.throws<=0)toMove(G);G.ev++}
function aiVote(G,s){const V=G.vote;if(V.kind==='bluff'&&V.step===1)return['도','개','빽도'].includes(V.real)&&rnd(G)<.6?(rnd(G)<.5?'윷':'모'):V.real;
 if(V.kind==='bluff')return['윷','모'].includes(V.decl)?(rnd(G)<.5?'거짓':'믿음'):(rnd(G)<.15?'거짓':'믿음');return rnd(G)<.55?'배신':'협력'}
function nunchiEnd(G){const N=G.nunchi;N.on=false;N.done=true;const cnt={};for(const k in N.picks)cnt[N.picks[k]]=(cnt[N.picks[k]]||0)+1;
 const mx=Math.max(0,...Object.values(cnt));const bad=new Set(mx>=2?Object.keys(cnt).filter(k=>cnt[k]===mx):[]);
 if(bad.size)addLog(G,`👀 가장 많이 고른 ${[...bad].map(k=>AUG[k].icon+' '+AUG[k].name).join(', ')} → 무효!`);else addLog(G,'👀 겹친 증강이 없어 무효가 없습니다.');
 for(const k in N.picks){const id=N.picks[k];if(G.phase==='over')break;if(bad.has(id))addLog(G,`${G.seats[k].name}: ${AUG[id].icon} ${AUG[id].name} (무효)`);else gain(G,+k,id)}
 const by=N.by,bs=G.seats[by];if(G.phase!=='over'&&N.picks[by]!=null&&!bad.has(N.picks[by])&&!bs.out&&!bs.done){
  const ks=bs.pieces.map((p,k)=>k).filter(k=>bs.pieces[k].n!=='F'&&bs.pieces[k].t!=='pawn').sort((a,b)=>(bs.pieces[a].n==='H'?99:distFin(bs.pieces[a].n))-(bs.pieces[b].n==='H'?99:distFin(bs.pieces[b].n))).slice(0,2);
  ks.forEach(k=>{const p=bs.pieces[k];p.n='F';p.prev=null});if(ks.length){fx(G,'fin','o0',ks.length);addLog(G,`👀 ${bs.name}: 눈치싸움 성공! 말 ${ks.length}개 골인!`)}boardWins(G)}}
const PHILO=['kant','aristo','renemy','general','becca','bentham','hobbes','locke','mencius','laozi','mozi','thoreau','rawls','singer'];
const COMBOS=['combo','words','honey','slot','hitcombo','chain'];
const SONG=['leadbar','songhd','songkg','dwit','diet','peek','songdom','pigking','cheatday','sleep','reroll'];
const SCI=['newton','tesla','curie','heis','darwin','einstein','galileo','edison','pasteur','faraday','wegener','turing','fleming','pavlov'];
const RECENT=new Set(['leadbar','raiddragon','raiddevil','hotbomb','cheatday','sleep','reroll','honey','slot','hitcombo','chain','pigking','songdom','peek','gungame','diet','words','allreset','dwit','kant','aristo','renemy','general','becca','bentham','hobbes','locke','mencius','laozi','mozi','thoreau','rawls','singer','chess','sumin','tft','songhd','jty','songkg','palm','newton','tesla','curie','heis','darwin','einstein','galileo','edison','pasteur','faraday','wegener','turing','fleming','pavlov','laser','liquid','schrod','cup','zoomies','fish','kitten','bully','catgift']);// 최근 추가 증강: 선택지에 3배 잘 나옴
function offersFor(G,s,tag){const st=G.seats[s],own=new Set(st.aug.map(a=>a.id));
 const EXC=[['dogae','modo','overflow']],bad=new Set();EXC.forEach(gp=>{if(gp.some(x=>own.has(x)))gp.forEach(x=>bad.add(x))});
 const pool=AUGS.filter(a=>(a.tag==='g'||a.tag===tag)&&!own.has(a.id)&&!bad.has(a.id)&&!(st.redoUsed&&a.id==='redo')&&!(a.id==='gungame'&&(G.seats.length<4||alive(G).length<2||G.gun))&&!(a.id==='words'&&G.combo)&&!(a.id==='combo'&&G.words)&&!(a.id==='allreset'&&G.resetDone)&&!(a.id==='bronze'&&(G.seats.length<3||G.ranks[2]!=null))).map(a=>a.id);
 const W=id=>RECENT.has(id)?3:1;const off=[];while(off.length<3&&pool.length){let tot=pool.reduce((a,id)=>a+W(id),0),pk=rnd(G)*tot,ix=0;for(;ix<pool.length-1;ix++){pk-=W(pool[ix]);if(pk<0)break}const x=pool.splice(ix,1)[0];off.push(x);const gp=EXC.find(g=>g.includes(x));if(gp)for(let i=pool.length-1;i>=0;i--)if(gp.includes(pool[i]))pool.splice(i,1)}return off}
function catForced(G,s){const st=G.seats[s];return!!(st.offers&&st.offers.includes('cat')&&(has(G,s,'cat_me')||G.seats.some((x,i)=>has(G,i,'cat_all'))))}
function pickAug(G,s,id){const st=G.seats[s];if(G.phase!=='pick'||!st.offers||!st.offers.includes(id))return false;
 if(catForced(G,s)&&id!=='cat')return false;
 if(G.nunchi&&G.nunchi.on){G.nunchi.picks[s]=id;st.offers=null;addLog(G,`${st.name}: 👀 선택 완료`);if(G.seats.every(x=>!x.offers)){nunchiEnd(G);if(G.phase!=='over')beginTurn(G)}G.ev++;return true}
 if(id==='redo'){st.redoUsed=true;addLog(G,`${st.name}: ✋ 이의 있음! 다시 고릅니다.`);st.offers=offersFor(G,s,G.round===1?'start':G.round===6?'mid':'end');G.ev++;return true}
 st.offers=null;gain(G,s,id);if(PHILO.includes(id)&&!has(G,s,'kingdh')&&st.aug.filter(a=>PHILO.includes(a.id)).length>=3&&G.phase!=='over')gain(G,s,'kingdh');if(COMBOS.includes(id)&&!has(G,s,'comboking')&&st.aug.filter(a=>COMBOS.includes(a.id)).length>=3&&G.phase!=='over')gain(G,s,'comboking');if(SONG.includes(id)&&!has(G,s,'songking')&&st.aug.filter(a=>SONG.includes(a.id)).length>=3&&G.phase!=='over')gain(G,s,'songking');if(SCI.includes(id)&&!has(G,s,'sciking')&&st.aug.filter(a=>SCI.includes(a.id)).length>=3&&G.phase!=='over')gain(G,s,'sciking');
 if(G.phase!=='over'&&G.seats.every(x=>!x.offers))beginTurn(G);G.ev++;return true}
function gain(G,s,id){const st=G.seats[s],A=AUG[id];st.aug.push({id});addLog(G,`${st.name}: ${A.icon} ${A.name}`);
 const others=alive(G).filter(o=>o!==s);
 switch(id){
  case'poop':{const k=freeNode(G);if(k)G.poop[k]=s;break}
  case'overflow':st.sticks=6;break;
  case'gungame':{if(!G.gun&&alive(G).length>=2){G.gunN=(G.gunN||0)+1;G.gun={id:G.gunN,ps:alive(G),by:s,seed:Math.floor(rnd(G)*1e9)};G.seats.forEach(x=>{x.offers=null});G.showN=(G.showN||0)+1;G.show={t:'gun',id:G.showN,who:st.name};addLog(G,`🔫 ${st.name}: 총게임 시작!!! 윷놀이를 멈추고 체스 카우보이 총싸움으로 최종 순위를 정합니다.`)}break}
  case'words':{if(!G.words){const cells={};NODES.forEach(n=>{if(n!=='o0')cells[n]=letterCard(G)});G.words={cells,wait:null};G.seats.forEach(x=>{x.letters=x.letters||[]});addLog(G,'🔤 단어콤보! 모든 칸에 알파벳 카드가 생겼습니다. 단어를 만들어 제출하세요!')}break}
  case'combo':{if(!G.combo){const cells={};NODES.forEach(n=>{if(n!=='o0')cells[n]=comboCard(G)});G.combo={target:12+Math.floor(rnd(G)*37),cells};comboEq(G);G.seats.forEach(x=>{x.cards=x.cards||[]});addLog(G,`🧮 위치콤보! 모든 칸에 카드가 생겼습니다. 목표 숫자: ${G.combo.target}`)}
   break}
  case'queen':{let k=st.pieces.findIndex(p=>p.n==='H'&&!p.t);if(k<0)k=st.pieces.findIndex(p=>p.n!=='F');if(k>=0){const p=st.pieces[k];p.t='queen';p.n='o10';p.prev=null}st.qLife=1;st.qThrows=0;addLog(G,`👑 ${st.name}: 중전마마가 좌측 상단에 등장했습니다. (목숨 1, 0/12)`);break}
  case'monster':{const p=newPiece();p.t='mon';st.pieces=[p];st.monK=0;st.monNeed=12;addLog(G,`👾 ${st.name}: 괴물 하나만 남았습니다. (잡은 말 0/12)`);break}
  case'star':{st.pieces=Array.from({length:8},()=>{const p=newPiece();p.lv=1;return p});addLog(G,`⭐ ${st.name}: 1성 말 8개!`);break}
  case'murder':if(!G.hp){G.hp=G.seats.map(()=>3);addLog(G,'🔪 모두에게 체력 3이 생겼습니다.')}break;
  case'demon':{let n=0;st.pieces.forEach(p=>{if(p.n!=='F'&&!p.t){p.t='cult';n++}});st.coin=st.coin||0;addLog(G,`👹 ${st.name}: 마신 소환! 광신도 ${n}명`);break}
  case'nunchi':G.nunchi={by:s};break;
  case'chess':{const CH=['K','Q','R','N'];alive(G).concat(G.seats.map((x,o)=>o).filter(o=>!alive(G).includes(o))).forEach(o=>{const x=G.seats[o];if(x.out)return;const ps=x.pieces.map((p,k)=>k).filter(k=>!x.pieces[k].t&&!x.pieces[k].gone);ps.sort((a,b)=>(x.pieces[a].n==='F')-(x.pieces[b].n==='F'));ps.forEach((k,i)=>{x.pieces[k].ch=CH[i%4]})});addLog(G,`♟️ ${st.name}: 천세혁! 모든 말이 체스 말로 변했습니다. 킹이 잡히면 탈락!`);momoShow(G);break}
  case'fish':{const fr=NODES.filter(n=>n!=='o0'&&!G.seats.some(x=>x.pieces.some(q=>q.n===n)));G.fish={s,n:{},eat:0};for(let i=0;i<4&&fr.length;i++){const j=Math.floor(rnd(G)*fr.length);G.fish.n[fr.splice(j,1)[0]]=1}addLog(G,`🐟 ${st.name}: 생선 가게 개업! 판 위에 생선 4마리가 놓였습니다.`);break}
  case'tft':st.gold=(st.gold||0)+5;st.tftBuy={};addLog(G,`👑 ${st.name}: 롤체의 왕(2등) 강림! 💰 골드 ${st.gold}`);momoShow(G);break;
  case'palm':{const f=o=>G.seats[o].pieces.filter(p=>p.n==='F'&&!p.gone).length,L=alive(G).filter(o=>o!==s).sort((a,b)=>f(b)-f(a)||distFin((G.seats[b].pieces[frontK(G,b)]||{}).n||'H')-distFin((G.seats[a].pieces[frontK(G,a)]||{}).n||'H'));if(L.length){st.palmR=[L[0],L[1]!=null?L[1]:L[0]];st.palmB=[0,0];addLog(G,`🫸 ${st.name}: 1타를 노립니다! 정석준 = ${G.seats[st.palmR[0]].name}, 배기범 = ${G.seats[st.palmR[1]].name}`)}break}
  case'kingdh':{let n=0;alive(G).forEach(o=>{if(o===s)return;G.seats[o].pieces.forEach((p,k)=>{if(onBoard(p)){sendHome(G,o,k);n++}});G.seats[o].pieces.filter(p=>p.n==='F'&&!p.gone).slice(0,2).forEach(fp=>{fp.n='H';fp.prev=null;n++});G.seats[o].skip=Math.max(G.seats[o].skip||0,1)});const grp={};st.pieces.forEach((p,k)=>{if(onBoard(p))(grp[p.n]=grp[p.n]||[]).push(k)});G.showN=(G.showN||0)+1;G.show={t:'king',id:G.showN,who:st.name,n};addLog(G,`👑👑👑 윤리의 왕 김동현 강림!!! 상대 말 ${n}개가 무릎 꿇고 집으로 돌아갑니다.`);for(const g of Object.values(grp)){if(G.phase==='over')break;const t0=G.throws;doMove(G,s,g,walk(st.pieces[g[0]].n,5),false);if(G.phase!=='over')G.throws=t0}break}
  case'catking':{let n=0;alive(G).forEach(o=>{if(o===s)return;G.seats[o].pieces.forEach((p,k)=>{if(onBoard(p)){fx(G,'kill',p.n,1);sendHome(G,o,k);n++}});G.seats[o].skip=Math.max(G.seats[o].skip||0,1)});G.showN=(G.showN||0)+1;G.show={t:'catking',id:G.showN,who:st.name,n};addLog(G,`🐕🐈 고양이의 왕 강림!!! ${st.name}의 말이 모두 개냥이로 변했습니다. 학살 시작 — 상대 말 ${n}개가 물어뜯겨 집으로!`);break}
  case'comboking':{let n=0;alive(G).forEach(o=>{if(o===s)return;const x=G.seats[o],done=new Set();x.pieces.forEach((p,k)=>{if(onBoard(p)&&!done.has(k)){const g=groupOf(G,o,k);g.forEach(i=>done.add(i));pushBack(G,o,g,5);n+=g.length}})});G.showN=(G.showN||0)+1;G.show={t:'comboking',id:G.showN,who:st.name};addLog(G,`🔥 콤보의 왕 ${st.name} 등극!!! 💥 콤보 폭발 — 상대 말 ${n}개가 5칸 뒤로 날아갑니다!`);break}
  case'songking':{st.pieces.forEach(q=>{q.kg=Math.max(q.kg||0,10);q.pig=1});alive(G).forEach(o=>{if(o!==s)G.seats[o].skip=Math.max(G.seats[o].skip||0,1)});G.showN=(G.showN||0)+1;G.show={t:'songking',id:G.showN,who:st.name};addLog(G,`🐷👑 진짜 송현도 강림!!! ${st.name}의 말이 전부 10kg 돼지로 변신했습니다. 상대는 모두 한 턴 쉽니다.`);break}
  case'sciking':{let n=0;alive(G).forEach(o=>{if(o===s)return;G.seats[o].pieces.forEach((p,k)=>{if(onBoard(p)){sendHome(G,o,k);n++}});G.seats[o].skip=Math.max(G.seats[o].skip||0,1)});const grp={};st.pieces.forEach((p,k)=>{if(onBoard(p))(grp[p.n]=grp[p.n]||[]).push(k)});G.showN=(G.showN||0)+1;G.show={t:'sciking',id:G.showN,who:st.name,n};addLog(G,`🫸🫸🫸 과학의 왕 장풍 강림!!! 상대 말 ${n}개가 장풍에 날아갔습니다.`);for(const g of Object.values(grp)){if(G.phase==='over')break;const t0=G.throws;doMove(G,s,g,walk(st.pieces[g[0]].n,5),false);if(G.phase!=='over')G.throws=t0}break}
  case'hobbes':G.war={until:G.round+3,by:s};st.pieces.forEach(p=>{if(p.n!=='F')p.sh=1});addLog(G,`🐺 ${st.name}: 만인의 만인에 대한 투쟁! 3라운드 동안 전쟁 상태입니다. (잡으면 두 번 더)`);break;
  case'reset':{G.seats.forEach(x=>{if(x.out||x.done)return;x.pieces.forEach(p=>{p.n='H';p.prev=null;p.sh=0;p.lock=0;p.asn=0;p.dom=0;p.sw=0;p.belly=[]})});
   G.traps={};G.rewards={};G.poop={};G.polis={};G.fires={};G.marks=[];G.reaper=null;G.teachers=null;if(G.garlic)G.garlic.got=[];G.half=null;G.fold={dir:null,id:Math.random()};
   addLog(G,'🔄 게임 리셋! 모든 말이 집으로 돌아갑니다.');break}
  case'reaper':G.reaper={n:'C',s};killAt(G,'C',s,{exceptSeat:s,cause:'💀 사신'});break;
  case'redbtn':DIAG.forEach(n=>killAt(G,n,s,{cause:'🔴 빨간 버튼'}));break;
  case'notme':{if(others.length){const o=pickR(G,others);const idx=G.seats[o].pieces.map((p,k)=>onBoard(p)?k:-1).filter(k=>k>=0);if(idx.length)killStack(G,o,idx,s,'🙈 나만 아니면 돼')}break}
  case'vanguard':{const k=pickPiece(st,true);if(k>=0)st.pieces[k].t='van';break}
  case'pawn':{const k=pickPiece(st,false);if(k>=0){st.pieces[k].t='pawn'}break}
  case'comeback':{const pool=AUGS.filter(a=>a.tag==='g'&&!['redo','cat_all','cat_me'].includes(a.id)&&!st.aug.some(x=>x.id===a.id)).map(a=>a.id);for(let i=0;i<4&&pool.length;i++)gain(G,s,pool.splice(Math.floor(rnd(G)*pool.length),1)[0]);break}
  case'echo':G.echo=true;break;
  case'halt':{let best=null;others.filter(o=>!has(G,o,'thoreau')).forEach(o=>G.seats[o].pieces.forEach((p,k)=>{if(onBoard(p)&&(!best||distFin(p.n)<best.d))best={o,k,d:distFin(p.n)}}));
   if(best){const n=G.seats[best.o].pieces[best.k].n;G.seats[best.o].pieces.forEach(p=>{if(p.n===n)p.lock=G.round+2});addLog(G,`⛔ ${G.seats[best.o].name}의 말이 2라운드 동안 묶였습니다.`)}break}
  case'exch':{const k=st.pieces.findIndex(p=>p.n==='H');if(k>=0&&st.pieces.length>1)st.pieces.splice(k,1);st.sticks=3;break}
  case'fast':G.seats.forEach((x,i)=>{x.pieces=[newPiece(),newPiece()]});st.pieces[0].n='o1';st.pieces[1].n='o2';break;
  case'piggy':st.pieces.forEach(p=>{if(p.n==='H')p.n='o1'});break;
  case'bear':{const nodes=[];for(let i=0;i<4;i++){const k=freeNode(G,nodes);if(k)nodes.push(k)}G.garlic={s,nodes,got:[]};break}
  case'kim':{const k=pickPiece(st,false);if(k>=0){st.pieces[k].t='kim';st.st.kimTurns=0}break}
  case'party':for(let i=0;i<5;i++){const k=freeNode(G);if(k)G.traps[k]=s}for(let i=0;i<3;i++){const k=freeNode(G);if(k)G.rewards[k]=1}break;
  case'coup':st.st.coupBase=st.st.kills;break;
  case'nofriend':st.st.nfOn=true;st.st.killedBy=[];break;
  case'bronze':if(G.seats.length>=3)place(G,s,true,'🥉 동메달도 잘한 거야',2);break}
 checkCat(G)}
function pickPiece(st,anyOk){let k=st.pieces.findIndex(p=>!p.t&&p.n==='H');if(k<0&&anyOk)k=st.pieces.findIndex(p=>!p.t&&p.n!=='F');return k}
function freeNode(G,extra){const occ=new Set(extra||[]);G.seats.forEach(st=>st.pieces.forEach(p=>occ.add(p.n)));Object.keys(G.traps).concat(Object.keys(G.rewards),Object.keys(G.poop)).forEach(k=>occ.add(k));
 if(G.garlic)G.garlic.nodes.forEach(k=>occ.add(k));const free=NODES.filter(k=>!['o0','o1','C'].includes(k)&&!occ.has(k));return free.length?pickR(G,free):null}
function checkCat(G){G.seats.forEach((st,s)=>{if(G.phase==='over'||st.out||st.done)return;if(st.aug.filter(isCat).length>=3&&!has(G,s,'catking')){gain(G,s,'catking');if(G.phase==='over')return}if(has(G,s,'catlover')&&G.seats.some((x,i)=>!x.out&&x.aug.some(a=>a.id==='cat'||(a.off&&a.until))))win(G,s,'😺 애묘인: 고양이가 나타났습니다!')})}

/* ---- 순위 · 승리 · 탈락 (한 명이 이겨도 끝까지 순위를 가립니다) ---- */
function place(G,s,top,why,at){const st=G.seats[s];if(G.phase==='over'||st.out||st.done)return;
 if(!top&&at==null&&has(G,s,'necro')&&!(st.used.necro>0)&&alive(G).length>1){st.used.necro=1;if(G.hp&&G.hp[s]<=0)G.hp[s]=1;addLog(G,`🧟 ${st.name}: 네크로맨서가 탈락을 막았습니다! (${why||''})`);G.ev++;return}
 let idx=at!=null&&G.ranks[at]==null?at:top?G.ranks.indexOf(null):G.ranks.lastIndexOf(null);if(idx<0)return;
 G.ranks[idx]=s;st.rank=idx+1;if(top||at!=null)st.done=true;else st.out=true;st.offers=null;st.why=why||'';
 st.pieces.forEach(p=>{if(p.n!=='F'){p.n='H';p.prev=null;p.lock=0;p.dom=0;p.asn=0}});
 addLog(G,top||at!=null?`🏅 ${st.name} ${idx+1}위 확정! ${why||''}`:`☠️ ${st.name} 탈락 (${idx+1}위). ${why||''}`);fx(G,'rank','C',idx+1);G.ev++;
 if(top||at!=null)(G.bonds||[]).forEach(b=>{if(b.b===s&&!G.seats[b.a].out&&!G.seats[b.a].done){G.seats[b.a].rank=0;b.go=1}});
 G.duels.forEach(d=>{if(!d.done&&(d.o===s||d.by===s))d.done=true});if(G.reaper&&G.reaper.s===s){G.reaper=null;addLog(G,'💀 사신이 사라졌습니다.')}
 (G.bonds||[]).forEach(b=>{if(b.go===1){b.go=2;place(G,b.a,true,`🧟 네크로맨서: 부활시킨 ${st.name}와(과) 함께 승리!`)}});if(G.phase==='over'||!alive(G).includes(s)&&st.rank!==idx+1)return;
 const left=alive(G);if(left.length<=1){if(left.length===1){const k=left[0];G.ranks[G.ranks.indexOf(null)]=k;G.seats[k].rank=G.ranks.indexOf(k)+1;G.seats[k].done=true;addLog(G,`${G.seats[k].name} ${G.seats[k].rank}위.`)}finishGame(G)}}
function finishGame(G){G.plans.forEach(pl=>{if(G.phase==='over')return;if(JSON.stringify(pl.order)===JSON.stringify(G.ranks)){G.seats.forEach(x=>x.rank=0);G.ranks=[pl.by];G.seats[pl.by].rank=1;G.seats[pl.by].why='📜 계획대로: 순위를 모두 맞혔습니다!';G.solo=true;addLog(G,`📜 계획대로! ${G.seats[pl.by].name}이(가) 순위를 모두 맞혀, 기존 순위가 사라지고 혼자 승리합니다.`)}});
 G.phase='over';G.winner=G.ranks[0];G.winWhy=G.seats[G.winner].why||'';addLog(G,`🎉 최종 1위: ${G.seats[G.winner].name}`);G.ev++}
function win(G,s,why){place(G,s,true,why)}
function eliminate(G,s,why){place(G,s,false,why)}
function boardWins(G){if(G.phase==='over')return;
 G.seats.forEach((st,s)=>{if(st.out||st.done||G.phase==='over')return;
  if(has(G,s,'four')){const mine=new Set(st.pieces.filter(onBoard).map(p=>p.n));
   if(st.pieces.length>=4&&st.pieces.every(p=>onBoard(p)&&p.n===st.pieces[0].n))return win(G,s,'🧩 사목: 말 4개가 한 무리!');
   for(const l of LINES)for(let i=0;i+4<=l.length;i++)if(l.slice(i,i+4).every(n=>mine.has(n)))return win(G,s,'🧩 사목: 한 줄 4칸!')}
  if(has(G,s,'alone')){const occ=new Set();G.seats.forEach((x,o)=>x.pieces.forEach(p=>{if(onBoard(p))occ.add(o+':'+p.n)}));if(occ.size===1&&[...occ][0].startsWith(s+':'))win(G,s,'👑 유아독존: 판 위에 내 무리 하나뿐!')}})}

/* ---- 잡기 ---- */
function sendHome(G,o,k){const p=G.seats[o].pieces[k];if(p.belly&&p.belly.length){p.belly.forEach(([a,b])=>{const q=G.seats[a].pieces[b];q.lock=0;q.sw=0});p.belly=[];addLog(G,`🦤 펠리컨이 잡혀서 삼킨 말이 풀려났습니다.`)}if(p.dom>0){eliminate(G,o,'🌌 영역 전개 실패');}
 const f=G.fires[o];if(f){p.n=f;delete G.fires[o];addLog(G,`🔥 ${G.seats[o].name}의 말이 화톳불에서 되살아납니다.`)}else p.n='H';
 p.prev=null;p.lock=0;p.asn=0;p.dom=0;p.sh=0;p.crim=null;p.labor=null;delete p.ride;delete p.box;delete p.kg;delete p.pig}
function killStack(G,o,idx,by,cause){if(by!=null&&by!==o&&has(G,o,'comboking')&&idx.length){addLog(G,`🔥 콤보의 왕은 잡을 수 없습니다.`);return 0}const n=killStack0(G,o,idx,by,cause);if(n>0&&by!=null&&by!==o&&has(G,by,'hitcombo')&&G.phase!=='over')hitCombo(G,by);return n}
function hitCombo(G,s){const st=G.seats[s];st.hc=(st.hc||0)+1;st.hcT=true;
 if(st.hc===2){G.throws++;addLog(G,`🥊 ${st.name}: 2콤보! 한 번 더 던집니다.`)}else if(st.hc>=3){st.hc=0;let n=0;G.seats.forEach((x,o)=>{if(o===s||x.out||x.done)return;const done=new Set();x.pieces.forEach((p,k)=>{if(onBoard(p)&&!done.has(k)){const g=groupOf(G,o,k);g.forEach(i=>done.add(i));pushBack(G,o,g,3);n+=g.length}})});G.showN=(G.showN||0)+1;G.show={t:'hitfin',id:G.showN,who:st.name};addLog(G,`🥊💥 ${st.name}: 3콤보 피니시!!! 상대 말 ${n}개가 3칸 뒤로 날아갑니다!`)}else addLog(G,`🥊 ${st.name}: ${st.hc}콤보!`)}
function killStack0(G,o,idx,by,cause){// o의 말 idx를 잡음. 반환: 잡힌 개수
 const ot=G.seats[o];if(!idx.length||ot.out)return 0;if(by!==o&&has(G,o,'kingdh')){addLog(G,`👑 윤리의 왕은 잡을 수 없습니다.`);return 0}if(by!==o&&has(G,o,'sciking')){addLog(G,`🫸 과학의 왕은 잡을 수 없습니다.`);return 0}if(by!==o&&has(G,o,'catking')){addLog(G,`🐕 개냥이는 잡을 수 없습니다.`);return 0}if(by!=null&&by!==o&&has(G,o,'heis')&&rnd(G)<.5){const w=walk(ot.pieces[idx[0]].n,1)[0];if(w!=='FIN'){idx.forEach(k=>{ot.pieces[k].n=w;ot.pieces[k].prev=null});addLog(G,`❓ 불확정성! ${ot.name}의 말은 사실 1칸 앞에 있었습니다.`);G.ev++;return 0}}if(G.kantSafe&&G.kantSafe.s===o&&G.round<G.kantSafe.until&&by!==o){addLog(G,`🧐 정언명령: ${ot.name}의 말은 잡을 수 없습니다.`);return 0}if(by!=null&&by!==o&&has(G,o,'liquid')&&G.seats[by].pieces.some(q=>q.n===ot.pieces[idx[0]].n)){idx.forEach(k=>{const q=ot.pieces[k];q.ride=by;q.sh=0});addLog(G,`🫗 고양이는 액체! ${ot.name}의 말이 녹아서 ${G.seats[by].name}의 말에 스며들었습니다.`);G.ev++;return 0}if(by!=null&&by!==o&&has(G,o,'songkg')&&idx.some(k=>(ot.pieces[k].kg||0)>=5)){const cn=ot.pieces[idx[0]].n,ag=G.seats[by].pieces.map((q,k)=>q.n===cn?k:-1).filter(k=>k>=0);if(ag.length)pushBack(G,by,ag,2);fx(G,'kill',cn,1);addLog(G,`⚖️ 튕! ${ot.name}의 무거운 말이 ${G.seats[by].name}의 말을 튕겨냈습니다!${ag.length?' (2칸 뒤로)':''}`);G.ev++;return 0}const en=G.enemy&&G.enemy.o===o&&G.round<G.enemy.until;
 if(by!=null&&by!==o&&has(G,by,'mozi')){const ms=G.seats[by];let nw=0;idx.forEach(k=>{if(ot.pieces[k].disc!==by){ot.pieces[k].disc=by;nw++}});const tot=G.seats.reduce((a,x,j)=>a+(j===by?0:x.pieces.filter(q=>q.disc===by).length),0);if(nw)addLog(G,`🤲 ${ms.name}: 겸애 교리 전파! ${ot.name}의 말 ${nw}개가 신도가 되었습니다. (신도 ${tot}/5)`);if(tot>=5)win(G,by,'🤲 겸애: 신도 5명을 모았습니다!');G.ev++;return 0}
 if(!en&&(has(G,o,'peace')||(by!=null&&by!==o&&has(G,by,'peace')))){if(has(G,o,'peace'))addLog(G,`🕊️ ${ot.name}은(는) 평화 협정으로 잡히지 않습니다.`);return 0}
 const sh=idx.filter(k=>ot.pieces[k].sh>0);if(sh.length&&!en){idx.forEach(k=>ot.pieces[k].sh=0);addLog(G,`🫧 ${ot.name}의 보호막이 막았습니다.`);return 0}
 if(has(G,o,'friend')&&idx.length>1){idx=[idx[0]];addLog(G,`🤝 동료 방패: ${ot.name}의 말 1개만 잡힙니다.`)}
 if(by!=null&&by!==o&&G.seats[by].pieces.some((q,k)=>q.t==='peli'&&q.n===ot.pieces[idx[0]].n)&&G.turn===by){const pk=G.seats[by].pieces.findIndex(q=>q.t==='peli'&&q.n===ot.pieces[idx[0]].n);const pel=G.seats[by].pieces[pk];
  idx.forEach(k=>{const q=ot.pieces[k];q.n='H';q.prev=null;q.lock=1e9;q.sw=1;(pel.belly=pel.belly||[]).push([o,k])});fx(G,'kill',pel.n,idx.length);addLog(G,`🦤 ${G.seats[by].name}의 펠리컨이 ${ot.name}의 말 ${idx.length}개를 삼켰습니다!`);G.ev++;return idx.length}
 if(ot.pieces.some((q,k)=>idx.includes(k)&&q.t==='mon')){idx=idx.filter(k=>ot.pieces[k].t!=='mon');ot.monNeed=(ot.monNeed||12)+1;addLog(G,`👾 ${ot.name}의 괴물은 죽지 않습니다! 목표 +1 (${ot.monK||0}/${ot.monNeed})`);if(!idx.length){G.ev++;return 0}}
 const qn=idx.some(k=>ot.pieces[k].t==='queen'),cnode=ot.pieces[idx[0]].n;
 const zom=by!=null&&by!==o&&G.seats[by].pieces.some(q=>q.t==='zomb'&&q.n===ot.pieces[idx[0]].n);
 if(by!=null&&by!==o&&has(G,by,'becca')&&idx.every(k=>ot.pieces[k].labor===by&&ot.pieces[k].lock>=G.round))return 0;
 fx(G,'kill',ot.pieces[idx[0]].n,idx.length);if(by!=null&&by!==o&&has(G,by,'becca')&&!G.seats[by].out&&!idx.some(k=>ot.pieces[k].dom>0||ot.pieces[k].belly&&ot.pieces[k].belly.length||ot.pieces[k].t==='queen')){idx.forEach(k=>{const q=ot.pieces[k];q.lock=G.round+3;q.labor=by;q.prev=null;q.sh=0;q.asn=0});addLog(G,`⛓️ 베카리아: ${ot.name}의 말 ${idx.length}개가 사형 대신 노역수가 되었습니다! (3라운드)`)}else if(has(G,o,'bentham')&&!idx.some(k=>ot.pieces[k].dom>0||ot.pieces[k].belly&&ot.pieces[k].belly.length)){const to=pushBack(G,o,idx,2);idx.forEach(k=>{const q=ot.pieces[k];q.asn=0;q.sh=0});addLog(G,`💡 벤담: ${ot.name}의 말은 ${to==='H'?'집으로':'2칸 뒤로만'} 물러납니다.`)}else idx.forEach(k=>sendHome(G,o,k));
 if(by!=null&&by!==o&&has(G,o,'locke')){let n=0;G.seats[by].pieces.forEach(q=>{if(q.n===cnode){q.crim=o;n++}});if(n)addLog(G,`⚖️ 로크: ${G.seats[by].name}의 말에 전과가 찍혔습니다.`)}

 if(by!=null&&by!==o&&has(G,by,'tft')){const bb=G.seats[by];bb.gold=(bb.gold||0)+2;addLog(G,`💰 ${bb.name}: 킬 골드 +2 → ${bb.gold}골드`)}
 if(by!=null&&by!==o&&has(G,by,'mencius')){ot.bankRes.push(mk('도','덕치'));addLog(G,`📿 덕치: ${ot.name}에게 도를 베풉니다.`)}

 if(has(G,o,'ghost')&&by!=null&&by!==o&&!G.seats[by].out){const bs=G.seats[by],ks=bs.pieces.map((q,k)=>q.n===cnode?k:-1).filter(k=>k>=0&&bs.pieces[k].t!=='mon');if(ks.length){ks.forEach(k=>sendHome(G,by,k));addLog(G,`👻 ${ot.name}의 유령이 ${bs.name}의 말 ${ks.length}개를 끌고 갑니다!`)}}
 if(qn){const q=ot.pieces.find(x=>x.t==='queen');ot.qLife=(ot.qLife||1)-1;if(ot.qLife<=0){addLog(G,`👑 ${ot.name}의 중전마마가 잡혔습니다!`);eliminate(G,o,'👑 중전마마를 지키지 못했습니다.')}else{q.n='o10';q.prev=null;addLog(G,`👑 ${ot.name}의 중전마마가 잡혔지만 목숨이 남아 좌측 상단으로 돌아갑니다. (목숨 ${ot.qLife})`)}}
 if(by!=null&&by!==o&&has(G,by,'monster')&&!G.seats[by].out&&!G.seats[by].done){const ms=G.seats[by];ms.monK=(ms.monK||0)+idx.length;addLog(G,`👾 ${ms.name}의 괴물: ${ms.monK}/${ms.monNeed||12}`);if(ms.monK>=(ms.monNeed||12))win(G,by,'👾 괴물이 목표만큼 말을 잡았습니다!')}
 if(zom){idx.forEach(k=>{ot.pieces[k].t='zomb'});addLog(G,`🧟‍♂️ ${ot.name}의 말 ${idx.length}개가 좀비가 되었습니다!`);zombieCheck(G)}
 addLog(G,`${cause?cause+': ':''}${by!=null&&by!==o?G.seats[by].name+'이(가) ':''}${ot.name}의 말 ${idx.length}개를 잡았습니다.`);
 if(by!=null&&by!==o){G.bets=G.bets.filter(b=>{const bb=G.seats[b.by];if(b.who===by){bb.bankRes.push(mk('모','도박사'),mk('모','도박사'));addLog(G,`🃏 ${bb.name}의 도박 적중! 다음 턴에 모 2개.`)}else addLog(G,`🃏 ${bb.name}의 도박은 빗나갔습니다.`);return false});
  const bs=G.seats[by].st;bs.kills+=idx.length;
  if(ot.st.nfOn&&!ot.st.killedBy.includes(by)){ot.st.killedBy.push(by);if(alive(G).filter(x=>x!==o).every(x=>ot.st.killedBy.includes(x)))win(G,o,'🥲 나만 친구 없어: 모두에게 잡혔습니다!')}
  if(has(G,by,'coup')&&bs.coupBase>=0&&bs.kills-bs.coupBase>=4)win(G,by,'⚔️ 무신정변: 말 4개를 잡았습니다!')}
 if(G.hp&&by!=null&&by!==o&&has(G,by,'murder')&&!ot.out&&!ot.done){G.hp[o]=Math.max(0,G.hp[o]-idx.length);addLog(G,`🔪 ${ot.name} 체력 -${idx.length} (남은 체력 ${G.hp[o]})`);if(G.hp[o]<=0)eliminate(G,o,'🔪 체력이 0이 되었습니다.')}
 G.seats.forEach((x,i)=>{if(i===o||i===G.turn||x.out||!has(G,i,'bystander'))return;x.st.bys+=idx.length;while(x.st.bys>=2){x.st.bys-=2;x.bankRes.push(mk('개','어부지리'));addLog(G,`🎣 ${x.name}: 어부지리로 개를 얻었습니다.`)}});
 if(by!==o&&idx.some(k=>ot.pieces[k].ch==='K')&&!ot.out&&!ot.done){addLog(G,`♚ ${ot.name}의 킹이 잡혔습니다!`);eliminate(G,o,'♚ 킹이 잡혔습니다 (천세혁)')}
 if(by!==o&&has(G,o,'darwin')&&!ot.out){ot.evo=(ot.evo||0)+1;addLog(G,ot.evo===3?`🐒 ${ot.name}: 진화 완료!! 이제 모든 결과 1칸 더`:`🐒 ${ot.name}: 진화 ${ot.evo}/3`)}
 return idx.length}
function killAt(G,node,by,opt){opt=opt||{};let n=0;G.seats.forEach((st,o)=>{if(opt.exceptSeat===o)return;const idx=st.pieces.map((p,k)=>p.n===node?k:-1).filter(k=>k>=0);if(idx.length)n+=killStack(G,o,idx,by,opt.cause)});return n}

/* ---- 턴 ---- */
function beginTurn(G){G.turnN=(G.turnN||0)+1;bombTick(G);{const cs=G.seats[G.turn];if(cs&&!cs.out&&!cs.done){const n=cs.pieces.filter(p=>p.t==='cult'&&onBoard(p)).length;if(n){cs.coin=(cs.coin||0)+n;addLog(G,`👹 ${cs.name}: 의식 코인 +${n} (${cs.coin}/12)`);if(cs.coin>=12){win(G,G.turn,'👹 마신 소환: 의식 코인 12개를 모았습니다!');if(G.phase==='over')return;G.phase='wait';return endTurn(G)}}}}G.hist=(G.hist||[]).slice(-15);G.hist.push(G.seats.map(x=>x.pieces.map(p=>p.n)));
 if(G.phase!=='over')G.phase='wait';
 for(let guard=0;guard<30&&G.phase!=='over';guard++){const s=G.turn,st=G.seats[s];
  if(st.out||st.done){advance(G);if(G.phase==='pick'||G.phase==='over')return;continue}
  if(G.school){if(s!==G.school.by)G.school.armed=1;else if(G.school.armed){schoolDrop(G);if(G.phase==='over')return}}
  if(st.skip>2)st.skip=2;if(st.skip>0&&(st.skipRun||0)>=2){st.skip=0;addLog(G,`▶️ ${st.name}: 2턴 연속 쉬어서 이번엔 꼭 합니다.`)}if(st.skip>0){st.skipRun=(st.skipRun||0)+1;st.skip--;st.st.turns++;addLog(G,`⏸️ ${st.name}의 턴을 건너뜁니다.`);tickDuel(G,s);advance(G);if(G.phase==='pick')return;continue}
  break}
 G.seats[G.turn].skipRun=0;
 if(G.phase==='over')return;
 const s=G.turn,st=G.seats[s];G.phase='throw';G.results=st.bankRes.splice(0);G.throws=1;G.turnRes=[];G.lastThrow=null;G.turnNo++;
 // 내 턴 시작 효과
 G.marks=G.marks.filter(m=>{if(m.s!==s)return true;const c=killAt(G,m.n,s,{cause:'🎯 명사수'});if(!c)addLog(G,`🎯 ${st.name}의 조준이 빗나갔습니다.`);return false});
 lockeCheck(G);
 if(st.rel&&G.round<=st.rel){G.throws++;addLog(G,`🌌 ${st.name}: 시간 팽창! 한 번 더 던집니다.`)}
 if((st.cheat||0)>0){st.cheat--;if(st.cheat===0){st.pieces.forEach(q=>{if(onBoard(q)){q.kg=(q.kg||0)+5;if(q.kg>=10&&!q.pig)q.pig=1}});st.skip=Math.max(st.skip||0,1);addLog(G,`🤢 ${st.name}: 치팅 데이 끝… 폭식 후유증으로 말이 5kg 찌고 다음 차례에 식곤증으로 쉽니다.`)}else addLog(G,`🍰 ${st.name}: 치팅 데이 ${st.cheat}번 남음 (모든 결과 2배)`)}
 if(has(G,s,'sleep')&&(st.dream||0)>=3){st.dream=0;G.throws++;let k=frontK(G,s),g;if(k>=0)g=groupOf(G,s,k);else{k=st.pieces.findIndex(p=>p.n==='H');g=k>=0?[k]:[]}addLog(G,`🌅 ${st.name}: 번쩍! 꿈에서 깨어나 앞선 말 6칸 전진 + 한 번 더!`);if(g.length){const t0=G.throws,r0=G.results.slice();doMove(G,s,g,walk(st.pieces[g[0]].n,6),false);G.throws=t0;G.results=r0}}
 if(has(G,s,'comboking')){G.throws++;addLog(G,`🔥 콤보의 왕 ${st.name}: 한 번 더 던집니다.`)}
 if(has(G,s,'hitcombo')){if(!st.hcT&&st.hc){st.hc=0}st.hcT=false}
 if(has(G,s,'songking')){G.throws++;st.pieces.forEach(q=>{if(q.n!=='F'){q.kg=Math.max(q.kg||0,10);q.pig=1}})}
 if(has(G,s,'catking')){G.throws++;addLog(G,`🐕 고양이의 왕 ${st.name}: 한 번 더 던집니다.`)}
 if(has(G,s,'sciking')){G.throws++;const k=frontK(G,s);if(k>=0){const ns=walk(st.pieces[k].n,4).filter(n=>n!=='FIN');let n=0;alive(G).forEach(o=>{if(o===s)return;G.seats[o].pieces.forEach((p,i)=>{if(onBoard(p)&&ns.includes(p.n)){sendHome(G,o,i);n++}})});if(n){ns.forEach(b=>fx(G,'kill',b,1));addLog(G,`🫸 과학의 왕의 자동 장풍! 상대 말 ${n}개가 날아갔습니다.`)}}}
 if(has(G,s,'kingdh')){G.throws+=2;addLog(G,`👑 윤리의 왕 ${st.name}: 두 번 더 던집니다.`)}
 st.dietOn=false;if(has(G,s,'diet')){const on=st.pieces.filter(p=>onBoard(p));const F=['치킨','라면','피자','마라탕','떡볶이','족발','햄버거','곱창'];if(rnd(G)<.2){st.dietOn=true;on.forEach(q=>{q.kg=Math.max(0,(q.kg||0)-3)});addLog(G,`🥗 ${st.name}: 다이어트 성공!! 몸이 가벼워져 이번 턴 모든 결과 1칸 더!`)}else{on.forEach(q=>{q.kg=(q.kg||0)+2;if(q.kg>=10&&!q.pig){q.pig=1;addLog(G,`🐷 ${st.name}의 말이 10kg! 돼지로 변신했습니다! 꿀꿀`)}});addLog(G,`🍗 ${st.name}: "다이어트? 하겠냐?" ${F[Math.floor(rnd(G)*F.length)]} 먹고 말이 2kg 쪘습니다.`)}}
 if(has(G,s,'songhd')&&st.ls>0){const k=st.ls>=4?'윷':['','도','개','걸'][st.ls];G.results.push(mk(k,'연패 보너스'));addLog(G,`💔 ${st.name}: 연패 보너스 ${k}! (스택 ${st.ls})`)}
 if(has(G,s,'zoomies')&&rnd(G)<.4){const on=st.pieces.map((p,k)=>onBoard(p)&&!(p.lock>=G.round)?k:-1).filter(k=>k>=0);if(on.length){const k=on[Math.floor(rnd(G)*on.length)],v=1+Math.floor(rnd(G)*5);addLog(G,`💨 ${st.name}의 말이 갑자기 우다다! ${v}칸 달려갑니다.`);doMove(G,s,groupOf(G,s,k),walk(st.pieces[k].n,v),false);if(G.phase==='over')return}}


 st.pieces.forEach(p=>{if(p.dom>0){p.dom--;if(p.dom===0&&onBoard(p))win(G,s,'🌌 영역 전개: 끝까지 버텼습니다!')}});
 if(st.pieces.some(p=>p.t==='kim'&&p.n!=='F'))st.st.kimTurns++;
 G.ev++;if(G.phase!=='over'&&(st.done||st.out))endTurn(G)}
function advance(G){// 다음 사람으로
 if(G.echo&&!G.echoSecond&&!G.seats[G.turn].out&&!G.seats[G.turn].done){G.echoSecond=true;return}
 G.echoSecond=false;const n=G.seats.length;G.turn=(G.turn+1)%n;
 if(G.turn===G.order){G.round++;endRound(G);if(G.phase==='over')return;
  if(PICK_ROUNDS.includes(G.round)&&!G.picked[G.round]){addLog(G,`${G.round}라운드! 증강을 고르세요.`);startPick(G);return}}}
function endRound(G){G.seats.forEach(x=>x.aug.forEach(a=>{if(a.sealUntil&&G.round>=a.sealUntil){delete a.off;delete a.sealUntil}}));
 if(G.round>40){addLog(G,'40라운드가 지나 골인한 말 수로 남은 순위를 정합니다.');alive(G).sort((a,b)=>G.seats[b].pieces.filter(p=>p.n==='F').length-G.seats[a].pieces.filter(p=>p.n==='F').length).forEach(k=>{if(G.phase!=='over')place(G,k,true,'40라운드 판정')});return}
 G.seats.forEach(st=>st.aug.forEach(a=>{if(a.off&&a.until&&G.round>=a.until){a.off=false;delete a.until;addLog(G,`🐱 ${st.name}의 ${AUG[a.id].name}이(가) 돌아왔습니다.`)}}));
 if(G.school&&(G.seats[G.school.by].out||G.seats[G.school.by].done))G.school=null;
 G.seats.forEach((x,o)=>{if(x.out||x.done)return;x.pieces.forEach((p,k)=>{if(!p.box||G.round<p.box)return;delete p.box;p.lock=0;if(G.phase==='over')return;if(rnd(G)<.5){p.n='F';p.prev=null;addLog(G,`📦 ${x.name}: 상자를 열었더니… 살아 있다! 바로 골인!`);finished(G,o,[k])}else{p.n='H';p.prev=null;addLog(G,`📦 ${x.name}: 상자를 열었더니… 집으로 돌아갔습니다.`)}})});if(G.phase==='over')return;
 {const L=alive(G),f=q=>G.seats[q].pieces.filter(p=>p.n==='F'&&!p.gone).length,mn=Math.min(...L.map(f)),tf=G.seats.some((x,i)=>!x.out&&has(G,i,'tft'));L.forEach(o=>{if(!has(G,o,'songhd'))return;const x=G.seats[o];if(f(o)===mn&&L.length>1){x.ls=(x.ls||0)+(tf?2:1);addLog(G,`💔 ${x.name}: 연패 스택 ${x.ls}${tf?' (롤체 친구 버프 ×2)':''}`)}else if(x.ls){x.ls=0;addLog(G,`🤕 ${x.name}: 꼴찌 탈출! 연패 스택 초기화`)}})}
 alive(G).forEach(o=>{if(!has(G,o,'tft'))return;const x=G.seats[o],it=0,f=q=>G.seats[q].pieces.filter(p=>p.n==='F'&&!p.gone).length,top=Math.max(...alive(G).map(f)),sad=f(o)<top?1:0;if(!sad)return;x.gold=(x.gold||0)+sad;addLog(G,`💰 ${x.name}: 골드 +${sad}${it?` (이자 ${it})`:''}${sad?' (2등의 설움 +1)':''} → ${x.gold}골드`)});
 if(G.fish&&!G.seats[G.fish.s].out&&!G.seats[G.fish.s].done&&Object.keys(G.fish.n).length<4){const fr=NODES.filter(n=>n!=='o0'&&!G.fish.n[n]&&!G.seats.some(x=>x.pieces.some(q=>q.n===n)));if(fr.length)G.fish.n[fr[Math.floor(rnd(G)*fr.length)]]=1}
 alive(G).forEach(o=>{if(!has(G,o,'aristo'))return;G.polis=G.polis||{};const x=G.seats[o],c={};x.pieces.forEach(p=>{if(onBoard(p)&&p.n!=='o0')c[p.n]=(c[p.n]||0)+1});for(const n in c){if(c[n]<3||G.polis[n]!=null)continue;if(Object.values(G.polis).filter(v=>v===o).length>=3)break;G.polis[n]=o;addLog(G,`🏛️ ${x.name}: 국가는 자연적으로 형성됩니다! 폴리스가 세워졌습니다.`)}});
 G.seats.forEach((x,o)=>{if(x.out||x.done)return;x.pieces.forEach(p=>{if(!p.wal||G.round<p.wal.until)return;if(p.n==='H'){const w=walk(p.wal.n,3),d=w[w.length-1];p.n=d==='FIN'?'F':d;p.prev=null}p.lock=0;delete p.wal;addLog(G,`🌲 ${x.name}의 말이 월든 숲에서 돌아왔습니다.`)});if(x.pieces.every(p=>p.n==='F'))win(G,o,'🌲 월든에서 돌아와 모두 골인!')});
 if(alive(G).some(o=>has(G,o,'rawls'))){const L=alive(G),f=o=>G.seats[o].pieces.filter(p=>p.n==='F'&&!p.gone).length,mn=Math.min(...L.map(f));L.filter(o=>f(o)===mn).forEach(o=>{G.seats[o].bankRes.push(mk(has(G,o,'rawls')?'걸':'개','차등의 원칙'))});addLog(G,`📘 차등의 원칙: 가장 불리한 ${L.filter(o=>f(o)===mn).map(o=>G.seats[o].name).join(', ')}에게 다음 턴 보너스!`)}
 G.seats.forEach((x,o)=>{if(x.out||x.done)return;x.pieces.forEach(p=>{if(!p.rad)return;if(G.round>p.rad||!onBoard(p)){delete p.rad;return}const zone=[p.n,...nbr(p.n)];let n=0;G.seats.forEach((y,q)=>{if(q===o||y.out||y.done)return;y.pieces.forEach((r2,k)=>{if(onBoard(r2)&&zone.includes(r2.n)){sendHome(G,q,k);n++}})});if(n){fx(G,'kill',p.n,n);addLog(G,`☢️ ${x.name}의 방사능! 주변 상대 말 ${n}개가 집으로.`)}})});
 if(alive(G).some(o=>has(G,o,'galileo'))){let n=0;G.seats.forEach(x=>{if(x.out||x.done)return;x.pieces.forEach(p=>{if(!onBoard(p)||p.box)return;const w=walk(p.n,1);const d=w[w.length-1];if(d==='FIN')return;p.prev=p.n;p.n=d;n++})});if(n)addLog(G,`🔭 그래도 지구는 돈다! 판 위 말 ${n}개가 1칸씩 돌았습니다.`)}
 if(G.teachers){const T=G.teachers;if(G.round>=T.until||G.seats[T.by].out){G.teachers=null;addLog(G,'📄 기간제 교사들의 계약이 만료되었습니다. 반란 끝!')}else{const targets=new Set();G.seats.forEach((st,o)=>{if(o===T.by||st.out||st.done)return;st.pieces.forEach(p=>{if(onBoard(p))targets.add(p.n)})});
   T.list=T.list.map(n0=>{let cur=n0;for(let step=0;step<2&&targets.size;step++){if(targets.has(cur))break;const prev={},q=[cur];prev[cur]=null;let hit=null;while(q.length){const x=q.shift();if(targets.has(x)){hit=x;break}nbr(x).forEach(y=>{if(!(y in prev)){prev[y]=x;q.push(y)}})}if(!hit)break;let c=hit;while(prev[c]!==cur)c=prev[c];cur=c}
    if(targets.has(cur)){const n=killAt(G,cur,T.by,{exceptSeat:T.by,cause:'👨‍🏫 기간제 교사'});if(n)addLog(G,`👨‍🏫 기간제 교사가 말 ${n}개를 잡았습니다! (반란 ${T.until-G.round}라운드 남음)`)}return cur})}}
 if(G.reaper){const R=G.reaper;// 가장 가까운 상대 말 쪽으로 한 칸
  const targets=new Set();G.seats.forEach((st,o)=>{if(o===R.s||st.out)return;st.pieces.forEach(p=>{if(onBoard(p))targets.add(p.n)})});
  if(targets.size){const prev={},q=[R.n];prev[R.n]=null;let hit=null;while(q.length){const x=q.shift();if(targets.has(x)&&x!==R.n){hit=x;break}if(targets.has(x)&&x===R.n){hit=x;break}nbr(x).forEach(y=>{if(!(y in prev)){prev[y]=x;q.push(y)}})}
   if(hit&&hit!==R.n){let c=hit;while(prev[c]!==R.n)c=prev[c];R.n=c}
   killAt(G,R.n,R.s,{exceptSeat:R.s,cause:'💀 사신'})}}}
function tickDuel(G,s){G.duels.forEach(d=>{if(d.done||d.o!==s)return;d.left--;if(d.left<=0){d.done=true;eliminate(G,s,'🤺 승부에서 졌습니다 (3턴 안에 골인 실패).')}})}
function endTurn(G){if(G.phase==='over')return;const s=G.turn,st=G.seats[s];st.st.turns++;G.results=[];G.throws=0;
 if(G.dance===s){G.dance=-1;eliminate(G,s,'💃 라스트 댄스가 끝났습니다.')}
 G.grail=-1;tickDuel(G,s);if(G.phase==='over')return;
 advance(G);if(G.phase==='pick'||G.phase==='over')return;beginTurn(G)}

/* ---- 던지기 ---- */
function rollKind(G,s){const st=G.seats[s];
 if(G.force[s]){const k=G.force[s];delete G.force[s];return[k,'조작']}
 if(has(G,s,'modo'))return[rnd(G)<.45?'모':'도',''];
 if(has(G,s,'overflow')){let h=0;for(let i=0;i<6;i++)if(rnd(G)<.5)h++;return[['모','도','개','걸','개','윷','탈락'][h],'과유불급',h]}
 if(st.sticks===3){const r=rnd(G)*8;return[r<1?'모':r<2?(has(G,s,'clover')?'도':'빽도'):r<4?'도':r<7?'개':'걸','']}
 const w=has(G,s,'clover')?[0,3,6,4,1,1]:[1,3,6,4,1,1];let r=rnd(G)*w.reduce((a,b)=>a+b),i=0;while(r>=w[i]){r-=w[i];i++}return[KINDS[i],'']}
function throwYut(G,s,choose){if(G.phase!=='throw'||s!==G.turn||G.throws<=0)return null;const st=G.seats[s];
 if(has(G,s,'peek')&&st.peek){if(!G.force[s])G.force[s]=st.peek[0];st.peek=null}
 let k,tag;if(has(G,s,'dogae')&&!G.force[s]){k=choose==='개'?'개':choose==='도'?'도':(rnd(G)<.5?'도':'개');tag='도개'}else{const rk=rollKind(G,s);k=rk[0];tag=rk[1];var fl=rk[2];if(has(G,s,'mencius')&&k!=='탈락'){const f=st.pieces.filter(p=>p.n==='F'&&!p.gone).length,k0=k;if(f>=1&&k0==='빽도')k='도';if(f>=2&&k0==='도')k='개';if(f>=3&&k0==='개')k='걸';if(k!==k0)tag='항심'}}
 if(G.turing&&G.turing.o===s&&G.turing.left>0&&k!=='탈락'){G.turing.left--;k='도';tag='튜링 테스트';fl=1;addLog(G,`🤖 ${st.name}: 기계적으로 도… (튜링 테스트 ${3-G.turing.left}/3)`);if(!G.turing.left)G.turing=null}
 if(has(G,s,'edison')){st.eff=(st.eff||0)+1;if(st.eff%8===0){G.results.push(mk('모','영감'));addLog(G,`💡 ${st.name}: 99% 노력 끝에 영감이 번쩍! 모 +1`)}}
 if((k==='윷'||k==='모')){alive(G).forEach(o=>{if(o!==s&&has(G,o,'pavlov')){G.seats[o].bankRes.push(mk('도','조건반사'));addLog(G,`🔔 딸랑! ${G.seats[o].name}: 침이 고입니다… 도 +1`)}})}
 if(has(G,s,'songhd')&&!has(G,s,'songking')&&!G.force[s]&&k!=='탈락'&&k!=='빽도'&&rnd(G)<.15){k='빽도';tag='아픈 손가락';fl=1;addLog(G,`🤕 ${st.name}: 앗, 손가락이… 윷이 미끄러졌습니다!`)}
 if(k==='빽도'&&!G.force[s]&&!has(G,s,'score')&&!st.pieces.some(onBoard)){for(let t=0;t<12&&k==='빽도';t++){const rk=rollKind(G,s);if(rk[0]!=='탈락'){k=rk[0];fl=rk[2]}}if(k==='빽도'){k='도';fl=1}tag=tag||''}
 if(k==='탈락'){G.throws--;G.lastThrow={k:'탈락',extra:0,id:Math.random(),s,sticks:6,fl:6};eliminate(G,s,'🎋 과유불급: 윷 6개가 모두 앞면!');G.ev++;if(G.phase!=='over'&&G.turn===s)endTurn(G);return{k:'탈락',v:0}}
 if(G.bluffArm===s){G.bluffArm=null;G.throws--;G.lastThrow={k:'?',extra:0,id:Math.random(),s,sticks:st.sticks,hide:1};addLog(G,`🤫 ${st.name}: 윷 결과를 숨겼습니다!`);
  G.vote={kind:'bluff',step:1,s,real:k,voters:[s],votes:{},ret:'throw'};G.phase='vote';G.ev++;return{k:'?',v:0}}
 G.throws--;let extra=0;if(k==='윷'||k==='모')extra++;G.throws+=extra;
 if(has(G,s,'tft')){const gg={'도':1,'개':1,'걸':1,'윷':2,'모':4}[k]||0;if(gg){st.gold=(st.gold||0)+gg;addLog(G,`💰 ${st.name}: ${k}! 골드 +${gg} → ${st.gold}골드`)}}
 if(G.tribute&&G.tribute.o===s&&G.round<G.tribute.until&&(k==='도'||k==='개')&&!G.seats[G.tribute.by].out){G.seats[G.tribute.by].bankRes.push(mk(k,'상납'));G.lastThrow={k,extra,id:Math.random(),s,sticks:st.sticks,fl};addLog(G,`😼 ${st.name}: ${k}가 나왔지만 ${G.seats[G.tribute.by].name}에게 간식으로 상납했습니다…`);G.ev++;if(G.throws<=0){if(!G.results.length)endTurn(G);else G.phase='move'}return{k,v:0}}
 const res=mk(k,tag);G.results.push(res);G.turnRes.push(k);st.st.thrown[k]=1;if(k==='개')st.st.gae++;
 G.lastThrow={k,extra,id:Math.random(),s,sticks:st.sticks,fl};
 addLog(G,`${st.name}: ${k}${tag?' ('+tag+')':''}${extra?' · 한 번 더!':''}`);if(has(G,s,'slot'))slotSpin(G,s,k);
 if(has(G,s,'queen')&&st.pieces.some(p=>p.t==='queen')){st.qThrows=(st.qThrows||0)+1;if(st.qThrows>=12){win(G,s,'👑 중전마마를 12번 던질 때까지 지켰습니다!');if(G.phase!=='over'&&G.turn===s)endTurn(G);return res}}
 if(k==='걸'&&has(G,s,'jinmori')){st.st.geol++;if(st.st.geol%2===0){G.results.push(mk('개','장단'));addLog(G,`🥁 장단: 개를 하나 더 얻었습니다.`)}}
 if(k==='모'&&G.grail===s){G.ev++;eliminate(G,s,'🍷 독이 든 성배를 마신 뒤 모가 나왔습니다.');if(G.phase!=='over')endTurn(G);return res}
 if(has(G,s,'s777')&&G.turnRes.filter(x=>x===k).length>=3)win(G,s,`🎰 777: ${k}가 세 번!`);
 if(has(G,s,'score')&&KINDS.every(x=>st.st.thrown[x]))win(G,s,'🎼 악보 완성!');
 // 예언 확인 (이 사람의 첫 결과)
 if(G.turnRes.length===1)G.props=G.props.filter(pr=>{if(pr.o!==s)return true;const by=G.seats[pr.by];if(pr.k===k){by.bankRes.push(mk('모','예언'));addLog(G,`🔮 ${by.name}의 예언 적중! (${st.name}: ${k}) 다음 턴에 모를 받습니다.`)}else addLog(G,`🔮 ${by.name}의 예언은 빗나갔습니다. (${pr.k} 예상, 실제 ${k})`);return false});
 if(st.done||st.out){if(G.phase!=='over')endTurn(G);G.ev++;return res}
 // 폰 전진
 st.pieces.forEach((p,k2)=>{if(G.phase==='over'||p.t!=='pawn'||p.n==='F'||p.lock>=G.round)return;doMove(G,s,[k2],walk(p.n,1),false)});
 if(G.phase==='over'){G.ev++;return res}
 if(st.done||st.out){endTurn(G);G.ev++;return res}
 if(G.throws<=0)toMove(G);G.ev++;return res}

/* ---- 움직이기 ---- */
function groupOf(G,s,pi){const st=G.seats[s],p=st.pieces[pi];
 if(p.n==='H'||has(G,s,'cannibal')||p.t==='pawn')return[pi];
 return st.pieces.map((q,k)=>q.n===p.n&&q.t!=='pawn'?k:-1).filter(k=>k>=0)}
function canUse(G,s,r,pi){const st=G.seats[s],p=st.pieces[pi];if(!p||p.n==='F'||p.t==='pawn')return false;if(p.n==='H'&&r.v<0)return false;
 return!groupOf(G,s,pi).some(k=>st.pieces[k].lock>=G.round||st.pieces[k].dom>0)}
function anyMove(G,s){return G.results.some((r,ri)=>G.seats[s].pieces.some((p,pi)=>!!preview(G,s,ri,pi))||has(G,s,'chaos')&&G.seats.some((x,o)=>o!==s&&!x.out&&!x.done&&x.pieces.some((p,pi)=>onBoard(p)&&!!preview(G,o,ri,pi))))}
function toMove(G){G.phase='move';if(!anyMove(G,G.turn)){if(G.results.length)addLog(G,'쓸 수 있는 결과가 없어 넘어갑니다.');endTurn(G)}}
function moveLen(G,s,r){const v0=moveLen0(G,s,r);return v0>0&&(G.seats[s].cheat||0)>0?v0*2:v0}
function moveLen0(G,s,r){let v=r.v;if(v<0)return v;if(has(G,s,'kingdh'))v++;if(has(G,s,'sciking'))v++;if(has(G,s,'catking'))v++;if(has(G,s,'songking'))v++;if(has(G,s,'comboking'))v++;if(has(G,s,'chain')&&G.chainN>=3)v+=2;if(has(G,s,'diet')&&G.seats[s].dietOn)v++;if(has(G,s,'darwin')&&(G.seats[s].evo||0)>=3)v++;if(G.seats[s].pieces.some(p=>p.t==='van'&&onBoard(p)))v++;if(G.dance===s)v*=2;return v}
function preview(G,s,ri,pi){const r=G.results[ri];if(!r||!canUse(G,s,r,pi))return null;const p=G.seats[s].pieces[pi],g=groupOf(G,s,pi);
 let v=moveLen(G,s,r);if(p.n==='H'&&v>0&&has(G,s,'rabbit'))v++;{const cs=g.map(k=>G.seats[s].pieces[k].ch);if(v>0){if(cs.includes('K'))v=Math.min(v,2);else if(cs.includes('Q'))v++;else if(cs.includes('N')&&r.k==='도')v=3}}let path=v<0?[backOf(p)]:walk(p.n,v);
 const fi=path.indexOf('FIN');if(fi>=0&&g.some(k=>G.seats[s].pieces[k].t==='queen'))return null;
 if(fi>=0&&g.some(k=>G.seats[s].pieces[k].t==='mon')){const left=v-fi;path=path.slice(0,fi).concat(left>0?walk('H',left):['o1'])}
 if(path.length&&path[path.length-1]==='H')return null;
 return{dest:path[path.length-1],path,g,back:v<0}}
function doMove(G,s,g,path,back){G.chainN=g.length;// 경로를 따라 이동하며 똥·자객 처리 후 도착 처리. 반환: 잡은 횟수
 const st=G.seats[s];let from=st.pieces[g[0]].n;g.forEach(k=>{delete st.pieces[k].ride});const riders=[];G.seats.forEach((x,o)=>{if(o===s||x.out)return;x.pieces.forEach((q,k)=>{if(q.ride===s&&q.n===from&&from!=='H')riders.push([o,k])})});
 for(let i=0;i<path.length;i++){const n=path[i];if(n==='FIN')break;const last=i===path.length-1;
  if(!back&&!last&&G.poop[n]!=null&&G.poop[n]!==s){path=path.slice(0,i+1);addLog(G,`💩 ${st.name}의 말이 똥을 밟고 멈췄습니다.`);break}
  if(!back&&!last&&i>0&&G.polis&&G.polis[n]!=null&&G.polis[n]!==s){path=path.slice(0,i);addLog(G,`🏛️ ${st.name}의 말이 폴리스 성문 앞에서 멈췄습니다. (다음엔 지나갈 수 있어요)`);break}
  if(!back&&!last&&i>0&&G.seats.some(x=>x.pieces.some(q=>q.n===n&&q.labor!=null&&q.labor!==s&&q.lock>=G.round))){path=path.slice(0,i);addLog(G,`⛓️ ${st.name}의 말이 노역수에게 길이 막혔습니다.`);break}
  if(!back&&!last&&(has(G,s,'comboking')||(has(G,s,'chain')&&g.length>=2))){G.seats.forEach((x,o)=>{if(o===s||x.out||x.done)return;const vs=x.pieces.map((q,k)=>q.n===n?k:-1).filter(k=>k>=0);if(vs.length&&killStack(G,o,vs,s,'⛓️ 체인'))addLog(G,`⛓️ ${st.name}의 체인이 지나가며 ${x.name}의 말을 휩쓸었습니다!`)})}
  if(!back&&!last&&has(G,s,'catking')){G.seats.forEach((x,o)=>{if(o===s||x.out||x.done)return;const vs=x.pieces.map((q,k)=>q.n===n?k:-1).filter(k=>k>=0);if(vs.length&&killStack(G,o,vs,s,'🐕 개냥이 학살'))addLog(G,`🐕 ${st.name}의 개냥이가 지나가며 ${x.name}의 말을 물어뜯었습니다!`)})}
  if(!back&&!last&&g.some(k=>st.pieces[k].pig)){G.seats.forEach((x,o)=>{if(o===s||x.out||x.done)return;const vs=x.pieces.map((q,k)=>q.n===n?k:-1).filter(k=>k>=0);if(vs.length&&killStack(G,o,vs,s,'🐷 돼지가 깔아뭉갬'))addLog(G,`🐷 ${st.name}의 돼지가 지나가며 ${x.name}의 말을 깔아뭉갰습니다!`)})}
  if(!back&&!last&&g.some(k=>st.pieces[k].ch==='R')){G.seats.forEach((x,o)=>{if(o===s||x.out||x.done)return;const vs=x.pieces.map((q,k)=>q.n===n?k:-1).filter(k=>k>=0);if(vs.length&&killStack(G,o,vs,s,'♜ 룩이 쓸어 잡음'))addLog(G,`♜ ${st.name}의 룩이 지나가며 ${x.name}의 말을 쓸어 잡았습니다!`)})}
  if(!back&&!last&&G.enemy&&G.round<G.enemy.until&&G.enemy.o!==s){const vs=G.seats[G.enemy.o].pieces.map((q,k)=>q.n===n?k:-1).filter(k=>k>=0);if(vs.length)killStack(G,G.enemy.o,vs,s,'🚨 국가의 적(지나가며)')}
  if(!back&&!last){let as=null;G.seats.forEach((x,o)=>{if(o===s)return;x.pieces.forEach(q=>{if(q.n===n&&q.asn)as={o,q}})});
   if(as){as.q.asn=0;g.forEach(k=>{st.pieces[k].n=n});killStack(G,s,g.slice(),as.o,'🗡️ 자객');return 0}}}
 const dest=path[path.length-1],prevNode=path.length>=2?path[path.length-2]:from;
 if(G.combo&&dest!=='FIN')comboGet(G,s,dest);if(G.words&&dest!=='FIN')wordsGet(G,s,dest);
 if(riders.length){const by={};riders.forEach(([o,k])=>{const q=G.seats[o].pieces[k];if(dest==='FIN'){q.n='F';q.prev=null;delete q.ride;(by[o]=by[o]||[]).push(k)}else{q.n=dest;q.prev=prevNode}});for(const o in by){addLog(G,`🫗 ${G.seats[o].name}의 말이 스며든 채로 함께 골인했습니다!`);finished(G,+o,by[o]);if(G.phase==='over')return 0}}
 if(dest==='FIN'){g.forEach(k=>{st.pieces[k].n='F';st.pieces[k].prev=null;st.pieces[k].asn=0});finished(G,s,g);return 0}
 g.forEach(k=>{st.pieces[k].n=dest;st.pieces[k].prev=back?null:prevNode});
 if(has(G,s,'faraday')&&!back){st.chg=(st.chg||0)+path.length;while(st.chg>=6){st.chg-=6;st.bankRes.push(mk('개','전자기 유도'));addLog(G,`🧲 ${st.name}: 전기 충전 완료! 다음 턴 개 +1`)}}
 if(has(G,s,'songkg')&&dest!=='FIN'){g.forEach(k=>{const q=st.pieces[k];if(q.n!==dest)return;q.kg=(q.kg||0)+1;if(q.kg>=10&&!q.pig){q.pig=1;addLog(G,`🐷 ${st.name}의 말이 10kg! 돼지로 변신했습니다! 꿀꿀`)}else if(q.kg===5)addLog(G,`⚖️ ${st.name}의 말이 5kg! 이제 잡히지 않고 튕겨냅니다.`)})}
 const lr=land(G,s,g,dest,back);return lr}
function finished(G,s,g){const st=G.seats[s];if(has(G,s,'queen')&&st.pieces.some(p=>p.t==='queen')){st.qLife=(st.qLife||0)+g.length;addLog(G,`👑 ${st.name}: 중전마마 목숨 +${g.length} (${st.qLife})`)}g.forEach(k=>{const p=st.pieces[k];if(p.belly&&p.belly.length){const vs=[...new Set(p.belly.map(x=>x[0]))];p.belly=[];vs.forEach(o=>eliminate(G,o,`🦤 ${st.name}의 펠리컨에게 삼켜진 채로 골인했습니다.`))}});if(G.phase==='over')return;fx(G,'fin','o0',g.length);addLog(G,`🏠 ${st.name}의 말 ${g.length}개 골인!`);
 G.duels.forEach(d=>{if(!d.done&&d.o===s){d.done=true;eliminate(G,d.by,`🤺 ${st.name}이(가) 골인해서 승부에서 졌습니다.`)}});
 if(g.some(k=>st.pieces[k].t==='mara'))return win(G,s,'🏃 마라토너 골인!');
 if(g.some(k=>st.pieces[k].t==='kim')&&st.st.kimTurns<=6)return win(G,s,`🛺 김첨지가 ${st.st.kimTurns}턴 만에 골인!`);
 if(st.pieces.every(p=>p.n==='F'))win(G,s,'말을 모두 골인시켰습니다.')}
function land(G,s,g,dest,back){const st=G.seats[s];let caught=0;
 if(G.teachers&&G.teachers.by!==s&&G.teachers.list.includes(dest)){addLog(G,`👨‍🏫 ${st.name}의 말이 기간제 교사에게 붙잡혔습니다!`);killStack(G,s,g.slice(),G.teachers.by,'👨‍🏫 기간제 교사');return 0}
 if(G.reaper&&G.reaper.n===dest&&G.reaper.s!==s){killStack(G,s,g.slice(),G.reaper.s,'💀 사신');return 0}
 if(G.fish&&G.fish.n[dest]){delete G.fish.n[dest];if(G.fish.s===s){G.fish.eat++;G.throws++;addLog(G,`🐟 냠! ${st.name}의 말이 생선을 먹었습니다. 한 번 더! (${G.fish.eat}/3)`);if(G.fish.eat>=3){win(G,s,'🐟 생선 가게: 생선 3마리를 다 먹었습니다!');return 0}}else addLog(G,`🐟 ${st.name}의 말이 생선을 훔쳐 먹었습니다!`)}
 if(G.polis&&G.polis[dest]!=null&&G.polis[dest]!==s){fx(G,'kill',dest,g.length);g.forEach(k=>sendHome(G,s,k));addLog(G,`🏛️ ${st.name}의 말이 폴리스에서 쫓겨나 집으로!`);return 0}
 if(G.traps[dest]!=null&&G.traps[dest]!==s&&!has(G,s,'thoreau')){delete G.traps[dest];fx(G,'kill',dest,g.length);g.forEach(k=>sendHome(G,s,k));addLog(G,`🪤 ${st.name}의 말이 함정에 빠져 집으로!`);return 0}
 if(G.rewards[dest]){delete G.rewards[dest];addLog(G,`🎁 보상! ${st.name}의 말이 3칸 더 갑니다.`);return doMove(G,s,g,walk(dest,3),false)}
 if(G.garlic&&G.garlic.s===s&&G.garlic.nodes.includes(dest)&&!G.garlic.got.includes(dest)){G.garlic.got.push(dest);addLog(G,`🧄 ${st.name}: 마늘 ${G.garlic.got.length}/4`);if(G.garlic.got.length>=4){win(G,s,'🧄 웅녀: 마늘 4개를 모았습니다!');return 0}}
 G.seats.forEach((ot,o)=>{if(o===s||G.phase==='over')return;const vs=ot.pieces.map((q,k)=>q.n===dest?k:-1).filter(k=>k>=0);if(!vs.length)return;
  const before=G.seats[o].pieces.filter(q=>q.n==='F').length,mine=st.pieces.filter(q=>q.n==='F').length;
  const n=killStack(G,o,vs,s);if(n){caught++;if(back&&has(G,s,'backwin'))win(G,s,'🐄 소 뒷걸음질: 빽도로 잡았습니다!');if(has(G,s,'treason')&&before>mine){G.throws++;addLog(G,'🗝️ 역모: 한 번 더!')}}});
 if(has(G,s,'cannibal')){const own=st.pieces.map((q,k)=>q.n===dest&&!g.includes(k)?k:-1).filter(k=>k>=0);if(own.length){own.forEach(k=>sendHome(G,s,k));addLog(G,`🍖 ${st.name}이(가) 자기 말을 잡았습니다.`);G.throws++}}
 if(caught&&!has(G,s,'bentham'))G.throws+=caught*(G.war&&G.round<G.war.until?2:1);
 if(G.war&&G.round<G.war.until&&G.war.by!==s&&!has(G,s,'cannibal')&&dest!=='FIN'){const own=st.pieces.map((q,k)=>q.n===dest&&!g.includes(k)?k:-1).filter(k=>k>=0);if(own.length){fx(G,'kill',dest,own.length);own.forEach(k=>sendHome(G,s,k));addLog(G,`🐺 만인의 투쟁: ${st.name}의 말끼리 서로 잡아먹었습니다!`)}}
 if(DIAG.includes(dest)&&alive(G).some(o=>o!==s&&has(G,o,'bentham'))){g.forEach(k=>{if(st.pieces[k].n===dest)st.pieces[k].lock=Math.max(st.pieces[k].lock||0,G.round+1)});addLog(G,`👁️ 판옵티콘: ${st.name}의 말이 감시당해 다음 라운드까지 못 움직입니다.`)}
 lockeCheck(G);
 if(has(G,s,'tesla')&&dest!=='FIN'&&G.phase!=='over'){const cand=[];LINES.forEach(l=>{if(!l.includes(dest))return;G.seats.forEach((x,o)=>{if(o===s||x.out||x.done)return;x.pieces.forEach((q,k)=>{if(onBoard(q)&&q.n!==dest&&l.includes(q.n))cand.push([o,k])})})});if(cand.length){const[o,k]=cand[Math.floor(rnd(G)*cand.length)];const to=pushBack(G,o,groupOf(G,o,k),2);fx(G,'kill',to==='H'?'C':to,1);addLog(G,`⚡ 테슬라 코일! ${G.seats[o].name}의 말이 감전되어 2칸 뒤로!`)}}
 if(has(G,s,'star')&&dest!=='FIN'&&G.phase!=='over'){const here=st.pieces.map((q,k)=>q.n===dest&&!q.gone?k:-1).filter(k=>k>=0);if(here.length>1){const tot=here.reduce((a,k)=>a+(st.pieces[k].lv||1),0);
  here.forEach((k,i)=>{const q=st.pieces[k];if(i===0)q.lv=tot;else{q.n='F';q.gone=1;q.lv=0;q.prev=null}});addLog(G,`⭐ ${st.name}: 합체! ${tot}성`);if(tot>=8)win(G,s,'⭐ 8성을 만들었습니다!')}}
 boardWins(G);return caught}
function movePiece(G,s,ri,pi,o){if(G.phase!=='move'||s!==G.turn)return false;
 if(o!=null&&o!==s){const ot=G.seats[o];if(!has(G,s,'chaos')||!ot||ot.out||ot.done||!onBoard(ot.pieces[pi]||{}))return false;const pv=preview(G,o,ri,pi);if(!pv)return false;
  G.results.splice(ri,1);const t0=G.throws;addLog(G,`🌀 ${G.seats[s].name}이(가) ${ot.name}의 말을 움직입니다!`);doMove(G,o,pv.g,pv.path,pv.back);if(G.phase!=='over')G.throws=t0;
  G.ev++;afterAction(G,s);return true}
const pv=preview(G,s,ri,pi);if(!pv)return false;
 G.results.splice(ri,1);const t0=G.throws;doMove(G,s,pv.g,pv.path,pv.back);
 if(G.throws>t0&&G.phase!=='over')addLog(G,'한 번 더 던집니다.');
 G.ev++;afterAction(G,s);return true}
function afterAction(G,s){if(G.phase==='over'||G.phase==='pick')return;if(G.seats[s].out||G.seats[s].done){if(G.turn===s)endTurn(G);return}
 if(G.throws>0){G.phase='throw';return}
 if(!G.results.length||!anyMove(G,s)){if(G.results.length)addLog(G,'남은 결과를 쓸 수 없어 넘어갑니다.');endTurn(G)}else G.phase='move'}

/* ---- 판 접기 ---- */
const FOLDS={up:'위쪽 절반을 아래로',down:'아래쪽 절반을 위로',left:'왼쪽 절반을 오른쪽으로',right:'오른쪽 절반을 왼쪽으로'};
const AT={};NODES.forEach(n=>AT[POS[n].map(v=>Math.round(v)).join(',')]=n);
function foldNode(n,dir){if(!POS[n])return n;const[x,y]=POS[n];let nx=x,ny=y;
 if(dir==='up'&&y<49)ny=100-y;else if(dir==='down'&&y>51)ny=100-y;else if(dir==='left'&&x<49)nx=100-x;else if(dir==='right'&&x>51)nx=100-x;else return n;
 return AT[[nx,ny].map(v=>Math.round(v)).join(',')]||n}
function foldBoard(G,s,dir){const moved=[];// 접히는 쪽 말 옮기기
 const h=HALF[dir],fn=n=>nearKeep(h,foldNode(n,dir));
 G.seats.forEach((st,o)=>{if(st.out)return;st.pieces.forEach((p,k)=>{if(!onBoard(p))return;const m=fn(p.n);if(m!==p.n){moved.push({o,k,to:m});}})});
 const dests=new Set(moved.map(m=>m.to));
 // 받는 쪽에 원래 있던 상대 말은 깔림
 dests.forEach(n=>{G.seats.forEach((st,o)=>{if(o===s)return;const idx=st.pieces.map((p,k)=>p.n===n&&!moved.some(m=>m.o===o&&m.k===k)?k:-1).filter(k=>k>=0);if(idx.length)killStack(G,o,idx,s,'📄 판 접기')})});
 moved.forEach(m=>{const p=G.seats[m.o].pieces[m.k];if(p.n==='H'||p.n==='F')return;p.n=m.to;p.prev=null});
 moved.forEach(m=>{const p=G.seats[m.o].pieces[m.k];if(p.n===h.start){p.n='F'}});
 const mv=obj=>{const out={};for(const k in obj){const t=fn(k);if(t!==h.start)out[t]=obj[k]}return out};
 G.traps=mv(G.traps);G.rewards=mv(G.rewards);G.poop=mv(G.poop);
 for(const k in G.fires)G.fires[k]=fn(G.fires[k]);G.marks.forEach(m=>m.n=fn(m.n));
 if(G.garlic){G.garlic.nodes=G.garlic.nodes.map(fn);G.garlic.got=G.garlic.got.map(fn)}
 if(G.reaper)G.reaper.n=fn(G.reaper.n);if(G.teachers)G.teachers.list=G.teachers.list.map(fn);
 G.half=dir;G.fold={dir,id:Math.random()};
 G.seats.forEach(st=>st.pieces.forEach(p=>{if(onBoard(p))p.prev=null}));
 addLog(G,`📄 ${G.seats[s].name}이(가) 판을 반으로 접었습니다 (${FOLDS[dir]}). 이제 한 바퀴가 절반으로 짧아집니다! 말 ${moved.length}개가 넘어갔습니다.`);
 G.seats.forEach((st,o)=>{if(!st.out&&!st.done&&st.pieces.every(p=>p.n==='F'))win(G,o,'📄 판이 접히면서 모두 골인!')});boardWins(G)}

/* ---- 직접 쓰는 증강 ---- */
function usesLeft(G,s,id){const A=AUG[id];if(A.perTurn)return G.snTurn[s]===G.turnNo?0:1;return(A.use||0)-(G.seats[s].used[id]||0)}
function useAug(G,s,id,t){if(s!==G.turn||!['throw','move'].includes(G.phase)||!has(G,s,id))return false;const A=AUG[id];if(!A.use&&!A.perTurn)return false;if(usesLeft(G,s,id)<=0)return false;
 if(has(G,s,'laozi'))return false;
 const st=G.seats[s];t=t||{};const others=alive(G).filter(o=>o!==s);let ok=true,endAfter=false;
 const ownOn=pi=>st.pieces[pi]&&onBoard(st.pieces[pi]);
 switch(id){
  case'dogs':G.results.push(mk('개','개 풀기'));break;
  case'newton':{let n=0;G.seats.forEach(x=>{if(x.out||x.done)return;x.pieces.forEach(p=>{if(onBoard(p)&&!p.box&&p.n!=='C'){p.n='C';p.prev=null;n++}})});if(!n)return false;fx(G,'kill','C',n);addLog(G,`🍎 ${st.name}: 만유인력! 판 위 말 ${n}개가 가운데 방으로 떨어졌습니다!`);break}
  case'cheatday':{st.cheat=3;G.showN=(G.showN||0)+1;G.show={t:'cheatday',id:G.showN,who:st.name};addLog(G,`🍰 ${st.name}: 오늘은 치팅 데이!!! 내 차례 3번 동안 모든 결과 2배!`);break}
  case'sleep':{if(G.phase!=='throw'||G.turn!==s||G.turnRes.length)return false;if(rnd(G)<.2){st.dream=0;let k=frontK(G,s);if(k>=0)groupOf(G,s,k).forEach(i=>sendHome(G,s,i));addLog(G,`😴 ${st.name}: 자다가 선생님한테 걸렸습니다!! 꿈 게이지 0, 앞선 말 집으로.`)}else{st.dream=(st.dream||0)+1;addLog(G,`😴 ${st.name}: 쿨쿨… 수업 시간에 잡니다. 꿈 게이지 ${st.dream}/3`)}endAfter=true;break}
  case'reroll':{const ch=[];alive(G).forEach(o=>{if(o===s)return;const r=rerollOne(G,o);if(r)ch.push(`${G.seats[o].name} ${AUG[r[0]].name}→${AUG[r[1]].name}`)});const pool=AUGS.filter(a=>a.tag==='g'&&!st.aug.some(b=>b.id===a.id)&&a.id!=='reroll'&&a.id!=='gungame');const nw=pool.length?pool[Math.floor(rnd(G)*pool.length)].id:null;
   addLog(G,`🎲 ${st.name}: 리롤 간다!! ${ch.join(' · ')||'바뀐 증강 없음'}`);if(nw){addLog(G,`🎲 ${st.name}: 새 증강 「${AUG[nw].name}」 획득!`)}G.showN=(G.showN||0)+1;G.show={t:'reroll',id:G.showN,who:st.name,nw:nw?AUG[nw].name:''};
   if(rnd(G)<.25){const r=rerollOne(G,s);if(r)addLog(G,`📉 ${st.name}: 티어 강등… 내 「${AUG[r[0]].name}」이(가) 「${AUG[r[1]].name}」(으)로 바뀌었습니다.`)}if(nw)gain(G,s,nw);break}
  case'raiddragon':case'raiddevil':{if(G.dom||G.gun||G.wc||G.phase!=='throw'||G.turn!==s)return false;const ps=alive(G);const dv=id==='raiddevil';G.gunN=(G.gunN||0)+1;G.gun={id:G.gunN,ps,by:s,seed:Math.floor(rnd(G)*1e9),mode:'raid',boss:99,bossKind:dv?'devil':'dragon',bossName:dv?'수석 악마':'드래곤'};G.showN=(G.showN||0)+1;G.show={t:'raid',id:G.showN,who:st.name,boss:G.gun.bossName,ic:dv?'😈':'🐉'};addLog(G,`${dv?'😈':'🐉'} ${st.name}: 레이드 시작!!! ${G.gun.bossName}을(를) 모두 힘을 합쳐 쓰러뜨리세요!`);break}
  case'leadbar':{if(G.dom||G.gun||G.wc||G.lead||G.phase!=='throw'||G.turn!==s)return false;const ps=alive(G);G.lead={ord:ps.slice(ps.indexOf(s)).concat(ps.slice(0,ps.indexOf(s))),cur:0,by:s,id:(G.leadN=(G.leadN||0)+1),gap:60,tries:0,last:''};G.showN=(G.showN||0)+1;G.show={t:'lead',id:G.showN,who:st.name};addLog(G,`✏️ ${st.name}: 샤프심 결계!!! 모두 번갈아 가며 샤프심 사이로 노트를 꺼내세요`);break}
  case'hotbomb':{const o=G.seats[t.o];if(G.bomb||!o||t.o===s||o.out||o.done)return false;G.bomb={h:t.o,fuse:4+Math.floor(rnd(G)*6),by:s,pk:''};G.showN=(G.showN||0)+1;G.show={t:'bomb',id:G.showN,who:st.name,to:o.name};addLog(G,`🧨 ${st.name}: 폭탄 돌리기 시작!!! 💣 폭탄이 ${o.name}에게 갔습니다. 심지는 아무도 모릅니다…`);break}
  case'honey':{if(G.dom||G.gun||G.wc||G.phase!=='throw'||G.turn!==s)return false;if(!honeyStart(G,s))return false;break}
  case'pigking':{if(G.dom||G.gun||G.phase!=='throw'||G.turn!==s)return false;const ps=alive(G);if(ps.length<2)return false;G.gunN=(G.gunN||0)+1;G.gun={id:G.gunN,ps,by:s,seed:Math.floor(rnd(G)*1e9),mode:'boss',boss:s};G.showN=(G.showN||0)+1;G.show={t:'pigking',id:G.showN,who:st.name};addLog(G,`🐗 ${st.name}: 돼지왕 강림!!! 나머지는 카우보이가 되어 돼지왕을 물리쳐야 합니다!`);break}
  case'songdom':{if(G.dom||G.gun||G.phase!=='throw'||G.turn!==s)return false;if(!domStart(G,s))return false;break}
  case'songking':{if(!KINDS.includes(t.k)||G.phase!=='throw')return false;G.force[s]=t.k;st.peek=null;addLog(G,`🐷 ${st.name}: 송현도의 왕이 윷을 마음대로 정합니다.`);break}
  case'peek':{if(G.phase!=='throw'||G.turn!==s)return false;if(!has(G,s,'songking')&&rnd(G)<.15){let k=frontK(G,s),grp;if(k>=0)grp=groupOf(G,s,k);else{k=st.pieces.findIndex(p=>p.n==='H');grp=k>=0?[k]:[]}grp.forEach(i=>{const q=st.pieces[i];q.n='C';q.prev=null;q.lock=G.round+1});st.peek=null;G.showN=(G.showN||0)+1;G.show={t:'deathnote',id:G.showN,who:st.name};addLog(G,`📓 ${st.name}: 훔쳐보다 걸렸습니다!! 데스노트에 이름이 적혀 말이 판 가운데에 1턴 동안 갇힙니다.`);endAfter=true}else{delete G.force[s];st.peek=null;peekFill(G);addLog(G,`👀 ${st.name}: 몰래 훔쳐본 윷을 바꿨습니다…`)}break}
  case'dwit':{if(!KINDS.includes(t.k))return false;const pr=st.dwitP||.15;if(!has(G,s,'songking')&&rnd(G)<pr){let n=0;st.pieces.forEach((p,k)=>{if(onBoard(p)){fx(G,'kill',p.n,1);sendHome(G,s,k);n++}});st.skip=Math.max(st.skip||0,1);st.dwitP=.15;G.showN=(G.showN||0)+1;G.show={t:'dwit',id:G.showN,who:st.name};addLog(G,`🚨 ${st.name}: 뒷공부하다 선생님한테 걸렸습니다!! 조작 무효, 판 위 말 ${n}개 집으로, 한 턴 쉽니다.`);endAfter=true}else{G.force[s]=t.k;st.dwitP=Math.min(.6,pr+.1);addLog(G,`🤫 ${st.name}: 몰래 윷을 조작했습니다… (다음에 들킬 확률 ${Math.round(st.dwitP*100)}%)`)}break}
  case'allreset':{if(G.resetDone)return false;doReset(G,s);G.seats[s].used={};G.ev++;return true}
  case'curie':{if(!ownOn(t.pi))return false;groupOf(G,s,t.pi).forEach(k=>{st.pieces[k].rad=G.round+3});addLog(G,`☢️ ${st.name}: 말이 방사능을 띱니다! (3라운드)`);break}
  case'einstein':st.rel=G.round+2;addLog(G,`🌌 ${st.name}: 시간 팽창 시작! 3라운드 동안 내 턴마다 한 번 더.`);G.throws++;break;
  case'pasteur':{G.traps={};G.rewards={};G.poop={};G.fires={};G.polis={};G.yarn=null;G.fish=null;G.reaper=null;G.teachers=null;G.school=null;G.marks=[];addLog(G,`🧫 ${st.name}: 저온 살균! 판 위의 물체가 모두 사라졌습니다.`);break}
  case'wegener':{mapBoard(G,(x,y)=>[100-x,y]);addLog(G,`🌋 ${st.name}: 대륙 이동! 판이 좌우로 갈라져 뒤집혔습니다.`);break}
  case'turing':{const ot=G.seats[t.o];if(!ot||t.o===s||ot.out||ot.done)return false;G.turing={o:t.o,left:3};addLog(G,`🤖 ${st.name}: ${ot.name}에게 튜링 테스트! 다음 3번은 도만 나옵니다.`);break}
  case'fleming':if(rnd(G)<.3){G.results.push(mk('윷','대발견'));addLog(G,`🦠 ${st.name}: 페니실린급 대발견!! 윷 +1`)}else addLog(G,`🦠 ${st.name}: 곰팡이만 피었습니다…`);if(G.phase==='throw'&&G.throws<=0&&G.results.length)G.phase='move';break;
  case'jty':{if(G.teachers)return false;const bl=['C',...nbr('C')];let n=0;others.forEach(o=>{const x=G.seats[o];x.pieces.forEach((p,k)=>{if(onBoard(p)&&bl.includes(p.n)){sendHome(G,o,k);n++}})});bl.forEach(b=>fx(G,'kill',b,1));G.teachers={by:s,until:G.round+4,list:nbr('C').slice(0,3)};G.showN=(G.showN||0)+1;G.show={t:'boom',id:G.showN,who:st.name,n};addLog(G,`💥 ${st.name}: 호남제일고 폭파!! 상대 말 ${n}개가 날아갔습니다. 기간제 교사들의 반란이 시작됩니다! (4라운드)`);break}
  case'palm':{const k=frontK(G,s);if(k<0)return false;const ns=walk(st.pieces[k].n,2).filter(n=>n!=='FIN');let n=0;const hit=new Set(),hc={};others.forEach(o=>{const x=G.seats[o];x.pieces.forEach((p,i)=>{if(onBoard(p)&&ns.includes(p.n)){sendHome(G,o,i);n++;hit.add(o);hc[o]=(hc[o]||0)+1}})});ns.forEach(b=>fx(G,'kill',b,1));G.showN=(G.showN||0)+1;G.show={t:'palm',id:G.showN,who:st.name,n};addLog(G,`🫸 ${st.name}: 장풍!! 하아앗! 상대 말 ${n}개가 날아갔습니다.`);
   if(st.palmR){const R=st.palmR,B=st.palmB;hit.forEach(o=>{if(o===R[0]&&!B[0]){B[0]=1;addLog(G,`🫸 정석준(${G.seats[o].name})을 물리쳤습니다!`)}if(o===R[1]&&!B[1]&&(R[0]!==R[1]||hc[o]>=2)){B[1]=1;addLog(G,`🫸 배기범(${G.seats[o].name})을 물리쳤습니다!`)}});if(B[0]&&B[1]){win(G,s,'🫸 정석준과 배기범을 물리치고 1타 강사에 올랐습니다!');return true}}break}
  case'tft':{const PR={'빽도':2,'도':2,'개':3,'걸':4,'윷':7,'모':10},c=PR[t.k];if(!c)return false;if((st.gold||0)<c){addLog(G,`💰 ${st.name}: 골드가 부족합니다 (${st.gold||0}/${c})`);G.ev++;return false}st.gold-=c;st.tftBuy=st.tftBuy||{};st.tftBuy[t.k]=(st.tftBuy[t.k]||0)+1;if(st.tftBuy[t.k]%3===0){for(let i=0;i<3;i++)G.results.push(mk(t.k,'3성⭐'));addLog(G,`⭐⭐⭐ ${st.name}: ${t.k} 3성 완성!! ${t.k} 3개를 한 번에! (남은 골드 ${st.gold})`)}else{G.results.push(mk(t.k,'상점'));addLog(G,`🛒 ${st.name}: 상점에서 ${t.k} 구매 (${st.tftBuy[t.k]%3}/3성, 남은 골드 ${st.gold})`)}if(G.phase==='throw'&&G.throws<=0)G.phase='move';break}
  case'laser':{const ns=NODES.filter(n=>n!=='o0');const n=ns[Math.floor(rnd(G)*ns.length)];let c=0;others.forEach(o=>G.seats[o].pieces.forEach(p=>{if(onBoard(p)){p.n=n;p.prev=null;c++}}));if(!c)return false;fx(G,'kill',n,c);addLog(G,`🔦 ${st.name}: 레이저 포인터! 상대 말 ${c}개가 빨간 점을 쫓아 한 칸으로 우르르 몰려갔습니다!`);break}
  case'schrod':{if(!ownOn(t.pi))return false;const g=groupOf(G,s,t.pi);g.forEach(k=>{const q=st.pieces[k];q.n='H';q.prev=null;q.box=G.round+1;q.lock=G.round+1});addLog(G,`📦 ${st.name}: 말 ${g.length}개를 상자에 넣었습니다. 다음 라운드 끝에 열어 봅니다…`);break}
  case'cup':{const all=[];G.seats.forEach((x,o)=>{if(x.out||x.done)return;x.pieces.forEach((p,k)=>{if(onBoard(p))all.push([o,k])})});if(!all.length)return false;const[o,k]=all[Math.floor(rnd(G)*all.length)];const to=pushBack(G,o,groupOf(G,o,k),3);fx(G,'kill',to==='H'?'C':to,1);addLog(G,`🥛 툭! ${st.name}의 고양이가 ${o===s?'자기':G.seats[o].name+'의'} 말을 떨어뜨렸습니다. (3칸 뒤로${to==='H'?', 집까지':''})`);break}
  case'kitten':{const ot=G.seats[t.o];if(!ot||t.o===s||ot.out||ot.done)return false;const np=newPiece();np.t='kitty';ot.pieces.push(np);addLog(G,`🐈 ${st.name}: ${ot.name}에게 길고양이를 입양시켰습니다! 이제 고양이 말까지 골인해야 합니다.`);break}
  case'bully':{const ot=G.seats[t.o];if(!ot||t.o===s||ot.out||ot.done)return false;G.tribute={o:t.o,by:s,until:G.round+3};addLog(G,`😼 ${st.name}: ${ot.name}을(를) 집사로 삼았습니다! 3라운드 동안 도·개는 상납!`);break}
  case'catgift':{let n=0;others.forEach(o=>{const x=G.seats[o];if(!x.aug.some(a=>a.id==='cat')){x.aug.push({id:'cat',used:0});n++}});if(!n)return false;addLog(G,`🎀 ${st.name}: 고양이 대소동! 모두에게 고양이를 한 마리씩 선물했습니다. 🐈`);G.catCheck=1;break}
  case'sumin':{if(G.school)return false;const ns=NODES.filter(n=>n!=='o0');for(let i=ns.length-1;i>0;i--){const j=Math.floor(rnd(G)*(i+1));[ns[i],ns[j]]=[ns[j],ns[i]]}G.school={n:ns.slice(0,Math.ceil(ns.length/2)),by:s};G.ev++;addLog(G,`🏫 ${st.name}: 신흥고를 떨어뜨립니다! 🏫 표시된 칸(판의 절반!)에서 한 바퀴 안에 도망치세요! (다음 내 차례에 떨어짐)`);break}
  case'kant':{const tot=Math.max(5,G.results.reduce((a,r)=>a+Math.max(0,r.v),0));G.results=[];let n=0;others.forEach(o=>{const x=G.seats[o];x.pieces.forEach((p,k)=>{if(onBoard(p)&&p.t!=='mon'){sendHome(G,o,k);n++}})});fx(G,'kill','C',n||1);G.kantSafe={s,until:G.round+3};addLog(G,`🧐 ${st.name}: 정언명령!! 윷을 수단으로 바쳐 상대 말 ${n}개를 모두 집으로 보냈습니다!`);let k=frontK(G,s);if(k<0)k=st.pieces.findIndex(p=>p.n==='H'&&p.t!=='pawn'&&!(p.lock>=G.round));if(k>=0&&G.phase!=='over'){const t0=G.throws;doMove(G,s,groupOf(G,s,k),walk(st.pieces[k].n,tot),false);if(G.phase!=='over')G.throws=t0;addLog(G,`🧐 내 말이 ${tot}칸 나아갑니다.`)}break}
  case'thoreau':{let n=0;st.pieces.forEach(p=>{if(onBoard(p)){p.wal={n:p.n,until:G.round+2};p.n='H';p.prev=null;p.lock=G.round+2;n++}});if(!n)return false;addLog(G,`🌲 ${st.name}: 월든 숲으로 은둔합니다. (말 ${n}개, 2라운드)`);break}
  case'rawls':{const L=alive(G);if(L.length<2)return false;const arr=L.map(o=>G.seats[o].pieces.filter(p=>p.n!=='F'&&!p.gone).map(p=>p.n));let pm;do{pm=L.slice();for(let i=pm.length-1;i>0;i--){const j=Math.floor(rnd(G)*(i+1));[pm[i],pm[j]]=[pm[j],pm[i]]}}while(pm.every((x,i)=>x===L[i]));L.forEach((o,i)=>{const src=arr[L.indexOf(pm[i])];G.seats[o].pieces.filter(p=>p.n!=='F'&&!p.gone).forEach((p,j)=>{p.n=src[j]||'H';p.prev=null})});addLog(G,`🎭 ${st.name}: 무지의 베일! 모두의 말 배치가 뒤섞였습니다.`);break}
  case'renemy':{const ot=G.seats[t.o];if(t.o===s||!ot||ot.out||ot.done)return false;G.enemy={o:t.o,until:G.round+3};addLog(G,`🚨 ${ot.name}이(가) 국가의 적으로 선포되었습니다! (3라운드)`);break}
  case'general':{const L=alive(G),f=o=>G.seats[o].pieces.filter(p=>p.n==='F'&&!p.gone).length,mn=Math.min(...L.map(f));let n=0;L.forEach(o=>{let ex=f(o)-mn;G.seats[o].pieces.forEach(p=>{if(ex>0&&p.n==='F'&&!p.gone){p.n='H';p.prev=null;ex--;n++}})});if(!n)return false;addLog(G,`🗳️ ${st.name}: 일반의지! 골인한 말 ${n}개가 집으로 돌아가 모두 ${mn}개로 같아졌습니다.`);break}

  case'singer':{if(!G.results.length||!others.length)return false;let bi=0;G.results.forEach((r,i)=>{if(r.v>G.results[bi].v)bi=i});const r=G.results.splice(bi,1)[0];const f=o=>G.seats[o].pieces.filter(p=>p.n==='F'&&!p.gone).length;const tg=others.slice().sort((a,b)=>f(a)-f(b))[0];G.seats[tg].bankRes.push(mk(r.k,'기부'));
   if(rnd(G)<.5){st.util=(st.util||0)+1;addLog(G,`💸 ${st.name}: ${G.seats[tg].name}에게 ${r.k} 기부 — 성공! 공리 점수 ${st.util}/5`);if(st.util>=5)win(G,s,'💸 효율적 이타주의: 공리 점수 5점!')}else addLog(G,`💸 ${st.name}: ${G.seats[tg].name}에게 ${r.k} 기부 — 이번엔 효과가 없었습니다.`);break}
  case'loan':G.throws++;st.skip++;break;
  case'dober':{const n=Math.min(3,st.st.gae);if(!n){ok=false;break}for(let i=0;i<n;i++)G.results.push(mk('모','도베르만'));break}
  case'baduk':{if(!ownOn(t.a)||!ownOn(t.b))return false;const A1=st.pieces[t.a].n,B1=st.pieces[t.b].n;if(A1===B1)return false;
   const line=LINES.find(l=>l.includes(A1)&&l.includes(B1));if(!line)return false;let i=line.indexOf(A1),j=line.indexOf(B1);if(i>j)[i,j]=[j,i];
   let n=0;line.slice(i+1,j).forEach(nd=>{n+=killAt(G,nd,s,{exceptSeat:s,cause:'⚫ 바둑'})});G.throws+=n;break}
  case'swap':{const ot=G.seats[t.o];if(!ownOn(t.a)||t.o===s||!ot||ot.out||ot.done||!ot.pieces[t.b]||!onBoard(ot.pieces[t.b]))return false;
   const g1=groupOf(G,s,t.a),g2=groupOf(G,t.o,t.b),n1=st.pieces[t.a].n,n2=ot.pieces[t.b].n;if(n1===n2)return false;
   g1.forEach(k=>{st.pieces[k].n=n2;st.pieces[k].prev=null});g2.forEach(k=>{ot.pieces[k].n=n1;ot.pieces[k].prev=null});addLog(G,`🔀 ${st.name}와(과) ${ot.name}의 말이 자리를 바꿨습니다.`);break}
  case'magnet':{let n=0;others.filter(o=>!has(G,o,'thoreau')).forEach(o=>G.seats[o].pieces.forEach(p=>{if(onBoard(p)&&p.n!=='o0'){p.n=backOf(p);p.prev=null;n++}}));if(!n)return false;addLog(G,`🧲 ${st.name}: 상대 말 ${n}개를 1칸씩 끌어당겼습니다.`);break}
  case'tele':{if(!ownOn(t.pi))return false;const g=groupOf(G,s,t.pi);addLog(G,`✨ ${st.name}의 말이 순간이동!`);doMove(G,s,g,walk(st.pieces[t.pi].n,3),false);break}
  case'tornado':{const grp={};G.seats.forEach((x,o)=>{if(x.out)return;x.pieces.forEach((p,k)=>{if(onBoard(p)){const key=o+'|'+p.n;(grp[key]=grp[key]||[]).push([o,k])}})});
   const gs=Object.values(grp);if(gs.length<2)return false;const ns=gs.map(g=>G.seats[g[0][0]].pieces[g[0][1]].n);
   for(let i=ns.length-1;i>0;i--){const j=Math.floor(rnd(G)*(i+1));[ns[i],ns[j]]=[ns[j],ns[i]]}
   gs.forEach((g,i)=>g.forEach(([o,k])=>{const p=G.seats[o].pieces[k];p.n=ns[i];p.prev=null}));addLog(G,`🌪️ ${st.name}: 회오리! 말들의 자리가 뒤섞였습니다.`);break}
  case'ice':{const ot=G.seats[t.o];if(t.o===s||!ot||ot.out||ot.done)return false;if(has(G,t.o,'thoreau'))addLog(G,`🌲 ${ot.name}: 양심에 따라 얼음을 거부합니다!`);else{ot.pieces.forEach(p=>{if(onBoard(p))p.lock=G.round+1});addLog(G,`🧊 ${ot.name}의 말이 얼어붙었습니다.`)}break}
  case'gift':{let n=0;for(let i=0;i<3;i++){const k=freeNode(G);if(k){G.rewards[k]=1;n++}}if(!n)return false;addLog(G,`🎁 ${st.name}: 선물 상자 ${n}개를 놓았습니다.`);break}
  case'mirror':{const h=G.half?HALF[G.half]:null;const m=n=>{if(!POS[n])return n;const[x,y]=POS[n];const k=AT[Math.round(100-x)+','+Math.round(y)]||n;return h?nearKeep(h,k):k};
   G.seats.forEach(x=>x.pieces.forEach(p=>{if(onBoard(p)){p.n=m(p.n);p.prev=null}}));
   const mo=o=>{const r={};for(const k in o)r[m(k)]=o[k];return r};G.traps=mo(G.traps);G.rewards=mo(G.rewards);G.poop=mo(G.poop);G.fires=mo(G.fires);if(G.reaper)G.reaper.n=m(G.reaper.n);if(G.teachers)G.teachers.list=G.teachers.list.map(m);
   addLog(G,`🪞 ${st.name}: 거울 세계! 판이 좌우로 뒤집혔습니다.`);break}
  case'timemachine':{const back=alive(G).length;const H=G.hist||[];const snap=H[H.length-1-back];if(!snap)return false;const h=G.half?HALF[G.half]:null;
   G.seats.forEach((x,o)=>{if(x.out||x.done)return;x.pieces.forEach((p,k)=>{const n=snap[o]&&snap[o][k];if(!n||p.n==='F'||n==='F')return;p.n=n==='H'?'H':(h?nearKeep(h,n):n);p.prev=null})});
   addLog(G,`⏳ ${st.name}: 타임머신! 모든 말이 한 라운드 전으로 돌아갑니다.`);break}
  case'slot':{const sy=['🍒','🔔','7️⃣'],rl=[0,1,2].map(()=>Math.floor(rnd(G)*3)),txt=rl.map(i=>sy[i]).join('');
   const same=rl[0]===rl[1]&&rl[1]===rl[2],two=!same&&(rl[0]===rl[1]||rl[1]===rl[2]||rl[0]===rl[2]);G.showN=(G.showN||0)+1;G.show={t:'slot',r:rl,id:G.showN,who:st.name,res:same&&rl[0]===2?'잭팟!! 즉시 골인':same?'모 2개!':two?'개 1개':'꽝…'};
   if(same&&rl[0]===2){let k=-1,d=99;st.pieces.forEach((p,i)=>{if(onBoard(p)&&distFin(p.n)<d){d=distFin(p.n);k=i}});if(k<0)k=st.pieces.findIndex(p=>p.n==='H'&&p.t!=='pawn');
    addLog(G,`🎰 ${txt} 잭팟!!`);if(k>=0)doMove(G,s,groupOf(G,s,k),['FIN'],false)}
   else if(same){G.results.push(mk('모','슬롯'),mk('모','슬롯'));addLog(G,`🎰 ${txt} 모 2개!`)}
   else if(two){G.results.push(mk('개','슬롯'));addLog(G,`🎰 ${txt} 개 1개`)}
   else addLog(G,`🎰 ${txt} 꽝...`);break}
  case'clone':{if(!ownOn(t.pi))return false;const k=st.pieces.findIndex(p=>p.n==='H'&&!p.t);if(k<0)return false;st.pieces[k].n=st.pieces[t.pi].n;st.pieces[k].prev=st.pieces[t.pi].prev;addLog(G,`👥 ${st.name}: 분신술!`);break}
  case'lifeswap':{const ot=G.seats[t.o];if(t.o===s||!ot||ot.out||ot.done)return false;const A=st.pieces.filter(p=>p.n!=='F'),B=ot.pieces.filter(p=>p.n!=='F');
   const na=A.map(p=>p.n),nb=B.map(p=>p.n);A.forEach((p,i)=>{p.n=nb[i]||'H';p.prev=null});B.forEach((p,i)=>{p.n=na[i]||'H';p.prev=null});addLog(G,`🎭 ${st.name}와(과) ${ot.name}이(가) 인생을 바꿨습니다!`);break}
  case'flick':{if(G.phase!=='throw'||G.results.length||G.turnRes.length)return false;if(!ownOn(t.pi))return false;const pw=Math.max(1,Math.min(12,Math.round(+t.pw||1)));
   const from=st.pieces[t.pi].n;let L=null,d=0,i=0;for(const l of LINES){const j=l.indexOf(from);if(j<0)continue;if(l[j+1]===t.to){L=l;d=1;i=j;break}if(l[j-1]===t.to){L=l;d=-1;i=j;break}}if(!L)return false;
   const g=groupOf(G,s,t.pi),keep=G.half?HALF[G.half].keep:null;let j=i,stop=null,off=false;addLog(G,`🥌 ${st.name}: 알까기! (힘 ${pw})`);
   for(let k=0;k<pw;k++){j+=d;if(j<0||j>=L.length||keep&&!keep.has(L[j])){off=true;break}const n=L[j];let hit=false;G.seats.forEach((x,o)=>{if(o===s||x.out)return;const vs=x.pieces.map((q,qi)=>q.n===n?qi:-1).filter(qi=>qi>=0);if(vs.length){hit=true;killStack(G,o,vs,s,'🥌 알까기')}});stop=n;if(hit)break}
   if(off){g.forEach(k=>sendHome(G,s,k));addLog(G,`🥌 너무 세게 튕겨서 ${st.name}의 말이 판 밖으로 날아갔습니다!`)}else if(stop){g.forEach(k=>{st.pieces[k].n=stop;st.pieces[k].prev=null})}
   endAfter=true;break}
  case'pd':{const ps=[t.a,t.b];if(t.a===t.b||ps.some(o=>!G.seats[o]||G.seats[o].out||G.seats[o].done))return false;G.vote={kind:'pd',voters:ps,votes:{},ret:G.phase};G.phase='vote';
   addLog(G,`⛓️ 죄수의 딜레마: ${G.seats[t.a].name} vs ${G.seats[t.b].name} — 몰래 협력/배신을 고르세요!`);break}
  case'bluff':{if(G.phase!=='throw'||G.throws<=0||G.bluffArm===s)return false;G.bluffArm=s;break}
  case'zombie':{if(!ownOn(t.pi)||st.pieces[t.pi].t)return false;st.pieces[t.pi].t='zomb';addLog(G,`🧟‍♂️ ${st.name}의 말이 좀비가 되었습니다.`);break}
  case'cannon':{if(!ownOn(t.pi)||st.pieces[t.pi].t)return false;st.pieces[t.pi].t='po';addLog(G,`💣 ${st.name}의 말이 포가 되었습니다.`);break}
  case'spin':{const a=[90,180,270][Math.floor(rnd(G)*3)];G.showN=(G.showN||0)+1;G.show={t:'spin',a,id:G.showN,who:st.name};const f=a===90?(x,y)=>[100-y,x]:a===180?(x,y)=>[100-x,100-y]:(x,y)=>[y,100-x];mapBoard(G,f);addLog(G,`🎡 ${st.name}: 돌림판이 ${a}° 돌았습니다!`);break}
  case'necro':{const ot=G.seats[t.o];if(!ot||!(ot.out||ot.done)||t.o===s)return false;const wasDone=ot.done;const i=G.ranks.indexOf(t.o);if(i>=0)G.ranks[i]=null;ot.out=false;ot.done=false;ot.rank=0;ot.why='';ot.skip=0;if(wasDone){ot.cards=[];ot.letters=[];addLog(G,`🧮 ${ot.name}: 부활하면서 카드를 모두 잃었습니다.`)}if(wasDone)ot.pieces.forEach(p=>{if(!p.gone){p.n='H';p.prev=null;p.lock=0}});
   if(G.hp)G.hp[t.o]=3;(G.bonds=G.bonds||[]).push({a:s,b:t.o});addLog(G,`🧟 ${st.name}: ${ot.name}을(를) 부활시켰습니다!`);break}
  case'pelican':{if(!ownOn(t.pi)||st.pieces[t.pi].t)return false;st.pieces[t.pi].t='peli';addLog(G,`🦤 ${st.name}의 말이 펠리컨으로 변했습니다.`);break}
  case'fix':{if(!KINDS.includes(t.k))return false;G.force[s]=t.k;break}
  case'flip':{const r=G.results[t.ri];if(!r||![1,-1].includes(t.d))return false;const f=FLATS[r.k]+t.d;if(f<0||f>4)return false;G.results[t.ri]=mk(BYFLATS[f],'슬쩍');break}
  case'lonely':G.force[s]='도';break;
  case'shield':if(!ownOn(t.pi))return false;groupOf(G,s,t.pi).forEach(k=>st.pieces[k].sh=1);break;
  case'fire':if(!ownOn(t.pi))return false;G.fires[s]=st.pieces[t.pi].n;break;
  case'sacri':if(!ownOn(t.pi))return false;sendHome(G,s,t.pi);st.pieces.forEach(p=>{if(onBoard(p))p.sh=1});break;
  case'sniper':{if(G.phase!=='throw'||G.throws<=0||!NODES.includes(t.n))return false;G.throws--;G.marks.push({n:t.n,s});G.snTurn[s]=G.turnNo;break}
  case'assassin':if(!ownOn(t.pi))return false;st.pieces[t.pi].asn=1;break;
  case'illusion':{const o=G.seats[t.o];if(!o||t.o===s||o.out)return false;const a=o.aug.find(x=>x.id===t.aug&&!x.off&&!(AUG[x.id].use&&(o.used[x.id]||0)>=AUG[x.id].use));if(!a)return false;a.off=true;a.until=G.round+3;G.catCheck=1;break}
  case'hit':{const o=G.seats[t.o];if(!o||t.o===s||o.out)return false;if(has(G,t.o,'thoreau'))addLog(G,`🌲 ${o.name}: 양심에 따라 윷 맞히기를 거부합니다!`);else{o.skip=Math.max(o.skip||0,2);addLog(G,`🥏 ${o.name}: 윷에 맞아 2턴 쉽니다.`)}break}
  case'grail':G.throws+=3;G.grail=s;break;
  case'lastdance':G.throws+=2;G.dance=s;break;
  case'marathon':{const k=st.pieces.findIndex(p=>p.n==='H'&&!p.t);if(k<0)return false;st.pieces[k].t='mara';break}
  case'duel':{const o=G.seats[t.o];if(!o||t.o===s||o.out)return false;G.duels.push({by:s,o:t.o,left:3,done:false});break}
  case'domain':if(!ownOn(t.pi))return false;st.pieces[t.pi].dom=2;break;
  case'fold':if(!FOLDS[t.dir]||G.half)return false;foldBoard(G,s,t.dir);break;
  case'prophet':{if(!G.seats[t.o]||G.seats[t.o].out||G.seats[t.o].done||!KINDS.includes(t.k))return false;if(t.o===s&&G.turnRes.length>0)return false;G.props.push({by:s,o:t.o,k:t.k});break}
  case'gambler':{if(!G.seats[t.o]||G.seats[t.o].out||G.seats[t.o].done)return false;G.bets.push({by:s,who:t.o});break}
  case'plan':{const n=G.seats.length;if(!Array.isArray(t.order)||t.order.length!==n||new Set(t.order).size!==n||t.order.some(x=>!Number.isInteger(x)||x<0||x>=n))return false;
   if(t.order.some((x,i)=>G.ranks[i]!=null&&G.ranks[i]!==x))return false;G.plans.push({by:s,order:t.order});break}
  default:return false}
 if(!ok)return false;
 if(A.perTurn)G.snTurn[s]=G.turnNo;else st.used[id]=(st.used[id]||0)+1;
 addLog(G,`${A.icon} ${st.name}: ${A.name}${['prophet','gambler','plan'].includes(id)?' (예측은 비밀)':t.o!=null&&G.seats[t.o]?' → '+G.seats[t.o].name:''}`);
 G.ev++;if(G.catCheck){delete G.catCheck;checkCat(G);if(G.phase==='over')return true}
 alive(G).forEach(o=>{if(o===s||!has(G,o,'laozi')||G.phase==='over')return;const x=G.seats[o];let k=frontK(G,o);if(k<0)k=x.pieces.findIndex(p=>p.n==='H'&&!p.t&&!(p.lock>=G.round));if(k<0)return;const t0=G.throws,r0=G.results.slice();addLog(G,`☯️ ${x.name}: 무위자연 — 말이 저절로 2칸 나아갑니다.`);doMove(G,o,groupOf(G,o,k),walk(x.pieces[k].n,2),false);if(G.phase!=='over'){G.throws=t0;G.results=r0}});
 if(G.phase==='over')return true;
 if(st.done||st.out){endTurn(G);return true}
 if(endAfter){if(G.phase!=='over'){G.throws=0;G.results=[];endTurn(G)}return true}
 if(G.phase==='vote'){}else if(G.phase==='move'&&G.throws>0)G.phase='throw';
 else if(G.phase==='throw'&&G.throws<=0)toMove(G);
 else if(G.phase==='move'&&!anyMove(G,s)&&G.phase!=='over'){if(G.results.length)addLog(G,'쓸 수 있는 결과가 없어 넘어갑니다.');endTurn(G)}
 return true}

/* ---- 악마 AI ---- */
const PREF=['peace','shield','fire','vanguard','dogs','dober','four','coup','treason','assassin','friend','sniper','hit','illusion','marathon','jinmori','poop','reaper','notme','halt','bystander','fix','baduk','kim','piggy','bear','party','alone','s777','echo','comeback','pawn','loan','modo','dogae','flip','lonely','redbtn','exch','fast','sacri','cat','cat_me','cat_all','catlover','backwin','nofriend','domain','duel','cannibal','score','prophet','gambler','plan','bronze','grail','lastdance','sumin','tft','songhd','jty','songkg','palm','newton','tesla','curie','heis','darwin','einstein','galileo','edison','pasteur','faraday','wegener','turing','fleming','pavlov','chess','laser','liquid','schrod','cup','zoomies','fish','kitten','bully','catgift','hobbes','rawls','mencius','becca','locke','thoreau','mozi','renemy','kant','aristo','general','singer','bentham','laozi','redo'];
function aiPick(G,s){const st=G.seats[s];if(!st.offers)return null;if(catForced(G,s))return'cat';return st.offers.slice().sort((a,b)=>PREF.indexOf(a)-PREF.indexOf(b)+(rnd(G)-.5)*12)[0]}
function aiMove(G,s){let best=null,bs=-1e9;const st=G.seats[s];
 G.results.forEach((r,ri)=>st.pieces.forEach((p,pi)=>{const pv=preview(G,s,ri,pi);if(!pv)return;let sc=0;const d=pv.dest;
  if(d==='FIN')sc+=120*pv.g.length+(pv.g.some(k=>['mara','kim'].includes(st.pieces[k].t))?500:0);
  else{G.seats.forEach((ot,o)=>{if(o!==s&&ot.pieces.some(q=>q.n===d))sc+=80});
   if(G.traps[d]!=null&&G.traps[d]!==s)sc-=150;if(G.polis&&G.polis[d]!=null&&G.polis[d]!==s)sc-=150*pv.g.length;if(G.school&&G.school.by!==s&&G.school.n.includes(d))sc-=300;if(G.school&&G.school.by!==s&&G.school.n.includes(p.n))sc+=200;if(pv.g.some(k=>st.pieces[k].ch==='K'))G.seats.forEach((ot,o)=>{if(o===s)return;ot.pieces.forEach(q=>{if(!onBoard(q))return;for(let v=1;v<=5;v++){const w=walk(q.n,v);if(w[w.length-1]===d){sc-=40;break}}})});if(G.reaper&&G.reaper.n===d&&G.reaper.s!==s)sc-=200;if(G.rewards[d])sc+=25;if(G.garlic&&G.garlic.s===s&&G.garlic.nodes.includes(d)&&!G.garlic.got.includes(d))sc+=90;
   if(['o5','o10','C'].includes(d))sc+=18;sc+=(distFin(p.n)-distFin(d))*4;
   if(st.pieces.some((q,k)=>!pv.g.includes(k)&&q.n===d))sc+=has(G,s,'cannibal')?-60:20;
   G.seats.forEach((ot,o)=>{if(o===s)return;ot.pieces.forEach(q=>{if(!onBoard(q))return;for(let v=1;v<=5;v++){const w=walk(q.n,v);if(w[w.length-1]===d){sc-=12;break}}})})}
  if(p.n==='H')sc+=6;sc+=rnd(G)*4;if(sc>bs){bs=sc;best={ri,pi}}}));
 return best}
function aiActive(G,s){const st=G.seats[s];if(rnd(G)>.4)return null;
 const others=alive(G).filter(o=>o!==s);if(!others.length)return null;
 const lead=others.slice().sort((a,b)=>G.seats[b].pieces.filter(p=>p.n==='F').length-G.seats[a].pieces.filter(p=>p.n==='F').length)[0];
 const front=()=>{let k=-1,d=99;st.pieces.forEach((p,i)=>{if(onBoard(p)&&distFin(p.n)<d){d=distFin(p.n);k=i}});return k};
 for(const a of st.aug){if(a.off||usesLeft(G,s,a.id)<=0)continue;const f=front();
  switch(a.id){case'dogs':if(G.phase==='move')return{id:'dogs'};break;
   case'cheatday':if(G.phase==='throw'&&!G.turnRes.length&&st.pieces.some(onBoard))return{id:'cheatday'};break;
   case'sleep':if(G.phase==='throw'&&!G.turnRes.length&&(st.dream||0)<3&&!st.pieces.some(onBoard)&&rnd(G)<.5)return{id:'sleep'};break;
   case'reroll':if(G.phase==='throw'&&G.round>=6)return{id:'reroll'};break;
   case'raiddragon':case'raiddevil':if(G.phase==='throw'&&!G.gun&&rnd(G)<.25)return{id:a.id};break;
   case'leadbar':if(G.phase==='throw'&&rnd(G)<.35)return{id:'leadbar'};break;
   case'hotbomb':if(G.phase==='throw'&&!G.bomb&&others.length){const o=others[Math.floor(rnd(G)*others.length)];return{id:'hotbomb',t:{o}}}break;
   case'honey':if(G.phase==='throw'&&others.length>=1&&rnd(G)<.4)return{id:'honey'};break;
   case'pigking':if(G.phase==='throw'&&others.length>=1&&rnd(G)<.3)return{id:'pigking'};break;
   case'songdom':if(G.phase==='throw'&&others.length>=1)return{id:'domain'};break;
   case'songking':if(G.phase==='throw'&&!G.force[s])return{id:'songking',t:{k:'모'}};break;
   case'peek':if(G.phase==='throw'&&st.peek&&['빽도','도','탈락'].includes(st.peek[0]))return{id:'peek'};break;
   case'dwit':if(G.phase==='throw'&&!G.force[s]&&(st.dwitP||.15)<=.35)return{id:'dwit',t:{k:rnd(G)<.5?'모':'윷'}};break;
   case'allreset':{const fin=x=>G.seats[x].pieces.filter(p=>p.n==='F').length;const kings=['kingdh','sciking','catking'];if(G.phase==='throw'&&(others.some(o=>kings.some(k=>has(G,o,k)))||others.some(o=>fin(o)-fin(s)>=2)))return{id:'reset'};break}
   case'kant':if(others.some(o=>G.seats[o].pieces.some(onBoard)))return{id:'kant'};break;
   case'thoreau':if(st.pieces.filter(onBoard).length>=2&&rnd(G)<.3)return{id:'thoreau'};break;
   case'rawls':{const f=o=>G.seats[o].pieces.filter(p=>p.n==='F'&&!p.gone).length;if(f(s)<f(lead))return{id:'rawls'};break}
   case'renemy':return{id:a.id,t:{o:lead}};
   case'sumin':if(!G.school)return{id:'sumin'};break;
   case'newton':if(others.reduce((a,o)=>a+G.seats[o].pieces.filter(onBoard).length,0)>=3&&rnd(G)<.5)return{id:'newton'};break;
   case'curie':if(f>=0)return{id:'curie',t:{pi:f}};break;
   case'einstein':return{id:'einstein'};
   case'pasteur':if(Object.keys(G.traps).length+Object.keys(G.poop).length+Object.keys(G.polis||{}).length>1||G.teachers||G.school)return{id:'pasteur'};break;
   case'wegener':if(rnd(G)<.2)return{id:'wegener'};break;
   case'turing':return{id:'turing',t:{o:lead}};
   case'fleming':return{id:'fleming'};
   case'jty':if(!G.teachers&&others.some(o=>G.seats[o].pieces.some(onBoard)))return{id:'jty'};break;
   case'palm':{const k=frontK(G,s);if(k>=0){const ns=walk(st.pieces[k].n,2);if(others.some(o=>G.seats[o].pieces.some(p=>onBoard(p)&&ns.includes(p.n))))return{id:'palm'}}break}
   case'tft':{const g=st.gold||0;const k=g>=10&&rnd(G)<.5?'모':g>=7?'윷':g>=4?'걸':g>=3?'개':g>=2?'도':null;if(k)return{id:'tft',t:{k}};break}
   case'laser':if(others.reduce((a,o)=>a+G.seats[o].pieces.filter(onBoard).length,0)>=2)return{id:'laser'};break;
   case'schrod':if(f>=0&&rnd(G)<.5)return{id:'schrod',t:{pi:f}};break;
   case'cup':return{id:'cup'};
   case'kitten':case'bully':return{id:a.id,t:{o:lead}};
   case'catgift':if(st.aug.filter(isCat).length>=2&&rnd(G)<.3)return{id:'catgift'};break;
   case'general':{const f=o=>G.seats[o].pieces.filter(p=>p.n==='F'&&!p.gone).length;if(f(s)<f(lead))return{id:'general'};break}
   case'singer':if(G.results.length>=1)return{id:'singer'};break;case'dober':if(st.st.gae>0)return{id:'dober'};break;
   case'shield':case'fire':case'assassin':if(f>=0&&!st.pieces[f].sh)return{id:a.id,t:{pi:f}};break;
   case'hit':return{id:'hit',t:{o:lead}};
   case'prophet':{const o=others[Math.floor(rnd(G)*others.length)];return{id:'prophet',t:{o,k:'개'}}}
   case'gambler':return{id:'gambler',t:{o:lead}};
   case'plan':{const order=G.ranks.slice();const rest=alive(G).sort((a,b)=>G.seats[b].pieces.filter(p=>p.n==='F').length-G.seats[a].pieces.filter(p=>p.n==='F').length);for(let i=0;i<order.length;i++)if(order[i]==null)order[i]=rest.shift();return{id:'plan',t:{order}}}
   case'fold':{let bd=null,bv=3;for(const dir in FOLDS){let v=0;G.seats.forEach((x,o)=>x.pieces.forEach(p=>{if(!onBoard(p))return;const m=foldNode(p.n,dir);const d=distFin(p.n)-distFin(m);v+=o===s?d:-d*.6}));if(v>bv){bv=v;bd=dir}}if(bd)return{id:'fold',t:{dir:bd}};break}
   case'illusion':{const x=G.seats[lead].aug.find(y=>!y.off&&y.id!=='cat');if(x)return{id:'illusion',t:{o:lead,aug:x.id}};break}
   case'marathon':if(st.pieces.some(p=>p.n==='H'&&!p.t))return{id:'marathon'};break;
   case'fix':if(G.phase==='throw')return{id:'fix',t:{k:'모'}};break;
   case'sniper':{if(G.phase!=='throw'||G.throws<1)break;let bn=null,bc=0;const cnt={};others.forEach(o=>G.seats[o].pieces.forEach(p=>{if(onBoard(p)){cnt[p.n]=(cnt[p.n]||0)+1;if(cnt[p.n]>bc){bc=cnt[p.n];bn=p.n}}}));if(bc>=2)return{id:'sniper',t:{n:bn}};break}
   case'baduk':{const mine=st.pieces.map((p,i)=>onBoard(p)?i:-1).filter(i=>i>=0);for(const i of mine)for(const j of mine){const A1=st.pieces[i].n,B1=st.pieces[j].n;if(A1===B1)continue;const l=LINES.find(x=>x.includes(A1)&&x.includes(B1));if(!l)continue;let x=l.indexOf(A1),y=l.indexOf(B1);if(x>y)[x,y]=[y,x];if(l.slice(x+1,y).some(nd=>others.some(o=>G.seats[o].pieces.some(p=>p.n===nd))))return{id:'baduk',t:{a:i,b:j}}}break}}}
 return null}
function autoStep(G,s){const r=autoStep0(G,s);if(r)fixTurn(G);return r}
function autoStep0(G,s){if(G.gun)return false;{const B=G.bomb,st=G.seats[s];if(B&&B.h===s&&G.turn===s&&st&&st.ai&&(G.phase==='throw'||G.phase==='move')&&B.pk!==G.round+':'+G.turnN&&!G.dom&&!G.wc&&!G.lead){const n=G.seats.length;let o=-1;for(let i=1;i<n;i++){const c=(s-i+n)%n;if(!G.seats[c].out&&!G.seats[c].done){o=c;break}}if(o>=0&&bombPass(G,s,o))return true}}if(G.dom)return domAuto(G,s);if(G.wc)return wcAuto(G,s);if(G.lead)return leadAuto(G,s);
 if(G.phase==='vote'){const V=G.vote;if(V&&V.voters.includes(s)&&V.votes[s]==null)return castVote(G,s,aiVote(G,s));return false}
 if(G.phase==='pick'){const st=G.seats[s];if(st.offers)return pickAug(G,s,aiPick(G,s));return false}
 if(G.seats[s]&&G.seats[s].ai&&godReady(G,s)&&rnd(G)<.35){const L=alive(G),f=o=>G.seats[o].pieces.filter(p=>p.n==='F'&&!p.gone).length;const lead=L.slice().sort((a,b)=>f(b)-f(a))[0],last=L.slice().sort((a,b)=>f(a)-f(b))[0];const r0=rnd(G);if(godAct(G,s,r0<.4?'gift':r0<.75?'bomb':'ice',r0<.4?last:lead))return true;G.seats[s].godR=G.round}
 if(s!==G.turn)return false;const st=G.seats[s];
 if(G.phase==='throw'&&st.ai&&G.words&&(st.letters||[]).length>=3&&!(G.words.wait&&G.words.wait.s===s)){const L=st.letters,b=aiWord(L);const wt=G.words.wait;if(b.w&&(b.w.length>=5||L.length>=7||(wt&&b.p>=Math.max(...wt.ws.map(wordPow))*0.9)||(wt&&L.length>=5)))return wordSubmit(G,s,aiWordSeq(L,b.w))}
 if(G.phase==='throw'&&st.ai&&G.combo&&(st.cards||[]).length>=3){const sq=aiFormula(st.cards,G.combo.target);if(sq)return comboSubmit(G,s,sq)}
 if(G.phase==='throw'){const u=st.ai?aiActive(G,s):null;if(u&&useAug(G,s,u.id,u.t))return true;return!!throwYut(G,s,rnd(G)<.6?'개':'도')}
 if(G.phase==='move'){const u=st.ai?aiActive(G,s):null;if(u&&u.id==='dogs'&&useAug(G,s,'dogs'))return true;const m=aiMove(G,s);if(m)return movePiece(G,s,m.ri,m.pi);endTurn(G);G.ev++;return true}
 return false}
/* ---- 골인한 사람의 관전 찬스 ---- */
function godReady(G,s){const st=G.seats[s];return!!st&&st.done&&!st.out&&G.phase!=='over'&&G.phase!=='pick'&&(st.godR==null||G.round-st.godR>=2)&&alive(G).length>1}
function godAct(G,s,k,o){if(!godReady(G,s))return false;const st=G.seats[s],ot=G.seats[o];if(!ot||o===s||ot.out||ot.done)return false;
 if(k==='gift'){ot.bankRes.push(mk('개','선물'));addLog(G,`🎁 ${st.name}(${st.rank}등)의 선물: ${ot.name}은(는) 다음 턴에 개를 받습니다.`)}
 else if(k==='bomb'){const kk=frontK(G,o);if(kk<0)return false;const to=pushBack(G,o,groupOf(G,o,kk),2);fx(G,'kill',to==='H'?'C':to,1);addLog(G,`💣 ${st.name}(${st.rank}등)의 방해: ${ot.name}의 가장 앞선 말이 2칸 뒤로!`)}
 else if(k==='ice'){if(!ot.pieces.some(onBoard))return false;ot.pieces.forEach(p=>{if(onBoard(p))p.lock=Math.max(p.lock||0,G.round+1)});addLog(G,`🧊 ${st.name}(${st.rank}등)의 얼음: ${ot.name}의 판 위 말이 다음 라운드까지 얼었습니다.`)}
 else return false;st.godR=G.round;G.ev++;return true}
function peekFill(G){if(G.phase!=='throw'||G.gun)return;const t=G.turn,st=G.seats[t];if(!st||!has(G,t,'peek')||st.peek)return;st.peek=G.force[t]?[G.force[t],'조작']:rollKind(G,t);if(st.peek[0]==='빽도'&&!has(G,t,'score')&&!st.pieces.some(onBoard))st.peek=['도','']}
function apply(G,s,a){const r=apply0(G,s,a);if(r)fixTurn(G);return r}
function fixTurn(G){if(G.dom||G.wc||G.lead)return;peekFill(G);for(let i=0;i<6&&G.phase!=='over'&&!G.gun&&(G.phase==='throw'||G.phase==='move');i++){const t=G.seats[G.turn];if(!t||!(t.out||t.done))break;endTurn(G)}}
function apply0(G,s,a){if(!a||G.phase==='over'||G.gun)return false;if(G.dom)return a.t==='dom'?domAct(G,s,a.x|0,a.y|0):false;if(G.wc)return a.t==='wc'?wcAct(G,s,a.w):false;if(G.lead)return a.t==='lead'?leadAct(G,s,!!a.ok):false;if(a.t==='bomb')return bombPass(G,s,a.o|0);
 if(a.t==='god')return godAct(G,s,a.k,a.o);
 if(a.t==='pick')return pickAug(G,s,a.id);
 if(a.t==='throw')return!!throwYut(G,s,a.k);
 if(a.t==='move')return movePiece(G,s,a.ri,a.pi,a.o);
 if(a.t==='use')return useAug(G,s,a.id,a.x);
 if(a.t==='vote')return castVote(G,s,a.v);
 if(a.t==='formula')return comboSubmit(G,s,a.seq);
 if(a.t==='word')return wordSubmit(G,s,a.seq);
 if(a.t==='wcancel')return wordCancel(G,s,a.i);
 if(a.t==='po')return poMove(G,s,a.pi,a.n);
 return false}
const API0={HALF,FOLDS,foldNode,CATS,isCat,PIECES,PICK_ROUNDS,COLORS,CNAMES,POS,NODES,LINES,AUGS,AUG,TYPEICON,KINDS,FLATS,BYFLATS,step,walk,backOf,distFin,newGame,pickAug,poTargets,comboEval,gunEnd,leadTurn,wcTurn,wcNeed,koDict,domMoves,domTurn,DANI,DOMN,isWord,wordType,WTN,throwYut,movePiece,useAug,usesLeft,preview,canUse,groupOf,apply,autoStep,endTurn,godReady,has,catForced,onBoard};
const API={};for(const k in API0){const f=API0[k];API[k]=typeof f==='function'?function(G){if(G&&G.seats)FG=G;return f.apply(null,arguments)}:f}
API.setGame=G=>{FG=G};
if(typeof module!=='undefined')module.exports=API;else root.YUT=API;
})(this);
