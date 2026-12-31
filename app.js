/* 棋牌對戰：房間/AI/籌碼/UI（主持人權威） */
"use strict";
var PEER_PREFIX="muse-chess-v1-";
function $(id){return document.getElementById(id);}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
var toastTimer=null;
function toast(m){var t=$("toast");t.textContent=m;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.classList.remove("show");},2800);}
/* 簡單音效 */
var SFX={ctx:null,on:localStorage.getItem("chess-sfx")!=="0",
 init:function(){if(this.ctx||!this.on)return;try{this.ctx=new(window.AudioContext||window.webkitAudioContext)();}catch(e){}},
 tone:function(f,d,type,g){if(!this.on)return;this.init();if(!this.ctx)return;var t=this.ctx.currentTime;
  var o=this.ctx.createOscillator(),gn=this.ctx.createGain();o.type=type||"sine";o.frequency.value=f;
  gn.gain.setValueAtTime(g||0.08,t);gn.gain.exponentialRampToValueAtTime(0.001,t+(d||0.15));
  o.connect(gn);gn.connect(this.ctx.destination);o.start(t);o.stop(t+(d||0.15));},
 click:function(){this.tone(660,0.06,"triangle",0.05);},
 card:function(){this.tone(440,0.08,"triangle",0.06);setTimeout(function(){SFX.tone(587,0.08,"triangle",0.05);},60);},
 win:function(){[523,659,784,1047].forEach(function(f,i){setTimeout(function(){SFX.tone(f,0.22,"triangle",0.09);},i*110);});},
 lose:function(){[392,330,262].forEach(function(f,i){setTimeout(function(){SFX.tone(f,0.25,"sawtooth",0.05);},i*140);});}};
document.addEventListener("pointerdown",function(){SFX.init();},{once:true});
/* ---------- 主題選擇（與其他 repo 一致：六主題＋跟隨系統） ---------- */
var THEMES=[["auto","跟隨系統","linear-gradient(135deg,#fafaf9 50%,#191919 50%)"],
 ["light","淺色","#fafaf9"],["dark","深色","#191919"],["sepia","護眼米色","#f7f3ea"],
 ["forest","森林","#f4f7f4"],["ocean","海洋","#16232e"],["dracula","Dracula","#21222c"]];
var THEME_BG={light:"#fafaf9",dark:"#191919",sepia:"#f7f3ea",forest:"#f4f7f4",ocean:"#16232e",dracula:"#21222c"};
function currentTheme(){try{var t=localStorage.getItem("chess-theme");
 return THEMES.some(function(x){return x[0]===t;})?t:"auto";}catch(e){return "auto";}}
function applyTheme(t){
 if(t==="auto")delete document.documentElement.dataset.theme;
 else document.documentElement.dataset.theme=t;
 var meta=document.querySelector('meta[name="theme-color"]');
 if(meta){var bg=THEME_BG[t];
  if(!bg){try{bg=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"#191919":"#fafaf9";}catch(e){bg="#fafaf9";}}
  meta.setAttribute("content",bg);}
 var menu=$("themeMenu");
 if(menu)menu.innerHTML=THEMES.map(function(x){
  return '<button type="button" role="menuitemradio" class="theme-item'+(x[0]===t?" sel":"")+
   '" aria-checked="'+(x[0]===t)+'" data-act="setTheme(\''+x[0]+'\');closeThemeMenu()">'+
   '<span class="theme-swatch" style="background:'+x[2]+'"></span>'+x[1]+
   (x[0]===t?'<span class="theme-check">✓</span>':"")+'</button>';}).join("");
}
function setTheme(t){if(!THEMES.some(function(x){return x[0]===t;}))t="auto";
 try{localStorage.setItem("chess-theme",t);}catch(e){}
 applyTheme(t);}
function closeThemeMenu(){var m=$("themeMenu"),f=$("themeFab");
 if(m)m.hidden=true;if(f)f.setAttribute("aria-expanded","false");}
function toggleThemeMenu(){var m=$("themeMenu"),f=$("themeFab");if(!m)return;
 var open=m.hidden;closeStyleMenu();m.hidden=!open;
 if(f)f.setAttribute("aria-expanded",String(open));
 if(open){var cur=m.querySelector(".theme-item.sel")||m.querySelector(".theme-item");
  if(cur)cur.focus();}}
/* ---------- 風格選擇（與主題正交：主題管顏色，風格管外框/卡片/按鈕形狀裝飾；
   token 移植自 LifeHub app.css 風格區塊，預設極簡＝原 Notion 外觀） ---------- */
var STYLES=[["cute","可愛粉彩","sw-cute","🎀"],["tech","科技","sw-tech","🛰️"],
 ["literary","文青","sw-literary","🌿"],["industrial","工業","sw-industrial","🏭"],
 ["minimal","極簡","sw-minimal","◻️"],["retro","復古","sw-retro","📻"]];
function currentStyle(){try{var t=localStorage.getItem("chess-style");
 return STYLES.some(function(x){return x[0]===t;})?t:"minimal";}catch(e){return "minimal";}}
function applyStyle(t){
 document.documentElement.dataset.style=t;
 var menu=$("styleMenu");
 if(menu)menu.innerHTML=STYLES.map(function(x){
  return '<button type="button" role="menuitemradio" class="theme-item style-item'+(x[0]===t?" sel":"")+
   '" aria-checked="'+(x[0]===t)+'" data-act="setStyle(\''+x[0]+'\');closeStyleMenu()">'+
   '<span class="style-swatch '+x[2]+'" aria-hidden="true">'+x[3]+'</span>'+x[1]+
   (x[0]===t?'<span class="theme-check">✓</span>':"")+'</button>';}).join("");
}
function setStyle(t){if(!STYLES.some(function(x){return x[0]===t;}))t="minimal";
 try{localStorage.setItem("chess-style",t);}catch(e){}
 applyStyle(t);}
function closeStyleMenu(){var m=$("styleMenu"),f=$("styleFab");
 if(m)m.hidden=true;if(f)f.setAttribute("aria-expanded","false");}
function toggleStyleMenu(){var m=$("styleMenu"),f=$("styleFab");if(!m)return;
 var open=m.hidden;closeThemeMenu();m.hidden=!open;
 if(f)f.setAttribute("aria-expanded",String(open));
 if(open){var cur=m.querySelector(".style-item.sel")||m.querySelector(".style-item");
  if(cur)cur.focus();}}
document.addEventListener("click",function(e){
 var c=e.target.closest?e.target.closest(".theme-corner"):null;
 if(e.target.id==="themeFab"||(e.target.closest&&e.target.closest("#themeFab")))toggleThemeMenu();
 else if(e.target.id==="styleFab"||(e.target.closest&&e.target.closest("#styleFab")))toggleStyleMenu();
 else if(!c){closeThemeMenu();closeStyleMenu();}});
document.addEventListener("keydown",function(e){
 var pairs=[["themeMenu","themeFab",closeThemeMenu],["styleMenu","styleFab",closeStyleMenu]];
 for(var k=0;k<pairs.length;k++){
  var m=$(pairs[k][0]);if(!m||m.hidden)continue;
  if(e.key==="Escape"){pairs[k][2]();var f=$(pairs[k][1]);if(f)f.focus();}
  else if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();
   var items=[].slice.call(m.querySelectorAll(".theme-item"));
   var i=items.indexOf(document.activeElement);
   i=(i+(e.key==="ArrowDown"?1:-1)+items.length)%items.length;items[i].focus();}
  return;}});
applyTheme(currentTheme());
applyStyle(currentStyle());
try{if(window.matchMedia)window.matchMedia("(prefers-color-scheme: dark)")
 .addEventListener("change",function(){if(currentTheme()==="auto")applyTheme("auto");});}catch(e){}


function newMyId(){return "p"+Math.random().toString(36).slice(2,10);}
var myId=newMyId(),myName="",role=null,peer=null,hostConn=null,guestConns={},spectatorConns={};
/* ICE：同 WiFi 直連優先，外網直連失敗走 TURN 中繼（與 game 相同設定） */
var PEER_CONFIG={debug:0,config:{iceServers:[
  {urls:"stun:stun.l.google.com:19302"},
  {urls:"stun:stun1.l.google.com:19302"},
  {urls:"turn:openrelay.metered.ca:80",username:"openrelayproject",credential:"openrelayproject"},
  {urls:"turn:openrelay.metered.ca:443",username:"openrelayproject",credential:"openrelayproject"},
  {urls:"turn:openrelay.metered.ca:443?transport=tcp",username:"openrelayproject",credential:"openrelayproject"}
]}};
var state=null,myHand=null,selectedCards=[],selectedXQ=null,selectedDark=null,selectedCheckers=null;
var thirteenAssign=null,thirteenAssignKey="",selectedDragonGuess=null;
var darkRevealTimer=null,darkRevealTick=null;
var settingsOpenFor=null,guestWaitingLobby=false;
var settings={game:"big2",aiLevel:"normal",timer:20,dealerRounds:3,dragonAnte:20,goSize:9,checkersCount:2,mjFlowers:1,mjBase:1};
var hostHands={},hostDeck=[],hostPosts={},hostRows={},hostMJ=null,selectedMJ=[],mjSel=-1,aiTimer=null,turnDeadline=0,tickTimer=null,tvCode="",tvRetries=0;
var hostLastSeen={},heartbeatTimer=null,guestPingTimer=null,dragonTimer=null;
var offlineAuto={};/* 因離線被迫開啟 AI 代打的玩家（主持人端記錄，不進 state）；心跳恢復時只關閉這類代打，不動玩家自己開的 */
/* 玩家/觀戰 id 白名單：英數、底線、連字號，1–32 字（本機產生的 id 為 p+8 碼 base36） */
function isValidPid(id){return typeof id==="string"&&/^[A-Za-z0-9_-]{1,32}$/.test(id);}
/* 人數上限：真人座位（含主持人與等待下一局者）最多 8 人（遊戲最多 6 人同局，
   其餘在大廳等待）；電視觀戰最多 4 台。超限的新加入一律拒絕並提示。 */
var MAX_ROOM_PLAYERS=8,MAX_SPECTATORS=4;
/* 重連 token：主持人端本機保管（host-local，絕不進 state/公開資料），
   玩家加入時發放、客人存 localStorage；離線座位認領必須出示正確 token，
   無/錯 token 不得認領他人座位。每次成功認領輪替新 token，舊 token 即失效。
   觀戰同理（存 sessionStorage，重新整理可回來、不同分頁互不取代）。 */
var hostTokens={},hostSpectatorTokens={};
var guestRoomCode="",myReconnectToken=null,tvStopped=false;
function genToken(){try{var a=new Uint8Array(24);crypto.getRandomValues(a);
  return Array.from(a,function(b){return ("0"+b.toString(16)).slice(-2);}).join("");}
 catch(e){var t="";for(var i=0;i<48;i++)t+="0123456789abcdef"[Math.floor(Math.random()*16)];return t;}}
function tokenEq(a,b){if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;
 var d=0;for(var i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
function rejectConn(conn,reason,message){
 try{conn.send({type:"rejected",reason:reason,message:message});}catch(e){}
 setTimeout(function(){try{conn.close();}catch(e){}},80);}
function humanSeatCount(){return state.players.concat(waitingPlayers())
 .filter(function(p){return !p.isAI;}).length;}
function issuePlayerToken(conn,pid){var token=genToken();hostTokens[pid]=token;
 try{conn.send({type:"token",id:pid,token:token,roomCode:state.roomCode});}catch(e){}}
function issueSpectatorToken(conn,pid){var token=genToken();hostSpectatorTokens[pid]=token;
 try{conn.send({type:"spectatorToken",id:pid,token:token,roomCode:state.roomCode});}catch(e){}}
/* 客人端 token 存取（localStorage，依房間碼分開存 id+token） */
function loadReconnect(code){try{var v=JSON.parse(localStorage.getItem("chess-reconnect:"+code)||"null");
  if(v&&isValidPid(v.id)&&typeof v.token==="string"&&v.token.length>=16)return v;}catch(e){}
 return null;}
function saveReconnect(code,id,token){try{localStorage.setItem("chess-reconnect:"+code,
 JSON.stringify({id:id,token:token}));}catch(e){}}
function clearReconnect(code){if(!code)return;
 try{localStorage.removeItem("chess-reconnect:"+code);}catch(e){}}
function loadSpectate(code){try{var v=JSON.parse(sessionStorage.getItem("chess-spectate:"+code)||"null");
  if(v&&isValidPid(v.id)&&typeof v.token==="string"&&v.token.length>=16)return v;}catch(e){}
 return null;}
function saveSpectate(code,id,token){try{sessionStorage.setItem("chess-spectate:"+code,
 JSON.stringify({id:id,token:token}));}catch(e){}}
function clearSpectate(code){if(!code)return;
 try{sessionStorage.removeItem("chess-spectate:"+code);}catch(e){}}
var EMOJIS=["😀","😎","🦊","🐼","🐯","🐸","🦁","🐰"];
function me(){return state?state.players.filter(function(p){return p.id===myId;})[0]:null;}
function playerById(id){return state?state.players.filter(function(p){return p.id===id;})[0]:null;}
function gameDef(id){return CHESS_GAMES.filter(function(g){return g.id===id;})[0];}
function newPlayer(id,name,isAI,level){return{id:id,name:name,emoji:EMOJIS[Math.floor(Math.random()*EMOJIS.length)],
 chips:300,isAI:!!isAI,aiLevel:level||"normal",auto:false,online:true};}
function waitingPlayers(){return state&&state.waitingPlayers?state.waitingPlayers:[];}
function roomPlayerById(id){return playerById(id)||waitingPlayers().filter(function(p){return p.id===id;})[0]||null;}
function refillChips(){if(state.game&&state.game.type==="dragon")return;
 state.players.forEach(function(p){if(p.chips<=0){p.chips=300;state.message+="（"+p.name+" 輸光，自動補碼 300）";}});}
function transfer(fromId,toId,amt){var f=playerById(fromId),t=playerById(toId);if(!f||!t||amt===0)return;
 f.chips-=amt;t.chips+=amt;}

/* ---------- 連線 ---------- */
/* 公開版 state（白名單）：從零組裝、只放客人/觀戰需要的欄位，未列出的欄位
   （含日後新增的主持人內部欄位）預設不外送。秘密預設不公開：手牌/麻將手牌
   本就不在 state、只以 private 訊息給本人；暗棋未翻棋子與選牌、13 支亮牌前
   的擺牌、21點/妞妞結算前的牌、麻將暗槓牌面、圍棋 history 等一律剝除或
   依階段閘門（結算/亮牌後才公開）。電視觀戰與客人共用同一份白名單。 */
function isPrim(v){return v===null||["string","number","boolean"].indexOf(typeof v)>=0;}
function pickPrim(obj,keys){var out={};if(!obj||typeof obj!=="object")return out;
 keys.forEach(function(k){if(k in obj&&isPrim(obj[k]))out[k]=obj[k];});return out;}
function cleanPrimMap(m){var out={};if(!m||typeof m!=="object"||Array.isArray(m))return out;
 Object.keys(m).forEach(function(k){if(isPrim(m[k]))out[k]=m[k];});return out;}
function cleanNumArr(a){return Array.isArray(a)?a.filter(function(x){return typeof x==="number";}):[];}
function cleanNumMap(m){var out={};if(!m||typeof m!=="object")return out;
 Object.keys(m).forEach(function(k){out[k]=cleanNumArr(m[k]);});return out;}
function cleanCard(c){return c&&typeof c==="object"&&typeof c.s==="number"&&typeof c.r==="number"
 ?{s:c.s,r:c.r}:null;}
function cleanCards(a){return Array.isArray(a)?a.map(cleanCard).filter(Boolean):[];}
function cleanCardMap(m){var out={};if(!m||typeof m!=="object")return out;
 Object.keys(m).forEach(function(k){out[k]=cleanCards(m[k]);});return out;}
function cleanPlayer(p){return pickPrim(p,
 ["id","name","emoji","chips","isAI","aiLevel","auto","online"]);}
function cleanSettings(st){return pickPrim(st,
 ["game","aiLevel","timer","dealerRounds","dragonAnte","goSize","checkersCount","mjFlowers","mjBase"]);}
function cleanPrimBoard(b){return Array.isArray(b)?b.map(function(row){
 return Array.isArray(row)?row.map(function(c){return isPrim(c)?c:"";}):[];}):[];}
function cleanPieceBoard(b){return Array.isArray(b)?b.map(function(row){
 return Array.isArray(row)?row.map(function(pc){
  return pc&&typeof pc==="object"?pickPrim(pc,["c","t"]):null;}):[];}):[];}
function cleanMeld(m){if(!m||typeof m!=="object")return null;
 if(m.type==="ckong")return{type:"ckong",tile:null,open:false};/* 暗槓牌面保密 */
 var out={type:m.type,tile:typeof m.tile==="number"?m.tile:null,open:!!m.open};
 if(Array.isArray(m.tiles))out.tiles=cleanNumArr(m.tiles);return out;}
function cleanMeldMap(m){var out={};if(!m||typeof m!=="object")return out;
 Object.keys(m).forEach(function(k){
  out[k]=Array.isArray(m[k])?m[k].map(cleanMeld).filter(Boolean):[];});return out;}
function cleanBettingResults(m){var out={};if(!m||typeof m!=="object")return out;
 Object.keys(m).forEach(function(k){out[k]=pickPrim(m[k],["label","mult","win","amt","value"]);});
 return out;}
function publicGame(g){if(!g||typeof g!=="object")return null;
 var out=pickPrim(g,["type","over","winner","turn","stage","dealer"]);
 var t=g.type;
 if(t==="ttt"){out.board=Array.isArray(g.board)?g.board.map(function(c){return isPrim(c)?c:"";}):[];
  out.marks=cleanPrimMap(g.marks);}
 else if(t==="gomoku"){out.board=cleanPrimBoard(g.board);out.stones=cleanPrimMap(g.stones);
  out.last=Array.isArray(g.last)?cleanNumArr(g.last):null;}
 else if(t==="xiangqi"){out.board=cleanPieceBoard(g.board);
  out.colors=cleanPrimMap(g.colors);out.check=!!g.check;}
 else if(t==="big2"){out.counts=cleanPrimMap(g.counts);out.lastBy=g.lastBy||null;
  out.passes=g.passes||0;out.first=!!g.first;out.announced=cleanPrimMap(g.announced);
  out.last=g.last?{cards:cleanCards(g.last.cards),
   power:isPrim(g.last.power)?g.last.power:null,
   type:isPrim(g.last.type)?g.last.type:null}:null;}
 else if(t==="thirteen"){out.submitted=cleanPrimMap(g.submitted);
  out.unit=isPrim(g.unit)?g.unit:null;
  if(g.stage==="done"&&g.rows){/* 亮牌後才公開三道 */
   out.rows={};Object.keys(g.rows).forEach(function(k){
    out.rows[k]=Array.isArray(g.rows[k])?g.rows[k].map(cleanCards):[];});
   out.deltas=cleanPrimMap(g.deltas);out.fouls=cleanPrimMap(g.fouls);
   out.dragons=cleanPrimMap(g.dragons);out.bonuses=cleanPrimMap(g.bonuses);}
  else{out.rows=null;out.deltas=null;out.fouls=null;out.dragons=null;out.bonuses=null;}}
 else if(t==="darkchess"){out.colors=cleanPrimMap(g.colors);
  out.picks=cleanPrimMap(g.picks);
  out.board=Array.isArray(g.board)?g.board.map(function(row){
   return Array.isArray(row)?row.map(function(pc){
    return pc?(pc.faceUp?{c:pc.c,t:pc.t,faceUp:true}:{faceUp:false}):null;}):[];}):null;
  out.pickCards=g.stage==="pick"&&Array.isArray(g.pickCards)
   ?g.pickCards.map(function(){return{faceUp:false};}):null;
  if(g.stage!=="pick"&&Array.isArray(g.pickReveal))
   out.pickReveal=g.pickReveal.map(function(pc){return pickPrim(pc,["c","t"]);});
  else out.pickReveal=null;
  out.firstTurn=g.firstTurn||null;
  out.revealEndsAt=isPrim(g.revealEndsAt)?g.revealEndsAt:null;}
 else if(t==="checkers"){out.board=cleanPrimMap(g.board);
  out.seats=Array.isArray(g.seats)?g.seats.filter(isValidPid):[];
  out.finished=Array.isArray(g.finished)?g.finished.filter(isValidPid):[];
  out.surrendered=Array.isArray(g.surrendered)?g.surrendered.filter(isValidPid):[];
  out.places=cleanPrimMap(g.places);out.deltas=cleanPrimMap(g.deltas);}
 else if(t==="go"){out.size=isPrim(g.size)?g.size:null;out.board=cleanPrimBoard(g.board);
  out.colors=cleanPrimMap(g.colors);out.captures=cleanPrimMap(g.captures);
  out.passes=g.passes||0;out.last=Array.isArray(g.last)?cleanNumArr(g.last):null;
  out.score=g.score?pickPrim(g.score,["black","white","komi","winner","margin"]):null;}
  /* history（棋盤 hash 串）客人不需要，不外送 */
 else if(t==="dragon"){out.ante=isPrim(g.ante)?g.ante:null;
  out.pot=isPrim(g.pot)?g.pot:0;out.bets=cleanPrimMap(g.bets);
  out.currentPosts=g.currentPosts?cleanCards(g.currentPosts):null;/* 門柱本就公開 */
  out.lastResult=g.lastResult?{pid:g.lastResult.pid||null,
   posts:cleanCards(g.lastResult.posts),third:cleanCard(g.lastResult.third),
   label:isPrim(g.lastResult.label)?g.lastResult.label:null,
   amt:isPrim(g.lastResult.amt)?g.lastResult.amt:0,
   guess:isPrim(g.lastResult.guess)?g.lastResult.guess:null,
   passed:!!g.lastResult.passed}:null;}
  /* posts/decisions/results 歷史紀錄客人不需要，不外送 */
 else if(t==="blackjack"||t==="niu"){out.bets=cleanPrimMap(g.bets);
  if(g.over){out.publicCards=cleanCardMap(g.publicCards);
   out.results=cleanBettingResults(g.results);}
  else{out.publicCards={};out.results={};}}/* 結算亮牌前不公開任何手牌 */
 else if(isMahjong(t)){out.seats=Array.isArray(g.seats)?g.seats.filter(isValidPid):[];
  out.dealerStreak=isPrim(g.dealerStreak)?g.dealerStreak:0;
  out.roundWind=isPrim(g.roundWind)?g.roundWind:0;
  out.seatWind=cleanPrimMap(g.seatWind);
  out.lastDiscard=g.lastDiscard?{tile:g.lastDiscard.tile,from:g.lastDiscard.from}:null;
  out.passCount=g.passCount||0;out.passSubmitted=cleanPrimMap(g.passSubmitted);
  out.claimFrom=g.claimFrom||null;
  out.wallCount=isPrim(g.wallCount)?g.wallCount:null;
  out.handCounts=cleanPrimMap(g.handCounts);
  out.melds=cleanMeldMap(g.melds);out.flowers=cleanNumMap(g.flowers);
  out.discards=cleanNumMap(g.discards);
  if(g.over&&g.result){var r=g.result;
   out.result={draw:!!r.draw,winner:r.winner||null,
    winTile:isPrim(r.winTile)?r.winTile:null,selfDraw:!!r.selfDraw,
    discarder:r.discarder||null,tai:isPrim(r.tai)?r.tai:null,
    items:Array.isArray(r.items)?r.items.map(function(it){
     return pickPrim(it,["label","tai","fan"]);}) :[],
    hand:cleanNumArr(r.hand),
    melds:Array.isArray(r.melds)?r.melds.map(cleanMeld).filter(Boolean):[],
    flowers:cleanNumArr(r.flowers),deltas:cleanPrimMap(r.deltas),
    unit:isPrim(r.unit)?r.unit:null};}
  else out.result=null;}
 /* 未知遊戲類型：只送共通欄位（fail-closed） */
 return out;}
function publicState(){
 return{phase:state.phase,roomCode:state.roomCode,hostId:state.hostId,
  locked:!!state.locked,message:state.message,round:state.round,
  spectators:Object.keys(spectatorConns).length,
  players:state.players.map(cleanPlayer),
  waitingPlayers:waitingPlayers().map(cleanPlayer),
  settings:cleanSettings(state.settings),game:publicGame(state.game)};}
function broadcast(){if(role!=="host")return;var s=publicState();
 Object.keys(guestConns).forEach(function(id){try{guestConns[id].send({type:"state",state:s});}catch(e){}});
 Object.keys(spectatorConns).forEach(function(id){try{spectatorConns[id].send({type:"state",state:s});}catch(e){}});
 render();}
function sendPrivate(pid){if(role!=="host")return;var hand=hostHands[pid]||null;
 if(pid===myId){myHand=hand;return;}
 var c=guestConns[pid];if(c)try{c.send({type:"hand",hand:hand});}catch(e){}}
function sendAllPrivate(){state.players.forEach(function(p){sendPrivate(p.id);});}
function markOffline(pid,reason){var p=roomPlayerById(pid);if(!p||p.isAI)return false;
 var wasOnline=p.online;p.online=false;
 if(playerById(pid)&&state.phase==="game"&&!p.auto){p.auto=true;p.aiLevel="normal";offlineAuto[pid]=true;}
 if(wasOnline){state.message=p.name+" 已離線"+(state.phase==="game"&&playerById(pid)?"，本局 AI 代打":"")+" 📴";
  broadcast();scheduleAI();}
 return wasOnline;}
/* 客人任何訊息（含 ping 心跳）都算活著：更新 lastSeen；若先前因切背景逾時被標離線，
   還原 online 並停止「因離線被迫開啟」的 AI 代打（玩家自己開的代打不動），下一局不被排除 */
function noteGuestSeen(pid){hostLastSeen[pid]=Date.now();
 var p=roomPlayerById(pid);if(!p||p.isAI||p.online)return;
 p.online=true;
 if(offlineAuto[pid]){delete offlineAuto[pid];if(playerById(pid))p.auto=false;}
 state.message=p.name+" 已重新連線 📶";broadcast();scheduleAI();}
function checkHeartbeats(){if(role!=="host"||!state)return;var now=Date.now(),changed=false;
 Object.keys(guestConns).forEach(function(pid){
  var p=roomPlayerById(pid);
  if(p&&p.online&&hostLastSeen[pid]&&now-hostLastSeen[pid]>15000){
   if(markOffline(pid,"heartbeat"))changed=true;}});
 if(changed)broadcast();}
function startHeartbeat(){clearInterval(heartbeatTimer);
 heartbeatTimer=setInterval(checkHeartbeats,3000);}
function hostCreate(code){if(typeof Peer==="undefined"){toast("連線元件載入中，請稍候再試");return;}
 role="host";peer=new Peer(PEER_PREFIX+code,PEER_CONFIG);
 peer.on("open",function(){state={phase:"lobby",roomCode:code,hostId:myId,locked:false,players:[newPlayer(myId,myName,false)],
   waitingPlayers:[],settings:settings,game:null,message:"房間建立完成，分享連結邀朋友加入 🎉",round:0,dealerIdx:1,dealerRoundCount:0};
  startHeartbeat();render();});
 peer.on("connection",function(conn){
  conn.on("data",function(msg){hostOnMsg(conn,msg);});
  conn.on("close",function(){
   if(conn._spectator){if(spectatorConns[conn._pid]===conn)delete spectatorConns[conn._pid];broadcast();return;}
   if(conn._pid&&guestConns[conn._pid]===conn){delete guestConns[conn._pid];markOffline(conn._pid,"close");}});
  conn.on("error",function(){
   if(conn._pid&&!conn._spectator&&guestConns[conn._pid]===conn)markOffline(conn._pid,"error");});});
 peer.on("error",function(e){toast("連線錯誤："+e.type);});}
function hostOnMsg(conn,msg){if(!state||!msg||typeof msg!=="object")return;
 /* 安全：身分綁死連線。連線一旦以 join/spectate 綁定，之後所有訊息一律用連線對應的
    玩家 id，完全不信任訊息自帶的 id —— 不能冒充他人出牌、移除玩家或主持人。 */
 if(conn._spectator)return;/* 觀戰者連線唯讀：拒絕一切訊息（含 action/auto/leave/join） */
 if(conn._pid){var pid=conn._pid;
  if(guestConns[pid]!==conn)return;/* 已被新連線接管/已被移除的舊連線：一律忽略 */
  var bp=roomPlayerById(pid);
  if(bp&&bp.isAI)return;/* 已離開/被移除、座位改 AI 後，舊連線不得再操作該座位 */
  noteGuestSeen(pid);
  if(msg.type==="ping"){try{conn.send({type:"pong"});}catch(e){}return;}
  if(msg.type==="join"){broadcast();sendPrivate(pid);return;}/* 同連線重送 join：只同步狀態，不改身分/名字 */
  if(msg.type==="leave"){handleGuestLeave(pid);return;}
  if(msg.type==="action"){if(msg.action&&typeof msg.action==="object"&&playerById(pid))handleAction(pid,msg.action);return;}
  if(msg.type==="auto"){var p=playerById(pid);if(p){p.online=true;p.auto=!!msg.auto;
    if(p.auto)p.aiLevel="normal";else delete offlineAuto[pid];
    state.message=p.name+(p.auto?" 開啟 AI 代打":" 回來接手了");broadcast();scheduleAI();}return;}
  return;}
 /* 未綁定連線：只接受 spectate / join，且 id 必須通過白名單、不得冒用主持人或 AI 座位。
    既有座位/觀戰身分認領必須出示主持人先前發的 token；新加入受鎖房與人數上限管制，
    已在房內者（持正確 token 重連）不受鎖房影響。 */
 if(msg.type==="spectate"){
  if(!isValidPid(msg.id)||msg.id===myId||roomPlayerById(msg.id)||guestConns[msg.id]){
   rejectConn(conn,"invalid","無法加入觀戰");return;}
  var knownSpec=hostSpectatorTokens[msg.id];
  if(knownSpec&&!tokenEq(msg.token,knownSpec)){
   rejectConn(conn,"token","觀戰重連驗證失敗，請重新加入觀戰");return;}
  if(!knownSpec&&state.locked){
   rejectConn(conn,"locked","房間已鎖定，無法加入新觀戰");return;}
  if(!spectatorConns[msg.id]&&Object.keys(spectatorConns).length>=MAX_SPECTATORS){
   rejectConn(conn,"full","觀戰人數已滿（最多 "+MAX_SPECTATORS+" 台）");return;}
  var oldSpec=spectatorConns[msg.id];
  if(oldSpec&&oldSpec!==conn){try{oldSpec.send({type:"replaced",
   message:"觀戰已在其他裝置重新連線"});}catch(e){}
   setTimeout(function(){try{oldSpec.close();}catch(e){}},50);}
  conn._pid=msg.id;conn._spectator=true;
  spectatorConns[msg.id]=conn;
  issueSpectatorToken(conn,msg.id);
  try{conn.send({type:"state",state:publicState()});}catch(e){}
  state.message="📺 電視觀戰加入（共 "+Object.keys(spectatorConns).length+" 台）";broadcast();return;}
 if(msg.type!=="join"||!isValidPid(msg.id)||msg.id===myId||spectatorConns[msg.id]){
  if(msg.type==="join")rejectConn(conn,"invalid","無法加入房間");return;}
 var existing=roomPlayerById(msg.id);
 if(existing&&existing.isAI){rejectConn(conn,"invalid","無法加入房間");return;}
 if(existing&&!tokenEq(msg.token,hostTokens[msg.id])){
  /* 無/錯 token：不得認領他人座位，也不外送任何狀態/私人手牌 */
  rejectConn(conn,"token","座位認領驗證失敗：此座位需要原裝置的重連憑證");return;}
 if(!existing&&state.locked){
  rejectConn(conn,"locked","房間已鎖定，無法加入新玩家");return;}
 if(!existing&&humanSeatCount()>=MAX_ROOM_PLAYERS){
  rejectConn(conn,"full","房間人數已滿（最多 "+MAX_ROOM_PLAYERS+" 人）");return;}
 var oldConn=guestConns[msg.id];
 if(oldConn&&oldConn!==conn){try{oldConn.send({type:"replaced",
  message:"你已在其他裝置或分頁重新連線，此連線已結束"});}catch(e){}
  setTimeout(function(){try{oldConn.close();}catch(e){}},50);}
 conn._pid=msg.id;guestConns[msg.id]=conn;hostLastSeen[msg.id]=Date.now();
 if(existing){existing.online=true;
  if(offlineAuto[msg.id]){delete offlineAuto[msg.id];if(playerById(msg.id))existing.auto=false;}
  state.message=existing.name+(state.phase==="game"&&!playerById(msg.id)?
   " 已連線，將於下一局加入":" 已重新連線");}
 else{var np=newPlayer(msg.id,String(msg.name||"玩家").slice(0,10),false);
  if(state.phase==="game"){state.waitingPlayers=waitingPlayers();state.waitingPlayers.push(np);
   state.message=np.name+" 已加入房間，將於下一局參賽";}
  else{state.players.push(np);state.message=np.name+" 加入了房間";}}
 issuePlayerToken(conn,msg.id);/* 首次發放/認領輪替，客人存 localStorage */
 broadcast();sendPrivate(msg.id);}
function handleGuestLeave(pid){var p=roomPlayerById(pid);if(!p)return;
 var conn=guestConns[pid];delete guestConns[pid];delete hostLastSeen[pid];delete offlineAuto[pid];
 delete hostTokens[pid];/* 主動離開後舊 token 失效，不得再認領原座位 */
 if(state.phase==="game"&&playerById(pid)){
  p.isAI=true;p.auto=false;p.online=false;p.aiLevel="normal";
  state.message=p.name+" 已離開房間，本局座位改由 AI 代打 🤖";}
 else{state.players=state.players.filter(function(x){return x.id!==pid;});
  state.waitingPlayers=waitingPlayers().filter(function(x){return x.id!==pid;});
  state.message=p.name+" 已離開房間";}
 if(conn)try{conn.close();}catch(e){}
 broadcast();scheduleAI();}
function removePlayer(pid){if(role!=="host"||!state||pid===myId)return;
 var p=roomPlayerById(pid);if(!p||p.isAI)return;
 var conn=guestConns[pid];
 if(conn)try{conn.send({type:"removed",message:"你已被主持人移出房間"});}catch(e){}
 delete guestConns[pid];delete hostLastSeen[pid];delete offlineAuto[pid];
 delete hostTokens[pid];/* 被移除後舊 token 失效，不得再認領原座位 */
 if(state.phase==="game"&&playerById(pid)){
  p.isAI=true;p.auto=false;p.online=false;p.aiLevel="normal";
  state.message=p.name+" 已被主持人移除，本局座位改由 AI 代打 🤖";}
 else{state.players=state.players.filter(function(x){return x.id!==pid;});
  state.waitingPlayers=waitingPlayers().filter(function(x){return x.id!==pid;});
  state.message=p.name+" 已被主持人移出房間";}
 if(conn)setTimeout(function(){try{conn.close();}catch(e){}},50);
 broadcast();scheduleAI();}
function cleanupToEntry(msg){clearInterval(guestPingTimer);clearInterval(heartbeatTimer);
 clearTimeout(aiTimer);clearTimeout(dragonTimer);clearDarkRevealTimer();
 if(hostConn)try{hostConn.close();}catch(e){}
 if(peer)try{peer.destroy();}catch(e){}
 role=null;peer=null;hostConn=null;guestConns={};spectatorConns={};hostLastSeen={};offlineAuto={};
 hostTokens={};hostSpectatorTokens={};myReconnectToken=null;guestRoomCode="";tvStopped=false;
 state=null;myHand=null;hostHands={};hostMJ=null;tvCode="";tvRetries=0;
 renderEntry();if(msg)toast(msg);}
function leaveRoom(){if(!state){cleanupToEntry();return;}
 if(role==="host"&&state.roomCode!=="SOLO"){
  if(!confirm("確定離開並結束房間？所有玩家都會回到入口。"))return;
  Object.keys(guestConns).forEach(function(id){
   try{guestConns[id].send({type:"roomClosed",message:"主持人已離開，房間結束"});}catch(e){}});
  Object.keys(spectatorConns).forEach(function(id){
   try{spectatorConns[id].send({type:"roomClosed",message:"主持人已離開，房間結束"});}catch(e){}});
  setTimeout(function(){cleanupToEntry("已離開並結束房間");},50);return;}
 if(role==="guest"){clearReconnect(guestRoomCode);
  if(hostConn)try{hostConn.send({type:"leave",id:myId});}catch(e){}}
 cleanupToEntry("已離開房間");}
function guestJoin(code){if(typeof Peer==="undefined"){toast("連線元件載入中，請稍候再試");return;}
 role="guest";guestRoomCode=code;
 /* 同一房間曾加入過：沿用存下的 id+token 認領原座位（重新整理/斷線重連） */
 var saved=loadReconnect(code);
 if(saved){myId=saved.id;myReconnectToken=saved.token;}else myReconnectToken=null;
 peer=new Peer(PEER_CONFIG);
 peer.on("open",function(){hostConn=peer.connect(PEER_PREFIX+code,{reliable:true});
  hostConn.on("open",function(){hostConn.send({type:"join",id:myId,name:myName,
    token:myReconnectToken||undefined});
   clearInterval(guestPingTimer);
   guestPingTimer=setInterval(function(){
    if(hostConn&&hostConn.open)try{hostConn.send({type:"ping",id:myId});}catch(e){}},5000);});
  hostConn.on("data",function(msg){
   if(msg.type==="token"&&msg.id===myId&&msg.token){myReconnectToken=msg.token;
    saveReconnect(msg.roomCode||guestRoomCode,myId,msg.token);}
   else if(msg.type==="state"){state=msg.state;settings=state.settings;render();}
   else if(msg.type==="hand"){myHand=msg.hand;render();}
   else if(msg.type==="rejected"){
    if(msg.reason==="token"){clearReconnect(guestRoomCode);myId=newMyId();}
    cleanupToEntry(msg.message||"無法加入房間");}
   else if(msg.type==="replaced")cleanupToEntry(msg.message||"已在其他裝置重新連線");
   else if(msg.type==="removed"){clearReconnect(guestRoomCode);myId=newMyId();
    cleanupToEntry(msg.message||"你已被主持人移出房間");}
   else if(msg.type==="roomClosed"){clearReconnect(guestRoomCode);
    cleanupToEntry(msg.message||"房間已結束");}});
  hostConn.on("close",function(){clearInterval(guestPingTimer);
   if(role==="guest")toast("與主持人斷線");});});
 peer.on("error",function(e){toast("加入失敗："+e.type+"，請確認房間碼");cleanupToEntry();});}
function tvJoin(code){role="tv";tvCode=code;myName="📺 電視";tvStopped=false;
 if(typeof Peer==="undefined"){/* PeerJS 以 defer 載入，?tv= 直達時可能還沒到 */
  $("app").innerHTML='<div class="panel"><h2>📺 電視觀戰</h2><p class="msg">連線元件載入中…房間 '+esc(code)+'</p></div>';
  setTimeout(function(){if(role==="tv"&&!tvStopped)tvJoin(code);},300);return;}
 var saved=loadSpectate(code);
 if(saved){myId=saved.id;myReconnectToken=saved.token;}else myReconnectToken=null;
 if(peer)try{peer.destroy();}catch(e){}
 peer=new Peer(PEER_CONFIG);
 peer.on("open",function(){hostConn=peer.connect(PEER_PREFIX+code,{reliable:true});
  hostConn.on("open",function(){tvRetries=0;hostConn.send({type:"spectate",id:myId,
   token:myReconnectToken||undefined});});
  hostConn.on("data",function(msg){
   if(msg.type==="spectatorToken"&&msg.id===myId&&msg.token){myReconnectToken=msg.token;
    saveSpectate(msg.roomCode||tvCode,myId,msg.token);}
   else if(msg.type==="state"){state=msg.state;settings=state.settings;renderTV();}
   else if(msg.type==="rejected"){tvStopped=true;
    if(msg.reason==="token"){clearSpectate(tvCode);myId=newMyId();}
    $("app").innerHTML='<div class="panel"><h2>📺 無法加入觀戰</h2>'+
     '<p class="msg">'+esc(msg.message||"無法加入觀戰")+'</p>'+
     '<button class="btn-gold big-btn" data-act="tvRetries=0;tvJoin(tvCode)">重新連線</button>'+
     '<button class="big-btn" data-act="location.href=location.pathname">回首頁</button></div>';}
   else if(msg.type==="replaced"){tvStopped=true;
    $("app").innerHTML='<div class="panel"><h2>📺 觀戰已移轉</h2>'+
     '<p class="msg">'+esc(msg.message||"觀戰已在其他裝置重新連線")+'</p>'+
     '<button class="big-btn" data-act="location.href=location.pathname">回首頁</button></div>';}
   else if(msg.type==="roomClosed"){clearSpectate(tvCode);
    cleanupToEntry(msg.message||"房間已結束");}});
  hostConn.on("close",function(){if(!tvStopped)tvReconnect();});});
 peer.on("error",function(e){if(!tvStopped)tvReconnect();});}
function tvReconnect(){if(role!=="tv")return;
 if(tvRetries>=12){$("app").innerHTML='<div class="panel"><h2>📺 連不上房間 '+esc(tvCode)+'</h2>'+
  '<p class="msg">房間不存在或已結束，請確認房間碼</p>'+
  '<button class="btn-gold big-btn" data-act="tvRetries=0;tvJoin(tvCode)">重新連線</button>'+
  '<button class="big-btn" data-act="location.href=location.pathname">回首頁</button></div>';return;}
 tvRetries++;$("app").innerHTML='<div class="panel"><h2>📺 電視觀戰</h2>'+
  '<p class="msg">連線中…（第 '+tvRetries+' 次嘗試）房間 '+esc(tvCode)+'</p></div>';
 setTimeout(function(){if(role==="tv")tvJoin(tvCode);},1500*tvRetries);}
/* 鎖房：主持人開關。鎖定後新玩家/新觀戰不能加入，已在房內者（含持 token 重連）不受影響 */
function toggleLock(){if(role!=="host"||!state||state.roomCode==="SOLO")return;
 state.locked=!state.locked;
 state.message=state.locked?"🔒 房間已鎖定，新玩家與新觀戰無法加入（已在房內不受影響）"
  :"🔓 房間已解鎖，可加入新玩家與觀戰";
 broadcast();}
function sendAction(action){SFX.click();
 if(role==="host")handleAction(myId,action);
 else if(hostConn)hostConn.send({type:"action",id:myId,action:action});}
function setAuto(on){if(role==="host"){var p=me();p.auto=on;if(on)p.aiLevel="normal";broadcast();scheduleAI();}
 else if(hostConn)hostConn.send({type:"auto",id:myId,auto:on});}

/* ---------- 開局 ---------- */
function clearDarkRevealTimer(){if(darkRevealTimer){clearTimeout(darkRevealTimer);darkRevealTimer=null;}}
function clearDragonTimer(){if(dragonTimer){clearTimeout(dragonTimer);dragonTimer=null;}}
function mergeWaitingToLobby(){if(!state)return;
 var humans=state.players.filter(function(p){return !p.isAI;});
 waitingPlayers().forEach(function(p){
  if(!humans.some(function(x){return x.id===p.id;}))humans.push(p);});
 state.players=humans;state.waitingPlayers=[];}
function startGame(){if(role!=="host")return;clearDarkRevealTimer();clearDragonTimer();selectedDragonGuess=null;var def=gameDef(settings.game);
 /* 參賽者只取在線真人；離線/等待者不自動加入本局，座位由 AI 補位 */
 var roster=state.players.filter(function(p){return !p.isAI;});
 waitingPlayers().forEach(function(p){
  if(!roster.some(function(x){return x.id===p.id;}))roster.push(p);});
 var onlineHumans=roster.filter(function(p){return p.online;});
 var need=def.id==="checkers"?Math.max(2,Math.min(6,settings.checkersCount||2)):def.players;
 if(onlineHumans.length>need){toast(def.name+" 最多 "+need+" 人（跳棋可在大廳調整人數）");return;}
 state.waitingPlayers=roster.filter(function(p){return !p.online;});
 state.players=onlineHumans.slice();
 var aiNames=["AI 小明","AI 阿花","AI 老王","AI 小美","AI 阿強","AI 小芬"];
 while(state.players.length<need)
  state.players.push(newPlayer("ai"+Math.random().toString(36).slice(2,8),aiNames[state.players.length%4],true,settings.aiLevel));
 state.players.forEach(function(p){if(p.isAI)p.aiLevel=settings.aiLevel;});
 state.settings=settings;state.phase="game";state.round=(state.round||0)+1;
 hostHands={};hostRows={};hostMJ=null;selectedMJ=[];mjSel=-1;myHand=null;selectedCards=[];selectedXQ=null;selectedDark=null;selectedCheckers=null;thirteenAssign=null;thirteenAssignKey="";
 var g={type:settings.game,over:false,winner:null,turn:state.players[0].id,log:[]};
 state.game=g;
 if(g.type==="ttt"){g.board=Array(9).fill("");g.marks={};g.marks[state.players[0].id]="X";g.marks[state.players[1].id]="O";
  state.message="圈圈叉叉開始，"+state.players[0].name+" 先下 ❌";}
 else if(g.type==="gomoku"){g.board=Array.from({length:15},function(){return Array(15).fill("");});
  g.stones={};g.stones[state.players[0].id]="B";g.stones[state.players[1].id]="W";g.last=null;
  state.message="五子棋開始，"+state.players[0].name+" 執黑先下 ⚫";}
 else if(g.type==="xiangqi"){g.board=xqInitial();g.colors={};g.colors[state.players[0].id]="r";g.colors[state.players[1].id]="b";
  g.check=false;state.message="象棋開始，"+state.players[0].name+" 執紅先行 ♟️";}
 else if(g.type==="big2"){hostDeck=makeDeck(false);
  state.players.forEach(function(p,i){hostHands[p.id]=big2Sort(hostDeck.slice(i*13,i*13+13));});
  g.counts={};state.players.forEach(function(p){g.counts[p.id]=13;});
  g.last=null;g.lastBy=null;g.passes=0;g.first=true;g.announced={};
  var starter=state.players.filter(function(p){return hostHands[p.id].some(function(c){return c.s===0&&c.r===3;});})[0];
  g.turn=starter.id;state.message="大老二開始，"+starter.name+" 有梅花3先出 🃏";
  var dragon=state.players.filter(function(p){return big2Dragon(hostHands[p.id]);})[0];
  if(dragon){endBig2(dragon.id,true);return;}}
 else if(g.type==="thirteen"){hostDeck=makeDeck(false);
  state.players.forEach(function(p,i){hostHands[p.id]=hostDeck.slice(i*13,i*13+13);});
  g.stage="arrange";g.submitted={};g.rows=null;g.deltas=null;g.unit=10;g.turn=null;
  state.message="13 支開始：擺好頭道3/中道5/尾道5（尾≥中≥頭），每道 1 單位＝10 籌碼 🎴";}
 else if(g.type==="darkchess"){g.stage="pick";g.colors={};g.board=null;g.pickReveal=null;
  dealDarkPick();
  state.message="半盤暗棋：兩人各選一張牌，較大者先手並決定顏色 🌑";}
 else if(g.type==="checkers"){var n=state.players.length;
  g.board=checkersInitial(n);g.seats=state.players.map(function(p){return p.id;});
  g.finished=[];g.turn=g.seats[0];
  state.message="跳棋開始（"+n+" 人），"+state.players[0].name+" 先走，先全部到對角者名次最佳 ⭐";}
 else if(g.type==="go"){var size=[9,13,19].indexOf(settings.goSize)>=0?settings.goSize:9;
  g.size=size;g.board=goInitial(size);g.colors={};
  g.colors[state.players[0].id]="B";g.colors[state.players[1].id]="W";
  g.captures={B:0,W:0};g.passes=0;g.history=[goHash(g.board)];g.last=null;g.score=null;
  state.message="圍棋 "+size+" 路開始，"+state.players[0].name+" 執黑先下 ⚪";}
 else if(isMahjong(g.type)){initMahjong();}
 else if(g.type==="dragon"){startDragon();}
 else if(["blackjack","niu"].indexOf(g.type)>=0){startBettingRound();}
 sendAllPrivate();armTimer();broadcast();scheduleAI();}
function dealDarkPick(){var g=state.game;var pieces=[];
 ["r","b"].forEach(function(c){[["K",1],["A",2],["B",2],["R",2],["N",2],["C",2],["P",5]].forEach(function(tc){
  for(var i=0;i<tc[1];i++)pieces.push({t:tc[0],c:c});});});
 g.pickCards=shuffleArr(pieces).slice(0,5);g.picks={};g.pickReveal=null;}
function startBettingRound(){var g=state.game;
 /* 輪莊 */
 if(state.dealerRoundCount>=settings.dealerRounds){state.dealerIdx=(state.dealerIdx+1)%state.players.length;state.dealerRoundCount=0;}
 state.dealerRoundCount++;
 g.dealer=state.players[state.dealerIdx%state.players.length].id;
 g.bets={};g.results={};g.publicCards={};g.turn=null;
 state.players.forEach(function(p){if(p.id!==g.dealer)g.bets[p.id]=0;});
 hostHands={};
 g.stage="bet";
 state.message=gameDef(g.type).name+" 第 "+state.round+" 局，莊家 "+playerById(g.dealer).name+"，閒家請下注 💰";
 sendAllPrivate();}
/* 射龍門底池制：無莊家、無局數，輪流拿牌直到底池歸零或有人輸光 */
function startDragon(){var g=state.game;
 clearDragonTimer();hostDeck=makeDeck(false);hostPosts={};hostHands={};
 var ante=[10,20,50].indexOf(settings.dragonAnte)>=0?settings.dragonAnte:20;
 var topped=[];
 state.players.forEach(function(p){
  if(p.chips<=ante){p.chips=300;topped.push(p.name);}});
 g.dealer=null;g.ante=ante;g.pot=0;g.stage="dragon";g.posts={};g.currentPosts=null;
 g.results={};g.decisions={};g.bets={};g.lastResult=null;g.turnCount=0;
 state.players.forEach(function(p){p.chips-=ante;g.pot+=ante;g.bets[p.id]=0;});
 state.message="🐉 射龍門底池制開始：每人投入底注 "+ante+"，底池 🪙 "+g.pot+
  (topped.length?"（"+topped.join("、")+" 開局補碼至 300）":"")+
  "；輪流拿門柱決定射或不射，直到底池歸零或有人輸光";
 dealDragonTurn(state.players[0].id);}
function dragonMaxShoot(p,posts){var g=state.game;if(!p||!posts)return 0;
 var mult=posts[0].r===posts[1].r?3:2;
 return Math.max(0,Math.min(g.pot,Math.floor(p.chips/mult)));}
function dealDragonTurn(pid){var g=state.game;
 if(!g||g.type!=="dragon"||g.over)return;
 if(g.pot<=0){finishDragon("底池已歸零");return;}
 var broke=state.players.filter(function(p){return p.chips<=0;})[0];
 if(broke){finishDragon(broke.name+" 籌碼輸光");return;}
 if(hostDeck.length<3)hostDeck=makeDeck(false);
 var posts=[hostDeck.pop(),hostDeck.pop()];
 hostPosts={};hostPosts[pid]=posts;hostHands={};hostHands[pid]=posts;
 g.posts={};g.posts[pid]=posts;g.currentPosts=posts;g.turn=pid;g.stage="dragon";
 g.turnCount=(g.turnCount||0)+1;selectedDragonGuess=null;
 state.message="🐉 底池 🪙 "+g.pot+"，輪到 "+playerById(pid).name+
  " 拿門柱 "+cardLabel(posts[0])+" "+cardLabel(posts[1])+"，決定射或不射";
 sendAllPrivate();armTimer();broadcast();scheduleAI();}
function finishDragon(reason){var g=state.game;clearDragonTimer();
 g.over=true;g.stage="done";g.turn=null;
 state.message="🏁 射龍門結束："+reason+"。底池剩 🪙 "+g.pot+"（遊戲內不自動補碼）";
 broadcast();}
function advanceDragon(pid){var g=state.game;
 if(g.pot<=0){finishDragon("底池已歸零");return;}
 var broke=state.players.filter(function(p){return p.chips<=0;})[0];
 if(broke){finishDragon(broke.name+" 籌碼輸光");return;}
 dealDragonTurn(nextPlayerId(pid));}
function dealBettingGame(){var g=state.game;hostDeck=makeDeck(false);
 if(g.type==="blackjack"){state.players.forEach(function(p){hostHands[p.id]=[hostDeck.pop(),hostDeck.pop()];});
  g.stage="play";g.done={};
  var order=state.players.filter(function(p){return p.id!==g.dealer;});
  g.turn=order.length?order[0].id:null;
  state.message="21點發牌完成，輪到 "+(g.turn?playerById(g.turn).name:"")+" 行動";
  checkBlackjackTurn();}
 else if(g.type==="niu"){state.players.forEach(function(p){hostHands[p.id]=hostDeck.splice(0,5);});
  g.stage="reveal";settleNiu();return;}
 sendAllPrivate();armTimer();broadcast();scheduleAI();}
function nextPlayerId(id){var ids=state.players.map(function(p){return p.id;});
 return ids[(ids.indexOf(id)+1)%ids.length];}
function finishGame(winnerId,loserId,amt,msg){clearDarkRevealTimer();var g=state.game;g.over=true;g.winner=winnerId;g.turn=null;
 if(winnerId&&loserId&&amt)transfer(loserId,winnerId,amt);
 state.message=msg;refillChips();broadcast();}
function endBig2(winnerId,isDragon){var g=state.game,total=0;
 state.players.forEach(function(p){if(p.id===winnerId)return;
  var left=hostHands[p.id]?hostHands[p.id].length:0;
  var amt=isDragon?130:left*10*(left===13?2:1);transfer(p.id,winnerId,amt);total+=amt;});
 g.over=true;g.winner=winnerId;g.turn=null;
 state.message=(isDragon?"🐉 一條龍！":"🏆 ")+playerById(winnerId).name+" 獲勝，贏得 "+total+" 籌碼";
 refillChips();sendAllPrivate();broadcast();}
function settleNiu(){var g=state.game,dealer=g.dealer,msgs=[];
 state.players.forEach(function(p){if(p.id===dealer)return;
  var cmp=niuCompare(hostHands[p.id],hostHands[dealer]);
  var pe=niuEval(hostHands[p.id]),de=niuEval(hostHands[dealer]);
  var amt=g.bets[p.id]*(cmp>0?pe.mult:de.mult);
  if(cmp>0)transfer(dealer,p.id,amt);else if(cmp<0)transfer(p.id,dealer,amt);
  g.results[p.id]={label:pe.label,mult:pe.mult,win:cmp>0,amt:cmp===0?0:amt};
  msgs.push(p.name+" "+pe.label+(cmp>0?" 贏"+amt:cmp<0?" 輸"+amt:" 和局"));});
 g.results[dealer]={label:niuEval(hostHands[dealer]).label};
 g.publicCards={};state.players.forEach(function(p){g.publicCards[p.id]=hostHands[p.id];});
 g.over=true;g.stage="done";
 state.message="妞妞結算：莊家 "+niuEval(hostHands[dealer]).label+"｜"+msgs.join("、");
 refillChips();sendAllPrivate();broadcast();}
function settleBlackjack(){var g=state.game,dealer=g.dealer;
 while(bjValue(hostHands[dealer])<17)hostHands[dealer].push(hostDeck.pop());
 var dv=bjValue(hostHands[dealer]),dBJ=bjIsBlackjack(hostHands[dealer]),msgs=[];
 state.players.forEach(function(p){if(p.id===dealer)return;
  var v=bjValue(hostHands[p.id]),bet=g.bets[p.id],amt=0,label="";
  if(v>21){amt=-bet;label="爆牌";}
  else if(hostHands[p.id].length>=5){amt=bet*2;label="過五關";}
  else if(bjIsBlackjack(hostHands[p.id])&&!dBJ){amt=Math.floor(bet*1.5);label="黑傑克";}
  else if(dBJ&&!bjIsBlackjack(hostHands[p.id])){amt=-bet;label="莊家黑傑克";}
  else if(dv>21||v>dv){amt=bet;label="贏";}
  else if(v<dv){amt=-bet;label="輸";}
  else label="和局";
  if(amt>0)transfer(dealer,p.id,amt);else if(amt<0)transfer(p.id,dealer,-amt);
  g.results[p.id]={label:label,amt:amt,value:v};msgs.push(p.name+" "+v+"點"+label+(amt?" "+(amt>0?"+":"")+amt:""));});
 g.publicCards={};state.players.forEach(function(p){g.publicCards[p.id]=hostHands[p.id];});
 g.over=true;g.stage="done";g.turn=null;
 state.message="21點結算：莊家 "+dv+" 點｜"+msgs.join("、");
 refillChips();sendAllPrivate();broadcast();}
function checkBlackjackTurn(){var g=state.game;if(!g.turn){settleBlackjack();return;}
 var hand=hostHands[g.turn];
 if(bjValue(hand)>=21||hand.length>=5)advanceBlackjack();}
function advanceBlackjack(){var g=state.game;
 var order=state.players.filter(function(p){return p.id!==g.dealer;}).map(function(p){return p.id;});
 var idx=order.indexOf(g.turn);
 if(idx>=order.length-1){g.turn=null;settleBlackjack();return;}
 g.turn=order[idx+1];state.message="輪到 "+playerById(g.turn).name+" 行動";
 armTimer();broadcast();scheduleAI();checkBlackjackTurn();}

/* ---------- 動作處理（主持人） ---------- */
function handleAction(pid,a){if(role!=="host"||!state)return;
 if(a.kind==="start"){if(pid===myId)startGame();return;}
 if(a.kind==="lobby"){if(pid===myId){clearDarkRevealTimer();clearDragonTimer();state.phase="lobby";state.game=null;
   mergeWaitingToLobby();
   state.message="回到大廳，選擇下一款遊戲";broadcast();}return;}
 if(a.kind==="remove"){if(pid===myId)removePlayer(a.pid);return;}
 if(a.kind==="lock"){if(pid===myId)toggleLock();return;}
 if(a.kind==="settings"){if(pid===myId){settings=a.settings;state.settings=settings;broadcast();}return;}
 var g=state.game;if(!g||g.over)return;
 if(a.kind==="surrender"){
   if(g.type==="checkers"){checkersSurrender(pid);return;}
   if(["ttt","gomoku","xiangqi","darkchess","go"].indexOf(g.type)>=0){
   var other=state.players.filter(function(p){return p.id!==pid;})[0];
   var amt={ttt:20,gomoku:30,xiangqi:50,darkchess:30,go:30}[g.type];
   finishGame(other.id,pid,amt,"🏳️ "+playerById(pid).name+" 投降，"+other.name+" 獲勝 +"+amt);}return;}
 if(g.type==="ttt"&&a.kind==="move"&&g.turn===pid){var mark=g.marks[pid];
  if(g.board[a.i])return;g.board[a.i]=mark;var w=tttWinner(g.board);
  if(w==="draw")finishGame(null,null,0,"🤝 和局，不扣籌碼");
  else if(w)finishGame(pid,otherId(pid),20,"🏆 "+playerById(pid).name+" 連線獲勝 +20");
  else{g.turn=otherId(pid);state.message="輪到 "+playerById(g.turn).name;armTimer();broadcast();scheduleAI();}return;}
 if(g.type==="gomoku"&&a.kind==="move"&&g.turn===pid){if(g.board[a.y][a.x])return;
  g.board[a.y][a.x]=g.stones[pid];g.last=[a.x,a.y];
  if(gomokuWin(g.board,a.x,a.y,g.stones[pid]))finishGame(pid,otherId(pid),30,"🏆 "+playerById(pid).name+" 五子連線獲勝 +30");
  else if(g.board.every(function(r){return r.every(function(c){return c;});}))finishGame(null,null,0,"🤝 棋盤下滿，和局");
  else{g.turn=otherId(pid);state.message="輪到 "+playerById(g.turn).name;armTimer();broadcast();scheduleAI();}return;}
 if(g.type==="xiangqi"&&a.kind==="move"&&g.turn===pid){var color=g.colors[pid];
  var legal=xqLegalMoves(g.board,color).some(function(m){return m.fx===a.fx&&m.fy===a.fy&&m.tx===a.tx&&m.ty===a.ty;});
  if(!legal)return;g.board=xqApply(g.board,a);
  var foe=otherId(pid),foeColor=g.colors[foe];
  var foeMoves=xqLegalMoves(g.board,foeColor);
  g.check=xqInCheck(g.board,foeColor);
  if(!foeMoves.length)finishGame(pid,foe,50,(g.check?"☠️ 將死！":"🔒 困斃！")+playerById(pid).name+" 獲勝 +50");
  else{g.turn=foe;state.message="輪到 "+playerById(foe).name+(g.check?"（將軍！）":"");
   armTimer();broadcast();scheduleAI();}return;}
 if(isMahjong(g.type)){handleMahjong(pid,a);return;}
 if(g.type==="big2"){handleBig2(pid,a);return;}
 if(g.type==="thirteen"){handleThirteen(pid,a);return;}
 if(g.type==="darkchess"){handleDark(pid,a);return;}
 if(g.type==="checkers"){handleCheckers(pid,a);return;}
 if(g.type==="go"){handleGo(pid,a);return;}
 if(["blackjack","dragon","niu"].indexOf(g.type)>=0){handleBetting(pid,a);return;}}
function otherId(pid){return state.players.filter(function(p){return p.id!==pid;})[0].id;}
function handleBig2(pid,a){var g=state.game;if(g.turn!==pid)return;
 if(a.kind==="pass"){if(!g.last)return;g.passes++;
  state.message=playerById(pid).name+" PASS";
  if(g.passes>=3){g.turn=g.lastBy;g.last=null;g.passes=0;
   state.message+="，由 "+playerById(g.turn).name+" 重新領出";}
  else g.turn=nextPlayerId(pid);
  armTimer();broadcast();scheduleAI();return;}
 if(a.kind!=="play")return;
 var hand=hostHands[pid],cards=a.cards;
 /* 驗證手牌持有 */
 var tmp=hand.slice(),ok=true;
 cards.forEach(function(c){var i=tmp.findIndex(function(x){return x.s===c.s&&x.r===c.r;});
  if(i<0)ok=false;else tmp.splice(i,1);});
 if(!ok)return;
 var cl=big2Classify(cards);if(!cl)return;
 if(g.first&&!cards.some(function(c){return c.s===0&&c.r===3;}))return;
 if(g.last&&!big2Beats(cards,g.last))return;
 hostHands[pid]=tmp;g.counts[pid]=tmp.length;g.first=false;
 g.last={cards:cards,power:cl.power,type:cl.type};g.lastBy=pid;g.passes=0;
 state.message=playerById(pid).name+" 出 "+cl.label+"："+cards.map(cardLabel).join(" ");
 if(tmp.length===1){g.announced[pid]=true;state.message+=" 📣 剩一張！";}
 sendPrivate(pid);
 if(tmp.length===0){endBig2(pid,false);return;}
 g.turn=nextPlayerId(pid);armTimer();broadcast();scheduleAI();}
function handleBetting(pid,a){var g=state.game;
 if(g.type==="dragon"){
  if(a.kind==="dragonNext"&&pid===myId&&g.stage==="dragonResult"){
   clearDragonTimer();advanceDragon(g.turn);return;}
  if(g.stage!=="dragon"||g.turn!==pid)return;
  var posts=hostPosts[pid];if(!posts)return;
  var player=playerById(pid);
  if(a.kind==="dragonPass"){
   g.bets[pid]=0;g.decisions[pid]={shoot:false};
   g.lastResult={pid:pid,posts:posts,third:null,label:"不射",amt:0,passed:true};
   g.results[pid]=g.lastResult;
   state.message=player.name+" 看門柱 "+cardLabel(posts[0])+" "+cardLabel(posts[1])+
    "，決定不射 🚫；底池 🪙 "+g.pot;
   advanceDragon(pid);return;}
  if(a.kind!=="dragonShoot")return;
  var amt=Math.floor(+a.amt||0),cap=dragonMaxShoot(player,posts);
  if(amt<=0||amt>cap)return;
  var same=posts[0].r===posts[1].r;
  if(same&&a.guess!=="big"&&a.guess!=="small")return;
  var guess=same?a.guess:null;
  g.bets[pid]=amt;g.decisions[pid]={shoot:true,amt:amt,guess:guess};
  var third=hostDeck.pop();
  var res=dragonResult(posts[0].r,posts[1].r,third.r,guess);
  var delta=amt*res.mult;
  player.chips+=delta;g.pot-=delta;
  g.lastResult={pid:pid,posts:posts,third:third,label:res.label,amt:delta,guess:guess};
  g.results[pid]=g.lastResult;g.stage="dragonResult";
  state.message=player.name+" 射 "+amt+(same?(guess==="big"?"（猜大）":"（猜小）"):"")+
   "，門柱 "+cardLabel(posts[0])+" "+cardLabel(posts[1])+" 開出 "+cardLabel(third)+
   "："+res.label+" "+(delta>0?"+":"")+delta+"；底池 🪙 "+g.pot;
  broadcast();
  clearDragonTimer();
  var gameRef=g,shooter=pid;
  dragonTimer=setTimeout(function(){
   if(role==="host"&&state&&state.game===gameRef&&gameRef.stage==="dragonResult")
    advanceDragon(shooter);},1800);
  return;}
 if(g.stage==="bet"&&a.kind==="bet"&&pid!==g.dealer){
  g.bets[pid]=Math.max(0,Math.min(a.amt,playerById(pid).chips));
  state.message=playerById(pid).name+" 下注 "+g.bets[pid];
  var allBet=state.players.every(function(p){return p.id===g.dealer||g.bets[p.id]>0;});
  if(allBet)dealBettingGame();else broadcast();
  scheduleAI();return;}
 if(g.type==="blackjack"&&g.stage==="play"&&g.turn===pid){
  if(a.kind==="hit"){hostHands[pid].push(hostDeck.pop());sendPrivate(pid);
   state.message=playerById(pid).name+" 補牌，目前 "+bjValue(hostHands[pid])+" 點";
   if(bjValue(hostHands[pid])>=21||hostHands[pid].length>=5){broadcast();advanceBlackjack();}
   else{armTimer();broadcast();scheduleAI();}}
  else if(a.kind==="stand"){state.message=playerById(pid).name+" 停牌 "+bjValue(hostHands[pid])+" 點";
   broadcast();advanceBlackjack();}
  return;}}
/* ---------- 13 支 ---------- */
function handleThirteen(pid,a){var g=state.game;
 if(g.stage!=="arrange"||a.kind!=="arrange"||g.submitted[pid])return;
 var hand=hostHands[pid],rows=a.rows;
 if(!rows||rows.length!==3||rows[0].length!==3||rows[1].length!==5||rows[2].length!==5)return;
 var flat=rows[0].concat(rows[1],rows[2]),tmp=hand.slice(),ok=flat.length===13;
 flat.forEach(function(c){var i=tmp.findIndex(function(x){return x.s===c.s&&x.r===c.r;});
  if(i<0)ok=false;else tmp.splice(i,1);});
 if(!ok)return;
 hostRows[pid]=rows;g.submitted[pid]=true;
 state.message=playerById(pid).name+" 已擺好牌（"+Object.keys(g.submitted).length+"/4）";
 if(state.players.every(function(p){return g.submitted[p.id];}))settleThirteenGame();
 else{broadcast();scheduleAI();}}
function settleThirteenGame(){var g=state.game;
 var allRows=state.players.map(function(p){return hostRows[p.id];});
 var res=settleThirteen(allRows);
 g.rows={};g.deltas={};g.fouls={};g.dragons={};g.bonuses={};
 state.players.forEach(function(p,i){g.rows[p.id]=allRows[i];
  g.deltas[p.id]=res.deltas[i]*g.unit;g.fouls[p.id]=res.fouls[i];
  g.dragons[p.id]=res.dragons[i];g.bonuses[p.id]=res.bonuses[i];
  p.chips+=res.deltas[i]*g.unit;});
 g.stage="done";g.over=true;g.turn=null;
 state.message="13 支亮牌結算："+state.players.map(function(p){
  return p.name+(g.dragons[p.id]===2?" 同花一條龍":g.dragons[p.id]===1?" 一條龍":g.fouls[p.id]?" 倒水":"")+
   " "+(g.deltas[p.id]>=0?"+":"")+g.deltas[p.id];}).join("、");
 refillChips();broadcast();}
/* ---------- 暗棋 ---------- */
function finishDarkReveal(gameRef){darkRevealTimer=null;
 if(role!=="host"||!state||state.game!==gameRef||gameRef.stage!=="reveal")return;
 gameRef.stage="play";gameRef.turn=gameRef.firstTurn;gameRef.revealEndsAt=null;
 state.message="暗棋開始，"+playerById(gameRef.turn).name+" 先手 🌑";
 armTimer();broadcast();scheduleAI();}
function handleDark(pid,a){var g=state.game;
 if(g.stage==="pick"){
  if(a.kind!=="pick"||g.picks[pid]!=null)return;
  if(a.i<0||a.i>4)return;
  if(state.players.some(function(p){return g.picks[p.id]===a.i;}))return;
  g.picks[pid]=a.i;
  state.message=playerById(pid).name+" 已選牌";
  if(state.players.every(function(p){return g.picks[p.id]!=null;})){
   var picks=state.players.map(function(p){return g.pickCards[g.picks[p.id]];});
   var dec=darkDecidePick(picks);
   if(dec.tie){dealDarkPick();
    state.message="兩人選到同樣大小（"+DARK_NAME[picks[0].c][picks[0].t]+"），重新選牌 🌑";
    broadcast();scheduleAI();return;}
   g.pickReveal=picks;g.pickCards=null;
   state.players.forEach(function(p,i){g.colors[p.id]=dec.colors[i];});
   g.board=darkInitial();g.stage="reveal";
   g.firstTurn=state.players[dec.first].id;g.turn=null;
   g.revealEndsAt=Date.now()+3000;
   state.message="選牌結果："+state.players.map(function(p,i){
    return p.name+" 選到 "+(picks[i].c==="r"?"紅":"黑")+DARK_NAME[picks[i].c][picks[i].t]+
     "，執"+(dec.colors[i]==="r"?"紅":"黑");}).join("；")+
    "。"+playerById(g.firstTurn).name+" 先手，3 秒後開始 🌑";
   clearDarkRevealTimer();
   var gameRef=g;
   darkRevealTimer=setTimeout(function(){finishDarkReveal(gameRef);},3000);
   broadcast();return;}
  broadcast();scheduleAI();return;}
 if(g.stage!=="play"||g.turn!==pid||a.kind!=="move")return;
 var color=g.colors[pid];
 var legal=darkMoves(g.board,color).some(function(m){
  return m.kind===a.moveKind&&m.fx===a.fx&&m.fy===a.fy&&m.tx===a.tx&&m.ty===a.ty;});
 if(!legal)return;
 g.board=darkApply(g.board,{kind:a.moveKind,fx:a.fx,fy:a.fy,tx:a.tx,ty:a.ty});
 var foe=otherId(pid),foeColor=g.colors[foe];
 var piece=g.board[a.ty][a.tx];
 state.message=playerById(pid).name+(a.moveKind==="flip"
  ?" 翻開 "+(piece.c==="r"?"紅":"黑")+DARK_NAME[piece.c][piece.t]
  :" 移動"+(piece.c==="r"?"紅":"黑")+DARK_NAME[piece.c][piece.t]);
 if(darkCount(g.board,foeColor)===0||darkMoves(g.board,foeColor).length===0){
  finishGame(pid,foe,30,"🏆 "+playerById(pid).name+" 暗棋獲勝 +30");return;}
 g.turn=foe;armTimer();broadcast();scheduleAI();}
/* ---------- 跳棋 ---------- */
function checkersNextTurn(){var g=state.game,n=g.seats.length;
 var idx=g.seats.indexOf(g.turn);
 for(var i=1;i<=n;i++){var cand=g.seats[(idx+i)%n];
  if(g.finished.indexOf(cand)<0){g.turn=cand;return;}}
 g.turn=null;}
function settleCheckers(){var g=state.game,n=g.seats.length;
 g.places={};g.deltas={};
 g.finished.forEach(function(pid,i){g.places[pid]=i+1;
  var delta=Math.round(((n+1)/2-(i+1))*20);
  g.deltas[pid]=delta;playerById(pid).chips+=delta;});
 g.over=true;g.turn=null;
 state.message="⭐ 跳棋結算："+g.finished.map(function(pid,i){
  return "第"+(i+1)+"名 "+playerById(pid).name+" "+(g.deltas[pid]>=0?"+":"")+g.deltas[pid];}).join("、");
 refillChips();broadcast();}
function checkersSurrender(pid){var g=state.game;
 if(g.finished.indexOf(pid)>=0)return;
 /* 投降者名次排在所有未完成者之後：先記下，待其他人完成後依投降順序排最後 */
 g.surrendered=g.surrendered||[];g.surrendered.push(pid);
 Object.keys(g.board).forEach(function(k){if(g.board[k]===g.seats.indexOf(pid))delete g.board[k];});
 state.message="🏳️ "+playerById(pid).name+" 投降";
 var remaining=g.seats.filter(function(id){
  return g.finished.indexOf(id)<0&&g.surrendered.indexOf(id)<0;});
 if(remaining.length<=1){
  if(remaining.length===1)g.finished.push(remaining[0]);
  g.surrendered.slice().reverse().forEach(function(id){g.finished.push(id);});
  settleCheckers();return;}
 if(g.turn===pid)checkersNextTurnSkipSurrendered();
 armTimer();broadcast();scheduleAI();}
function checkersNextTurnSkipSurrendered(){var g=state.game,n=g.seats.length;
 var idx=g.seats.indexOf(g.turn);
 for(var i=1;i<=n;i++){var cand=g.seats[(idx+i)%n];
  if(g.finished.indexOf(cand)<0&&(!g.surrendered||g.surrendered.indexOf(cand)<0)){g.turn=cand;return;}}}
function handleCheckers(pid,a){var g=state.game;
 if(g.turn!==pid||a.kind!=="move")return;
 var seat=g.seats.indexOf(pid),n=g.seats.length;
 var legal=checkersMoves(g.board,seat,a.from).some(function(to){
  return to[0]===a.to[0]&&to[1]===a.to[1];});
 if(!legal)return;
 delete g.board[checkersKey(a.from[0],a.from[1])];
 g.board[checkersKey(a.to[0],a.to[1])]=seat;
 state.message=playerById(pid).name+" 移動棋子";
 if(checkersFinished(g.board,seat,n)&&g.finished.indexOf(pid)<0){
  g.finished.push(pid);
  state.message="🎉 "+playerById(pid).name+" 全部到達對角，第 "+g.finished.length+" 名！";
  var remaining=g.seats.filter(function(id){
   return g.finished.indexOf(id)<0&&(!g.surrendered||g.surrendered.indexOf(id)<0);});
  if(remaining.length<=1){
   if(remaining.length===1)g.finished.push(remaining[0]);
   if(g.surrendered)g.surrendered.slice().reverse().forEach(function(id){g.finished.push(id);});
   settleCheckers();return;}}
 checkersNextTurnSkipSurrendered();
 state.message+="，輪到 "+playerById(g.turn).name;
 armTimer();broadcast();scheduleAI();}
/* ---------- 圍棋 ---------- */
function handleGo(pid,a){var g=state.game;if(g.turn!==pid)return;
 var color=g.colors[pid],foe=otherId(pid);
 if(a.kind==="pass"){g.passes++;g.last=null;
  state.message=playerById(pid).name+" 停一手";
  if(g.passes>=2){var sc=goScore(g.board);g.score=sc;
   var winnerId=sc.winner===g.colors[state.players[0].id]?state.players[0].id:state.players[1].id;
   var loserId=otherId(winnerId);
   var amt=Math.min(80,30+Math.floor(sc.margin));
   finishGame(winnerId,loserId,amt,"⚪ 圍棋數子：黑 "+sc.black+" 子、白 "+sc.white+
    " 子（黑貼 3 又 3/4 子），"+playerById(winnerId).name+" 勝 "+sc.margin+" 子 +"+amt);
   return;}
  g.turn=foe;armTimer();broadcast();scheduleAI();return;}
 if(a.kind!=="move")return;
 var res=goPlay(g.board,color,a.x,a.y,g.history);
 if(!res)return;
 g.board=res.board;g.captures[color]+=res.captured;g.passes=0;g.last=[a.x,a.y];
 g.history.push(goHash(g.board));
 state.message=playerById(pid).name+" 落子"+(res.captured?"，提掉 "+res.captured+" 子":"")+
  "，輪到 "+playerById(foe).name;
 g.turn=foe;armTimer();broadcast();scheduleAI();}
/* ---------- AI ---------- */
function isAITurn(p){return p&&(p.isAI||p.auto);}
function scheduleAI(){if(role!=="host"||!state||state.phase!=="game")return;
 clearTimeout(aiTimer);aiTimer=setTimeout(aiStep,650);}
function aiStep(){if(role!=="host"||!state||state.phase!=="game")return;var g=state.game;if(!g||g.over)return;
 if(isMahjong(g.type)){aiMahjongStep();return;}
 /* 13 支 AI/代打擺牌 */
 if(g.type==="thirteen"&&g.stage==="arrange"){var acted13=false;
  state.players.forEach(function(p){if(isAITurn(p)&&!g.submitted[p.id]){
   handleAction(p.id,{kind:"arrange",rows:thirteenArrangeAI(hostHands[p.id],p.auto?"normal":p.aiLevel)});
   acted13=true;}});
  if(acted13)return;}
 /* 暗棋選牌 AI/代打 */
 if(g.type==="darkchess"&&g.stage==="pick"){var actedD=false;
  state.players.forEach(function(p){if(isAITurn(p)&&g.picks[p.id]==null){
   var taken=state.players.map(function(q){return g.picks[q.id];});
   var free=[0,1,2,3,4].filter(function(i){return taken.indexOf(i)<0;});
   handleAction(p.id,{kind:"pick",i:free[Math.floor(Math.random()*free.length)]});
   actedD=true;}});
  if(actedD)return;}
 /* 下注階段 AI */
 if(g.stage==="bet"){var acted=false;
  state.players.forEach(function(p){if(p.id!==g.dealer&&isAITurn(p)&&!g.bets[p.id]){
   handleAction(p.id,{kind:"bet",amt:p.aiLevel==="hard"?50:p.aiLevel==="easy"?10:20});acted=true;}});
  if(acted)return;}
 var p=playerById(g.turn);if(!isAITurn(p))return;
 var level=p.auto?"normal":p.aiLevel;
 if(g.type==="ttt"){var i=tttAI(g.board,g.marks[p.id],level);if(i>=0)handleAction(p.id,{kind:"move",i:i});}
 else if(g.type==="gomoku"){var m=gomokuAI(g.board,g.stones[p.id],level);handleAction(p.id,{kind:"move",x:m[0],y:m[1]});}
 else if(g.type==="xiangqi"){var xm=xqAI(g.board,g.colors[p.id],level);
  if(xm)handleAction(p.id,{kind:"move",fx:xm.fx,fy:xm.fy,tx:xm.tx,ty:xm.ty});}
 else if(g.type==="big2"){var cards=big2AI(hostHands[p.id],g.last,level,g.first);
  if(cards)handleAction(p.id,{kind:"play",cards:cards});else handleAction(p.id,{kind:"pass"});}
 else if(g.type==="blackjack"){var v=bjValue(hostHands[p.id]);
  handleAction(p.id,{kind:v<17?"hit":"stand"});}
 else if(g.type==="dragon"){var posts=hostPosts[p.id];
  var dec=dragonAI(posts[0].r,posts[1].r,level,dragonMaxShoot(p,posts));
  if(dec.shoot)handleAction(p.id,{kind:"dragonShoot",amt:dec.amt,guess:dec.guess});
  else handleAction(p.id,{kind:"dragonPass"});}
 else if(g.type==="darkchess"&&g.stage==="play"){
  var pubBoard=g.board.map(function(row){return row.map(function(pc){
   return pc?(pc.faceUp?pc:{faceUp:false}):null;});});
  var dm=darkAI(pubBoard,g.colors[p.id],level);
  if(dm)handleAction(p.id,{kind:"move",moveKind:dm.kind,fx:dm.fx,fy:dm.fy,tx:dm.tx,ty:dm.ty});}
 else if(g.type==="checkers"){var seat=g.seats.indexOf(p.id);
  var cm=checkersAI(g.board,seat,g.seats.length,level);
  if(cm)handleAction(p.id,{kind:"move",from:cm.from,to:cm.to});}
 else if(g.type==="go"){var gm=goAI(g.board,g.colors[p.id],level,g.history);
  if(gm)handleAction(p.id,{kind:"move",x:gm[0],y:gm[1]});
  else handleAction(p.id,{kind:"pass"});}}
/* ---------- 計時 ---------- */
function armTimer(){turnDeadline=Date.now()+settings.timer*1000;
 clearInterval(tickTimer);tickTimer=setInterval(function(){
  var el=$("timer");if(el&&state&&state.game&&!state.game.over&&
   (state.game.turn||["bet","arrange","pick","pass","claim","passDecision"].indexOf(state.game.stage)>=0)){
   var left=Math.max(0,Math.ceil((turnDeadline-Date.now())/1000));
   el.textContent="⏱️ 剩餘 "+left+" 秒";
   if(left<=0&&role==="host"&&state.game.type==="thirteen"&&state.game.stage==="arrange"){
    state.players.forEach(function(p){if(!state.game.submitted[p.id]){
     toast(p.name+" 逾時，AI 代擺牌");
     handleAction(p.id,{kind:"arrange",rows:thirteenArrangeAI(hostHands[p.id],"normal")});}});
    return;}
   if(left<=0&&role==="host"&&state.game.type==="darkchess"&&state.game.stage==="pick"){
    state.players.forEach(function(p){if(state.game.picks[p.id]==null){
     var taken=state.players.map(function(q){return state.game.picks[q.id];});
     var free=[0,1,2,3,4].filter(function(i){return taken.indexOf(i)<0;});
     handleAction(p.id,{kind:"pick",i:free[0]});}});
    return;}
   if(left<=0&&role==="host"&&state.game.stage==="bet"){
    state.players.forEach(function(p){if(p.id!==state.game.dealer&&!state.game.bets[p.id]){
     toast(p.name+" 下注逾時，自動下注 20");handleAction(p.id,{kind:"bet",amt:20});}});
    return;}
   if(left<=0&&role==="host"&&isMahjong(state.game.type)){mjTimeout();return;}
   if(left<=0&&role==="host"&&state.game.stage==="dragonResult")return;
   if(left<=0&&role==="host"){var p=playerById(state.game.turn);
    if(p&&!isAITurn(p)){toast(p.name+" 逾時，AI 代走");p.auto=true;scheduleAI();
     setTimeout(function(){if(!offlineAuto[p.id])p.auto=false;broadcast();},1500);}}}}
 ,500);}

/* ---------- 畫面 ---------- */
function cardHTML(c,sel,size,onclick){var red=c.s===1||c.s===2;
 var sz=size===true?" small":size?" "+size:"";
 if(c.r===0)return '<button class="pcard joker'+(sel?" sel":"")+sz+'" '+(onclick||"disabled")+
  ' aria-label="鬼牌"><span class="pc-corner">🃏</span><span class="pc-center">鬼</span><span class="pc-corner pc-br">🃏</span></button>';
 return '<button class="pcard'+(red?" red":"")+(sel?" sel":"")+sz+'" '+(onclick||"disabled")+
  ' aria-label="'+SUIT_NAMES[c.s]+rankLabel(c.r)+'">'+
  '<span class="pc-corner"><b>'+rankLabel(c.r)+'</b><i>'+SUITS[c.s]+'</i></span>'+
  '<span class="pc-center">'+SUITS[c.s]+'</span>'+
  '<span class="pc-corner pc-br"><b>'+rankLabel(c.r)+'</b><i>'+SUITS[c.s]+'</i></span></button>';}
function cardBackHTML(size){var sz=size===true?" small":size?" "+size:"";
 return '<span class="pcard back'+sz+'" role="img" aria-label="牌背"><span class="pc-back-mark">♠</span></span>';}
function cardBacksHTML(n,size){var h="";for(var i=0;i<n;i++)h+=cardBackHTML(size);return h;}
function handCardsHTML(cards,size){return '<div class="hand">'+
 cards.map(function(c){return cardHTML(c,false,size);}).join("")+"</div>";}
function playerBadgesHTML(p){var g=state.game,extra="";
 if(g&&g.turn===p.id&&!g.over)extra+=" · 👈 輪到";
 if(g&&g.winner===p.id)extra+=" · 🏆 贏家";
 if(g&&g.dealer===p.id)extra+=" · 👑 莊家";
 if(g&&g.type==="ttt"&&g.marks)extra+=" · "+(g.marks[p.id]==="X"?"❌":"⭕");
 if(g&&g.type==="gomoku"&&g.stones)extra+=" · "+(g.stones[p.id]==="B"?"⚫ 黑棋":"⚪ 白棋");
 if(g&&g.type==="xiangqi"&&g.colors)extra+=' · <span class="xq-piece '+g.colors[p.id]+'">'+(g.colors[p.id]==="r"?"帥":"將")+"</span>";
 if(g&&g.type==="darkchess"&&g.colors&&g.colors[p.id])extra+=" · 執"+(g.colors[p.id]==="r"?"紅":"黑");
 if(g&&g.type==="go"&&g.colors)extra+=" · 執"+(g.colors[p.id]==="B"?"黑":"白")+" 提"+g.captures[g.colors[p.id]];
 if(g&&g.type==="checkers"&&g.seats){var seat=g.seats.indexOf(p.id);
  extra+=' · <span class="seat-dot seat-'+seat+'"></span>';
  if(g.finished.indexOf(p.id)>=0)extra+=" 第"+(g.finished.indexOf(p.id)+1)+"名🏁";}
 return extra;}
function playerHeadHTML(p,extra){var g=state.game;
 return '<div class="player-head"><span class="player-main">'+p.emoji+" "+esc(p.name)+
  (p.id===myId?"（你）":"")+(p.isAI?' <span class="badge">AI '+({easy:"簡單",normal:"普通",hard:"困難"})[p.aiLevel]+'</span>':"")+
  (p.auto&&!p.isAI?' <span class="badge">🤖 AI代打中</span>':"")+(p.online?"":' <span class="badge">📴 離線</span>')+
  playerBadgesHTML(p)+(extra||"")+'</span><span class="chips">🪙 '+p.chips+"</span></div>";}
function cardPlayerHTML(p,extra,body){var g=state.game;
 return '<div class="card-player'+(g&&g.turn===p.id&&!g.over?" turn":"")+'">'+
  playerHeadHTML(p,extra)+(body||"")+"</div>";}
/* 移除按鈕不用 inline onclick：玩家名字/id 不進 JS 字串，改 data-pid + 事件委派，避免 XSS；
   id 先過白名單才輸出，名字只以 esc() 純文字顯示、confirm 內為純文字 */
function removeBtnHTML(p){return role==="host"&&p.id!==myId&&!p.isAI&&isValidPid(p.id)?
 ' <button type="button" class="mini-btn btn-red" data-remove-pid="'+esc(p.id)+'">移除</button>':"";}
document.addEventListener("click",function(e){
 var btn=e.target&&e.target.closest?e.target.closest("[data-remove-pid]"):null;if(!btn)return;
 var pid=btn.getAttribute("data-remove-pid");if(!isValidPid(pid))return;
 var p=roomPlayerById(pid);
 if(confirm("確定移除 "+(p?p.name:"")+"？"))sendAction({kind:"remove",pid:pid});});
function playersHTML(showRemove){var g=state.game;
 return state.players.map(function(p){var extra="";
  if(g&&g.type==="big2")extra=" · 剩 "+(g.counts[p.id]!=null?g.counts[p.id]:"-")+" 張"+(g.announced&&g.announced[p.id]?" 📣":"");
  if(g&&g.bets&&g.bets[p.id])extra+=" · 注 "+g.bets[p.id];
  if(g&&g.type==="thirteen"&&g.stage==="arrange")extra+=g.submitted[p.id]?" · ✅已擺牌":" · ⏳擺牌中";
  if(g&&isMahjong(g.type)&&g.seatWind)extra+=" · "+["東","南","西","北"][g.seatWind[p.id]]+"家"+
   " · 手牌 "+(g.handCounts?g.handCounts[p.id]:"-")+" 張";
  return '<div class="player-row'+(g&&g.turn===p.id&&!g.over?" turn":"")+'">'+
   playerHeadHTML(p,extra+(showRemove?removeBtnHTML(p):""))+"</div>";}).join("")+
  (showRemove&&waitingPlayers().length?waitingPlayers().map(function(p){
   return '<div class="player-row">'+playerHeadHTML(p," · ⏳ 等待下一局"+removeBtnHTML(p))+"</div>";}).join(""):"");}
function renderEntry(){var params=new URLSearchParams(location.search);var room=params.get("room")||"";
 var tv=params.get("tv")||params.get("spectate")||"";
 if(/^\d{6}$/.test(tv)){tvJoin(tv);return;}
 $("app").innerHTML='<div class="panel"><label class="lab">① 你的名字</label>'+
 '<input type="text" id="nameInput" maxlength="10" value="玩家'+(100+Math.floor(Math.random()*900))+'">'+
 '<div class="two"><div><label class="lab">👑 我是主持人</label>'+
 '<button class="btn-red big-btn" data-act="createRoom()">開房間</button>'+
 '<button class="big-btn" data-act="soloPlay()">🤖 單人對 AI（免開房）</button></div>'+
 '<div><label class="lab">🎴 加入朋友的房間</label>'+
 '<input type="text" id="roomInput" inputmode="numeric" maxlength="6" placeholder="6 位數字房間碼" value="'+esc(room)+'">'+
 '<button class="btn-green big-btn" data-act="joinRoom()">加入房間</button></div></div>'+
 '<label class="lab">🧮 實體聚會</label>'+
 '<button class="btn-gold big-btn" data-sb-act="open">🧮 實體計分板（撲克籌碼／麻將）</button>'+
 '<label class="lab">📺 電視觀戰（唯讀大螢幕）</label>'+
 '<div class="row-btns"><input type="text" id="tvInput" inputmode="numeric" maxlength="6" placeholder="6 位數字房間碼" style="flex:2">'+
 '<button class="btn-gold" style="flex:1" data-act="joinTV()">電視觀戰</button></div>'+
 '<p class="hint">籌碼制：每人起始 300，輸光自動補碼。人數不足 AI 補位，忙碌時可開 AI 代打（普通強度）。</p></div>';}
function readName(){myName=($("nameInput").value||"").trim()||"玩家";return myName;}
function createRoom(){readName();var code=String(100000+Math.floor(Math.random()*900000));hostCreate(code);}
function soloPlay(){readName();role="host";state={phase:"lobby",roomCode:"SOLO",hostId:myId,locked:false,
 players:[newPlayer(myId,myName,false)],waitingPlayers:[],settings:settings,game:null,
 message:"單人模式：選一款遊戲，AI 自動補位 🤖",round:0,dealerIdx:1,dealerRoundCount:0};render();}
function joinTV(){var code=($("tvInput").value||"").trim();
 if(!/^\d{6}$/.test(code)){toast("請輸入 6 位數字房間碼");return;}tvJoin(code);}
function tvLink(){var url=location.origin+location.pathname+"?tv="+state.roomCode;
 if(navigator.clipboard)navigator.clipboard.writeText(url).then(function(){toast("電視連結已複製 📺");});
 else prompt("複製電視連結",url);}
function joinRoom(){readName();var code=($("roomInput").value||"").trim();
 if(!/^\d{6}$/.test(code)){toast("請輸入 6 位數字房間碼");return;}guestJoin(code);}
function shareLink(){var url=location.origin+location.pathname+"?room="+state.roomCode+"&openExternalBrowser=1";
 if(navigator.clipboard)navigator.clipboard.writeText(url).then(function(){toast("邀請連結已複製 📋");});
 else prompt("複製邀請連結",url);}
function render(){document.body.classList.toggle("at-home",!state&&role!=="tv");if(role==="tv"){document.body.classList.remove("in-game");if(state)renderTV();return;}
 if(!state){document.body.classList.remove("in-game");renderEntry();return;}
 if(state.phase==="lobby"){guestWaitingLobby=false;document.body.classList.remove("in-game");renderLobby();}
 else if(guestWaitingLobby&&role==="guest"){document.body.classList.remove("in-game");renderGuestWaiting();}
 else{document.body.classList.add("in-game");renderGame();}}
function renderGuestWaiting(){var def=state.game?gameDef(state.game.type):null;
 $("app").innerHTML='<div class="panel wide"><h2>🎴 遊戲大廳（等待中）</h2>'+
 '<p class="msg">'+esc(state.message)+'</p>'+playersHTML()+
 '<p class="hint">本局'+(def?("「"+def.name+"」"):"")+'進行中，你的座位由 AI 代打；本局結束回大廳後自動重新加入。</p>'+
 '<div class="row-btns"><button data-act="guestWaitingLobby=false;render()">👀 回到遊戲畫面</button>'+
 '<button class="btn-red" data-act="leaveRoom()">🚪 離開房間</button></div></div>';}
function guestReturnLobby(){if(role!=="guest")return;
 if(me()&&hostConn)hostConn.send({type:"auto",id:myId,auto:true});
 guestWaitingLobby=true;render();}
function segHTML(label,key,opts){return '<label class="lab">'+label+'</label><div class="seg">'+
 opts.map(function(o){return '<button class="'+(String(settings[key])===String(o[0])?"sel":"")+
  '" data-act="setSetting(\''+key+'\',\''+o[0]+'\')">'+o[1]+'</button>';}).join("")+"</div>";}
function setSetting(k,v){if(["timer","dealerRounds","dragonAnte","goSize","checkersCount","mjFlowers","mjBase"].indexOf(k)>=0)v=+v;settings[k]=v;
 if(k==="game")settingsOpenFor=v;
 if(role==="host"){state.settings=settings;broadcast();}else render();}
function gameSettingsHTML(){if(settingsOpenFor!==settings.game)return "";
 var id=settings.game,def=gameDef(id),h='<div class="game-settings" id="gameSettings">'+
  '<div class="game-settings-head"><b>⚙️ '+def.emoji+" "+def.name+' 設定</b>'+
  '<button class="mini-btn" data-act="settingsOpenFor=null;render()">收合 ▲</button></div>';
 h+=segHTML("AI 強度（補位）","aiLevel",[["easy","簡單"],["normal","普通"],["hard","困難"]]);
 h+=segHTML("每步計時（逾時 AI 代走）","timer",[[15,"15 秒"],[20,"20 秒"],[30,"30 秒"]]);
 if(id==="blackjack"||id==="niu")
  h+=segHTML("輪莊：幾輪換莊","dealerRounds",[[1,"每輪"],[3,"3 輪"],[5,"5 輪"]]);
 if(id==="dragon")
  h+=segHTML("射龍門底注（每人投入底池）","dragonAnte",[[10,"10"],[20,"20"],[50,"50"]]);
 if(id==="go")
  h+=segHTML("圍棋路數","goSize",[[9,"9 路"],[13,"13 路"],[19,"19 路"]]);
 if(id==="checkers")
  h+=segHTML("跳棋人數（不足 AI 補位）","checkersCount",[[2,"2 人"],[3,"3 人"],[4,"4 人"],[5,"5 人"],[6,"6 人"]]);
 if(id==="mjtw"||id==="mjus"){
  h+=segHTML("補花","mjFlowers",[[1,"補花"],[0,"不補花"]]);
  h+=segHTML("底台（1台=10籌碼）","mjBase",[[0,"底 0 台"],[1,"底 1 台"],[3,"底 3 台"]]);}
 return h+"</div>";}
function renderLobby(){var isHost=role==="host";
 $("app").innerHTML='<div class="panel wide"><h2>🎴 房間 '+esc(state.roomCode)+'</h2>'+
 '<p class="msg">'+esc(state.message)+'</p>'+playersHTML(true)+
 (state.roomCode!=="SOLO"?'<div class="row-btns"><button data-act="shareLink()">📋 複製邀請連結</button>'+
  '<button data-act="tvLink()">📺 複製電視連結</button>'+
  '<button class="btn-red" data-act="leaveRoom()">🚪 離開房間</button></div>'+
  (isHost?'<div class="row-btns"><button class="'+(state.locked?"btn-gold":"")+
   '" data-act="toggleLock()">'+(state.locked?"🔓 解鎖房間":"🔒 鎖定房間")+"</button></div>":""):
  '<div class="row-btns"><button class="btn-red" data-act="leaveRoom()">🚪 離開</button></div>')+
  '<p class="hint reserve-line">'+(state.roomCode!=="SOLO"
   ?"👥 "+(state.players.concat(waitingPlayers()).filter(function(p){return !p.isAI;}).length)+
    "/"+MAX_ROOM_PLAYERS+" 人 · 📺 "+(state.spectators||0)+"/"+MAX_SPECTATORS+" 台電視觀戰中"+
    (state.locked?" · 🔒 房間已鎖定（已在房內不受影響）":"")
   :(state.spectators?"📺 "+state.spectators+" 台電視觀戰中":"&nbsp;"))+"</p>"+
 '<label class="lab">選擇遊戲</label><div class="mode-grid">'+
 CHESS_GAMES.map(function(g){return '<button class="'+(settings.game===g.id?"sel":"")+
  '" data-act="setSetting(\'game\',\''+g.id+'\')">'+g.emoji+" "+g.name+"（"+(g.playersLabel||g.players)+"人）<small>"+g.desc+"</small></button>";}).join("")+"</div>"+
 gameSettingsHTML()+
 (isHost?'<button class="btn-gold big-btn" data-act="sendAction({kind:\'start\'})">▶️ 開始遊戲（人數不足 AI 補位）</button>'
  :'<p class="hint">等主持人開始遊戲…</p>')+"</div>";}
function myTurn(){return state.game&&state.game.turn===myId&&!state.game.over;}
function statusHTML(g){var items=[];
 if(g.over)items.push("🏁 本局結束");
 else if(g.stage==="bet")items.push("💰 下注階段");
 else if(g.stage==="dragon")items.push("🎯 看門柱決定射/不射");
 else if(g.stage==="dragonResult")items.push("🐉 開牌結果");
 else if(g.stage==="reveal")items.push("🌑 選牌結果");
 else if(g.stage==="arrange")items.push("🎴 擺牌階段");
 else if(g.stage==="pick")items.push("🌑 選牌定先手");
 else if(g.stage==="pass")items.push("🔀 傳牌階段");
 else if(g.stage==="passDecision")items.push("🤔 莊家決定是否再傳");
 else if(g.stage==="claim")items.push("🀄 等待吃碰槓胡");
 else items.push("▶️ 進行中");
 if(g.type==="dragon")items.push("💰 底池 🪙 "+(g.pot||0));
 else if(g.dealer&&playerById(g.dealer))items.push("👑 莊家 "+esc(playerById(g.dealer).name));
 if(!g.over&&g.turn&&playerById(g.turn))items.push("👈 輪到 "+esc(playerById(g.turn).name)+(g.turn===myId?"（你）":""));
 if(g.winner&&playerById(g.winner))items.push("🏆 贏家 "+esc(playerById(g.winner).name));
 return items.map(function(x){return '<span class="status-chip">'+x+"</span>";}).join("");}
function hostManageHTML(){if(role!=="host")return "";
 var guests=state.players.concat(waitingPlayers()).filter(function(p){
  return p.id!==myId&&!p.isAI;});
 if(!guests.length)return "";
 return '<details class="manage-box"><summary>👥 管理玩家（移除）</summary>'+
  guests.map(function(p){return '<div class="player-row">'+
   playerHeadHTML(p,(waitingPlayers().some(function(x){return x.id===p.id;})?" · ⏳ 等待下一局":"")+
   removeBtnHTML(p))+"</div>";}).join("")+"</details>";}
function renderGame(){var g=state.game,def=gameDef(g.type),isHost=role==="host";
 var title=def.emoji+" "+def.name+(g.type==="dragon"?"（底池制）":"（第 "+state.round+" 局）");
 if(role==="guest"&&!me()){
  $("app").innerHTML='<div class="panel wide"><h2>'+title+'</h2>'+
   '<p class="msg">'+esc(state.message)+'</p><div class="status-bar">'+statusHTML(g)+
   '</div><p class="hint">⏳ 你目前不在本局參賽名單（離線或中途加入），將於下一局加入；本局座位由 AI 補位。</p>'+
   playersHTML()+
   '<div class="row-btns"><button data-act="guestReturnLobby()">⏹️ 結束回遊戲大廳</button></div></div>';
  return;}
 var html='<div class="panel wide game-panel'+(g.over?" over":"")+'"><h2>'+title+'</h2>'+
 '<p class="msg">'+esc(state.message)+'</p><div class="status-bar">'+statusHTML(g)+
 '</div><div class="timer" id="timer"></div>'+
  (["big2","thirteen","blackjack","dragon","niu"].indexOf(g.type)>=0||isMahjong(g.type)?"":playersHTML());
 html+=gameBoardHTML(g);
 if(g.over){html+='<div class="row-btns game-actions">'+
  (isHost?'<button class="btn-gold" data-act="sendAction({kind:\'start\'})">🔁 再來一局</button>':"")+
  (isHost?'<button data-act="sendAction({kind:\'lobby\'})">⏹️ 結束回遊戲大廳</button>'
   :'<button data-act="guestReturnLobby()">⏹️ 結束回遊戲大廳</button>')+"</div>";}
 else{var p=me();
  html+='<div class="row-btns game-actions"><button data-act="setAuto('+(!(p&&p.auto))+')">'+
   (p&&p.auto?"🙋 回來接手":"🤖 AI 代打（普通）")+"</button>";
  if(["ttt","gomoku","xiangqi","darkchess","go","checkers"].indexOf(g.type)>=0)
   html+='<button class="btn-red" data-act="if(confirm(\'確定投降？\'))sendAction({kind:\'surrender\'})">🏳️ 投降</button>';
  if(isHost)html+='<button data-act="if(confirm(\'結束遊戲回大廳？\'))sendAction({kind:\'lobby\'})">⏹️ 結束回遊戲大廳</button>';
  else html+='<button data-act="guestReturnLobby()">⏹️ 結束回遊戲大廳</button>';
  html+="</div>";}
 html+=hostManageHTML();
 html+="</div>";$("app").innerHTML=html;startDarkRevealTick(g);}
function gameBoardHTML(g){
 if(g.type==="ttt")return '<div class="board-ttt">'+g.board.map(function(c,i){
  return '<button '+(myTurn()&&!c?'data-act="sendAction({kind:\'move\',i:'+i+'})"':"disabled")+">"+
   (c==="X"?"❌":c==="O"?"⭕":"")+"</button>";}).join("")+"</div>";
 if(g.type==="gomoku"){var h='<div class="board-go">';
  for(var y=0;y<15;y++)for(var x=0;x<15;x++){var c=g.board[y][x];
   h+='<button class="'+c+(g.last&&g.last[0]===x&&g.last[1]===y?" last":"")+'" '+
    (myTurn()&&!c?'data-act="sendAction({kind:\'move\',x:'+x+',y:'+y+'})"':"disabled")+"></button>";}
  return h+"</div>";}
 if(g.type==="xiangqi")return xiangqiHTML(g);
 if(g.type==="big2")return big2HTML(g);
 if(g.type==="thirteen")return thirteenHTML(g);
 if(g.type==="darkchess")return darkHTML(g);
 if(g.type==="checkers")return checkersHTML(g);
 if(g.type==="go")return goHTML(g);
 if(isMahjong(g.type))return mahjongHTML(g);
 return bettingHTML(g);}
function xiangqiHTML(g){var myColor=g.colors[myId];
 var legal=myTurn()?xqLegalMoves(g.board,myColor):[];
 var hints=selectedXQ?legal.filter(function(m){return m.fx===selectedXQ[0]&&m.fy===selectedXQ[1];}):[];
 var h='<div class="board-xq">';
 for(var y=0;y<10;y++){if(y===5)h+='<div class="xq-river">楚 河　漢 界</div>';
  for(var x=0;x<9;x++){var p=g.board[y][x];
   var isHint=hints.some(function(m){return m.tx===x&&m.ty===y;});
   h+='<button class="'+(p?p.c:"")+(selectedXQ&&selectedXQ[0]===x&&selectedXQ[1]===y?" sel":"")+(isHint?" hint-move":"")+
    '" data-act="xqClick('+x+","+y+')">'+(p?XQ_NAME[p.c][p.t]:"")+"</button>";}}
 return h+"</div>"+'<p class="msg fixed-msg">'+(g.check?"⚠️ 將軍！":"&nbsp;")+"</p>";}
function xqClick(x,y){var g=state.game;if(!myTurn())return;var p=g.board[y][x];
 if(selectedXQ){var legal=xqLegalMoves(g.board,g.colors[myId]);
  var m=legal.filter(function(m){return m.fx===selectedXQ[0]&&m.fy===selectedXQ[1]&&m.tx===x&&m.ty===y;})[0];
  if(m){selectedXQ=null;SFX.card();sendAction({kind:"move",fx:m.fx,fy:m.fy,tx:m.tx,ty:m.ty});return;}}
 if(p&&p.c===g.colors[myId]){selectedXQ=[x,y];SFX.click();render();}}
function big2HTML(g){
 /* 版面：最上面桌面牌 → 中間一排對手（剩餘張數+籌碼，不顯示牌圖案）→ 我的手牌 → 出牌/PASS */
 var h='<div class="table-zone">';
 if(g.last)h+='<p class="table-label">桌面：'+esc(playerById(g.lastBy).name)+" 的 "+g.last.type+'</p>'+
  '<div class="hand table-cards">'+g.last.cards.map(function(c){return cardHTML(c,false,"large");}).join("")+"</div>";
 else h+='<p class="table-label">桌面無牌，領出者自由出牌</p><div class="hand table-cards"><span class="table-empty">🃏</span></div>';
 h+="</div>";
 var opps=state.players.filter(function(p){return p.id!==myId;});
 h+='<div class="opp-row">'+opps.map(function(p){
  return '<div class="opp-cell'+(g.turn===p.id&&!g.over?" turn":"")+'"><b>'+p.emoji+" "+esc(p.name)+"</b>"+
   (p.auto&&!p.isAI?'<span class="badge">🤖代打</span>':p.isAI?'<span class="badge">AI</span>':"")+
   '<span>剩 '+(g.counts[p.id]!=null?g.counts[p.id]:"-")+" 張"+
   (g.announced&&g.announced[p.id]?" 📣剩一張":"")+'</span><span class="chips">🪙 '+p.chips+"</span></div>";
 }).join("")+"</div>";
 var meP=me();
 if(meP)h+='<div class="my-zone"><div class="player-head"><span class="player-main">'+meP.emoji+" "+
  esc(meP.name)+"（你）· 剩 "+(g.counts[myId]!=null?g.counts[myId]:"-")+" 張"+
  (g.announced&&g.announced[myId]?" 📣剩一張":"")+'</span><span class="chips">🪙 '+meP.chips+"</span></div>"+
  (myHand?'<div class="hand overlap my-hand">'+
   myHand.map(function(c,i){return cardHTML(c,selectedCards.indexOf(i)>=0,false,'data-act="toggleCard('+i+')"');}).join("")+"</div>":
   '<div class="hand backs">'+cardBacksHTML(Math.min(g.counts[myId]||0,13),"small")+"</div>")+"</div>";
 h+='<div class="row-btns game-actions">'+
  '<button class="btn-gold" '+(myTurn()?"":"disabled")+' data-act="playBig2()">出牌</button>'+
  '<button '+(myTurn()&&g.last?"":"disabled")+' data-act="sendAction({kind:\'pass\'})">PASS</button></div>';
 return h;}
function toggleCard(i){var k=selectedCards.indexOf(i);
 if(k>=0)selectedCards.splice(k,1);else selectedCards.push(i);SFX.click();render();}
function playBig2(){if(!selectedCards.length){toast("先選要出的牌");return;}
 var cards=selectedCards.map(function(i){return myHand[i];});
 if(!big2Classify(cards)){toast("這不是合法牌型");return;}
 if(state.game.last&&!big2Beats(cards,state.game.last)){toast("打不過桌面上的牌");return;}
 selectedCards=[];SFX.card();sendAction({kind:"play",cards:cards});}
function bettingHTML(g){var h="";
 if(g.type==="dragon"){
  h+='<div class="dragon-pot">💰 底池 <b>🪙 '+g.pot+'</b><small>每人底注 '+g.ante+
   ' · 無莊家輪流拿牌 · 底池歸零或有人輸光結束</small></div>';
  /* 其他玩家一列；只展開當前玩家門柱/開牌，省垂直空間 */
  h+=state.players.map(function(p){
   var status=g.turn===p.id&&!g.over?" · 👈 目前玩家":
    g.lastResult&&g.lastResult.pid===p.id?" · 上次 "+esc(g.lastResult.label)+
     (g.lastResult.passed?"":" "+(g.lastResult.amt>0?"+":"")+g.lastResult.amt):" · ⏳ 等待";
   return '<div class="player-row'+(g.turn===p.id&&!g.over?" turn":"")+'">'+
    playerHeadHTML(p,status)+"</div>";}).join("");
  var cur=playerById(g.turn)||playerById(g.lastResult&&g.lastResult.pid);
  var posts=g.currentPosts||(g.lastResult&&g.lastResult.posts);
  if(cur&&posts){
   var r=g.stage==="dragonResult"||g.over?g.lastResult:null;
   var same=posts[0].r===posts[1].r;
   var status2=r?(r.passed?" · 🚫 不射":" · 🎯 射注 🪙 "+g.bets[cur.id]+
      (r.guess?(r.guess==="big"?"（猜大）":"（猜小）"):"")+" · "+esc(r.label)+
      " "+(r.amt>0?"+":"")+r.amt):
     " · 👈 看門柱決定射/不射";
   var mid=r&&r.third?cardHTML(r.third,false,"large"):
    '<span class="dragon-arrow">🐉</span>';
   h+=cardPlayerHTML(cur,status2,'<div class="dragon-row">'+
    cardHTML(posts[0],false,"large")+'<span class="dragon-mid">'+mid+"</span>"+
    cardHTML(posts[1],false,"large")+"</div>");
  }
  if(g.stage==="dragonResult"&&role==="host"&&!g.over)
   h+='<div class="row-btns"><button class="btn-gold" data-act="sendAction({kind:\'dragonNext\'})">下一位拿牌 ▶️</button></div>';
  if(myTurn()&&g.stage==="dragon"&&role!=="tv"){
   var myPosts=g.currentPosts;
   if(myPosts){var same2=myPosts[0].r===myPosts[1].r;
    var odds=dragonOdds(myPosts[0].r,myPosts[1].r,selectedDragonGuess);
    if(same2&&selectedDragonGuess!=="big"&&selectedDragonGuess!=="small")
     selectedDragonGuess=odds.guess;
    var cap=dragonMaxShoot(me(),myPosts);
    h+='<p class="hint">'+(same2?
     "門柱同點：先選猜大或猜小，再選射注；猜中從底池拿射注，猜錯賠射注進底池，開出同點賠 3 倍進底池。":
     "門柱之間有 "+odds.gap+" 個點數可射中；射中從底池拿射注，撞柱賠 2 倍進底池，開在門外賠射注進底池。")+
     "射注不可超過底池（上限 🪙 "+cap+"）。A 最小、K 最大，不循環。</p>";
    if(same2)h+='<div class="row-btns">'+
     '<button class="'+(selectedDragonGuess==="big"?"btn-gold":"")+'" data-act="selectedDragonGuess=\'big\';render()">⬆️ 猜大</button>'+
     '<button class="'+(selectedDragonGuess==="small"?"btn-gold":"")+'" data-act="selectedDragonGuess=\'small\';render()">⬇️ 猜小</button></div>';
    var amounts=[10,20,50,100].filter(function(x){return x<=cap;});
    if(cap>0&&amounts.indexOf(cap)<0)amounts.push(cap);
    h+='<div class="row-btns"><button data-act="sendAction({kind:\'dragonPass\'})">🚫 不射</button>'+
     amounts.map(function(x){
      return '<button class="btn-gold" data-act="SFX.card();sendAction({kind:\'dragonShoot\',amt:'+x+
       ",guess:selectedDragonGuess})\">🎯 射 "+x+"</button>";}).join("")+"</div>";
    if(cap<=0)h+='<p class="hint">你的籌碼不足以承擔賠付，只能不射。</p>';}}
  else if(!g.over&&cur)h+='<p class="hint">等待 '+esc(cur.name)+' 決定射或不射…</p>';
  return h;}
 if(g.stage==="bet"){
  h+='<div class="opp-row">'+state.players.filter(function(p){return p.id!==myId;}).map(function(p){
   return '<div class="opp-cell"><b>'+p.emoji+" "+esc(p.name)+"</b><span>"+
    (p.id===g.dealer?"👑 莊家不用下注":g.bets[p.id]?"已下注 🪙 "+g.bets[p.id]:"⏳ 尚未下注")+
    '</span><span class="chips">🪙 '+p.chips+"</span></div>";}).join("")+"</div>";
  var meB=me();
  if(meB)h+=cardPlayerHTML(meB,myId===g.dealer?" · 👑 你是莊家":
   g.bets[myId]?" · 已下注 🪙 "+g.bets[myId]:" · ⏳ 請下注","");
  if(role!=="tv"&&myId!==g.dealer&&!g.bets[myId]){
   var chips2=me()?me().chips:0;
   h+='<label class="lab">下注籌碼（你有 🪙 '+chips2+'）</label><div class="row-btns">'+
    [10,20,50,100].filter(function(x){return x<=chips2;}).map(function(x){
     return '<button class="btn-gold" data-act="sendAction({kind:\'bet\',amt:'+x+'})">注 '+x+"</button>";}).join("")+
    (chips2>0?'<button class="btn-red" data-act="sendAction({kind:\'bet\',amt:'+chips2+'})">全下 '+chips2+"</button>":"")+"</div>";
  }else if(myId===g.dealer)h+='<p class="hint">你是莊家，不用下注，等閒家下注完成自動發牌…</p>';
  else if(g.bets[myId])h+='<p class="hint">你已下注 🪙 '+g.bets[myId]+'，等待其他閒家…</p>';
  else h+='<p class="hint">等待閒家下注…</p>';
  return h;}
 if(g.type==="blackjack"){
  var bjOrder=state.players.filter(function(p){return p.id!==myId;})
   .concat(state.players.filter(function(p){return p.id===myId;}));
  bjOrder.forEach(function(p){var cards=g.over&&g.publicCards?g.publicCards[p.id]:
    (p.id===myId?myHand:null);
   var extra=(g.bets[p.id]?" · 注 🪙 "+g.bets[p.id]:"")+(cards?"（"+bjValue(cards)+" 點）":"");
   var sz=p.id===myId?"large":"small";
   h+=cardPlayerHTML(p,extra,'<div class="hand'+(cards?" overlap":" backs")+'">'+
    (cards?cards.map(function(c){return cardHTML(c,false,sz);}).join(""):
     cardBacksHTML(2,sz))+"</div>");});
  if(myTurn())h+='<div class="row-btns"><button class="btn-gold" data-act="SFX.card();sendAction({kind:\'hit\'})">補牌</button>'+
   '<button data-act="sendAction({kind:\'stand\'})">停牌</button></div>';
  return h;}
 if(g.type==="niu"){var niuOrder=state.players.filter(function(p){return p.id!==myId;})
   .concat(state.players.filter(function(p){return p.id===myId;}));
  niuOrder.forEach(function(p){
   var cards=g.publicCards&&g.publicCards[p.id]?g.publicCards[p.id]:(p.id===myId?myHand:null);
   var extra=(g.bets[p.id]?" · 注 🪙 "+g.bets[p.id]:"")+
    (g.results&&g.results[p.id]?" · "+esc(g.results[p.id].label):"");
   var sz=p.id===myId?"large":"small";
   h+=cardPlayerHTML(p,extra,'<div class="hand'+(cards?" overlap":" backs")+'">'+
    (cards?cards.map(function(c){return cardHTML(c,false,sz);}).join(""):
     cardBacksHTML(5,sz))+"</div>");});
  return h;}
 return h;}

/* ---------- 13 支 UI ---------- */
function thirteenSortedIdx(){return myHand.map(function(c,i){return i;}).sort(function(a,b){
 var d=pokerRankVal(myHand[a].r)-pokerRankVal(myHand[b].r);
 return d||myHand[a].s-myHand[b].s;});}
function thirteenHTML(g){
 if(g.stage==="done"&&g.rows){
  return state.players.map(function(p){
   var rows=g.rows[p.id],bonus=thirteenBonus(rows);
   var extra=(g.dragons[p.id]===2?" · 🐉同花一條龍":g.dragons[p.id]===1?" · 🐉一條龍":g.fouls[p.id]?" · 💧倒水":"")+
    " · "+(g.deltas[p.id]>=0?"+":"")+g.deltas[p.id]+
    (bonus.labels.length?" · "+bonus.labels.join("、"):"");
   return cardPlayerHTML(p,extra,rows.map(function(row,r){
    return '<div class="hand thirteen-row"><span class="row-tag">'+
     ["頭道","中道","尾道"][r]+" "+evalRow(row).label+'</span>'+
     row.map(function(c){return cardHTML(c,false,true);}).join("")+"</div>";}).join(""));
  }).join("");}
 var h="";
 var opps=state.players.filter(function(p){return !(p.id===myId&&role!=="tv");});
 h+='<div class="opp-row">'+opps.map(function(p){
  return '<div class="opp-cell"><b>'+p.emoji+" "+esc(p.name)+"</b>"+
   '<span>'+(g.submitted[p.id]?"✅ 已擺牌":"⏳ 擺牌中")+'</span><span class="chips">🪙 '+p.chips+"</span></div>";
 }).join("")+"</div>";
 if(role==="tv")return h+'<p class="msg fixed-msg">🎴 玩家擺牌中，手牌保密 🤫（已擺 '+
  Object.keys(g.submitted).length+'/4）</p>';
 var meP=me();
 if(g.submitted[myId])return h+cardPlayerHTML(meP," · ✅ 已擺牌",
  '<div class="hand backs">'+cardBacksHTML(13,"small")+"</div>")+
  '<p class="msg fixed-msg">等待其他人…</p>';
 if(!myHand)return h+cardPlayerHTML(meP," · ⏳ 等待發牌","")+'<p class="msg fixed-msg">等待發牌…</p>';
 var key=state.round+"-"+myHand.map(function(c){return c.s+"-"+c.r;}).join(",");
 if(thirteenAssignKey!==key||!thirteenAssign||thirteenAssign.length!==13){
  thirteenAssignKey=key;thirteenAssign=Array(13).fill(-1);}
 var counts=[0,0,0];thirteenAssign.forEach(function(a){if(a>=0)counts[a]++;});
 var rows=thirteenCurrentRows();
 /* 上方：已擺三道（標籤＋牌型即時判定＋牌面/空格） */
 var rowNames=["頭道","中道","尾道"],rowNeed=[3,5,5];
 h+='<div class="thirteen-rows">'+[0,1,2].map(function(r){
  var cards=[];thirteenAssign.forEach(function(a,i){if(a===r)cards.push(myHand[i]);});
  cards.sort(function(a,b){return pokerRankVal(b.r)-pokerRankVal(a.r)||b.s-a.s;});
  var label=cards.length===rowNeed[r]?evalRow(cards).label:"還差 "+(rowNeed[r]-cards.length)+" 張";
  var slots=cards.map(function(c){return cardHTML(c,false,true);}).join("")+
   Array(rowNeed[r]-cards.length).fill('<span class="pcard small slot-empty"></span>').join("");
  return '<div class="thirteen-row-panel"><span class="row-tag">'+rowNames[r]+
   '</span><span class="row-type">'+label+'</span><span class="hand thirteen-slots">'+slots+"</span></div>";
 }).join("")+"</div>";
 h+='<p class="msg fixed-msg">'+(rows?(thirteenFoul(rows)?"⚠️ 倒水！這樣提交會全賠":
   "牌型：頭 "+evalRow(rows[0]).label+" / 中 "+evalRow(rows[1]).label+" / 尾 "+evalRow(rows[2]).label):
   "點下方手牌依序分配：未分配 → 頭道 → 中道 → 尾道（尾 ≥ 中 ≥ 頭）")+"</p>";
 /* 下方：排序後手牌橫列 */
 h+='<div class="my-zone"><div class="player-head"><span class="player-main">'+meP.emoji+" "+
  esc(meP.name)+'（你）· 手牌已排序</span><span class="chips">🪙 '+meP.chips+"</span></div>"+
  '<div class="hand overlap my-hand thirteen-hand">'+thirteenSortedIdx().map(function(i){
   var c=myHand[i],tag=["頭","中","尾"][thirteenAssign[i]]||"";
   return '<span class="thirteen-card">'+cardHTML(c,thirteenAssign[i]>=0,false,'data-act="cycleThirteen('+i+')"')+
    (tag?'<span class="assign-tag">'+tag+"</span>":"")+"</span>";}).join("")+"</div></div>";
 h+='<div class="row-btns game-actions"><button data-act="autoThirteen()">🤖 自動擺牌</button>'+
  '<button data-act="clearThirteen()">清除</button>'+
  '<button class="btn-gold" '+(rows?"":"disabled")+' data-act="submitThirteen()">✅ 確認擺牌</button></div>';
 return h;}
function thirteenCurrentRows(){if(!myHand||!thirteenAssign)return null;
 var rows=[[],[],[]];
 thirteenAssign.forEach(function(a,i){if(a>=0)rows[a].push(myHand[i]);});
 if(rows[0].length!==3||rows[1].length!==5||rows[2].length!==5)return null;
 return rows;}
function cycleThirteen(i){thirteenAssign[i]=(thirteenAssign[i]+2)%4-1;SFX.click();render();}
function clearThirteen(){thirteenAssign=Array(13).fill(-1);render();}
function autoThirteen(){var rows=thirteenArrangeAI(myHand,"normal");
 thirteenAssign=myHand.map(function(c){
  for(var r=0;r<3;r++)if(rows[r].indexOf(c)>=0)return r;return -1;});
 SFX.card();render();}
function submitThirteen(){var rows=thirteenCurrentRows();if(!rows)return;
 if(thirteenFoul(rows)&&!confirm("這是倒水，提交後會全賠，確定？"))return;
 SFX.card();sendAction({kind:"arrange",rows:rows});}
/* ---------- 暗棋 UI ---------- */
function darkHTML(g){
 if(g.stage==="reveal"&&g.pickReveal){
  var left=g.revealEndsAt?Math.max(0,Math.ceil((g.revealEndsAt-Date.now())/1000)):3;
  var rh='<div class="dark-reveal"><p class="hint">選牌結果（停留 3 秒後開始）</p><div class="dark-reveal-cards">';
  state.players.forEach(function(p,i){var c=g.pickReveal[i],color=g.colors[p.id];
   rh+='<div class="dark-reveal-player"><span class="xq-piece large '+c.c+'">'+DARK_NAME[c.c][c.t]+'</span>'+
    '<b>'+esc(p.name)+(p.id===myId?"（你）":"")+'</b>'+
    '<span>選到 '+(c.c==="r"?"紅":"黑")+DARK_NAME[c.c][c.t]+'</span>'+
    '<span class="badge">持'+(color==="r"?"紅":"黑")+'</span>'+
    (g.firstTurn===p.id?'<span class="badge">👈 先手</span>':"")+"</div>";});
  rh+='</div><p class="dark-reveal-count" id="darkRevealCount">⏳ '+left+' 秒後開始</p></div>';
  return rh;}
 if(g.stage==="pick"){
  var myPick=g.picks[myId];
  var h='<p class="hint">兩人各選一張牌：較大者先手；同色時較大者持有該色，不同色各持選到的顏色。同樣大小重新選牌。</p>';
  h+='<div class="hand">'+g.pickCards.map(function(c,i){
   var taken=state.players.some(function(p){return g.picks[p.id]===i&&p.id!==myId;});
   return '<button class="pcard back large'+(myPick===i?" sel":"")+'" '+
    (role!=="tv"&&myPick==null&&!taken?'data-act="SFX.card();sendAction({kind:\'pick\',i:'+i+'})"':"disabled")+
    ' aria-label="暗棋選牌 '+(i+1)+'"><span class="pc-back-mark">🌑</span></button>';
  }).join("")+"</div>";
  h+='<p class="msg">'+(myPick!=null?"你已選牌，等待對方…":"請選一張牌")+"</p>";
  return h;}
 var myColor=g.colors[myId];
 var legal=myTurn()?darkMoves(g.board,myColor):[];
 var hints=selectedDark?legal.filter(function(m){
  return m.kind==="move"&&m.fx===selectedDark[0]&&m.fy===selectedDark[1];}):[];
 var h2="";
 if(g.pickReveal)h2+='<p class="hint">選牌：'+state.players.map(function(p,i){
  var c=g.pickReveal[i];return esc(p.name)+' <span class="xq-piece '+c.c+'">'+DARK_NAME[c.c][c.t]+"</span>";}).join(" vs ")+"</p>";
 h2+='<div class="board-dark">';
 for(var y=0;y<4;y++)for(var x=0;x<8;x++){var p=g.board[y][x];
  var isHint=hints.some(function(m){return m.tx===x&&m.ty===y;});
  if(!p)h2+='<button class="dark-cell empty'+(isHint?" hint-move":"")+'" data-act="darkClick('+x+","+y+')"></button>';
  else if(!p.faceUp)h2+='<button class="dark-cell back'+(isHint?" hint-move":"")+'" data-act="darkClick('+x+","+y+')">🌑</button>';
  else h2+='<button class="dark-cell '+p.c+
   (selectedDark&&selectedDark[0]===x&&selectedDark[1]===y?" sel":"")+
   (isHint?" hint-move":"")+'" data-act="darkClick('+x+","+y+')">'+DARK_NAME[p.c][p.t]+"</button>";}
 return h2+"</div>"+'<p class="hint">大小：將&gt;士&gt;象&gt;車&gt;馬&gt;炮&gt;兵；兵吃將、將不能吃兵；炮隔一子跳吃。翻棋算一步。</p>';}
function darkClick(x,y){var g=state.game;if(!myTurn()||g.stage!=="play")return;
 var p=g.board[y][x],myColor=g.colors[myId];
 if(selectedDark){var legal=darkMoves(g.board,myColor);
  var m=legal.filter(function(m){return m.kind==="move"&&m.fx===selectedDark[0]&&
   m.fy===selectedDark[1]&&m.tx===x&&m.ty===y;})[0];
  if(m){selectedDark=null;SFX.card();
   sendAction({kind:"move",moveKind:"move",fx:m.fx,fy:m.fy,tx:m.tx,ty:m.ty});return;}}
 if(p&&!p.faceUp){selectedDark=null;SFX.card();
  sendAction({kind:"move",moveKind:"flip",fx:x,fy:y,tx:x,ty:y});return;}
 if(p&&p.faceUp&&p.c===myColor){selectedDark=[x,y];SFX.click();render();}}
/* ---------- 跳棋 UI ---------- */
function checkersHTML(g){var seat=g.seats.indexOf(myId);
 var dests=[];
 if(myTurn()&&selectedCheckers)
  dests=checkersMoves(g.board,seat,selectedCheckers);
 var cells=checkersCells();
 var pts=cells.map(function(c){
  return{x:Math.sqrt(3)*(c[0]+c[1]/2),y:1.5*c[1],q:c[0],r:c[1]};});
 var minX=Math.min.apply(null,pts.map(function(p){return p.x;})),
     maxX=Math.max.apply(null,pts.map(function(p){return p.x;})),
     minY=Math.min.apply(null,pts.map(function(p){return p.y;})),
     maxY=Math.max.apply(null,pts.map(function(p){return p.y;}));
 var W=640,H=640,scale=Math.min((W-40)/(maxX-minX||1),(H-40)/(maxY-minY||1));
 function px(p){return[20+(p.x-minX)*scale,20+(p.y-minY)*scale];}
 var h='<div class="board-checkers"><svg viewBox="0 0 '+W+" "+H+'" role="img" aria-label="跳棋棋盤">';
 pts.forEach(function(p){var xy=px(p),k=checkersKey(p.q,p.r),occ=g.board[k];
  var isDest=dests.some(function(d){return d[0]===p.q&&d[1]===p.r;});
  var isSel=selectedCheckers&&selectedCheckers[0]===p.q&&selectedCheckers[1]===p.r;
  h+='<circle cx="'+xy[0].toFixed(1)+'" cy="'+xy[1].toFixed(1)+'" r="'+(scale*0.42).toFixed(1)+
   '" class="ck-cell'+(isDest?" dest":"")+'" data-act="checkersClick('+p.q+","+p.r+')"/>';
  if(occ!=null)h+='<circle cx="'+xy[0].toFixed(1)+'" cy="'+xy[1].toFixed(1)+
   '" r="'+(scale*0.36).toFixed(1)+'" class="ck-piece seat-fill-'+occ+(isSel?" sel":"")+
   '" data-act="checkersClick('+p.q+","+p.r+')"/>';});
 h+="</svg></div>";
 h+='<p class="hint fixed-hint">點自己的棋子再點目的地；可連跳。全部到達對角依名次結算。</p>';
 return h;}
function checkersClick(q,r){var g=state.game;if(!myTurn())return;
 var seat=g.seats.indexOf(myId),k=checkersKey(q,r);
 if(selectedCheckers){var dests=checkersMoves(g.board,seat,selectedCheckers);
  if(dests.some(function(d){return d[0]===q&&d[1]===r;})){
   var from=selectedCheckers;selectedCheckers=null;SFX.card();
   sendAction({kind:"move",from:from,to:[q,r]});return;}}
 if(g.board[k]===seat){selectedCheckers=[q,r];SFX.click();render();}}
/* ---------- 圍棋 UI ---------- */
function goHTML(g){var size=g.size;
 var h='<div class="board-go-wrap"><div class="board-weiqi size-'+size+'" style="grid-template-columns:repeat('+size+',1fr)">';
 for(var y=0;y<size;y++)for(var x=0;x<size;x++){var c=g.board[y][x];
  h+='<button class="'+c+(g.last&&g.last[0]===x&&g.last[1]===y?" last":"")+'" '+
   (myTurn()&&!c?'data-act="SFX.card();sendAction({kind:\'move\',x:'+x+',y:'+y+'})"':"disabled")+
   ' aria-label="'+(x+1)+","+(y+1)+'"></button>';}
 h+="</div></div>";
 h+='<p class="hint fixed-hint">中國規則數子，黑貼 3 又 3/4 子；雙方連續停一手終局數子。</p>';
 h+='<div class="row-btns game-actions"><button '+(myTurn()?"":"disabled")+
  ' data-act="sendAction({kind:\'pass\'})">停一手（Pass）</button></div>';
 h+='<p class="msg fixed-msg">'+(g.score?"黑 "+g.score.black+" 子 · 白 "+g.score.white+" 子":"&nbsp;")+"</p>";
 return h;}
/* ---------- 麻將（台麻/港麻/美麻） ---------- */
function isMahjong(t){return t==="mjtw"||t==="mjhk"||t==="mjus";}
function mjKind(){return state.game.type==="mjhk"?"hk":state.game.type==="mjus"?"us":"tw";}
var MJ_WINDS=["東","南","西","北"];
function mjLabel(t){
 if(t<9)return (t+1)+"萬";if(t<18)return (t-8)+"筒";if(t<27)return (t-17)+"條";
 if(t<31)return MJ_WINDS[t-27];if(t<34)return ["中","發","白"][t-31];
 return ["春","夏","秋","冬","梅","蘭","菊","竹"][t-34];}
function mjSuitClass(t){return t<9?"wan":t<18?"tong":t<27?"tiao":t<31?"wind":t<34?"dragon":"flower";}
var MJ_PAT={1:[[50,50]],2:[[30,28],[70,72]],3:[[26,24],[50,50],[74,76]],
 4:[[30,28],[70,28],[30,72],[70,72]],5:[[28,26],[72,26],[50,50],[28,74],[72,74]],
 6:[[30,22],[70,22],[30,50],[70,50],[30,78],[70,78]],
 7:[[24,20],[50,20],[76,20],[30,52],[70,52],[30,80],[70,80]],
 8:[[30,16],[70,16],[30,39],[70,39],[30,61],[70,61],[30,84],[70,84]],
 9:[[24,22],[50,22],[76,22],[24,50],[50,50],[76,50],[24,78],[50,78],[76,78]]};
function mjPatHTML(cls,n){
 /* inline SVG：iOS Safari 對百分比定位的 <i> 會壓扁成細線，SVG viewBox 保證尺寸 */
 var dots=cls==="mj-dots",r=n===1?26:(n>=7?11.5:13),shapes="";
 MJ_PAT[n].forEach(function(p){
  if(dots)shapes+='<circle cx="'+p[0]+'" cy="'+(p[1]*0.8)+'" r="'+r+'" fill="'+(n===1?"#c21837":"#2456a6")+'" stroke="#7fb2e5" stroke-width="3"/>';
  else{var w=n===1?30:17,h=n===1?62:(n>=7?20:24);
   shapes+='<rect x="'+(p[0]-w/2)+'" y="'+(p[1]*0.8-h/2)+'" width="'+w+'" height="'+h+'" rx="6" fill="#1f7a4d" stroke="#145c38" stroke-width="2"/>'
    +'<line x1="'+(p[0]-w/2+2)+'" y1="'+(p[1]*0.8)+'" x2="'+(p[0]+w/2-2)+'" y2="'+(p[1]*0.8)+'" stroke="#a7e8c5" stroke-width="2.5"/>';}});
 return '<svg class="mj-svg '+cls+' d'+n+'" viewBox="0 0 100 80" aria-hidden="true" focusable="false">'+shapes+"</svg>";}
function mjTileHTML(t,cls,onclick){var lab=mjLabel(t),inner="";
 if(t<9)inner='<span class="mj-num">'+(t+1)+'</span><small>萬</small>';
 else if(t<18){var n=t-8;
  inner=mjPatHTML("mj-dots",n)+'<small>'+n+'筒</small>';}
 else if(t<27){var n2=t-17;
  inner=mjPatHTML("mj-bamboo",n2)+'<small>'+n2+'條</small>';}
 else if(t<31)inner='<span class="mj-big">'+MJ_WINDS[t-27]+"</span>";
 else if(t<34)inner='<span class="mj-big">'+["中","發","白"][t-31]+"</span>";
 else inner='<span class="mj-flower">🌸</span><small>'+lab+"</small>";
 return '<button class="mtile '+mjSuitClass(t)+" "+(cls||"")+'" '+(onclick||"disabled")+
  ' aria-label="'+lab+'">'+inner+"</button>";}
function mjBacksHTML(n){var h="";for(var i=0;i<n;i++)
 h+='<span class="mtile back small" role="img" aria-label="牌背">🀄</span>';return h;}
function mjSync(){var g=state.game;if(!hostMJ)return;
 g.wallCount=hostMJ.wall.length;
 g.handCounts={};g.melds={};g.flowers={};g.discards={};
 g.seats.forEach(function(pid){
  g.handCounts[pid]=hostMJ.hands[pid].length;
  g.melds[pid]=JSON.parse(JSON.stringify(hostMJ.melds[pid]));
  g.flowers[pid]=hostMJ.flowers[pid].slice();
  g.discards[pid]=hostMJ.discards[pid].slice();});
 mjSyncPrivate();}
function mjPrivateOptions(pid){var g=state.game,opt={claim:null,self:null};
 if(g.stage==="claim"&&hostMJ.claimOptions[pid]&&!hostMJ.claims[pid])
  opt.claim=hostMJ.claimOptions[pid];
 if(g.stage==="play"&&g.turn===pid){
  var score=mjScoreFor(pid,null,true);
  opt.self={win:!!score&&mjWinAllowed(score),
   kongs:mjSelfKongOptions(hostMJ.hands[pid],hostMJ.melds[pid])};}
 return opt;}
function mjSyncPrivate(){if(!hostMJ)return;
 state.game.seats.forEach(function(pid){
  hostHands[pid]={tiles:mjSortTiles(hostMJ.hands[pid]),options:mjPrivateOptions(pid)};});}
function mjBroadcast(){mjSync();sendAllPrivate();broadcast();}
function mjSeatWind(pid){return state.game.seatWind[pid];}
function mjMeldCount(pid){return hostMJ.melds[pid].length;}
function mjScoreFor(pid,winTile,selfDraw,extraCtx){var g=state.game,kind=mjKind();
 var tiles=hostMJ.hands[pid].slice();
 if(winTile!=null)tiles.push(winTile);
 var counts=mjCounts(tiles);
 var ctx={kongBloom:!!hostMJ.kongBloom,robKong:!!(extraCtx&&extraCtx.robKong),
  lastTileWin:selfDraw&&hostMJ.wall.length===0,
  lastDiscardWin:!selfDraw&&hostMJ.wall.length===0,
  firstTurn:hostMJ.discardTotal===0};
 if(kind!=="hk"&&g.dealer===pid&&selfDraw&&hostMJ.discardTotal===0)ctx.tianTing=true;
 if(kind!=="hk"&&!selfDraw&&hostMJ.discardTotal<=1&&g.dealer!==pid)ctx.diTing=true;
 if(kind==="hk"){ctx.heavenly=g.dealer===pid&&selfDraw&&hostMJ.discardTotal===0;
  ctx.earthly=!selfDraw&&hostMJ.discardTotal===1&&g.dealer!==pid;
  ctx.human=!selfDraw&&hostMJ.discardTotal>1&&hostMJ.discardTotal<=4;}
 var opts={counts:counts,melds:hostMJ.melds[pid],winTile:winTile!=null?winTile:hostMJ.drawn[pid],
  selfDraw:selfDraw,isDealer:g.dealer===pid,dealerStreak:g.dealerStreak,
  seatWind:mjSeatWind(pid),roundWind:g.roundWind,flowers:hostMJ.flowers[pid],
  flowersEnabled:kind==="hk"||!!settings.mjFlowers,baseTai:settings.mjBase,context:ctx};
 return kind==="hk"?mjScoreHongKong(opts):mjScoreTaiwan(opts);}
function mjWinAllowed(score){if(!score)return false;
 if(mjKind()==="hk")return score.fan>=3;return true;}
function initMahjong(){var g=state.game,kind=mjKind();
 var dealerIdx=(state.mjDealerIdx||0)%state.players.length;
 var seats=state.players.map(function(p){return p.id;});
 g.seats=seats;g.dealer=seats[dealerIdx];
 g.dealerStreak=state.mjStreak||0;g.roundWind=state.mjRoundWind||0;
 g.seatWind={};seats.forEach(function(pid,i){g.seatWind[pid]=(i-dealerIdx+4)%4;});
 g.stage="play";g.turn=g.dealer;g.lastDiscard=null;g.result=null;
 g.passCount=0;g.passSubmitted={};g.claimFrom=null;
 var flowersOn=kind==="hk"||!!settings.mjFlowers;
 hostMJ={wall:mjCreateWall(kind,flowersOn),hands:{},melds:{},flowers:{},discards:{},
  passSel:{},claims:{},claimOptions:{},drawn:{},passWin:{},discardTotal:0,
  kongBloom:false,robKongTile:null,robKongFrom:null};
 var dealN=kind==="hk"?13:16;
 seats.forEach(function(pid){hostMJ.hands[pid]=hostMJ.wall.splice(0,dealN);
  hostMJ.melds[pid]=[];hostMJ.flowers[pid]=[];hostMJ.discards[pid]=[];
  hostMJ.drawn[pid]=null;hostMJ.passWin[pid]=[];});
 /* 開局補花 */
 for(var i=0;i<seats.length;i++){var pid=seats[i];
  while(true){var fi=hostMJ.hands[pid].findIndex(function(t){return mjIsFlower(t);});
   if(fi<0)break;var f=hostMJ.hands[pid].splice(fi,1)[0];
   hostMJ.flowers[pid].push(f);
   if(hostMJ.flowers[pid].length>=8){mjSettleFlower(pid,"eight",null);return;}
   if(hostMJ.wall.length)hostMJ.hands[pid].push(hostMJ.wall.pop());}
  hostMJ.hands[pid]=mjSortTiles(hostMJ.hands[pid]);}
 var windName=MJ_WINDS[g.roundWind]+"圈";
 if(kind==="us"){g.stage="pass";g.turn=null;
  state.message="美麻開始（"+windName+"，莊家 "+playerById(g.dealer).name+
   "）：開局傳牌，選 3 張傳給下家（必傳一次）🇺🇸";}
 else{state.message=gameDef(g.type).name+"開始（"+windName+"，莊家 "+
   playerById(g.dealer).name+(g.dealerStreak?" 連莊"+g.dealerStreak:"")+"）🀄";
  mjDrawFor(g.dealer,false);}
 mjSync();}
function mjDrawFor(pid,isKong){var g=state.game;
 hostMJ.kongBloom=!!isKong;
 while(true){
  if(!hostMJ.wall.length){mjSettleDraw();return false;}
  var t=hostMJ.wall.pop();
  if(mjIsFlower(t)){hostMJ.flowers[pid].push(t);
   if(hostMJ.flowers[pid].length>=8){mjSettleFlower(pid,"eight",null);return false;}
   /* 七搶一：別人已有 7 張花，摸到第 8 張被搶 */
   var robber=g.seats.filter(function(id){return id!==pid&&hostMJ.flowers[id].length===7;})[0];
   var totalFlowers=g.seats.reduce(function(a,id){return a+hostMJ.flowers[id].length;},0);
   if(robber&&totalFlowers===8){mjSettleFlower(robber,"seven",pid);return false;}
   state.message=playerById(pid).name+" 補花 "+mjLabel(t);
   continue;}
  hostMJ.hands[pid]=mjSortTiles(hostMJ.hands[pid].concat([t]));
  hostMJ.drawn[pid]=t;g.turn=pid;g.stage="play";
  return true;}}
function mjBeginTurn(pid,needDraw,isKong){var g=state.game;
 g.turn=pid;
 if(needDraw){if(!mjDrawFor(pid,isKong))return;}
 else{g.stage="play";hostMJ.kongBloom=false;}
 state.message="輪到 "+playerById(pid).name+"（"+MJ_WINDS[mjSeatWind(pid)]+"家）出牌";
 armTimer();mjBroadcast();scheduleAI();}
function mjNextSeat(pid){var seats=state.game.seats;
 return seats[(seats.indexOf(pid)+1)%seats.length];}
function handleMahjong(pid,a){var g=state.game;
 if(a.kind==="mjPass")return mjHandlePass(pid,a);
 if(a.kind==="mjPassDecision")return mjHandlePassDecision(pid,a);
 if(a.kind==="mjDiscard")return mjHandleDiscard(pid,a);
 if(a.kind==="mjClaim")return mjHandleClaim(pid,a);
 if(a.kind==="mjSelf")return mjHandleSelf(pid,a);}
function mjHandlePass(pid,a){var g=state.game;
 if(g.stage!=="pass"||g.passSubmitted[pid])return;
 var tiles=a.tiles||[];if(tiles.length!==3)return;
 var tmp=hostMJ.hands[pid].slice(),ok=true;
 tiles.forEach(function(t){var i=tmp.indexOf(t);if(i<0)ok=false;else tmp.splice(i,1);});
 if(!ok)return;
 hostMJ.passSel[pid]=tiles.slice();g.passSubmitted[pid]=true;
 state.message=playerById(pid).name+" 已選好傳牌（"+
  Object.keys(g.passSubmitted).length+"/4）";
 if(g.seats.every(function(id){return g.passSubmitted[id];})){
  /* 同時交換：傳給下家，接收上家 */
  var received={};
  g.seats.forEach(function(id,i){
   var from=g.seats[(i+3)%4];received[id]=hostMJ.passSel[from];});
  g.seats.forEach(function(id){
   hostMJ.passSel[id].forEach(function(t){
    hostMJ.hands[id].splice(hostMJ.hands[id].indexOf(t),1);});
   hostMJ.hands[id]=mjSortTiles(hostMJ.hands[id].concat(received[id]));});
  hostMJ.passSel={};g.passSubmitted={};g.passCount++;
  if(g.passCount===1){g.stage="passDecision";g.turn=g.dealer;
   state.message="第一次傳牌完成。莊家 "+playerById(g.dealer).name+
    " 決定要不要再傳一次（最多 2 次）";}
  else{g.stage="play";state.message="第二次傳牌完成，莊家開門";
   mjDrawFor(g.dealer,false);}
  armTimer();mjBroadcast();scheduleAI();return;}
 mjBroadcast();scheduleAI();}
function mjHandlePassDecision(pid,a){var g=state.game;
 if(g.stage!=="passDecision"||pid!==g.dealer)return;
 if(a.again){g.stage="pass";g.turn=null;g.passSubmitted={};
  state.message="莊家決定再傳一次：選 3 張傳給下家";}
 else{g.stage="play";state.message="莊家決定不傳第二次，開門打牌";
  mjDrawFor(g.dealer,false);}
 armTimer();mjBroadcast();scheduleAI();}
function mjHandleDiscard(pid,a){var g=state.game;
 if(g.stage!=="play"||g.turn!==pid)return;
 var i=hostMJ.hands[pid].indexOf(a.tile);if(i<0)return;
 hostMJ.hands[pid].splice(i,1);
 hostMJ.discards[pid].push(a.tile);hostMJ.discardTotal++;
 hostMJ.drawn[pid]=null;hostMJ.passWin[pid]=[];
 g.lastDiscard={tile:a.tile,from:pid};
 state.message=playerById(pid).name+" 打出 "+mjLabel(a.tile);
 mjOpenClaimWindow(pid,a.tile,false);}
function mjOpenClaimWindow(fromPid,tile,isRobKong){var g=state.game;
 hostMJ.claims={};hostMJ.claimOptions={};
 hostMJ.robKongTile=isRobKong?tile:null;hostMJ.robKongFrom=isRobKong?fromPid:null;
 var any=false;
 g.seats.forEach(function(pid){if(pid===fromPid)return;
  var isNext=mjNextSeat(fromPid)===pid;
  var opt=mjClaimOptions(hostMJ.hands[pid],hostMJ.melds[pid],tile,isNext,mjKind());
  if(opt.win){var sc=mjScoreFor(pid,tile,false,{robKong:isRobKong});
   if(!mjWinAllowed(sc)||hostMJ.passWin[pid].indexOf(tile)>=0)opt.win=false;}
  if(isRobKong){opt.pong=false;opt.kong=false;opt.chi=[];}
  hostMJ.claimOptions[pid]=opt;
  if(opt.win||opt.pong||opt.kong||(opt.chi&&opt.chi.length))any=true;
  else hostMJ.claims[pid]={action:"pass"};});
 if(!any){hostMJ.claimOptions={};
  if(isRobKong){mjBeginTurn(fromPid,true,true);return;}
  mjBeginTurn(mjNextSeat(fromPid),true,false);return;}
 g.stage="claim";g.claimFrom=fromPid;g.turn=fromPid;
 state.message+="，等待吃碰槓胡…";
 armTimer();mjBroadcast();scheduleAI();}
function mjHandleClaim(pid,a){var g=state.game;
 if(g.stage!=="claim"||hostMJ.claims[pid])return;
 var opt=hostMJ.claimOptions[pid];if(!opt)return;
 var act=a.action;
 if(act==="win"&&!opt.win)act="pass";
 if(act==="pong"&&!opt.pong)act="pass";
 if(act==="kong"&&!opt.kong)act="pass";
 if(act==="chi"&&(!opt.chi||!opt.chi.length))act="pass";
 hostMJ.claims[pid]={action:act,chi:a.chi||(opt.chi&&opt.chi[0])};
 var pending=g.seats.filter(function(id){return id!==g.claimFrom&&!hostMJ.claims[id];});
 if(pending.length){mjBroadcast();scheduleAI();return;}
 mjResolveClaims();}
function mjResolveClaims(){var g=state.game,from=g.claimFrom;
 var tile=g.lastDiscard.tile,isRob=hostMJ.robKongTile!=null;
 var order=[];var cur=from;
 for(var i=0;i<3;i++){cur=mjNextSeat(cur);order.push(cur);}
 function firstWith(act){return order.filter(function(pid){
  return hostMJ.claims[pid]&&hostMJ.claims[pid].action===act;})[0];}
 var winner=firstWith("win");
 if(winner){var sc=mjScoreFor(winner,tile,false,{robKong:isRob});
  mjSettleWin(winner,tile,false,from,sc);return;}
 /* 過水：有胡不胡，本巡不得再胡同一張 */
 order.forEach(function(pid){
  if(hostMJ.claimOptions[pid]&&hostMJ.claimOptions[pid].win&&
     hostMJ.claims[pid].action!=="win")hostMJ.passWin[pid].push(tile);});
 if(isRob){hostMJ.claimOptions={};hostMJ.claims={};
  mjBeginTurn(from,true,true);return;}
 var konger=firstWith("kong"),ponger=firstWith("pong"),chier=firstWith("chi");
 var claimer=konger||ponger||chier;
 if(!claimer){hostMJ.claimOptions={};hostMJ.claims={};
  mjBeginTurn(mjNextSeat(from),true,false);return;}
 /* 從牌河拿回被吃碰槓的牌 */
 var river=hostMJ.discards[from];
 if(river.length&&river[river.length-1]===tile)river.pop();
 var hand=hostMJ.hands[claimer];
 function take(t,n){for(var k=0;k<n;k++)hand.splice(hand.indexOf(t),1);}
 if(konger){take(tile,3);
  hostMJ.melds[claimer].push({type:"kong",tile:tile,open:true});
  state.message=playerById(claimer).name+" 槓 "+mjLabel(tile)+"，補牌";
  hostMJ.claimOptions={};hostMJ.claims={};
  mjBeginTurn(claimer,true,true);return;}
 if(ponger){take(tile,2);
  hostMJ.melds[claimer].push({type:"pong",tile:tile,open:true});
  state.message=playerById(claimer).name+" 碰 "+mjLabel(tile);}
 else{var chi=hostMJ.claims[chier].chi||hostMJ.claimOptions[chier].chi[0];
  chi.forEach(function(t){take(t,1);});
  var seq=chi.concat([tile]).sort(function(x,y){return x-y;});
  hostMJ.melds[chier].push({type:"chi",tile:seq[0],tiles:seq,open:true});
  state.message=playerById(chier).name+" 吃 "+seq.map(mjLabel).join("");}
 hostMJ.claimOptions={};hostMJ.claims={};
 mjBeginTurn(claimer,false,false);}
function mjHandleSelf(pid,a){var g=state.game;
 if(g.stage!=="play"||g.turn!==pid)return;
 if(a.action==="win"){var sc=mjScoreFor(pid,null,true);
  if(sc&&mjWinAllowed(sc))mjSettleWin(pid,hostMJ.drawn[pid],true,null,sc);
  return;}
 if(a.action==="kong"){var opts=mjSelfKongOptions(hostMJ.hands[pid],hostMJ.melds[pid]);
  var opt=opts.filter(function(o){return o.tile===a.tile&&o.type===a.kongType;})[0];
  if(!opt)return;
  if(opt.type==="ckong"){for(var i=0;i<4;i++)
    hostMJ.hands[pid].splice(hostMJ.hands[pid].indexOf(a.tile),1);
   hostMJ.melds[pid].push({type:"ckong",tile:a.tile,open:false});
   state.message=playerById(pid).name+" 暗槓，補牌";
   mjBeginTurn(pid,true,true);}
  else{hostMJ.hands[pid].splice(hostMJ.hands[pid].indexOf(a.tile),1);
   var meld=hostMJ.melds[pid].filter(function(m){
    return m.type==="pong"&&m.tile===a.tile;})[0];
   if(meld)meld.type="kong";
   state.message=playerById(pid).name+" 加槓 "+mjLabel(a.tile);
   g.lastDiscard={tile:a.tile,from:pid};
   mjOpenClaimWindow(pid,a.tile,true);}
  return;}}
function mjPaymentsAndFinish(winner,unit,selfDraw,payer,result){var g=state.game;
 var deltas={};g.seats.forEach(function(pid){deltas[pid]=0;});
 if(selfDraw||!payer){g.seats.forEach(function(pid){if(pid!==winner){
   transfer(pid,winner,unit);deltas[pid]-=unit;deltas[winner]+=unit;}});}
 else{transfer(payer,winner,unit);deltas[payer]-=unit;deltas[winner]+=unit;}
 result.deltas=deltas;result.unit=unit;g.result=result;
 g.over=true;g.stage="done";g.turn=null;
 /* 連莊/換莊 */
 var dealerIdx=g.seats.indexOf(g.dealer);
 if(winner===g.dealer){state.mjStreak=(state.mjStreak||0)+1;}
 else{state.mjStreak=0;dealerIdx=(dealerIdx+1)%4;state.mjDealerIdx=dealerIdx;
  if(dealerIdx===0)state.mjRoundWind=((state.mjRoundWind||0)+1)%4;}
 refillChips();mjBroadcast();}
function mjSettleWin(winner,winTile,selfDraw,discarder,score){var g=state.game;
 var kind=mjKind();
 var tai=kind==="hk"?score.fan:score.totalTai;
 var unit=tai*10;
 state.message=(selfDraw?"🎉 自摸！":"🎉 胡牌！")+playerById(winner).name+
  " "+tai+(kind==="hk"?" 番":" 台")+"，每台/番 10 籌碼";
 mjPaymentsAndFinish(winner,unit,selfDraw,discarder,{
  winner:winner,winTile:winTile,selfDraw:selfDraw,discarder:discarder,
  tai:tai,items:score.items||[],hand:hostMJ.hands[winner].slice(),
  melds:JSON.parse(JSON.stringify(hostMJ.melds[winner])),
  flowers:hostMJ.flowers[winner].slice()});}
function mjSettleFlower(winner,special,payer){var g=state.game;
 var label=special==="eight"?"八仙過海":"七搶一";
 state.message="🌸 "+label+"！"+playerById(winner).name+" 胡牌 8 台";
 mjPaymentsAndFinish(winner,80,special==="eight",payer,{
  winner:winner,winTile:null,selfDraw:special==="eight",discarder:payer,
  tai:8,items:[{label:label,tai:8}],hand:hostMJ.hands[winner].slice(),
  melds:JSON.parse(JSON.stringify(hostMJ.melds[winner])),
  flowers:hostMJ.flowers[winner].slice()});}
function mjSettleDraw(){var g=state.game;
 var dealerTenpai=mjShanten(mjCounts(hostMJ.hands[g.dealer]),
  hostMJ.melds[g.dealer].length,mjKind())===0;
 g.result={draw:true};g.over=true;g.stage="done";g.turn=null;
 state.message="🌊 流局（牌牆摸完）"+(dealerTenpai?"，莊家聽牌連莊":"，換莊");
 var dealerIdx=g.seats.indexOf(g.dealer);
 if(dealerTenpai)state.mjStreak=(state.mjStreak||0)+1;
 else{state.mjStreak=0;dealerIdx=(dealerIdx+1)%4;state.mjDealerIdx=dealerIdx;
  if(dealerIdx===0)state.mjRoundWind=((state.mjRoundWind||0)+1)%4;}
 refillChips();mjBroadcast();}
function mjVisibleCounts(){var counts=Array(34).fill(0);
 state.game.seats.forEach(function(pid){
  hostMJ.discards[pid].forEach(function(t){if(t<34)counts[t]++;});
  hostMJ.melds[pid].forEach(function(m){
   var tiles=m.tiles||[m.tile,m.tile,m.tile].concat(m.type==="kong"||m.type==="ckong"?[m.tile]:[]);
   tiles.forEach(function(t){if(t<34)counts[t]++;});});});
 return counts;}
function aiMahjongStep(){var g=state.game;
 if(g.stage==="pass"){var acted=false;
  g.seats.forEach(function(pid){var p=playerById(pid);
   if(isAITurn(p)&&!g.passSubmitted[pid]){
    handleMahjong(pid,{kind:"mjPass",
     tiles:mjAIPassTiles(hostMJ.hands[pid],p.auto?"normal":p.aiLevel)});
    acted=true;}});
  return;}
 if(g.stage==="passDecision"){var dp=playerById(g.dealer);
  if(isAITurn(dp)){var sh=mjShanten(mjCounts(hostMJ.hands[g.dealer]),0,mjKind());
   handleMahjong(g.dealer,{kind:"mjPassDecision",again:sh>2});}
  return;}
 if(g.stage==="claim"){var acted2=false;
  g.seats.forEach(function(pid){var p=playerById(pid);
   if(isAITurn(p)&&hostMJ.claimOptions[pid]&&!hostMJ.claims[pid]){
    var opt=hostMJ.claimOptions[pid];
    var dec=mjAIClaim(hostMJ.hands[pid],hostMJ.melds[pid],g.lastDiscard.tile,
     mjNextSeat(g.claimFrom)===pid,p.auto?"normal":p.aiLevel,mjKind());
    var act=dec.action;
    if(act==="win"&&!opt.win)act="pass";
    if(act==="pong"&&!opt.pong)act="pass";
    if(act==="kong"&&!opt.kong)act="pass";
    if(act==="chi"&&(!opt.chi||!opt.chi.length))act="pass";
    handleMahjong(pid,{kind:"mjClaim",action:act,chi:dec.chi});
    acted2=true;}});
  return;}
 if(g.stage==="play"){var p2=playerById(g.turn);
  if(!isAITurn(p2))return;
  var level=p2.auto?"normal":p2.aiLevel;
  var sc=mjScoreFor(g.turn,null,true);
  if(sc&&mjWinAllowed(sc)&&(level!=="easy"||Math.random()<0.85)){
   handleMahjong(g.turn,{kind:"mjSelf",action:"win"});return;}
  var kongs=mjSelfKongOptions(hostMJ.hands[g.turn],hostMJ.melds[g.turn]);
  if(kongs.length&&(level!=="easy"||Math.random()<0.5)){
   handleMahjong(g.turn,{kind:"mjSelf",action:"kong",
    tile:kongs[0].tile,kongType:kongs[0].type});return;}
  var tile=mjAIDiscard(hostMJ.hands[g.turn],hostMJ.melds[g.turn],level,mjVisibleCounts());
  handleMahjong(g.turn,{kind:"mjDiscard",tile:tile});}}
function mjTimeout(){var g=state.game;if(!g||g.over)return;
 if(g.stage==="pass"){g.seats.forEach(function(pid){
   if(!g.passSubmitted[pid]){toast(playerById(pid).name+" 逾時，AI 代選傳牌");
    handleMahjong(pid,{kind:"mjPass",tiles:mjAIPassTiles(hostMJ.hands[pid],"normal")});}});
  return;}
 if(g.stage==="passDecision"){toast("莊家逾時，不傳第二次");
  handleMahjong(g.dealer,{kind:"mjPassDecision",again:false});return;}
 if(g.stage==="claim"){g.seats.forEach(function(pid){
   if(pid!==g.claimFrom&&!hostMJ.claims[pid])
    handleMahjong(pid,{kind:"mjClaim",action:"pass"});});
  return;}
 if(g.stage==="play"){var p=playerById(g.turn);
  if(p&&!isAITurn(p)){toast(p.name+" 逾時，AI 代打一手");
   var sc=mjScoreFor(g.turn,null,true);
   if(sc&&mjWinAllowed(sc)){handleMahjong(g.turn,{kind:"mjSelf",action:"win"});return;}
   var tile=mjAIDiscard(hostMJ.hands[g.turn],hostMJ.melds[g.turn],"normal",mjVisibleCounts());
   handleMahjong(g.turn,{kind:"mjDiscard",tile:tile});}}}
/* ---------- 麻將 UI ---------- */
function mjMeldHTML(m){var tiles=m.tiles||[m.tile,m.tile,m.tile].concat(
  m.type==="kong"||m.type==="ckong"?[m.tile]:[]);
 return '<span class="mj-meld">'+tiles.map(function(t,i){
  if(t==null)return '<span class="mtile back small" role="img" aria-label="暗槓牌背">🀄</span>';
  return mjTileHTML(t,"small"+(m.type==="ckong"&&i>0&&i<3?" back":""));}).join("")+"</span>";}
function mjSeatHTML(g,pid,compact){var p=playerById(pid);
 var h='<div class="mj-seat'+(g.turn===pid&&!g.over?" turn":"")+'">';
 h+='<div class="mj-seat-head"><span>'+MJ_WINDS[g.seatWind[pid]]+"家 "+p.emoji+" "+
  esc(p.name)+(pid===myId?"（你）":"")+(g.dealer===pid?" 👑莊":"")+
  "</span><span>手牌 "+g.handCounts[pid]+" 張</span>"+
  (g.turn===pid&&!g.over?'<span>👈 輪到</span>':"")+
  (g.flowers[pid].length?'<span class="mj-flowers">'+g.flowers[pid].map(function(t){return mjTileHTML(t,"small");}).join("")+"</span>":"")+
  '<span class="chips">🪙 '+p.chips+"</span></div>";
 if(!compact)h+='<div class="mj-backs">'+mjBacksHTML(Math.min(g.handCounts[pid]||0,17))+"</div>";
 if(g.melds[pid].length)h+='<div class="mj-melds">'+g.melds[pid].map(mjMeldHTML).join("")+"</div>";
 h+='<div class="mj-river">'+g.discards[pid].map(function(t,i){
  var isLast=g.lastDiscard&&g.lastDiscard.from===pid&&
   i===g.discards[pid].length-1&&g.stage==="claim";
  return mjTileHTML(t,"small"+(isLast?" last-discard":""));}).join("")+"</div></div>";
 return h;}
function mahjongHTML(g){
 var h='<div class="mj-center">'+MJ_WINDS[g.roundWind]+"圈 · 牌牆剩 "+g.wallCount+
  " 張 · 莊家 "+esc(playerById(g.dealer).name)+
  (g.dealerStreak?"（連莊 "+g.dealerStreak+"）":"")+
  (g.stage==="pass"?" · 傳牌中（已選 "+Object.keys(g.passSubmitted).length+"/4）":"")+
  (g.stage==="claim"&&g.lastDiscard?" · "+esc(playerById(g.lastDiscard.from).name)+
   " 打出 ":"")+(g.stage==="claim"&&g.lastDiscard?mjTileHTML(g.lastDiscard.tile,"small"):"")+"</div>";
 var mySeatIdx=g.seats.indexOf(myId);
 var oppSeats=mySeatIdx>=0?g.seats.filter(function(pid){return pid!==myId;}):g.seats;
 h+='<div class="mj-opponents">'+oppSeats.map(function(pid){return mjSeatHTML(g,pid,true);}).join("")+"</div>";
 if(mySeatIdx>=0&&!(g.over&&g.result))h+=mjSeatHTML(g,myId,true);
 if(g.over&&g.result)return h+mjResultHTML(g);
 if(role==="tv")return h+'<p class="hint">📺 電視觀戰：手牌保密，只顯示牌河、副露與花牌</p>';
 if(!myHand||!myHand.tiles)return h+'<p class="msg">等待發牌…</p>';
 var tiles=myHand.tiles,opt=myHand.options||{};
 if(g.stage==="pass"&&!g.passSubmitted[myId]){
  h+='<label class="lab">選 3 張傳給下家（已選 '+selectedMJ.length+'/3）</label>';
  h+='<div class="mj-hand">'+tiles.map(function(t,i){
   return mjTileHTML(t,selectedMJ.indexOf(i)>=0?"sel":"",
    'data-act="mjTogglePass('+i+')"');}).join("")+"</div>";
  h+='<div class="row-btns"><button class="btn-gold" '+(selectedMJ.length===3?"":"disabled")+
   ' data-act="mjSubmitPass()">確認傳牌</button></div>';
  return h;}
 if(g.stage==="passDecision"&&myId===g.dealer){
  h+='<div class="row-btns"><button class="btn-gold" data-act="sendAction({kind:\'mjPassDecision\',again:true})">再傳一次</button>'+
   '<button data-act="sendAction({kind:\'mjPassDecision\',again:false})">不傳，開門</button></div>';}
 if(g.stage==="claim"&&opt.claim){
  var c=opt.claim,btns="";
  if(c.win)btns+='<button class="btn-red" data-act="SFX.win();sendAction({kind:\'mjClaim\',action:\'win\'})">🎉 胡</button>';
  if(c.kong)btns+='<button class="btn-gold" data-act="sendAction({kind:\'mjClaim\',action:\'kong\'})">槓</button>';
  if(c.pong)btns+='<button class="btn-gold" data-act="sendAction({kind:\'mjClaim\',action:\'pong\'})">碰</button>';
  if(c.chi)c.chi.forEach(function(combo,i){
   btns+='<button class="btn-gold" data-act="mjChi('+i+')">吃 '+
    combo.concat([g.lastDiscard.tile]).sort(function(x,y){return x-y;}).map(mjLabel).join("")+"</button>";});
  btns+='<button data-act="sendAction({kind:\'mjClaim\',action:\'pass\'})">過</button>';
  h+='<div class="row-btns">'+btns+"</div>";}
 h+='<label class="lab">你的手牌'+(g.turn===myId&&g.stage==="play"?"（點選後按打出）":"")+"</label>";
 h+='<div class="mj-hand">'+tiles.map(function(t,i){
  return mjTileHTML(t,mjSel===i?"sel":"",
   g.turn===myId&&g.stage==="play"?'data-act="mjSelectDiscard('+i+')"':"disabled");}).join("")+"</div>";
 if(g.turn===myId&&g.stage==="play"){
  var btns2="";
  if(opt.self&&opt.self.win)
   btns2+='<button class="btn-red" data-act="SFX.win();sendAction({kind:\'mjSelf\',action:\'win\'})">🎉 自摸</button>';
  if(opt.self)opt.self.kongs.forEach(function(k){
   btns2+='<button class="btn-gold" data-act="sendAction({kind:\'mjSelf\',action:\'kong\',tile:'+
    k.tile+",kongType:'"+k.type+"'})\">"+(k.type==="ckong"?"暗槓 ":"加槓 ")+mjLabel(k.tile)+"</button>";});
  btns2+='<button class="btn-gold" '+(mjSel>=0?"":"disabled")+
   ' data-act="mjSubmitDiscard()">打出'+(mjSel>=0?" "+mjLabel(tiles[mjSel]):"")+"</button>";
  h+='<div class="row-btns">'+btns2+"</div>";}
 return h;}
function mjResultHTML(g){var r=g.result;
 if(r.draw)return '<div class="mj-result"><b>🌊 流局</b>，本局不結算籌碼。</div>';
 var kind=mjKind();
 var h='<div class="mj-result"><b>🏆 '+esc(playerById(r.winner).name)+
  (r.selfDraw?" 自摸":" 胡牌")+" · "+r.tai+(kind==="hk"?" 番":" 台")+
  "（每"+(kind==="hk"?"番":"台")+" 10 籌碼）</b><br>";
 h+="台型："+(r.items.length?r.items.map(function(it){
   return esc(it.label)+" "+(it.tai!=null?it.tai:it.fan);}).join("、"):"（無台型，底台結算）")+"<br>";
 h+='手牌：<span class="mj-result-hand">'+r.hand.map(function(t){return mjTileHTML(t,"small");}).join("")+"</span>"+
  (r.flowers.length?'<br>花牌：<span class="mj-result-hand">'+r.flowers.map(function(t){return mjTileHTML(t,"small");}).join("")+"</span>":"")+"<br>";
 h+="籌碼增減："+g.seats.map(function(pid){
   return esc(playerById(pid).name)+' <b class="'+(r.deltas[pid]>=0?"delta-up":"delta-down")+'">🪙 '+
    (r.deltas[pid]>=0?"+":"")+r.deltas[pid]+"</b>";}).join("、");
 return h+"</div>";}
function mjTogglePass(i){var k=selectedMJ.indexOf(i);
 if(k>=0)selectedMJ.splice(k,1);
 else if(selectedMJ.length<3)selectedMJ.push(i);
 SFX.click();render();}
function mjSubmitPass(){if(selectedMJ.length!==3)return;
 var tiles=selectedMJ.map(function(i){return myHand.tiles[i];});
 selectedMJ=[];SFX.card();sendAction({kind:"mjPass",tiles:tiles});}
function mjSelectDiscard(i){mjSel=i;SFX.click();render();}
function mjSubmitDiscard(){if(mjSel<0||!myHand)return;
 var tile=myHand.tiles[mjSel];mjSel=-1;SFX.card();
 sendAction({kind:"mjDiscard",tile:tile});}
function mjChi(i){var combo=myHand.options.claim.chi[i];
 SFX.card();sendAction({kind:"mjClaim",action:"chi",chi:combo});}
function startDarkRevealTick(g){
 if(darkRevealTick){clearInterval(darkRevealTick);darkRevealTick=null;}
 if(!g||g.type!=="darkchess"||g.stage!=="reveal"||!g.revealEndsAt)return;
 var update=function(){var el=$("darkRevealCount");if(!el)return;
  var left=Math.max(0,Math.ceil((g.revealEndsAt-Date.now())/1000));
  el.textContent="⏳ "+left+" 秒後開始";};
 update();darkRevealTick=setInterval(update,250);}
/* ---------- 電視觀戰 ---------- */
function renderTV(){var g=state.game;
 var merged=g&&(["big2","thirteen","blackjack","dragon","niu"].indexOf(g.type)>=0||isMahjong(g.type));
 var h='<div class="tv-layout single"><div class="tv-main panel wide">';
 if(state.phase==="lobby"||!g){
  h+='<h2 class="tv-title">📺 棋牌對戰觀戰</h2><p class="msg tv-msg">房間 '+esc(state.roomCode)+
   " · "+esc(state.message)+'</p>'+playersHTML()+'<p class="msg">等待主持人開始遊戲…</p>';}
 else{var def=gameDef(g.type);
  h+='<h2 class="tv-title">'+def.emoji+" "+def.name+"（第 "+state.round+' 局）</h2>'+
   '<p class="msg tv-msg">'+esc(state.message)+'</p>'+(merged?"":playersHTML())+gameBoardHTML(g);}
 h+='<p class="hint">房間 '+esc(state.roomCode)+(state.locked?" · 🔒 房間已鎖定":"")+
  ' · 唯讀觀戰，秘密牌面不顯示</p>'+
  '<button class="big-btn" data-act="location.href=location.pathname">離開觀戰</button></div></div>';
 $("app").innerHTML=h;startDarkRevealTick(g);}
document.addEventListener("keydown",function(e){
 if(role!=="tv")return;
 if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].indexOf(e.key)<0)return;
 e.preventDefault();
 var btns=Array.from(document.querySelectorAll("#app button:not([disabled])"));
 if(!btns.length)return;
 var idx=btns.indexOf(document.activeElement);
 var next=e.key==="ArrowDown"||e.key==="ArrowRight"?idx+1:idx-1;
 if(next<0)next=btns.length-1;if(next>=btns.length)next=0;
 btns[next].focus();});
renderEntry();

/* PWA 浮動重新整理：只在首頁顯示，進房間自動隱藏 */
if(navigator.standalone===true||matchMedia("(display-mode: standalone)").matches){
  var reloadBtn=document.createElement("button");
  reloadBtn.type="button";reloadBtn.className="pwa-reload-btn";reloadBtn.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>';
  reloadBtn.setAttribute("aria-label","重新整理");reloadBtn.title="重新整理";
  reloadBtn.addEventListener("click",function(){try{sessionStorage.setItem("chess-splash-force","1")}catch(e){}location.reload();});
  document.body.appendChild(reloadBtn);
  document.body.classList.toggle("at-home",!state&&role!=="tv");
}

/* CSP：data-act 事件委派（取代 inline onclick） */
(function(){
  var FNS={};
  function reg(){for(var i=0;i<arguments.length;i++)FNS[arguments[i].name]=arguments[i];}
  reg(autoThirteen,checkersClick,clearThirteen,closeStyleMenu,closeThemeMenu,createRoom,cycleThirteen,darkClick,guestReturnLobby,joinRoom,joinTV,leaveRoom,mjChi,mjSelectDiscard,mjSubmitDiscard,mjSubmitPass,mjTogglePass,playBig2,render,sendAction,setAuto,setSetting,setStyle,setTheme,shareLink,soloPlay,submitThirteen,toggleCard,toggleLock,tvJoin,tvLink,xqClick);
  var SETTERS={
    tvRetries:function(v){tvRetries=v;},
    guestWaitingLobby:function(v){guestWaitingLobby=v;},
    settingsOpenFor:function(v){settingsOpenFor=v;},
    selectedDragonGuess:function(v){selectedDragonGuess=v;}
  };
  function parseValue(t){
    t=t.trim();
    if(t==="true")return true;if(t==="false")return false;if(t==="null")return null;
    if(/^-?\d+(\.\d+)?$/.test(t))return Number(t);
    var q=/^'([^']*)'$/.exec(t);if(q)return q[1];
    if(t==="tvCode")return tvCode;
    if(t.charAt(0)==="{"){
      var obj={},inner=t.slice(1,-1).trim();
      if(inner)inner.split(",").forEach(function(part){
        var i=part.indexOf(":");obj[part.slice(0,i).trim()]=parseValue(part.slice(i+1));
      });
      return obj;
    }
    return undefined;
  }
  function splitArgs(t){
    var out=[],depth=0,cur="",q=false;
    for(var i=0;i<t.length;i++){var c=t[i];
      if(c==="'")q=!q;
      if(!q){if(c==="{"||c==="(")depth++;if(c==="}"||c===")")depth--;
        if(c===","&&depth===0){out.push(cur);cur="";continue;}}
      cur+=c;
    }
    if(cur.trim())out.push(cur);
    return out;
  }
  function run(stmt){
    stmt=stmt.trim();if(!stmt)return;
    var conf=/^if\(confirm\('([^']*)'\)\)(.+)$/.exec(stmt);
    if(conf){if(confirm(conf[1]))run(conf[2]);return;}
    if(stmt==="location.href=location.pathname"){location.href=location.pathname;return;}
    var asg=/^([A-Za-z_$][\w$]*)=(.+)$/.exec(stmt);
    if(asg&&SETTERS[asg[1]]){SETTERS[asg[1]](parseValue(asg[2]));return;}
    var sfx=/^SFX\.(\w+)\(\)$/.exec(stmt);
    if(sfx){if(typeof SFX!=="undefined"&&SFX[sfx[1]])SFX[sfx[1]]();return;}
    var call=/^([A-Za-z_$][\w$]*)\((.*)\)$/.exec(stmt);
    if(call&&FNS[call[1]]){
      var args=call[2].trim()?splitArgs(call[2]).map(parseValue):[];
      FNS[call[1]].apply(null,args);return;
    }
    console.warn("data-act 無法解析",stmt);
  }
  document.addEventListener("click",function(ev){
    var el=ev.target.closest?ev.target.closest("[data-act]"):null;
    if(!el)return;
    el.getAttribute("data-act").split(";").forEach(run);
  });
})();
