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

var myId="p"+Math.random().toString(36).slice(2,10),myName="",role=null,peer=null,hostConn=null,guestConns={};
var state=null,myHand=null,selectedCards=[],selectedXQ=null,settings={game:"big2",aiLevel:"normal",timer:20,dealerRounds:3};
var hostHands={},hostDeck=[],hostPosts={},aiTimer=null,turnDeadline=0,tickTimer=null;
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
function publicState(){return JSON.parse(JSON.stringify(state));}
function broadcast(){if(role!=="host")return;var s=publicState();
 Object.keys(guestConns).forEach(function(id){try{guestConns[id].send({type:"state",state:s});}catch(e){}});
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
  conn.on("close",function(){var p=playerById(conn._pid);if(p){p.online=false;
   if(state.phase==="game")p.auto=true;state.message=p.name+" 斷線，AI 代打中";broadcast();scheduleAI();}});});
 peer.on("error",function(e){toast("連線錯誤："+e.type);});}
function hostOnMsg(conn,msg){if(msg.type==="join"){conn._pid=msg.id;guestConns[msg.id]=conn;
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
 if(humans.length>def.players){toast(def.name+" 最多 "+def.players+" 人");return;}
 var aiNames=["AI 小明","AI 阿花","AI 老王","AI 小美"];
 while(state.players.length<def.players)
  state.players.push(newPlayer("ai"+Math.random().toString(36).slice(2,8),aiNames[state.players.length%4],true,settings.aiLevel));
 state.players.forEach(function(p){if(p.isAI)p.aiLevel=settings.aiLevel;});
 state.settings=settings;state.phase="game";state.round=(state.round||0)+1;
 hostHands={};myHand=null;selectedCards=[];selectedXQ=null;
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
 else if(["blackjack","dragon","niu"].indexOf(g.type)>=0){startBettingRound();}
 sendAllPrivate();armTimer();broadcast();scheduleAI();}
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
 if(a.kind==="surrender"){if(["ttt","gomoku","xiangqi"].indexOf(g.type)>=0){
   var other=state.players.filter(function(p){return p.id!==pid;})[0];
   var amt=g.type==="ttt"?20:g.type==="gomoku"?30:50;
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
/* ---------- AI ---------- */
function isAITurn(p){return p&&(p.isAI||p.auto);}
function scheduleAI(){if(role!=="host"||!state||state.phase!=="game")return;
 clearTimeout(aiTimer);aiTimer=setTimeout(aiStep,650);}
function aiStep(){if(role!=="host"||!state||state.phase!=="game")return;var g=state.game;if(!g||g.over)return;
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
  handleAction(p.id,{kind:"open",guess:posts[0].r>=7?"small":"big"});}}
/* ---------- 計時 ---------- */
function armTimer(){turnDeadline=Date.now()+settings.timer*1000;
 clearInterval(tickTimer);tickTimer=setInterval(function(){
  var el=$("timer");if(el&&state&&state.game&&!state.game.over&&state.game.turn){
   var left=Math.max(0,Math.ceil((turnDeadline-Date.now())/1000));
   el.textContent="⏱️ 剩餘 "+left+" 秒";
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
  return '<div class="player-row'+(g&&g.turn===p.id?" turn":"")+'"><span>'+p.emoji+" "+esc(p.name)+
   (p.id===myId?"（你）":"")+(p.isAI?' <span class="badge">AI '+({easy:"簡單",normal:"普通",hard:"困難"})[p.aiLevel]+'</span>':"")+
   (p.auto&&!p.isAI?' <span class="badge">AI代打中</span>':"")+(p.online?"":' <span class="badge">斷線</span>')+
   extra+'</span><span class="chips">🪙 '+p.chips+'</span></div>';}).join("");}
function renderEntry(){var params=new URLSearchParams(location.search);var room=params.get("room")||"";
 $("app").innerHTML='<div class="panel"><label class="lab">① 你的名字</label>'+
 '<input type="text" id="nameInput" maxlength="10" value="玩家'+(100+Math.floor(Math.random()*900))+'">'+
 '<div class="two"><div><label class="lab">👑 我是主持人</label>'+
 '<button class="btn-red big-btn" onclick="createRoom()">開房間</button>'+
 '<button class="big-btn" onclick="soloPlay()">🤖 單人對 AI（免開房）</button></div>'+
 '<div><label class="lab">🎴 加入朋友的房間</label>'+
 '<input type="text" id="roomInput" inputmode="numeric" maxlength="6" placeholder="6 位數字房間碼" value="'+esc(room)+'">'+
 '<button class="btn-green big-btn" onclick="joinRoom()">加入房間</button></div></div>'+
 '<p class="hint">籌碼制：每人起始 300，輸光自動補碼。人數不足 AI 補位，忙碌時可開 AI 代打（普通強度）。</p></div>';}
function readName(){myName=($("nameInput").value||"").trim()||"玩家";return myName;}
function createRoom(){readName();var code=String(100000+Math.floor(Math.random()*900000));hostCreate(code);}
function soloPlay(){readName();role="host";state={phase:"lobby",roomCode:"SOLO",hostId:myId,
 players:[newPlayer(myId,myName,false)],settings:settings,game:null,
 message:"單人模式：選一款遊戲，AI 自動補位 🤖",round:0,dealerIdx:0,dealerRoundCount:0};render();}
function joinRoom(){readName();var code=($("roomInput").value||"").trim();
 if(!/^\d{6}$/.test(code)){toast("請輸入 6 位數字房間碼");return;}guestJoin(code);}
function shareLink(){var url=location.origin+location.pathname+"?room="+state.roomCode+"&openExternalBrowser=1";
 if(navigator.clipboard)navigator.clipboard.writeText(url).then(function(){toast("邀請連結已複製 📋");});
 else prompt("複製邀請連結",url);}
function render(){if(!state){renderEntry();return;}
 if(state.phase==="lobby")renderLobby();else renderGame();}
function segHTML(label,key,opts){return '<label class="lab">'+label+'</label><div class="seg">'+
 opts.map(function(o){return '<button class="'+(String(settings[key])===String(o[0])?"sel":"")+
  '" onclick="setSetting(\''+key+'\',\''+o[0]+'\')">'+o[1]+'</button>';}).join("")+"</div>";}
function setSetting(k,v){if(k==="timer"||k==="dealerRounds")v=+v;settings[k]=v;
 if(role==="host"){state.settings=settings;broadcast();}else render();}
function renderLobby(){var isHost=role==="host";
 $("app").innerHTML='<div class="panel wide"><h2>🎴 房間 '+esc(state.roomCode)+'</h2>'+
 '<p class="msg">'+esc(state.message)+'</p>'+playersHTML()+
 (state.roomCode!=="SOLO"?'<button class="big-btn" onclick="shareLink()">📋 複製邀請連結</button>':"")+
 '<label class="lab">選擇遊戲</label><div class="mode-grid">'+
 CHESS_GAMES.map(function(g){return '<button class="'+(settings.game===g.id?"sel":"")+
  '" onclick="setSetting(\'game\',\''+g.id+'\')">'+g.emoji+" "+g.name+"（"+g.players+"人）<small>"+g.desc+"</small></button>";}).join("")+"</div>"+
 segHTML("AI 強度（補位）","aiLevel",[["easy","簡單"],["normal","普通"],["hard","困難"]])+
 segHTML("每步計時（逾時 AI 代走）","timer",[[15,"15 秒"],[20,"20 秒"],[30,"30 秒"]])+
 segHTML("輪莊：幾輪換莊（21點/射龍門/妞妞）","dealerRounds",[[1,"每輪"],[3,"3 輪"],[5,"5 輪"]])+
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
  if(["ttt","gomoku","xiangqi"].indexOf(g.type)>=0)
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
renderEntry();
