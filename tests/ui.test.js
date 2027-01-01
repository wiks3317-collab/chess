/* UI 冒煙測試（jsdom）：射龍門下注流程、牌面圖示元件、狀態圖示、安全三件套。
   執行：npm install 後 node tests/ui.test.js（或 npm test）。缺 jsdom 直接失敗（exit 1），不假綠。 */
const fs=require("fs"),path=require("path");
let JSDOM;
try{JSDOM=require("jsdom").JSDOM;}
catch(e){try{JSDOM=require(path.join(process.env.HOME,"workspace/test-env/node_modules/jsdom")).JSDOM;}
 catch(e2){console.error("FAIL ui.test.js: jsdom not installed，請先執行 npm install");process.exit(1);}}
const dir=path.join(__dirname,"..");
const html=fs.readFileSync(path.join(dir,"index.html"),"utf8")
 .replace(/<script[^>]*src=[^>]*><\/script>/g,"").replace(/<link[^>]*>/g,"");
const dom=new JSDOM(html,{runScripts:"dangerously",url:"https://example.com/",pretendToBeVisual:true});
const w=dom.window;w.Peer=function(){};
for(const f of ["data.js","mahjong.js","app.js"]){
 const s=w.document.createElement("script");
 s.textContent=fs.readFileSync(path.join(dir,f),"utf8");
 w.document.body.appendChild(s);}
const run=c=>{const s=w.document.createElement("script");s.textContent=c;w.document.body.appendChild(s);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;
function t(name,cond){if(cond){pass++;console.log("PASS",name);}else{fail++;console.log("FAIL",name);}}
(async()=>{
 w.document.getElementById("nameInput").value="測試";
 const appHTML=()=>w.document.getElementById("app").innerHTML;
 /* 射龍門底池制：無莊家、輪流拿牌、只顯示當前玩家 */
 run("soloPlay();settings.game='dragon';settings.dragonAnte=20;startGame();"+
     "window.__pot=state.game.pot;window.__chips=state.players.map(p=>p.chips);"+
     "window.__dealer=state.game.dealer;window.__stage=state.game.stage;"+
     "window.__posts=Object.keys(state.game.posts).length;window.__turnMe=state.game.turn===myId;");
 t("dragon pot antes collected",w.__pot===80&&w.__chips.every(c=>c===280));
 t("dragon has no dealer",w.__dealer===null&&!appHTML().includes("👑 莊家"));
 t("dragon only current posts dealt",w.__stage==="dragon"&&w.__posts===1&&w.__turnMe===true);
 t("dragon pot big display + shoot/pass buttons",
   appHTML().includes("dragon-pot")&&appHTML().includes("底池")&&
   appHTML().includes("不射")&&appHTML().includes("🎯 射"));
 t("dragon only one expanded dragon row",
   (appHTML().match(/dragon-row/g)||[]).length===1);
 t("status chips show pot",appHTML().includes("status-chip")&&appHTML().includes("底池 🪙 80"));
 t("merged player rows: chips right, no separate table",
   appHTML().includes("player-head")&&appHTML().includes("🪙")&&
   (appHTML().match(/card-player/g)||[]).length===1);
 t("card face components rendered",appHTML().includes("pcard")&&appHTML().includes("pc-center"));
 /* 不射換下一位，底池不變 */
 run("sendAction({kind:'dragonPass'});window.__pot2=state.game.pot;"+
     "window.__turn2=state.game.turn;window.__passed=state.game.lastResult.passed;");
 t("dragon pass advances turn, pot unchanged",
   w.__passed===true&&w.__pot2===80&&w.__turn2!==w.__turnMe);
 /* 射注不可超過底池；射中從底池拿，籌碼守恆 */
 run("clearTimeout(aiTimer);dealDragonTurn(myId);"+
     "hostPosts[myId]=[{s:0,r:2},{s:1,r:12}];state.game.posts[myId]=hostPosts[myId];"+
     "state.game.currentPosts=hostPosts[myId];hostDeck=[{s:2,r:7}];render();"+
     "window.__sumBefore=state.players.reduce((a,p)=>a+p.chips,0)+state.game.pot;");
 run("sendAction({kind:'dragonShoot',amt:999});window.__stillTurn=state.game.turn===myId&&state.game.stage==='dragon';");
 t("dragon shoot over pot rejected",w.__stillTurn===true);
 run("sendAction({kind:'dragonShoot',amt:20});"+
     "window.__stageR=state.game.stage;window.__potR=state.game.pot;"+
     "window.__sumAfter=state.players.reduce((a,p)=>a+p.chips,0)+state.game.pot;"+
     "window.__third=!!state.game.lastResult.third;");
 t("dragon shoot wins from pot, chips conserved",
   w.__stageR==="dragonResult"&&w.__potR===60&&w.__third===true&&
   w.__sumAfter===w.__sumBefore);
 t("result third card shown as card face",appHTML().includes("dragon-mid"));
 run("sendAction({kind:'dragonNext'});window.__nextTurn=state.game.turn!==myId&&state.game.stage==='dragon';");
 t("dragon continues to next player (no round end)",w.__nextTurn===true);
 /* 底池歸零結束 */
 run("clearTimeout(aiTimer);dealDragonTurn(myId);state.game.pot=20;"+
     "hostPosts[myId]=[{s:0,r:2},{s:1,r:12}];state.game.posts[myId]=hostPosts[myId];"+
     "state.game.currentPosts=hostPosts[myId];hostDeck=[{s:2,r:7}];render();");
 run("sendAction({kind:'dragonShoot',amt:20});sendAction({kind:'dragonNext'});"+
     "window.__potOver=state.game.over&&state.game.pot===0;");
 t("dragon ends when pot reaches zero",w.__potOver===true);
 /* 有人輸光結束（不自動補碼） */
 run("startGame();state.players[1].chips=0;sendAction({kind:'dragonPass'});"+
     "window.__brokeOver=state.game.over;window.__brokeChips=state.players[1].chips;");
 t("dragon ends when a player is broke, no refill",
   w.__brokeOver===true&&w.__brokeChips===0);
 /* 同點門柱：必須猜大/猜小，賠付進底池 */
 run("startGame();hostPosts[myId]=[{s:0,r:1},{s:1,r:1}];state.game.posts[myId]=hostPosts[myId];"+
     "state.game.currentPosts=hostPosts[myId];state.game.turn=myId;selectedDragonGuess=null;render();");
 t("same posts show guess big/small",appHTML().includes("猜大")&&appHTML().includes("猜小"));
 run("sendAction({kind:'dragonShoot',amt:10});window.__noGuessTurn=state.game.turn===myId&&state.game.stage==='dragon';");
 t("same posts shoot without guess rejected",w.__noGuessTurn===true);
 run("hostDeck=[{s:2,r:9}];sendAction({kind:'dragonShoot',amt:10,guess:'big'});"+
     "window.__guess=state.game.lastResult.guess;window.__potGuess=state.game.pot;");
 t("same posts shoot with guess accepted, paid from pot",
   w.__guess==="big"&&w.__potGuess===70);
 run("clearTimeout(dragonTimer);sendAction({kind:'lobby'});");
 /* 房間：離開按鈕、主持人移除、離線不自動加入新局 */
 t("lobby has leave room button",appHTML().includes("離開"));
 run("state.players.push({id:'guest1',name:'離線客',emoji:'😀',chips:300,isAI:false,aiLevel:'normal',auto:false,online:false});"+
     "state.players.push({id:'guest2',name:'在線客',emoji:'😎',chips:300,isAI:false,aiLevel:'normal',auto:false,online:true});"+
     "settings.game='ttt';renderLobby();");
 t("host sees remove buttons in lobby",appHTML().includes("移除")&&appHTML().includes("離線"));
 run("startGame();window.__partIds=state.players.map(p=>p.id);"+
     "window.__waitIds=(state.waitingPlayers||[]).map(p=>p.id);");
 t("offline player not auto-joined, online player participates",
   w.__partIds.includes("guest2")&&!w.__partIds.includes("guest1")&&
   w.__waitIds.includes("guest1"));
 run("sendAction({kind:'lobby'});window.__lobbyIds=state.players.map(p=>p.id);");
 t("waiting player returns to lobby roster",w.__lobbyIds.includes("guest1"));
 run("window.__removedMsg='';guestConns['guest2']={send:m=>{window.__removedMsg=m.type;},close:()=>{}};"+
     "removePlayer('guest2');window.__afterRemove=state.players.map(p=>p.id);");
 t("host removes player in lobby + notified",
   !w.__afterRemove.includes("guest2")&&w.__removedMsg==="removed");
 /* 進行中移除：座位改 AI 代打 */
 run("settings.game='ttt';startGame();"+
     "state.players[1]={id:'guest3',name:'中途客',emoji:'🦊',chips:300,isAI:false,aiLevel:'normal',auto:false,online:true};"+
     "window.__removedMsg2='';guestConns['guest3']={send:m=>{window.__removedMsg2=m.type;},close:()=>{}};"+
     "removePlayer('guest3');window.__seatAI=state.players[1].isAI;");
 t("host removes player mid-game, seat becomes AI",
   w.__seatAI===true&&w.__removedMsg2==="removed");
 /* 心跳逾時標示離線 */
 run("sendAction({kind:'lobby'});"+
     "var gp=state.players.filter(p=>p.id==='guest1')[0];gp.online=true;"+
     "guestConns['guest1']={send:()=>{},close:()=>{}};hostLastSeen['guest1']=Date.now()-20000;"+
     "checkHeartbeats();window.__hbOffline=gp.online===false;");
 t("heartbeat timeout marks player offline",w.__hbOffline===true);
 /* 客人離開房間：通知主持人並回入口 */
 run("role='guest';window.__leaveSent='';"+
     "hostConn={open:true,send:m=>{window.__leaveSent=m.type;},close:()=>{}};"+
     "peer={destroy:()=>{}};leaveRoom();window.__backEntry=!state&&!!document.getElementById('nameInput');");
 t("guest leave notifies host and returns to entry",
   w.__leaveSent==="leave"&&w.__backEntry===true);
 run("document.getElementById('nameInput').value='測試';soloPlay();");
 /* 暗棋：選牌結果停留 3 秒再開始 */
 run("settings.game='darkchess';startGame();window.__darkStage=state.game.stage;");
 t("dark chess pick stage",w.__darkStage==="pick");
 /* 兩人選到同大小會重新選牌（dealDarkPick），測試須在重選時再選一次，
    否則 stage 永遠停在 pick（約 15% 機率，CI flaky 根因） */
 for(let i=0;i<150;i++){
   run("window.__darkStage=state.game.stage;window.__darkTurn=state.game.turn;"+
     "window.__darkMyPick=state.game.picks?state.game.picks[myId]:null;");
   if(w.__darkStage==="reveal")break;
   if(w.__darkStage==="pick"&&w.__darkMyPick==null)
     run("var __taken=Object.values(state.game.picks);"+
       "sendAction({kind:'pick',i:[0,1,2,3,4].filter(function(x){return __taken.indexOf(x)<0;})[0]});");
   await sleep(100);}
 t("dark reveal stage holds before play",w.__darkStage==="reveal"&&!w.__darkTurn);
 t("dark reveal shows pieces, first player and colors",
   appHTML().includes("dark-reveal")&&appHTML().includes("先手")&&
   (appHTML().includes("持紅")||appHTML().includes("持黑"))&&
   appHTML().includes("xq-piece large"));
 t("dark reveal countdown reserved height",appHTML().includes("dark-reveal-count")&&
   /秒後開始/.test(appHTML()));
 await sleep(3400);
 run("window.__darkStage2=state.game.stage;window.__darkTurn2=!!state.game.turn;");
 t("dark play starts after 3s reveal",w.__darkStage2==="play"&&w.__darkTurn2===true);
 /* 牌面元件單元檢查 */
 run("window.__card=cardHTML({s:2,r:1},false,'large');window.__back=cardBackHTML('large');"+
     "window.__mj=mjTileHTML(13,'small');window.__mjw=mjTileHTML(0);");
 t("cardHTML ace hearts corner+center",w.__card.includes("pc-corner")&&w.__card.includes("♥")&&w.__card.includes("A"));
 t("card back component",w.__back.includes("pcard back"));
 t("mahjong tong tile dots icon",w.__mj.includes("mj-dots"));
 t("mahjong wan tile icon",w.__mjw.includes("mj-num")&&w.__mjw.includes("萬"));
 /* 主題選擇：右上角按鈕＋彈出選單，不佔頁首版面 */
 const fab=w.document.getElementById("themeFab"),menu=w.document.getElementById("themeMenu");
 t("theme fab top-right, no old theme bar",!!fab&&!!menu&&!w.document.querySelector(".theme-bar"));
 t("theme menu hidden with 7 items",menu.hidden===true&&menu.querySelectorAll(".theme-item").length===7);
 fab.click();
 t("theme menu opens",menu.hidden===false&&fab.getAttribute("aria-expanded")==="true");
 [...menu.querySelectorAll(".theme-item")].find(i=>i.textContent.includes("海洋")).click();
 t("theme select applies+stores+closes",w.document.documentElement.dataset.theme==="ocean"
   &&w.localStorage.getItem("chess-theme")==="ocean"&&menu.hidden===true);
 t("selected theme marked",menu.querySelector(".theme-item.sel").textContent.includes("海洋"));
 fab.click();
 w.document.dispatchEvent(new w.KeyboardEvent("keydown",{key:"Escape",bubbles:true}));
 t("esc closes theme menu",menu.hidden===true);
 fab.click();w.document.body.click();
 t("outside click closes theme menu",menu.hidden===true);
 /* 風格選擇：調色盤按鈕與主題並存，正交不互斥掉對方設定 */
 const sfab=w.document.getElementById("styleFab"),smenu=w.document.getElementById("styleMenu");
 t("style fab+menu exist, default minimal",!!sfab&&!!smenu&&smenu.hidden===true
   &&w.document.documentElement.dataset.style==="minimal");
 t("style menu has 6 items",smenu.querySelectorAll(".style-item").length===6);
 sfab.click();
 t("style menu opens",smenu.hidden===false&&sfab.getAttribute("aria-expanded")==="true");
 [...smenu.querySelectorAll(".style-item")].find(i=>i.textContent.includes("可愛粉彩")).click();
 t("style select applies+stores+closes, theme kept",
   w.document.documentElement.dataset.style==="cute"
   &&w.localStorage.getItem("chess-style")==="cute"&&smenu.hidden===true
   &&w.document.documentElement.dataset.theme==="ocean"
   &&w.localStorage.getItem("chess-theme")==="ocean");
 t("selected style marked",smenu.querySelector(".style-item.sel").textContent.includes("可愛粉彩"));
 sfab.click();fab.click();
 t("opening theme menu closes style menu",smenu.hidden===true&&menu.hidden===false);
 w.document.dispatchEvent(new w.KeyboardEvent("keydown",{key:"Escape",bubbles:true}));
 t("esc closes theme menu after style use",menu.hidden===true);
 sfab.click();w.document.body.click();
 t("outside click closes style menu",smenu.hidden===true);
 run("setStyle('bogus');window.__styleFallback=document.documentElement.dataset.style;");
 t("invalid style falls back to minimal",w.__styleFallback==="minimal");

 /* 風格圓角一致性（jsdom 量測 computed border-radius）：
    一般/大/小/圖示/選單按鈕同吃 --style-btn-radius；標籤吃 chip、輸入吃 input、
    卡片吃 card、面板吃 panel；棋盤/牌面/麻將牌固定形狀不隨風格。 */
 {
  const styleCss=fs.readFileSync(path.join(dir,"style.css"),"utf8");
  const probe=new JSDOM("<!DOCTYPE html><html data-style=\"minimal\"><head><style>"+styleCss+"</style></head><body>"+
   "<button id=pBtn>一般</button><button class=\"big-btn\" id=pBig>大</button>"+
   "<button class=\"mini-btn\" id=pMini>小</button><button class=\"btn-gold\" id=pGold>金</button>"+
   "<div class=\"seg\"><button id=pSeg>段</button></div><div class=\"mode-grid\"><button id=pMode>模式</button></div>"+
   "<button class=\"theme-fab\" id=pFab>🎨</button><button class=\"theme-item\" id=pItem>項目</button>"+
   "<span class=\"badge\" id=pBadge>b</span><span class=\"status-chip\" id=pChip>c</span>"+
   "<span class=\"assign-tag\" id=pTag>頭</span><span class=\"theme-swatch\" id=pSwatch></span>"+
   "<input type=\"text\" id=pInput><select id=pSelect></select><details><summary id=pSummary>管理</summary></details>"+
   "<div class=\"panel\" id=pPanel></div><div class=\"player-row\" id=pRow></div>"+
   "<div class=\"thirteen-row-panel\" id=pThirteen></div><span class=\"mj-meld\" id=pMeld></span>"+
   "<div class=\"toast\" id=pToast></div><div class=\"theme-menu\" id=pMenu></div>"+
   "<div class=\"board-ttt\"><button id=pTtt>X</button></div><div class=\"board-go\"><button id=pGo></button></div>"+
   "<div class=\"board-xq\"><button id=pXq>車</button></div><button class=\"dark-cell\" id=pDark>將</button>"+
   "<button class=\"pcard\" id=pCard>A</button><button class=\"pcard large\" id=pCardL>A</button>"+
   "<button class=\"pcard small\" id=pCardS>A</button><button class=\"mtile\" id=pTile>東</button>"+
   "<button class=\"mtile small\" id=pTileS>東</button></body></html>",{pretendToBeVisual:true});
  const pw=probe.window,rad=id=>pw.getComputedStyle(pw.document.getElementById(id)).borderRadius;
  /* btn/chip/input/card/panel/menu 依 LifeHub 風格規格（含 refinement） */
  const expect={cute:["999px","999px","14px","16px","24px","18px"],
   tech:["6px","999px","6px","6px","8px","8px"],
   literary:["999px","999px","8px","12px","14px","16px"],
   industrial:["32px","0px","0px","0px","0px","0px"],
   minimal:["8px","6px","8px","8px","12px","12px"],
   retro:["12px","999px","12px","14px","18px","16px"]};
  for(const [style,[btn,chip,input,card,panel,menu]] of Object.entries(expect)){
   pw.document.documentElement.dataset.style=style;
   t("style "+style+" all buttons share btn radius "+btn,
     ["pBtn","pBig","pMini","pGold","pSeg","pMode","pFab","pItem","pSummary"].every(id=>rad(id)===btn));
   t("style "+style+" chip/input/card/panel/menu radii follow tokens",
     ["pBadge","pChip","pTag","pSwatch"].every(id=>rad(id)===chip)
     &&rad("pInput")===input&&rad("pSelect")===input
     &&["pRow","pThirteen","pMeld","pToast"].every(id=>rad(id)===card)
     &&rad("pPanel")===panel&&rad("pMenu")===menu);
   t("style "+style+" board/card/tile shapes stay fixed",
     rad("pTtt")==="12px"&&rad("pGo")==="50%"&&rad("pXq")==="50%"&&rad("pDark")==="50%"
     &&rad("pCard")==="10px"&&rad("pCardL")==="12px"&&rad("pCardS")==="8px"
     &&rad("pTile")==="8px"&&rad("pTileS")==="6px");
  }
 }

 /* ===== UI 改版：設定彈出/離開按鈕位置/版面/排序/防放大/固定高度 ===== */
 const css=fs.readFileSync(path.join(dir,"style.css"),"utf8");
 const indexHtml=fs.readFileSync(path.join(dir,"index.html"),"utf8");
 run("clearTimeout(aiTimer);clearDarkRevealTimer();"+
     "if(state&&state.phase==='game')sendAction({kind:'lobby'});"+
     "settingsOpenFor=null;renderLobby();");
 const settingsHTML=()=>{const i=appHTML().indexOf('id="gameSettings"');
   return i<0?"":appHTML().slice(i,appHTML().indexOf("開始遊戲",i));};
 t("lobby settings hidden before selecting game",
   !appHTML().includes("gameSettings")&&!appHTML().includes("AI 強度"));
 run("setSetting('game','dragon');");
 t("selecting dragon pops only its settings",
   settingsHTML().includes("射龍門底注")&&settingsHTML().includes("AI 強度")&&
   !settingsHTML().includes("圍棋路數")&&!settingsHTML().includes("跳棋人數")&&
   !settingsHTML().includes("補花"));
 run("setSetting('game','go');");
 t("selecting go pops go settings only",
   settingsHTML().includes("圍棋路數")&&!settingsHTML().includes("射龍門底注"));
 run("settingsOpenFor=null;renderLobby();");
 t("settings panel collapses",!appHTML().includes("gameSettings"));
 t("lobby has leave room button",appHTML().includes("離開房間")||appHTML().includes("🚪 離開"));
 /* 逐款開局冒煙：遊戲畫面無離開房間、有結束回遊戲大廳、一屏 class */
 const gameIds=["ttt","gomoku","xiangqi","big2","blackjack","dragon","niu","thirteen",
   "darkchess","checkers","mjtw","mjhk","mjus","go"];
 for(const gid of gameIds){
   run("clearTimeout(aiTimer);clearDragonTimer();clearDarkRevealTimer();"+
     "settings.game='"+gid+"';startGame();");
   t("game "+gid+" renders, no leave-room, has end-to-lobby",
     appHTML().includes("game-panel")&&!appHTML().includes("離開房間")&&
     appHTML().includes("結束回遊戲大廳")&&
     w.document.body.classList.contains("in-game"));
   if(gid==="big2")t("big2 layout table/opponents/hand/actions",
     appHTML().includes("table-zone")&&appHTML().includes("opp-row")&&
     appHTML().includes("my-hand")&&appHTML().includes("出牌")&&
     appHTML().includes("PASS")&&!appHTML().includes("hand backs"));
   if(gid==="thirteen"){
     t("thirteen rows panel + sorted hand",
       appHTML().includes("thirteen-rows")&&appHTML().includes("頭道")&&
       appHTML().includes("中道")&&appHTML().includes("尾道")&&
       appHTML().includes("手牌已排序"));
     run("window.__sorted=thirteenSortedIdx().map(i=>pokerRankVal(myHand[i].r));");
     t("thirteen hand sorted ascending",
       w.__sorted.every((v,i,a)=>i===0||a[i-1]<=v));
   }
   if(gid==="mjtw")t("mahjong opponents top + center + my hand",
     appHTML().includes("mj-opponents")&&appHTML().includes("mj-center")&&
     appHTML().includes("mj-hand"));
   run("clearTimeout(aiTimer);clearDragonTimer();clearDarkRevealTimer();sendAction({kind:'lobby'});");
 }
 t("back in lobby leave button returns",appHTML().includes("離開")&&
   !w.document.body.classList.contains("in-game"));
 t("touch-action manipulation on html/body and boards (no double-tap zoom)",
   /html,body\{[^}]*touch-action:manipulation/.test(css)&&
   /\.board-xq[^{]*\{[^}]*touch-action:manipulation/.test(css)&&
   css.includes("user-select:none"));
 t("viewport allows user scaling (no maximum-scale/user-scalable)",
   !indexHtml.includes("user-scalable")&&
   !indexHtml.includes("maximum-scale"));
 t("iphone one-screen game panel dvh layout",
   css.includes("height:calc(100dvh - 12px - var(--safe-top) - var(--safe-bottom))")&&css.includes("body.in-game header")&&
   css.includes("56dvh"));
 t("pwa top safe-area: wrap padding, fixed corner, in-game compensation",
   css.includes("--safe-top:env(safe-area-inset-top,0px)")&&
   css.includes("padding:var(--safe-top) 14px 48px")&&
   css.includes("top:calc(10px + var(--safe-top))")&&
   css.includes("padding:calc(6px + var(--safe-top)) 8px calc(6px + var(--safe-bottom))"));
 t("status/msg/timer fixed heights (no layout shift)",
   /\.game-panel \.msg\{height:44px/.test(css)&&
   /\.game-panel \.status-bar\{height:30px/.test(css)&&
   css.includes(".fixed-msg{height:26px"));
 t("mahjong tong/tiao rendered as inline SVG (not squashed <i>)",
   fs.readFileSync(path.join(dir,"app.js"),"utf8").includes('class="mj-svg ')&&fs.readFileSync(path.join(dir,"app.js"),"utf8").includes('viewBox="0 0 100 80"')&&
   css.includes(".mtile .mj-svg{display:block;width:84%;height:64%;flex:none"));

 /* ===== 安全三件套：身分綁連線 / 移除按鈕 XSS / 心跳還原 online ===== */
 run("clearTimeout(aiTimer);role='host';settings.game='ttt';"+
   "state={phase:'lobby',roomCode:'123456',hostId:myId,players:[newPlayer(myId,'主持人',false)],"+
   "waitingPlayers:[],settings:settings,game:null,message:'',round:0,dealerIdx:1,dealerRoundCount:0};"+
   "guestConns={};spectatorConns={};hostLastSeen={};offlineAuto={};render();"+
   "window.__mkConn=function(){return{sent:[],send:function(m){this.sent.push(m);},close:function(){}};};"+
   "window.__cA=__mkConn();hostOnMsg(__cA,{type:'join',id:'guestA',name:'阿甲'});"+
   "window.__cB=__mkConn();hostOnMsg(__cB,{type:'join',id:'guestB',name:'阿乙'});");
 t("guests join and bind to connection",
   w.__cA._pid==="guestA"&&w.__cB._pid==="guestB");
 /* 冒充主持人：客人連線自帶 id=myId 想移除他人/開局，一律以連線身分處理而被拒 */
 run("hostOnMsg(__cA,{type:'action',id:myId,action:{kind:'remove',pid:'guestB'}});"+
   "hostOnMsg(__cA,{type:'action',id:myId,action:{kind:'start'}});"+
   "hostOnMsg(__cA,{type:'action',id:myId,action:{kind:'settings',settings:{game:'go'}}});"+
   "window.__impHost=state.players.some(p=>p.id==='guestB')&&state.phase==='lobby'&&settings.game==='ttt';");
 t("guest spoofing host id cannot remove/start/change settings",w.__impHost===true);
 /* 冒充他人出牌：輪到主持人時客人自帶 id=myId 下棋被拒；輪到客人時用的是連線身分（O） */
 run("removePlayer('guestB');settings.game='ttt';startGame();clearTimeout(aiTimer);"+
   "hostOnMsg(__cA,{type:'action',id:myId,action:{kind:'move',i:0}});"+
   "window.__spoofMove=state.game.board[0]===''&&state.game.turn===myId;"+
   "sendAction({kind:'move',i:0});clearTimeout(aiTimer);"+
   "hostOnMsg(__cA,{type:'action',id:myId,action:{kind:'move',i:1}});"+
   "window.__boundMove=state.game.board[1]===state.game.marks['guestA']&&state.game.marks['guestA']==='O';");
 t("spoofed move on host turn rejected",w.__spoofMove===true);
 t("move uses connection-bound id, not msg id",w.__boundMove===true);
 /* 觀戰者連線拒絕一切 action/join */
 run("window.__cS=__mkConn();hostOnMsg(__cS,{type:'spectate',id:'tv1'});"+
   "window.__specBound=__cS._spectator===true;"+
   "hostOnMsg(__cS,{type:'action',id:myId,action:{kind:'lobby'}});"+
   "hostOnMsg(__cS,{type:'action',id:'guestA',action:{kind:'move',i:2}});"+
   "hostOnMsg(__cS,{type:'join',id:'guestC',name:'混入'});"+
   "hostOnMsg(__cS,{type:'leave',id:'guestA'});"+
   "window.__specOk=state.phase==='game'&&state.game.board[2]===''&&"+
   "!state.players.some(p=>p.id==='guestC')&&state.players.some(p=>p.id==='guestA');");
 t("spectator binds read-only",w.__specBound===true);
 t("spectator actions/join/leave all rejected",w.__specOk===true);
 /* 新連線冒用主持人 id / 在線玩家 id / 非法 id 加入皆拒絕 */
 run("window.__cX=__mkConn();hostOnMsg(__cX,{type:'join',id:myId,name:'假主持'});window.__x1=!__cX._pid;"+
   "window.__cY=__mkConn();hostOnMsg(__cY,{type:'join',id:'guestA',name:'假阿甲'});"+
   "window.__x2=!__cY._pid&&guestConns['guestA']===__cA;"+
   "window.__cZ=__mkConn();hostOnMsg(__cZ,{type:'join',id:\"a';alert(1)//\",name:'壞'});window.__x3=!__cZ._pid;"+
   "window.__cW=__mkConn();hostOnMsg(__cW,{type:'action',id:myId,action:{kind:'lobby'}});"+
   "window.__x4=state.phase==='game';");
 t("fresh join cannot impersonate host id",w.__x1===true);
 t("fresh join cannot hijack online player id",w.__x2===true);
 t("join with invalid id rejected",w.__x3===true);
 t("unbound connection action rejected",w.__x4===true);
 /* 移除按鈕 XSS：惡意名字只以跳脫文字顯示，按鈕用 data-pid 無 inline onclick */
 run("clearTimeout(aiTimer);sendAction({kind:'lobby'});"+
   "var evil=state.players.filter(p=>p.id==='guestA')[0];"+
   "evil.name=\"'<img src=x onerror=window.__xss=1>\";renderLobby();");
 const rmBtn=w.document.querySelector('[data-remove-pid="guestA"]');
 t("remove button uses data-pid, no inline onclick",
   !!rmBtn&&rmBtn.getAttribute("onclick")===null&&
   appHTML().includes('data-remove-pid="guestA"'));
 t("malicious name escaped, not executed",
   w.__xss===undefined&&!w.document.querySelector("#app img")&&
   appHTML().includes("&lt;img"));
 run("window.__badBtn=removeBtnHTML({id:\"x'\\\"><svg\",name:'n',isAI:false});");
 t("remove button omitted for invalid pid",w.__badBtn==="");
 run("window.__confirmMsg='';window.confirm=function(m){window.__confirmMsg=m;return true;};"+
   "document.querySelector('[data-remove-pid=\"guestA\"]').click();"+
   "window.__afterDeleg=state.players.map(p=>p.id);");
 t("delegated remove click works, confirm is plain text",
   !w.__afterDeleg.includes("guestA")&&w.__xss===undefined&&
   w.__confirmMsg.includes("<img"));
 /* 心跳還原：切背景逾時標離線+AI 代打，心跳恢復還原 online 並停代打，下一局不排除 */
 run("window.__cH=__mkConn();hostOnMsg(__cH,{type:'join',id:'guestH',name:'心跳客'});"+
   "settings.game='ttt';startGame();clearTimeout(aiTimer);"+
   "hostLastSeen['guestH']=Date.now()-20000;checkHeartbeats();"+
   "var hp=state.players.filter(p=>p.id==='guestH')[0];"+
   "window.__offState=hp.online===false&&hp.auto===true;"+
   "hostOnMsg(__cH,{type:'ping',id:'someoneElse'});"+
   "window.__onState=hp.online===true&&hp.auto===false;"+
   "clearTimeout(aiTimer);sendAction({kind:'lobby'});settings.game='ttt';startGame();clearTimeout(aiTimer);"+
   "window.__nextIds=state.players.map(p=>p.id);");
 t("heartbeat timeout marks offline + AI takeover",w.__offState===true);
 t("heartbeat ping restores online and stops forced AI takeover",w.__onState===true);
 t("restored player joins next game",w.__nextIds.includes("guestH"));
 /* 玩家自己開的代打，心跳恢復不應被關掉 */
 run("var hp2=state.players.filter(p=>p.id==='guestH')[0];hp2.auto=true;hp2.online=false;offlineAuto={};"+
   "hostOnMsg(__cH,{type:'ping',id:'guestH'});"+
   "window.__manualAuto=hp2.online===true&&hp2.auto===true;hp2.auto=false;"+
   "clearTimeout(aiTimer);sendAction({kind:'lobby'});");
 t("manual AI takeover kept after heartbeat restore",w.__manualAuto===true);

 /* ===== 安全加固：重連 token / 人數上限 / state 白名單 / 鎖房 ===== */
 run("clearTimeout(aiTimer);clearDragonTimer();clearDarkRevealTimer();role='host';"+
   "settings.game='ttt';hostHands={};hostMJ=null;"+
   "state={phase:'lobby',roomCode:'654321',hostId:myId,locked:false,"+
   "players:[newPlayer(myId,'主持人',false)],waitingPlayers:[],settings:settings,"+
   "game:null,message:'',round:0,dealerIdx:1,dealerRoundCount:0};"+
   "guestConns={};spectatorConns={};hostLastSeen={};offlineAuto={};"+
   "hostTokens={};hostSpectatorTokens={};render();"+
   "window.__mkConn=function(){return{sent:[],send:function(m){this.sent.push(m);},close:function(){}};};"+
   "window.__tokOf=function(c){var m=c.sent.filter(x=>x.type==='token'||x.type==='spectatorToken');"+
   "return m.length?m[m.length-1].token:null;};"+
   "window.__rejOf=function(c){var m=c.sent.filter(x=>x.type==='rejected');"+
   "return m.length?m[m.length-1]:null;};"+
   "window.__cT1=__mkConn();hostOnMsg(__cT1,{type:'join',id:'guestT1',name:'阿丙'});"+
   "window.__tok1=__tokOf(__cT1);");
 t("join issues reconnect token to guest only",
   typeof w.__tok1==="string"&&w.__tok1.length>=32&&w.__cT1._pid==="guestT1");
 run("window.__pubJSON=JSON.stringify(publicState());"+
   "window.__stateJSON=JSON.stringify(state);");
 t("token not in public state nor host state",
   !w.__pubJSON.includes(w.__tok1)&&!w.__stateJSON.includes(w.__tok1));
 /* 離線座位：無/錯 token 不得認領，也不外送 state/手牌 */
 run("var tp=state.players.filter(p=>p.id==='guestT1')[0];tp.online=false;"+
   "delete guestConns['guestT1'];hostHands['guestT1']=[{s:3,r:12}];"+
   "window.__cBad=__mkConn();hostOnMsg(__cBad,{type:'join',id:'guestT1',name:'冒充'});"+
   "window.__cBad2=__mkConn();hostOnMsg(__cBad2,{type:'join',id:'guestT1',name:'冒充',token:'wrong-token-wrong-token'});"+
   "window.__badOk=!__cBad._pid&&!__cBad2._pid&&tp.online===false&&!guestConns['guestT1']&&"+
   "__rejOf(__cBad).reason==='token'&&__rejOf(__cBad2).reason==='token'&&"+
   "__cBad.sent.every(m=>m.type==='rejected')&&__cBad2.sent.every(m=>m.type==='rejected');");
 t("offline seat claim without/with wrong token rejected, no state leaked",w.__badOk===true);
 /* 正確 token 認領＋輪替：舊 token 失效，新 token 可接管活連線 */
 run("window.__cT2=__mkConn();hostOnMsg(__cT2,{type:'join',id:'guestT1',name:'阿丙',token:__tok1});"+
   "window.__tok2=__tokOf(__cT2);"+
   "window.__reclaimOk=__cT2._pid==='guestT1'&&tp.online===true&&__tok2&&__tok2!==__tok1;"+
   "window.__cBad3=__mkConn();hostOnMsg(__cBad3,{type:'join',id:'guestT1',token:__tok1});"+
   "window.__oldTokDead=!__cBad3._pid&&__rejOf(__cBad3).reason==='token'&&guestConns['guestT1']===__cT2;"+
   "window.__cT3=__mkConn();hostOnMsg(__cT3,{type:'join',id:'guestT1',token:__tok2});"+
   "window.__tok3=__tokOf(__cT3);"+
   "window.__takeoverOk=__cT3._pid==='guestT1'&&guestConns['guestT1']===__cT3&&"+
   "__cT2.sent.some(m=>m.type==='replaced');");
 t("correct token reclaims offline seat and rotates token",w.__reclaimOk===true);
 t("rotated-out old token cannot reclaim",w.__oldTokDead===true);
 t("correct token takes over live connection, old conn notified",w.__takeoverOk===true);
 /* 客人 token 存 localStorage（依房間碼） */
 run("saveReconnect('654321','guestT1',__tok3);"+
   "window.__saved=loadReconnect('654321');clearReconnect('654321');"+
   "window.__cleared=loadReconnect('654321');");
 t("reconnect token persists in localStorage per room",
   w.__saved&&w.__saved.id==="guestT1"&&w.__saved.token===w.__tok3&&w.__cleared===null);
 /* 鎖房：新玩家/新觀戰拒絕，已在房內（含 token 重連）不受影響，客人不能解鎖 */
 run("window.__cTVa=__mkConn();hostOnMsg(__cTVa,{type:'spectate',id:'tvA'});"+
   "window.__tvTokA=__tokOf(__cTVa);toggleLock();renderLobby();"+
   "window.__lockUI=state.locked===true;");
 t("host locks room, lobby shows unlock button",
   w.__lockUI===true&&appHTML().includes("解鎖房間")&&appHTML().includes("房間已鎖定"));
 run("window.__cNew=__mkConn();hostOnMsg(__cNew,{type:'join',id:'guestNew',name:'新人'});"+
   "window.__cTVnew=__mkConn();hostOnMsg(__cTVnew,{type:'spectate',id:'tvNew'});"+
   "window.__lockedReject=!__cNew._pid&&__rejOf(__cNew).reason==='locked'&&"+
   "!__cTVnew._pid&&__rejOf(__cTVnew).reason==='locked'&&"+
   "!state.players.some(p=>p.id==='guestNew')&&!spectatorConns['tvNew'];");
 t("locked room rejects new player and new spectator with message",w.__lockedReject===true);
 run("tp.online=false;delete guestConns['guestT1'];delete spectatorConns['tvA'];"+
   "window.__cT4=__mkConn();hostOnMsg(__cT4,{type:'join',id:'guestT1',token:__tok3});"+
   "window.__tok4=__tokOf(__cT4);"+
   "window.__cTVa2=__mkConn();hostOnMsg(__cTVa2,{type:'spectate',id:'tvA',token:__tvTokA});"+
   "window.__tvTokA2=__tokOf(__cTVa2);"+
   "window.__lockedReclaim=__cT4._pid==='guestT1'&&tp.online===true&&"+
   "__cTVa2._spectator===true&&state.locked===true;"+
   "hostOnMsg(__cT4,{type:'action',id:myId,action:{kind:'lock'}});"+
   "window.__guestNoUnlock=state.locked===true;");
 t("locked room still allows token reconnect for player and spectator",w.__lockedReclaim===true);
 t("guest cannot unlock room via spoofed lock action",w.__guestNoUnlock===true);
 run("role='guest';renderLobby();window.__guestLobbyHTML=document.getElementById('app').innerHTML;"+
   "role='host';toggleLock();"+
   "window.__cNew2=__mkConn();hostOnMsg(__cNew2,{type:'join',id:'guestNew',name:'新人'});"+
   "window.__cTVb=__mkConn();hostOnMsg(__cTVb,{type:'spectate',id:'tvB'});"+
   "window.__unlockedOk=state.locked===false&&__cNew2._pid==='guestNew'&&__cTVb._spectator===true;");
 t("guest lobby has no lock toggle, only locked hint",
   !w.__guestLobbyHTML.includes("toggleLock")&&w.__guestLobbyHTML.includes("房間已鎖定"));
 t("unlocking allows new player and spectator again",w.__unlockedOk===true);
 /* 人數上限：真人座位 8（含主持人）、觀戰 4 台，超限拒絕；既有者重連不受上限擋 */
 run("window.__fillConns=[];"+
   "for(var i=0;humanSeatCount()<MAX_ROOM_PLAYERS;i++){"+
   "var c=__mkConn();hostOnMsg(c,{type:'join',id:'guestF'+i,name:'填位'+i});__fillConns.push(c);}"+
   "window.__cOver=__mkConn();hostOnMsg(__cOver,{type:'join',id:'guestOver',name:'超額'});"+
   "window.__capOk=humanSeatCount()===8&&!__cOver._pid&&__rejOf(__cOver).reason==='full'&&"+
   "!state.players.some(p=>p.id==='guestOver');"+
   "window.__tvFill=[];"+
   "for(var j=0;Object.keys(spectatorConns).length<MAX_SPECTATORS;j++){"+
   "var tc=__mkConn();hostOnMsg(tc,{type:'spectate',id:'tvF'+j});__tvFill.push(tc);}"+
   "window.__cTVover=__mkConn();hostOnMsg(__cTVover,{type:'spectate',id:'tvOver'});"+
   "window.__tvCapOk=Object.keys(spectatorConns).length===4&&!__cTVover._spectator&&"+
   "__rejOf(__cTVover).reason==='full';");
 t("player cap 8 enforced with rejection message",w.__capOk===true);
 t("spectator cap 4 enforced with rejection message",w.__tvCapOk===true);
 run("tp.online=false;delete guestConns['guestT1'];"+
   "window.__cT5=__mkConn();hostOnMsg(__cT5,{type:'join',id:'guestT1',token:__tok4});"+
   "delete spectatorConns['tvA'];"+
   "window.__cTVa3=__mkConn();hostOnMsg(__cTVa3,{type:'spectate',id:'tvA',token:__tvTokA2});"+
   "window.__capReclaim=__cT5._pid==='guestT1'&&__cTVa3._spectator===true;");
 t("existing player/spectator reconnect not blocked by caps",w.__capReclaim===true);
 /* 白名單：注入秘密欄位，publicState 一律不外送 */
 run("state.secretHost='TOPSECRET';state.players[0].token='TOPSECRET';"+
   "settings.secretKey='TOPSECRET';hostTokens['ghost']='TOPSECRETTOKEN';"+
   "window.__wlFails=[];"+
   "['ttt','gomoku','xiangqi','big2','blackjack','dragon','niu','thirteen',"+
   "'darkchess','checkers','mjtw','mjhk','mjus','go','unknownGame'].forEach(function(gid){"+
   "state.game={type:gid,over:false,turn:myId,stage:'play',dealer:myId,"+
   "secretHand:[{s:3,r:12}],hostDeck:[{s:0,r:1}],hands:{x:[1,2,3]},wall:[9,9,9],"+
   "history:['TOPSECRET'],posts:{x:[{s:0,r:1}]},decisions:{x:{shoot:true}},"+
   "results:{x:{label:'x'}},publicCards:{x:[{s:3,r:12}]},rows:{x:[[{s:3,r:12}]]},"+
   "result:{hand:[5,5,5]},board:null,pickCards:[{c:'r',t:'K'}],picks:{},colors:{},"+
   "counts:{},announced:{},submitted:{},seats:[],finished:[],captures:{},"+
   "handCounts:{},melds:{},flowers:{},discards:{},seatWind:{},passSubmitted:{}};"+
   "var pub=publicState(),json=JSON.stringify(pub);"+
   "if(json.includes('TOPSECRET')||json.includes('secretHand')||json.includes('hostDeck')||"+
   "json.includes('\"hands\"')||json.includes('\"wall\"')||'dealerIdx' in pub||"+
   "'mjStreak' in pub||pub.players[0].token||pub.settings.secretKey)__wlFails.push(gid);});"+
   "state.game=null;delete state.secretHost;delete state.players[0].token;"+
   "delete settings.secretKey;delete hostTokens['ghost'];");
 t("whitelist strips injected secrets for all 14 games + unknown type",
   Array.isArray(w.__wlFails)&&w.__wlFails.length===0);
 /* 白名單階段閘門：暗棋/13支/21點妞妞/麻將暗槓與結果 */
 run("state.game={type:'darkchess',stage:'pick',colors:{},picks:{},"+
   "board:[[{c:'r',t:'K',faceUp:false},{c:'b',t:'P',faceUp:true},null]],"+
   "pickCards:[{c:'r',t:'K'},{c:'b',t:'A'}],pickReveal:[{c:'r',t:'K'}]};"+
   "var dpub=publicState().game;"+
   "window.__darkWL=dpub.board[0][0].faceUp===false&&!('c' in dpub.board[0][0])&&"+
   "!('t' in dpub.board[0][0])&&dpub.board[0][1].t==='P'&&"+
   "dpub.pickCards.every(c=>c.faceUp===false&&!('t' in c))&&dpub.pickReveal===null;"+
   "state.game={type:'thirteen',stage:'arrange',submitted:{},unit:10,"+
   "rows:{x:[[{s:3,r:12}]]},deltas:{x:99}};var tpub=publicState().game;"+
   "window.__thirteenWL=tpub.rows===null&&tpub.deltas===null;"+
   "state.game.stage='done';tpub=publicState().game;"+
   "window.__thirteenDone=tpub.rows.x[0][0].r===12&&tpub.deltas.x===99;"+
   "state.game={type:'blackjack',stage:'play',over:false,dealer:myId,bets:{},"+
   "publicCards:{x:[{s:3,r:12}]},results:{x:{label:'贏'}}};var bpub=publicState().game;"+
   "window.__bjWL=Object.keys(bpub.publicCards).length===0&&Object.keys(bpub.results).length===0;"+
   "state.game.over=true;bpub=publicState().game;"+
   "window.__bjDone=bpub.publicCards.x[0].r===12&&bpub.results.x.label==='贏';"+
   "state.game={type:'mjtw',stage:'play',over:false,seats:[myId],dealer:myId,"+
   "seatWind:{},handCounts:{},flowers:{},discards:{},passSubmitted:{},"+
   "melds:{x:[{type:'ckong',tile:5,open:false},{type:'pong',tile:7,open:true}]},"+
   "result:{winner:myId,hand:[1,2,3]}};var mpub=publicState().game;"+
   "window.__mjWL=mpub.melds.x[0].tile===null&&mpub.melds.x[1].tile===7&&mpub.result===null;"+
   "state.game={type:'go',size:9,board:[['B','']],colors:{},captures:{B:0,W:0},"+
   "passes:0,last:null,score:null,history:['abc']};"+
   "window.__goWL=!('history' in publicState().game);"+
   "state.game={type:'dragon',stage:'dragon',pot:80,ante:20,bets:{},"+
   "currentPosts:[{s:0,r:2},{s:1,r:12}],posts:{x:[{s:0,r:1}]},"+
   "decisions:{x:{shoot:true}},results:{x:{}},lastResult:null};var drpub=publicState().game;"+
   "window.__dragonWL=drpub.currentPosts.length===2&&!('posts' in drpub)&&"+
   "!('decisions' in drpub)&&!('results' in drpub)&&drpub.pot===80;state.game=null;");
 t("whitelist hides dark-chess unflipped pieces and pick cards",w.__darkWL===true);
 t("whitelist hides thirteen rows before showdown, reveals after",
   w.__thirteenWL===true&&w.__thirteenDone===true);
 t("whitelist hides blackjack cards before settlement, reveals after",
   w.__bjWL===true&&w.__bjDone===true);
 t("whitelist hides mahjong concealed kong tile and pre-end result",w.__mjWL===true);
 t("whitelist drops go history, keeps dragon public posts only",
   w.__goWL===true&&w.__dragonWL===true);
 /* 私人手牌只給本人，broadcast 公開 state 不含手牌 */
 run("__cT5.sent=[];__cNew2.sent=[];hostHands['guestT1']=[{s:3,r:12}];"+
   "hostHands['guestNew']=[{s:0,r:3}];sendPrivate('guestT1');broadcast();"+
   "window.__privOk=__cT5.sent.some(m=>m.type==='hand'&&m.hand[0].r===12)&&"+
   "!__cNew2.sent.some(m=>m.type==='hand')&&"+
   "__cNew2.sent.filter(m=>m.type==='state').every(m=>"+
   "!JSON.stringify(m.state).includes('\"r\":12'));hostHands={};");
 t("private hand sent only to owner, public state has no hand",w.__privOk===true);
 /* 被接管的舊連線失效：不能再 leave/action/重送 join 拿狀態 */
 run("__cT4.sent=[];hostOnMsg(__cT4,{type:'leave',id:'guestT1'});"+
   "hostOnMsg(__cT4,{type:'join',id:'guestT1'});"+
   "window.__oldConnDead=state.players.some(p=>p.id==='guestT1')&&"+
   "guestConns['guestT1']===__cT5&&__cT4.sent.length===0;"+
   "window.__cCollide=__mkConn();hostOnMsg(__cCollide,{type:'join',id:'tvA',name:'撞號'});"+
   "window.__collideOk=!__cCollide._pid&&__rejOf(__cCollide).reason==='invalid';");
 t("superseded old connection cannot leave or re-join for state",w.__oldConnDead===true);
 t("player join cannot reuse a spectator id",w.__collideOk===true);
 /* 14 款：客人與電視只靠白名單 state 就能渲染（不退步） */
 run("clearTimeout(aiTimer);role='host';"+
   "state={phase:'lobby',roomCode:'SOLO',hostId:myId,locked:false,"+
   "players:[newPlayer(myId,'主持人',false)],waitingPlayers:[],settings:settings,"+
   "game:null,message:'',round:0,dealerIdx:1,dealerRoundCount:0};"+
   "guestConns={};spectatorConns={};hostTokens={};hostSpectatorTokens={};"+
   "window.__guestRenderFails=[];"+
   "['ttt','gomoku','xiangqi','big2','blackjack','dragon','niu','thirteen',"+
   "'darkchess','checkers','mjtw','mjhk','mjus','go'].forEach(function(gid){"+
   "try{role='host';settings.game=gid;startGame();clearTimeout(aiTimer);"+
   "clearDragonTimer();clearDarkRevealTimer();"+
   "var hostState=state,pub=publicState();"+
   "if(JSON.stringify(pub).includes('hostDeck')||JSON.stringify(pub).includes('\"hands\"'))"+
   "__guestRenderFails.push(gid+':leak');"+
   "state=pub;role='guest';renderGame();"+
   "if(!document.getElementById('app').innerHTML.includes('game-panel'))"+
   "__guestRenderFails.push(gid+':guest');"+
   "role='tv';renderTV();"+
   "if(!document.getElementById('app').innerHTML.includes('tv-title'))"+
   "__guestRenderFails.push(gid+':tv');"+
   "state=hostState;role='host';sendAction({kind:'lobby'});"+
   "clearTimeout(aiTimer);clearDragonTimer();clearDarkRevealTimer();"+
   "}catch(e){__guestRenderFails.push(gid+':'+e.message);}});");
 t("all 14 games render for guest and TV from whitelisted state only",
   Array.isArray(w.__guestRenderFails)&&w.__guestRenderFails.length===0);
 if(w.__guestRenderFails&&w.__guestRenderFails.length)
   console.log("guest render fails:",w.__guestRenderFails);

 console.log("\\n"+pass+" passed, "+fail+" failed");
 process.exit(fail?1:0);
})();
