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
 run("soloPlay();settings.game='dragon';startGame();"+
     "window.__dealerMe=state.game.dealer===myId;window.__stage=state.game.stage;");
 t("solo dragon: human is not dealer first round (can bet)",w.__dealerMe===false);
 t("solo dragon: bet stage",w.__stage==="bet");
 const appHTML=()=>w.document.getElementById("app").innerHTML;
 t("bet buttons visible",/注 10/.test(appHTML())&&/全下/.test(appHTML()));
 t("status chips visible",appHTML().includes("status-chip")&&appHTML().includes("下注階段"));
 t("dealer marked with crown",appHTML().includes("👑"));
 run("sendAction({kind:'bet',amt:20});window.__myBet=state.game.bets[myId];");
 t("bet accepted",w.__myBet===20);
 for(let i=0;i<20&&!appHTML().includes("dragon-row");i++)await sleep(500); /* AI 下注完成 -> 發門柱 */
 run("window.__stage2=state.game.stage;window.__posts=state.game.posts?Object.keys(state.game.posts).length:0;");
 t("posts dealt after betting",w.__stage2==="play"||w.__stage2==="done");
 t("public posts for all non-dealers",w.__posts===3);
 t("card face components rendered",appHTML().includes("pcard")&&appHTML().includes("pc-center"));
 t("dragon row rendered",appHTML().includes("dragon-row"));
 /* 等 AI 開牌輪到自己或結束，驗證可開牌結算 */
 for(let i=0;i<10;i++){run("window.__turnMe=state.game.turn===myId;window.__over=state.game.over;");
  if(w.__over)break;
  if(w.__turnMe){run("sendAction({kind:'open',guess:'big'});");}
  await sleep(900);}
 run("window.__over2=state.game.over;window.__results=Object.keys(state.game.results||{}).length;");
 t("dragon round completes with results",w.__over2===true&&w.__results===3);
 t("result third card shown as card face",appHTML().includes("dragon-mid"));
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
