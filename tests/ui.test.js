/* UI 冒煙測試（jsdom）：射龍門下注流程、牌面圖示元件、狀態圖示。
   執行：npm i jsdom 後 node tests/ui.test.js（無 jsdom 時跳過） */
const fs=require("fs"),path=require("path");
let JSDOM;
try{JSDOM=require("jsdom").JSDOM;}
catch(e){try{JSDOM=require(path.join(process.env.HOME,"workspace/test-env/node_modules/jsdom")).JSDOM;}
 catch(e2){console.log("SKIP ui.test.js: jsdom not installed");process.exit(0);}}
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
 /* 射龍門新規則：先公開門柱，再決定射/不射（不先下注） */
 run("soloPlay();settings.game='dragon';startGame();"+
     "window.__dealerMe=state.game.dealer===myId;window.__stage=state.game.stage;"+
     "window.__posts=state.game.posts?Object.keys(state.game.posts).length:0;"+
     "window.__turnMe=state.game.turn===myId;");
 t("solo dragon: human is not dealer first round",w.__dealerMe===false);
 t("solo dragon: posts dealt first, decision stage (no pre-bet)",w.__stage==="dragon"&&w.__posts===3);
 t("solo dragon: human decides first",w.__turnMe===true);
 t("shoot/pass buttons visible, no guess for distinct posts or guess only same",
   appHTML().includes("不射")&&appHTML().includes("🎯 射"));
 t("status chips visible",appHTML().includes("status-chip")&&appHTML().includes("看門柱決定射/不射"));
 t("dealer marked with crown",appHTML().includes("👑"));
 t("merged player rows: chips in card-player head, no separate player-row table",
   appHTML().includes("card-player")&&appHTML().includes("player-head")&&
   appHTML().includes("🪙")&&!appHTML().includes('class="player-row'));
 t("card face components rendered",appHTML().includes("pcard")&&appHTML().includes("pc-center"));
 t("dragon row rendered",appHTML().includes("dragon-row"));
 /* 人類不射，AI 依間距自行決定，整局完成 */
 run("sendAction({kind:'dragonPass'});window.__passed=state.game.results[myId].passed;");
 t("dragon pass accepted, no chips lost",w.__passed===true);
 for(let i=0;i<20;i++){run("window.__over=state.game.over;");if(w.__over)break;await sleep(500);}
 run("window.__over2=state.game.over;window.__results=Object.keys(state.game.results||{}).length;");
 t("dragon round completes after pass + AI decisions",w.__over2===true&&w.__results===3);
 /* 再來一局：人類射（強制寬門柱驗證射注結算） */
 run("startGame();hostPosts[myId]=[{s:0,r:2},{s:1,r:12}];state.game.posts[myId]=hostPosts[myId];"+
     "hostHands[myId]=hostPosts[myId];state.game.turn=myId;render();"+
     "window.__stage3=state.game.stage;");
 t("dragon redeal decision stage",w.__stage3==="dragon");
 run("sendAction({kind:'dragonShoot',amt:20});"+
     "window.__shot=state.game.decisions[myId].shoot;window.__bet=state.game.bets[myId];"+
     "window.__third=!!state.game.results[myId].third;");
 t("dragon shoot accepted and third card opened",w.__shot===true&&w.__bet===20&&w.__third===true);
 for(let i=0;i<20;i++){run("window.__over=state.game.over;");if(w.__over)break;await sleep(500);}
 t("dragon shoot round completes",w.__over===true);
 t("result third card shown as card face",appHTML().includes("dragon-mid"));
 /* 同點門柱：必須猜大/猜小 */
 run("startGame();hostPosts[myId]=[{s:0,r:1},{s:1,r:1}];state.game.posts[myId]=hostPosts[myId];"+
     "hostHands[myId]=hostPosts[myId];state.game.turn=myId;selectedDragonGuess=null;render();");
 t("same posts show guess big/small",appHTML().includes("猜大")&&appHTML().includes("猜小"));
 run("sendAction({kind:'dragonShoot',amt:10});window.__noGuessTurn=state.game.turn===myId;");
 t("same posts shoot without guess rejected",w.__noGuessTurn===true);
 run("sendAction({kind:'dragonShoot',amt:10,guess:'big'});"+
     "window.__guess=state.game.results[myId].guess;");
 t("same posts shoot with guess accepted",w.__guess==="big");
 for(let i=0;i<20;i++){run("window.__over=state.game.over;");if(w.__over)break;await sleep(500);}
 /* 暗棋：選牌結果停留 3 秒再開始 */
 run("settings.game='darkchess';startGame();window.__darkStage=state.game.stage;");
 t("dark chess pick stage",w.__darkStage==="pick");
 run("sendAction({kind:'pick',i:0});");
 for(let i=0;i<20;i++){run("window.__darkStage=state.game.stage;"+
   "window.__darkTurn=state.game.turn;");if(w.__darkStage==="reveal")break;await sleep(400);}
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
 console.log("\n"+pass+" passed, "+fail+" failed");
 process.exit(fail?1:0);
})();
