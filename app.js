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

var myId="p"+Math.random().toString(36).slice(2,10),myName="",role=null,peer=null,hostConn=null,guestConns={},spectatorConns={};
var state=null,myHand=null,selectedCards=[],selectedXQ=null,selectedDark=null,selectedCheckers=null;
var thirteenAssign=null,thirteenAssignKey="";
var settings={game:"big2",aiLevel:"normal",timer:20,dealerRounds:3,goSize:9,checkersCount:2};
var hostHands={},hostDeck=[],hostPosts={},hostRows={},aiTimer=null,turnDeadline=0,tickTimer=null,tvCode="",tvRetries=0;
var EMOJIS=["😀","😎","🦊","🐼","🐯","🐸","🦁","🐰"];
function me(){return state?state.players.filter(function(p){return p.id===myId;})[0]:null;}
function playerById(id){return state?state.players.filter(function(p){return p.id===id;})[0]:null;}
function gameDef(id){return CHESS_GAMES.filter(function(g){return g.id===id;})[0];}
function newPlayer(id,name,isAI,level){return{id:id,name:name,emoji:EMOJIS[Math.floor(Math.random()*EMOJIS.length)],
 chips:300,isAI:!!isAI,aiLevel:level||"normal",auto:false,online:true};}
function refillChips(){state.players.forEach(function(p){if(p.chips<=0){p.chips=300;state.message+="（"+p.name+" 輸光，自動補碼 300）";}});}
function transfer(fromId,toId,amt){var f=playerById(fromId),t=playerById(toId);if(!f||!t||amt===0)return;
 f.chips-=amt;t.chips+=amt;}

/* ---------- 連線 ---------- */
/* 公開版 state：秘密一律剝除（暗棋未翻棋子/選牌、手牌本就不在 state） */
function publicState(){var s=JSON.parse(JSON.stringify(state));var g=s.game;
 s.spectators=Object.keys(spectatorConns).length;
 if(g&&g.type==="darkchess"){
  if(g.board)g.board=g.board.map(function(row){return row.map(function(p){
   return p?(p.faceUp?p:{faceUp:false}):null;});});
  if(g.pickCards&&g.stage==="pick")g.pickCards=g.pickCards.map(function(){return{faceUp:false};});}
 return s;}
function broadcast(){if(role!=="host")return;var s=publicState();
 Object.keys(guestConns).forEach(function(id){try{guestConns[id].send({type:"state",state:s});}catch(e){}});
 Object.keys(spectatorConns).forEach(function(id){try{spectatorConns[id].send({type:"state",state:s});}catch(e){}});
 render();}
function sendPrivate(pid){if(role!=="host")return;var hand=hostHands[pid]||null;
 if(pid===myId){myHand=hand;return;}
 var c=guestConns[pid];if(c)try{c.send({type:"hand",hand:hand});}catch(e){}}
function sendAllPrivate(){state.players.forEach(function(p){sendPrivate(p.id);});}
function hostCreate(code){role="host";peer=new Peer(PEER_PREFIX+code);
 peer.on("open",function(){state={phase:"lobby",roomCode:code,hostId:myId,players:[newPlayer(myId,myName,false)],
   settings:settings,game:null,message:"房間建立完成，分享連結邀朋友加入 🎉",round:0,dealerIdx:0,dealerRoundCount:0};
  render();});
 peer.on("connection",function(conn){conn.on("data",function(msg){hostOnMsg(conn,msg);});
  conn.on("close",function(){if(conn._spectator){delete spectatorConns[conn._pid];broadcast();return;}
   var p=playerById(conn._pid);if(p){p.online=false;
   if(state.phase==="game")p.auto=true;state.message=p.name+" 斷線，AI 代打中";broadcast();scheduleAI();}});});
 peer.on("error",function(e){toast("連線錯誤："+e.type);});}
function hostOnMsg(conn,msg){if(msg.type==="spectate"){conn._pid=msg.id;conn._spectator=true;
  spectatorConns[msg.id]=conn;
  try{conn.send({type:"state",state:publicState()});}catch(e){}
  state.message="📺 電視觀戰加入（共 "+Object.keys(spectatorConns).length+" 台）";broadcast();}
 else if(msg.type==="join"){conn._pid=msg.id;guestConns[msg.id]=conn;
  if(!playerById(msg.id))state.players.push(newPlayer(msg.id,String(msg.name||"玩家").slice(0,10),false));
  else playerById(msg.id).online=true;
  state.message=msg.name+" 加入了房間";broadcast();sendPrivate(msg.id);}
 else if(msg.type==="action"){handleAction(msg.id,msg.action);}
 else if(msg.type==="auto"){var p=playerById(msg.id);if(p){p.auto=!!msg.auto;if(p.auto)p.aiLevel="normal";
   state.message=p.name+(p.auto?" 開啟 AI 代打":" 回來接手了");broadcast();scheduleAI();}}}
function guestJoin(code){role="guest";peer=new Peer();
 peer.on("open",function(){hostConn=peer.connect(PEER_PREFIX+code,{reliable:true});
  hostConn.on("open",function(){hostConn.send({type:"join",id:myId,name:myName});});
  hostConn.on("data",function(msg){if(msg.type==="state"){state=msg.state;settings=state.settings;render();}
   else if(msg.type==="hand"){myHand=msg.hand;render();}});
  hostConn.on("close",function(){toast("與主持人斷線");});});
 peer.on("error",function(e){toast("加入失敗："+e.type+"，請確認房間碼");renderEntry();});}
function tvJoin(code){role="tv";tvCode=code;myName="📺 電視";
 if(peer)try{peer.destroy();}catch(e){}
 peer=new Peer();
 peer.on("open",function(){hostConn=peer.connect(PEER_PREFIX+code,{reliable:true});
  hostConn.on("open",function(){tvRetries=0;hostConn.send({type:"spectate",id:myId});});
  hostConn.on("data",function(msg){if(msg.type==="state"){state=msg.state;settings=state.settings;renderTV();}});
  hostConn.on("close",function(){tvReconnect();});});
 peer.on("error",function(e){tvReconnect();});}
function tvReconnect(){if(role!=="tv")return;
 if(tvRetries>=12){$("app").innerHTML='<div class="panel"><h2>📺 連不上房間 '+esc(tvCode)+'</h2>'+
  '<p class="msg">房間不存在或已結束，請確認房間碼</p>'+
  '<button class="btn-gold big-btn" onclick="tvRetries=0;tvJoin(tvCode)">重新連線</button>'+
  '<button class="big-btn" onclick="location.href=location.pathname">回首頁</button></div>';return;}
 tvRetries++;$("app").innerHTML='<div class="panel"><h2>📺 電視觀戰</h2>'+
  '<p class="msg">連線中…（第 '+tvRetries+' 次嘗試）房間 '+esc(tvCode)+'</p></div>';
 setTimeout(function(){if(role==="tv")tvJoin(tvCode);},1500*tvRetries);}
function sendAction(action){SFX.click();
 if(role==="host")handleAction(myId,action);
 else if(hostConn)hostConn.send({type:"action",id:myId,action:action});}
function setAuto(on){if(role==="host"){var p=me();p.auto=on;if(on)p.aiLevel="normal";broadcast();scheduleAI();}
 else if(hostConn)hostConn.send({type:"auto",id:myId,auto:on});}

/* ---------- 開局 ---------- */
function startGame(){if(role!=="host")return;var def=gameDef(settings.game);
 /* AI 補位/移除多餘 AI */
 state.players=state.players.filter(function(p){return !p.isAI;});
 var humans=state.players.slice();
 var need=def.id==="checkers"?Math.max(2,Math.min(6,settings.checkersCount||2)):def.players;
 if(humans.length>need){toast(def.name+" 最多 "+need+" 人（跳棋可在大廳調整人數）");return;}
 var aiNames=["AI 小明","AI 阿花","AI 老王","AI 小美","AI 阿強","AI 小芬"];
 while(state.players.length<need)
  state.players.push(newPlayer("ai"+Math.random().toString(36).slice(2,8),aiNames[state.players.length%4],true,settings.aiLevel));
 state.players.forEach(function(p){if(p.isAI)p.aiLevel=settings.aiLevel;});
 state.settings=settings;state.phase="game";state.round=(state.round||0)+1;
 hostHands={};hostRows={};myHand=null;selectedCards=[];selectedXQ=null;selectedDark=null;selectedCheckers=null;thirteenAssign=null;thirteenAssignKey="";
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
 else if(["blackjack","dragon","niu"].indexOf(g.type)>=0){startBettingRound();}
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
 g.stage="bet";g.bets={};g.results={};g.publicCards={};g.turn=null;
 state.players.forEach(function(p){if(p.id!==g.dealer)g.bets[p.id]=0;});
 state.message=gameDef(g.type).name+" 第 "+state.round+" 局，莊家 "+playerById(g.dealer).name+"，閒家請下注 💰";
 hostHands={};sendAllPrivate();}
function dealBettingGame(){var g=state.game;hostDeck=makeDeck(false);
 if(g.type==="blackjack"){state.players.forEach(function(p){hostHands[p.id]=[hostDeck.pop(),hostDeck.pop()];});
  g.stage="play";g.done={};
  var order=state.players.filter(function(p){return p.id!==g.dealer;});
  g.turn=order.length?order[0].id:null;
  state.message="21點發牌完成，輪到 "+(g.turn?playerById(g.turn).name:"")+" 行動";
  checkBlackjackTurn();}
 else if(g.type==="dragon"){hostPosts={};g.stage="play";
  state.players.forEach(function(p){if(p.id!==g.dealer){hostPosts[p.id]=[hostDeck.pop(),hostDeck.pop()];hostHands[p.id]=hostPosts[p.id];}});
  var order2=state.players.filter(function(p){return p.id!==g.dealer;});
  g.turn=order2.length?order2[0].id:null;
  state.message="射龍門：門柱已發，輪到 "+(g.turn?playerById(g.turn).name:"")+" 開牌 🐉";}
 else if(g.type==="niu"){state.players.forEach(function(p){hostHands[p.id]=hostDeck.splice(0,5);});
  g.stage="reveal";settleNiu();return;}
 sendAllPrivate();armTimer();}
function nextPlayerId(id){var ids=state.players.map(function(p){return p.id;});
 return ids[(ids.indexOf(id)+1)%ids.length];}
function finishGame(winnerId,loserId,amt,msg){var g=state.game;g.over=true;g.winner=winnerId;g.turn=null;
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
 if(a.kind==="lobby"){if(pid===myId){state.phase="lobby";state.game=null;
   state.players=state.players.filter(function(p){return !p.isAI;});
   state.message="回到大廳，選擇下一款遊戲";broadcast();}return;}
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
  return;}
 if(g.type==="dragon"&&g.stage==="play"&&g.turn===pid&&a.kind==="open"){
  var posts=hostPosts[pid],third=hostDeck.pop();
  var res=dragonResult(posts[0].r,posts[1].r,third.r,a.guess);
  var amt=g.bets[pid]*res.mult;
  if(amt>0)transfer(g.dealer,pid,amt);else if(amt<0)transfer(pid,g.dealer,-amt);
  g.results[pid]={posts:posts,third:third,label:res.label,amt:amt};
  state.message=playerById(pid).name+" 門柱 "+cardLabel(posts[0])+" "+cardLabel(posts[1])+
   " 開出 "+cardLabel(third)+"："+res.label+" "+(amt>0?"+":"")+amt;
  var order=state.players.filter(function(p){return p.id!==g.dealer;}).map(function(p){return p.id;});
  var idx=order.indexOf(pid);
  if(idx>=order.length-1){g.over=true;g.stage="done";g.turn=null;
   g.publicCards=g.results;refillChips();broadcast();}
  else{g.turn=order[idx+1];armTimer();broadcast();scheduleAI();}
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
   g.pickReveal=picks;
   state.players.forEach(function(p,i){g.colors[p.id]=dec.colors[i];});
   g.board=darkInitial();g.stage="play";
   g.turn=state.players[dec.first].id;
   state.message="選牌結果："+state.players.map(function(p,i){
    return p.name+" 選到 "+(picks[i].c==="r"?"紅":"黑")+DARK_NAME[picks[i].c][picks[i].t]+
     "，執"+(dec.colors[i]==="r"?"紅":"黑");}).join("；")+
    "。"+playerById(g.turn).name+" 先手 🌑";
   armTimer();broadcast();scheduleAI();return;}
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
  handleAction(p.id,{kind:"open",guess:posts[0].r>=7?"small":"big"});}
 else if(g.type==="darkchess"){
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
   (state.game.turn||state.game.stage==="arrange"||state.game.stage==="pick")){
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
   if(left<=0&&role==="host"){var p=playerById(state.game.turn);
    if(p&&!isAITurn(p)){toast(p.name+" 逾時，AI 代走");p.auto=true;scheduleAI();
     setTimeout(function(){p.auto=false;broadcast();},1500);}}}}
 ,500);}

/* ---------- 畫面 ---------- */
function cardHTML(c,sel,small,onclick){var red=c.s===1||c.s===2;
 return '<button class="pcard'+(red?" red":"")+(sel?" sel":"")+(small?" small":"")+'" '+(onclick||"")+'>'+
  '<span>'+SUITS[c.s]+'</span><span>'+rankLabel(c.r)+'</span></button>';}
function playersHTML(){var g=state.game;
 return state.players.map(function(p){
  var extra="";
  if(g&&g.type==="big2")extra=" · 剩 "+(g.counts[p.id]!=null?g.counts[p.id]:"-")+" 張"+(g.announced&&g.announced[p.id]?" 📣":"");
  if(g&&g.dealer===p.id)extra+=" · 👑莊家";
  if(g&&g.bets&&g.bets[p.id])extra+=" · 注 "+g.bets[p.id];
  if(g&&g.type==="thirteen"&&g.stage==="arrange")extra+=g.submitted[p.id]?" · ✅已擺牌":" · ⏳擺牌中";
  if(g&&g.type==="darkchess"&&g.colors&&g.colors[p.id])extra+=" · 執"+(g.colors[p.id]==="r"?"紅":"黑");
  if(g&&g.type==="go"&&g.colors)extra+=" · 執"+(g.colors[p.id]==="B"?"黑":"白")+" 提"+g.captures[g.colors[p.id]];
  if(g&&g.type==="checkers"){var seat=g.seats.indexOf(p.id);
   extra+=' · <span class="seat-dot seat-'+seat+'"></span>';
   if(g.finished.indexOf(p.id)>=0)extra+=" 第"+(g.finished.indexOf(p.id)+1)+"名🏁";}
  return '<div class="player-row'+(g&&g.turn===p.id?" turn":"")+'"><span>'+p.emoji+" "+esc(p.name)+
   (p.id===myId?"（你）":"")+(p.isAI?' <span class="badge">AI '+({easy:"簡單",normal:"普通",hard:"困難"})[p.aiLevel]+'</span>':"")+
   (p.auto&&!p.isAI?' <span class="badge">AI代打中</span>':"")+(p.online?"":' <span class="badge">斷線</span>')+
   extra+'</span><span class="chips">🪙 '+p.chips+'</span></div>';}).join("");}
function renderEntry(){var params=new URLSearchParams(location.search);var room=params.get("room")||"";
 var tv=params.get("tv")||params.get("spectate")||"";
 if(/^\d{6}$/.test(tv)){tvJoin(tv);return;}
 $("app").innerHTML='<div class="panel"><label class="lab">① 你的名字</label>'+
 '<input type="text" id="nameInput" maxlength="10" value="玩家'+(100+Math.floor(Math.random()*900))+'">'+
 '<div class="two"><div><label class="lab">👑 我是主持人</label>'+
 '<button class="btn-red big-btn" onclick="createRoom()">開房間</button>'+
 '<button class="big-btn" onclick="soloPlay()">🤖 單人對 AI（免開房）</button></div>'+
 '<div><label class="lab">🎴 加入朋友的房間</label>'+
 '<input type="text" id="roomInput" inputmode="numeric" maxlength="6" placeholder="6 位數字房間碼" value="'+esc(room)+'">'+
 '<button class="btn-green big-btn" onclick="joinRoom()">加入房間</button></div></div>'+
 '<label class="lab">📺 電視觀戰（唯讀大螢幕）</label>'+
 '<div class="row-btns"><input type="text" id="tvInput" inputmode="numeric" maxlength="6" placeholder="6 位數字房間碼" style="flex:2">'+
 '<button class="btn-gold" style="flex:1" onclick="joinTV()">電視觀戰</button></div>'+
 '<p class="hint">籌碼制：每人起始 300，輸光自動補碼。人數不足 AI 補位，忙碌時可開 AI 代打（普通強度）。</p></div>';}
function readName(){myName=($("nameInput").value||"").trim()||"玩家";return myName;}
function createRoom(){readName();var code=String(100000+Math.floor(Math.random()*900000));hostCreate(code);}
function soloPlay(){readName();role="host";state={phase:"lobby",roomCode:"SOLO",hostId:myId,
 players:[newPlayer(myId,myName,false)],settings:settings,game:null,
 message:"單人模式：選一款遊戲，AI 自動補位 🤖",round:0,dealerIdx:0,dealerRoundCount:0};render();}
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
function render(){if(role==="tv"){if(state)renderTV();return;}
 if(!state){renderEntry();return;}
 if(state.phase==="lobby")renderLobby();else renderGame();}
function segHTML(label,key,opts){return '<label class="lab">'+label+'</label><div class="seg">'+
 opts.map(function(o){return '<button class="'+(String(settings[key])===String(o[0])?"sel":"")+
  '" onclick="setSetting(\''+key+'\',\''+o[0]+'\')">'+o[1]+'</button>';}).join("")+"</div>";}
function setSetting(k,v){if(["timer","dealerRounds","goSize","checkersCount"].indexOf(k)>=0)v=+v;settings[k]=v;
 if(role==="host"){state.settings=settings;broadcast();}else render();}
function renderLobby(){var isHost=role==="host";
 $("app").innerHTML='<div class="panel wide"><h2>🎴 房間 '+esc(state.roomCode)+'</h2>'+
 '<p class="msg">'+esc(state.message)+'</p>'+playersHTML()+
 (state.roomCode!=="SOLO"?'<div class="row-btns"><button onclick="shareLink()">📋 複製邀請連結</button>'+
  '<button onclick="tvLink()">📺 複製電視連結</button></div>':"")+
 (state.spectators?'<p class="hint">📺 '+state.spectators+' 台電視觀戰中</p>':"")+
 '<label class="lab">選擇遊戲</label><div class="mode-grid">'+
 CHESS_GAMES.map(function(g){return '<button class="'+(settings.game===g.id?"sel":"")+
  '" onclick="setSetting(\'game\',\''+g.id+'\')">'+g.emoji+" "+g.name+"（"+(g.playersLabel||g.players)+"人）<small>"+g.desc+"</small></button>";}).join("")+"</div>"+
 segHTML("AI 強度（補位）","aiLevel",[["easy","簡單"],["normal","普通"],["hard","困難"]])+
 segHTML("每步計時（逾時 AI 代走）","timer",[[15,"15 秒"],[20,"20 秒"],[30,"30 秒"]])+
 segHTML("輪莊：幾輪換莊（21點/射龍門/妞妞）","dealerRounds",[[1,"每輪"],[3,"3 輪"],[5,"5 輪"]])+
 segHTML("圍棋路數","goSize",[[9,"9 路"],[13,"13 路"],[19,"19 路"]])+
 segHTML("跳棋人數（不足 AI 補位）","checkersCount",[[2,"2 人"],[3,"3 人"],[4,"4 人"],[5,"5 人"],[6,"6 人"]])+
 (isHost?'<button class="btn-gold big-btn" onclick="sendAction({kind:\'start\'})">▶️ 開始遊戲（人數不足 AI 補位）</button>'
  :'<p class="hint">等主持人開始遊戲…</p>')+"</div>";}
function myTurn(){return state.game&&state.game.turn===myId&&!state.game.over;}
function renderGame(){var g=state.game,def=gameDef(g.type),isHost=role==="host";
 var html='<div class="panel wide"><h2>'+def.emoji+" "+def.name+"（第 "+state.round+" 局）</h2>"+
 '<p class="msg">'+esc(state.message)+'</p><div class="timer" id="timer"></div>'+playersHTML();
 html+=gameBoardHTML(g);
 if(g.over){html+='<div class="row-btns">'+
  (isHost?'<button class="btn-gold" onclick="sendAction({kind:\'start\'})">🔁 再來一局</button>':"")+
  (isHost?'<button onclick="sendAction({kind:\'lobby\'})">🏠 回大廳換遊戲</button>':"")+"</div>";}
 else{var p=me();
  html+='<div class="row-btns"><button onclick="setAuto('+(!(p&&p.auto))+')">'+
   (p&&p.auto?"🙋 回來接手":"🤖 AI 代打（普通）")+"</button>";
  if(["ttt","gomoku","xiangqi","darkchess","go","checkers"].indexOf(g.type)>=0)
   html+='<button class="btn-red" onclick="if(confirm(\'確定投降？\'))sendAction({kind:\'surrender\'})">🏳️ 投降</button>';
  if(isHost)html+='<button onclick="if(confirm(\'結束遊戲回大廳？\'))sendAction({kind:\'lobby\'})">⏹️ 結束回大廳</button>';
  html+="</div>";}
 html+="</div>";$("app").innerHTML=html;}
function gameBoardHTML(g){
 if(g.type==="ttt")return '<div class="board-ttt">'+g.board.map(function(c,i){
  return '<button '+(myTurn()&&!c?'onclick="sendAction({kind:\'move\',i:'+i+'})"':"disabled")+">"+
   (c==="X"?"❌":c==="O"?"⭕":"")+"</button>";}).join("")+"</div>";
 if(g.type==="gomoku"){var h='<div class="board-go">';
  for(var y=0;y<15;y++)for(var x=0;x<15;x++){var c=g.board[y][x];
   h+='<button class="'+c+(g.last&&g.last[0]===x&&g.last[1]===y?" last":"")+'" '+
    (myTurn()&&!c?'onclick="sendAction({kind:\'move\',x:'+x+',y:'+y+'})"':"disabled")+"></button>";}
  return h+"</div>";}
 if(g.type==="xiangqi")return xiangqiHTML(g);
 if(g.type==="big2")return big2HTML(g);
 if(g.type==="thirteen")return thirteenHTML(g);
 if(g.type==="darkchess")return darkHTML(g);
 if(g.type==="checkers")return checkersHTML(g);
 if(g.type==="go")return goHTML(g);
 return bettingHTML(g);}
function xiangqiHTML(g){var myColor=g.colors[myId];
 var legal=myTurn()?xqLegalMoves(g.board,myColor):[];
 var hints=selectedXQ?legal.filter(function(m){return m.fx===selectedXQ[0]&&m.fy===selectedXQ[1];}):[];
 var h='<div class="board-xq">';
 for(var y=0;y<10;y++){if(y===5)h+='<div class="xq-river">楚 河　漢 界</div>';
  for(var x=0;x<9;x++){var p=g.board[y][x];
   var isHint=hints.some(function(m){return m.tx===x&&m.ty===y;});
   h+='<button class="'+(p?p.c:"")+(selectedXQ&&selectedXQ[0]===x&&selectedXQ[1]===y?" sel":"")+(isHint?" hint-move":"")+
    '" onclick="xqClick('+x+","+y+')">'+(p?XQ_NAME[p.c][p.t]:"")+"</button>";}}
 return h+"</div>"+(g.check?'<p class="msg">⚠️ 將軍！</p>':"");}
function xqClick(x,y){var g=state.game;if(!myTurn())return;var p=g.board[y][x];
 if(selectedXQ){var legal=xqLegalMoves(g.board,g.colors[myId]);
  var m=legal.filter(function(m){return m.fx===selectedXQ[0]&&m.fy===selectedXQ[1]&&m.tx===x&&m.ty===y;})[0];
  if(m){selectedXQ=null;SFX.card();sendAction({kind:"move",fx:m.fx,fy:m.fy,tx:m.tx,ty:m.ty});return;}}
 if(p&&p.c===g.colors[myId]){selectedXQ=[x,y];SFX.click();render();}}
function big2HTML(g){var h="";
 if(g.last)h+='<p class="msg">桌面：'+esc(playerById(g.lastBy).name)+" 的 "+g.last.type+"</p>"+
  '<div class="hand">'+g.last.cards.map(function(c){return cardHTML(c,false,true);}).join("")+"</div>";
 else h+='<p class="msg">桌面無牌，領出者自由出牌</p>';
 if(myHand)h+='<label class="lab">你的手牌（點選要出的牌）</label><div class="hand">'+
  myHand.map(function(c,i){return cardHTML(c,selectedCards.indexOf(i)>=0,false,'onclick="toggleCard('+i+')"');}).join("")+"</div>";
 if(myTurn())h+='<div class="row-btns"><button class="btn-gold" onclick="playBig2()">出牌</button>'+
  '<button '+(g.last?"":'disabled')+' onclick="sendAction({kind:\'pass\'})">PASS</button></div>';
 return h;}
function toggleCard(i){var k=selectedCards.indexOf(i);
 if(k>=0)selectedCards.splice(k,1);else selectedCards.push(i);SFX.click();render();}
function playBig2(){if(!selectedCards.length){toast("先選要出的牌");return;}
 var cards=selectedCards.map(function(i){return myHand[i];});
 if(!big2Classify(cards)){toast("這不是合法牌型");return;}
 if(state.game.last&&!big2Beats(cards,state.game.last)){toast("打不過桌面上的牌");return;}
 selectedCards=[];SFX.card();sendAction({kind:"play",cards:cards});}
function bettingHTML(g){var h="";
 if(g.stage==="bet"){if(myId!==g.dealer&&!g.bets[myId])
   h+='<label class="lab">下注籌碼</label><div class="row-btns">'+[10,20,50,100].map(function(a){
    return '<button class="btn-gold" onclick="sendAction({kind:\'bet\',amt:'+a+'})">注 '+a+"</button>";}).join("")+"</div>";
  else h+='<p class="hint">等待其他閒家下注…</p>';return h;}
 if(g.type==="blackjack"){
  state.players.forEach(function(p){var cards=g.over&&g.publicCards?g.publicCards[p.id]:
    (p.id===myId?myHand:null);
   h+='<label class="lab">'+esc(p.name)+(p.id===g.dealer?" 👑莊家":"")+
    (cards?"（"+bjValue(cards)+" 點）":"")+"</label>"+
    '<div class="hand">'+(cards?cards.map(function(c){return cardHTML(c,false,true);}).join(""):
     '<button class="pcard back small" disabled>🂠</button><button class="pcard back small" disabled>🂠</button>')+"</div>";});
  if(myTurn())h+='<div class="row-btns"><button class="btn-gold" onclick="SFX.card();sendAction({kind:\'hit\'})">補牌</button>'+
   '<button onclick="sendAction({kind:\'stand\'})">停牌</button></div>';
  return h;}
 if(g.type==="dragon"){
  if(g.results&&g.results[myId]){var r=g.results[myId];
   h+='<div class="hand">'+cardHTML(r.posts[0])+'<span style="align-self:center;font-weight:900">🐉</span>'+
    cardHTML(r.posts[1])+'</div><p class="msg">開出 '+cardLabel(r.third)+"："+esc(r.label)+"</p>";}
  else if(myTurn()){h+=(myHand?'<div class="hand">'+myHand.map(function(c){return cardHTML(c);}).join("")+'</div>':"")+
   '<p class="hint">同點門柱請選猜大/猜小，一般門柱按任一開牌即可</p>'+
   '<div class="row-btns"><button class="btn-gold" onclick="SFX.card();sendAction({kind:\'open\',guess:\'big\'})">開牌（猜大）</button>'+
   '<button class="btn-gold" onclick="SFX.card();sendAction({kind:\'open\',guess:\'small\'})">開牌（猜小）</button></div>';}
  return h;}
 if(g.type==="niu"){state.players.forEach(function(p){
   var cards=g.publicCards&&g.publicCards[p.id]?g.publicCards[p.id]:(p.id===myId?myHand:null);
   h+='<label class="lab">'+esc(p.name)+(p.id===g.dealer?" 👑莊家":"")+
    (g.results&&g.results[p.id]?" · "+esc(g.results[p.id].label):"")+"</label>"+
    '<div class="hand">'+(cards?cards.map(function(c){return cardHTML(c,false,true);}).join(""):"")+"</div>";});
  return h;}
 return h;}
/* ---------- 13 支 UI ---------- */
function thirteenHTML(g){
 if(g.stage==="done"&&g.rows){
  return state.players.map(function(p){
   var rows=g.rows[p.id],bonus=thirteenBonus(rows);
   return '<div class="thirteen-player"><label class="lab">'+esc(p.name)+
    (g.dragons[p.id]===2?" 🐉同花一條龍":g.dragons[p.id]===1?" 🐉一條龍":g.fouls[p.id]?" 💧倒水":"")+
    " · "+(g.deltas[p.id]>=0?"+":"")+g.deltas[p.id]+" 籌碼"+
    (bonus.labels.length?" · "+bonus.labels.join("、"):"")+"</label>"+
    rows.map(function(row,r){return '<div class="hand thirteen-row"><span class="row-tag">'+
     ["頭道","中道","尾道"][r]+" "+evalRow(row).label+'</span>'+
     row.map(function(c){return cardHTML(c,false,true);}).join("")+"</div>";}).join("")+"</div>";
  }).join("");}
 if(role==="tv")return '<p class="msg">🎴 玩家擺牌中，手牌保密 🤫（已擺 '+
  Object.keys(g.submitted).length+'/4）</p>';
 var h='<p class="hint">點牌依序切換：未分配 → 頭道 → 中道 → 尾道。尾道 ≥ 中道 ≥ 頭道，倒水全賠。每道 1 單位＝10 籌碼；打槍 +3、全壘打 +12、一條龍 36、同花一條龍 72。</p>';
 if(g.submitted[myId])return h+'<p class="msg">✅ 你已擺好牌，等待其他人…</p>';
 if(!myHand)return h+'<p class="msg">等待發牌…</p>';
 var key=state.round+"-"+myHand.map(function(c){return c.s+"-"+c.r;}).join(",");
 if(thirteenAssignKey!==key||!thirteenAssign||thirteenAssign.length!==13){
  thirteenAssignKey=key;thirteenAssign=Array(13).fill(-1);}
 var counts=[0,0,0];thirteenAssign.forEach(function(a){if(a>=0)counts[a]++;});
 h+='<div class="hand">'+myHand.map(function(c,i){
  var tag=["頭","中","尾"][thirteenAssign[i]]||"";
  return '<span class="thirteen-card">'+cardHTML(c,thirteenAssign[i]>=0,false,'onclick="cycleThirteen('+i+')"')+
   (tag?'<span class="assign-tag">'+tag+"</span>":"")+"</span>";}).join("")+"</div>";
 h+='<p class="msg">頭道 '+counts[0]+'/3 · 中道 '+counts[1]+'/5 · 尾道 '+counts[2]+'/5</p>';
 var rows=thirteenCurrentRows();
 if(rows)h+='<p class="msg">'+(thirteenFoul(rows)?"⚠️ 倒水！這樣提交會全賠":
   "牌型：頭 "+evalRow(rows[0]).label+" / 中 "+evalRow(rows[1]).label+" / 尾 "+evalRow(rows[2]).label)+"</p>";
 h+='<div class="row-btns"><button onclick="autoThirteen()">🤖 自動擺牌建議</button>'+
  '<button onclick="clearThirteen()">清除</button>'+
  '<button class="btn-gold" '+(rows?"":"disabled")+' onclick="submitThirteen()">✅ 確認擺牌</button></div>';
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
 if(g.stage==="pick"){
  var myPick=g.picks[myId];
  var h='<p class="hint">兩人各選一張牌：較大者先手；同色時較大者持有該色，不同色各持選到的顏色。同樣大小重新選牌。</p>';
  h+='<div class="hand">'+g.pickCards.map(function(c,i){
   var taken=state.players.some(function(p){return g.picks[p.id]===i&&p.id!==myId;});
   return '<button class="pcard back'+(myPick===i?" sel":"")+'" '+
    (myPick==null&&!taken?'onclick="SFX.card();sendAction({kind:\'pick\',i:'+i+'})"':"disabled")+">🌑</button>";
  }).join("")+"</div>";
  h+='<p class="msg">'+(myPick!=null?"你已選牌，等待對方…":"請選一張牌")+"</p>";
  return h;}
 var myColor=g.colors[myId];
 var legal=myTurn()?darkMoves(g.board,myColor):[];
 var hints=selectedDark?legal.filter(function(m){
  return m.kind==="move"&&m.fx===selectedDark[0]&&m.fy===selectedDark[1];}):[];
 var h2="";
 if(g.pickReveal)h2+='<p class="hint">選牌：'+state.players.map(function(p,i){
  var c=g.pickReveal[i];return esc(p.name)+" "+(c.c==="r"?"紅":"黑")+DARK_NAME[c.c][c.t];}).join(" vs ")+"</p>";
 h2+='<div class="board-dark">';
 for(var y=0;y<4;y++)for(var x=0;x<8;x++){var p=g.board[y][x];
  var isHint=hints.some(function(m){return m.tx===x&&m.ty===y;});
  if(!p)h2+='<button class="dark-cell empty'+(isHint?" hint-move":"")+'" onclick="darkClick('+x+","+y+')"></button>';
  else if(!p.faceUp)h2+='<button class="dark-cell back'+(isHint?" hint-move":"")+'" onclick="darkClick('+x+","+y+')">🌑</button>';
  else h2+='<button class="dark-cell '+p.c+
   (selectedDark&&selectedDark[0]===x&&selectedDark[1]===y?" sel":"")+
   (isHint?" hint-move":"")+'" onclick="darkClick('+x+","+y+')">'+DARK_NAME[p.c][p.t]+"</button>";}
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
   '" class="ck-cell'+(isDest?" dest":"")+'" onclick="checkersClick('+p.q+","+p.r+')"/>';
  if(occ!=null)h+='<circle cx="'+xy[0].toFixed(1)+'" cy="'+xy[1].toFixed(1)+
   '" r="'+(scale*0.36).toFixed(1)+'" class="ck-piece seat-fill-'+occ+(isSel?" sel":"")+
   '" onclick="checkersClick('+p.q+","+p.r+')"/>';});
 h+="</svg></div>";
 h+='<p class="hint">點自己的棋子再點目的地；可連跳。全部到達對角依名次結算（第1名得分最高）。</p>';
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
   (myTurn()&&!c?'onclick="SFX.card();sendAction({kind:\'move\',x:'+x+',y:'+y+'})"':"disabled")+
   ' aria-label="'+(x+1)+","+(y+1)+'"></button>';}
 h+="</div></div>";
 h+='<p class="hint">中國規則數子，黑貼 3 又 3/4 子；禁著點與劫爭（同形禁著）自動判定。雙方連續停一手終局數子。</p>';
 if(myTurn())h+='<div class="row-btns"><button onclick="sendAction({kind:\'pass\'})">停一手（Pass）</button></div>';
 if(g.score)h+='<p class="msg">黑 '+g.score.black+' 子 · 白 '+g.score.white+' 子</p>';
 return h;}
/* ---------- 電視觀戰 ---------- */
function renderTV(){var g=state.game;
 var ranked=state.players.slice().sort(function(a,b){return b.chips-a.chips;});
 var h='<div class="tv-layout"><div class="tv-main panel wide">';
 if(state.phase==="lobby"||!g){
  h+='<h2 class="tv-title">📺 棋牌對戰觀戰</h2><p class="msg tv-msg">房間 '+esc(state.roomCode)+
   " · "+esc(state.message)+'</p><p class="msg">等待主持人開始遊戲…</p>';}
 else{var def=gameDef(g.type);
  h+='<h2 class="tv-title">'+def.emoji+" "+def.name+"（第 "+state.round+' 局）</h2>'+
   '<p class="msg tv-msg">'+esc(state.message)+'</p>'+gameBoardHTML(g);}
 h+='</div><aside class="tv-side panel"><h2>🪙 籌碼排行</h2>'+
  ranked.map(function(p,i){return '<div class="player-row'+(g&&g.turn===p.id?" turn":"")+
   '"><span>'+(i+1)+". "+p.emoji+" "+esc(p.name)+
   (g&&g.turn===p.id?" 👈 輪到":"")+'</span><span class="chips">🪙 '+p.chips+"</span></div>";}).join("")+
  '<p class="hint">房間 '+esc(state.roomCode)+' · 唯讀觀戰，秘密牌面不顯示</p>'+
  '<button class="big-btn" onclick="location.href=location.pathname">離開觀戰</button></aside></div>';
 $("app").innerHTML=h;}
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
