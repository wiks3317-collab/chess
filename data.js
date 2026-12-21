/* 棋牌對戰：規則引擎（純函式，可單元測試） */
"use strict";
var CHESS_GAMES=[
 {id:"ttt",name:"9 宮格圈圈叉叉",emoji:"⭕",players:2,desc:"三連線獲勝，贏家得 20 籌碼"},
 {id:"gomoku",name:"五子棋",emoji:"⚫",players:2,desc:"15×15 先連五子獲勝，贏家得 30 籌碼"},
 {id:"xiangqi",name:"全盤象棋",emoji:"♟️",players:2,desc:"完整規則，將死/困斃獲勝，贏家得 50 籌碼"},
 {id:"big2",name:"大老二",emoji:"🃏",players:4,desc:"梅花3先出、一條龍最大，依剩餘張數結算"},
 {id:"blackjack",name:"21 點",emoji:"🂡",players:4,desc:"輪莊、莊家17停、黑傑克1.5倍、過五關"},
 {id:"dragon",name:"射龍門",emoji:"🐉",players:4,desc:"底池制無莊家，輪流拿門柱射/不射；同點猜大小，底池歸零或有人輸光結束"},
 {id:"niu",name:"妞妞",emoji:"🐮",players:4,desc:"輪莊，牛牛3倍、五公/四炸特殊牌型"},
 {id:"thirteen",name:"13 支",emoji:"🎴",players:4,desc:"擺頭/中/尾三道比牌，特殊牌型加分，打槍/全壘打"},
 {id:"darkchess",name:"半盤暗棋",emoji:"🌑",players:2,desc:"4×8 暗棋，選牌定先手與顏色，炮隔子跳吃"},
 {id:"checkers",name:"跳棋",emoji:"⭐",players:6,minPlayers:2,playersLabel:"2–6",desc:"六角星棋盤連跳，先到對角名次結算"},
 {id:"mjtw",name:"台麻 16 張",emoji:"🀄",players:4,desc:"完整台數、補花可選、1台=10籌碼"},
 {id:"mjhk",name:"港麻 13 張",emoji:"🀅",players:4,desc:"3番起糊、上限13番、1番=10籌碼"},
 {id:"mjus",name:"美麻 16 張",emoji:"🇺🇸",players:4,desc:"台麻基礎＋開局傳牌（必傳一次、莊家決定第二次）"},
 {id:"go",name:"圍棋",emoji:"⚪",players:2,desc:"主持人選 9/13/19 路，中國規則數子，黑貼 3 又 3/4 子"}
];
function shuffleArr(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
function makeDeck(withJoker){var d=[];for(var s=0;s<4;s++)for(var r=1;r<=13;r++)d.push({s:s,r:r});if(withJoker)d.push({s:4,r:0});return shuffleArr(d);}
var SUITS=["♣","♦","♥","♠"],SUIT_NAMES=["梅花","方塊","紅心","黑桃"];
function rankLabel(r){return r===1?"A":r===11?"J":r===12?"Q":r===13?"K":String(r);}
function cardLabel(c){return c.r===0?"鬼牌":SUITS[c.s]+rankLabel(c.r);}

/* ===== 圈圈叉叉 ===== */
var TTT_LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function tttWinner(b){for(var i=0;i<8;i++){var L=TTT_LINES[i];if(b[L[0]]&&b[L[0]]===b[L[1]]&&b[L[1]]===b[L[2]])return b[L[0]];}return b.every(function(x){return x;})?"draw":null;}
function tttMinimax(b,me,turn){var w=tttWinner(b);if(w===me)return 10;if(w==="draw")return 0;if(w)return -10;
 var best=turn===me?-99:99;for(var i=0;i<9;i++)if(!b[i]){b[i]=turn;var v=tttMinimax(b,me,turn==="X"?"O":"X");b[i]="";best=turn===me?Math.max(best,v):Math.min(best,v);}return best;}
function tttAI(b,me,level){var empty=[];b.forEach(function(x,i){if(!x)empty.push(i);});if(!empty.length)return -1;
 if(level==="easy")return empty[Math.floor(Math.random()*empty.length)];
 var foe=me==="X"?"O":"X",i;
 for(i=0;i<empty.length;i++){b[empty[i]]=me;var w=tttWinner(b)===me;b[empty[i]]="";if(w)return empty[i];}
 for(i=0;i<empty.length;i++){b[empty[i]]=foe;var w2=tttWinner(b)===foe;b[empty[i]]="";if(w2)return empty[i];}
 if(level==="normal"){if(!b[4])return 4;var corners=empty.filter(function(x){return [0,2,6,8].indexOf(x)>=0;});
   return corners.length?corners[Math.floor(Math.random()*corners.length)]:empty[0];}
 var best=-99,bm=empty[0];empty.forEach(function(m){b[m]=me;var v=tttMinimax(b,me,foe);b[m]="";if(v>best){best=v;bm=m;}});return bm;}

/* ===== 五子棋 ===== */
function gomokuWin(b,x,y,p){var dirs=[[1,0],[0,1],[1,1],[1,-1]];
 for(var d=0;d<4;d++){var cnt=1;for(var s=-1;s<=1;s+=2){var nx=x,ny=y;
  while(true){nx+=dirs[d][0]*s;ny+=dirs[d][1]*s;if(nx<0||ny<0||nx>=15||ny>=15||b[ny][nx]!==p)break;cnt++;}}
  if(cnt>=5)return true;}return false;}
function gomokuScoreAt(b,x,y,p){var dirs=[[1,0],[0,1],[1,1],[1,-1]],total=0;
 dirs.forEach(function(d){var cnt=1,open=0;
  [-1,1].forEach(function(s){var nx=x,ny=y;
   while(true){nx+=d[0]*s;ny+=d[1]*s;if(nx<0||ny<0||nx>=15||ny>=15)break;
    if(b[ny][nx]===p)cnt++;else{if(!b[ny][nx])open++;break;}}});
  total+=cnt>=5?1000000:cnt===4?(open===2?100000:10000):cnt===3?(open===2?5000:500):cnt===2?(open===2?200:20):open*2;});
 return total;}
function gomokuAI(b,me,level){var foe=me==="B"?"W":"B",cands=[];
 for(var y=0;y<15;y++)for(var x=0;x<15;x++){if(b[y][x])continue;
  var near=false;for(var dy=-2;dy<=2&&!near;dy++)for(var dx=-2;dx<=2;dx++){
   var nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<15&&ny<15&&b[ny][nx]){near=true;break;}}
  if(near)cands.push([x,y]);}
 if(!cands.length)return [7,7];
 if(level==="easy"&&Math.random()<0.7)return cands[Math.floor(Math.random()*cands.length)];
 var defW=level==="hard"?1.05:0.9,best=-1,bm=cands[0];
 cands.forEach(function(c){var v=gomokuScoreAt(b,c[0],c[1],me)+gomokuScoreAt(b,c[0],c[1],foe)*defW+Math.random()*3;
  if(v>best){best=v;bm=c;}});return bm;}

/* ===== 象棋 ===== */
/* 棋子: {t:'K|R|N|B|A|C|P', c:'r|b'} 盤面 10列x9行, 紅在下 */
function xqInitial(){var b=Array.from({length:10},function(){return Array(9).fill(null);});
 var back=["R","N","B","A","K","A","B","N","R"];
 back.forEach(function(t,x){b[0][x]={t:t,c:"b"};b[9][x]={t:t,c:"r"};});
 [1,7].forEach(function(x){b[2][x]={t:"C",c:"b"};b[7][x]={t:"C",c:"r"};});
 [0,2,4,6,8].forEach(function(x){b[3][x]={t:"P",c:"b"};b[6][x]={t:"P",c:"r"};});
 return b;}
function xqClone(b){return b.map(function(r){return r.map(function(p){return p?{t:p.t,c:p.c}:null;});});}
function xqInPalace(c,x,y){return x>=3&&x<=5&&(c==="r"?y>=7:y<=2);}
function xqPseudoMoves(b,x,y){var p=b[y][x];if(!p)return[];var ms=[];
 function add(nx,ny){if(nx<0||ny<0||nx>8||ny>9)return false;var q=b[ny][nx];
  if(!q){ms.push([nx,ny]);return true;}if(q.c!==p.c)ms.push([nx,ny]);return false;}
 var dirs=[[1,0],[-1,0],[0,1],[0,-1]],i;
 if(p.t==="K"){dirs.forEach(function(d){var nx=x+d[0],ny=y+d[1];if(xqInPalace(p.c,nx,ny))add(nx,ny);});
  /* 飛將 */
  var dy=p.c==="r"?-1:1,ny=y+dy;while(ny>=0&&ny<=9){var q=b[ny][x];if(q){if(q.t==="K"&&q.c!==p.c)ms.push([x,ny]);break;}ny+=dy;}}
 else if(p.t==="A"){[[1,1],[1,-1],[-1,1],[-1,-1]].forEach(function(d){var nx=x+d[0],ny=y+d[1];if(xqInPalace(p.c,nx,ny))add(nx,ny);});}
 else if(p.t==="B"){[[2,2],[2,-2],[-2,2],[-2,-2]].forEach(function(d){var nx=x+d[0],ny=y+d[1];
   if(p.c==="r"&&ny<5)return;if(p.c==="b"&&ny>4)return;
   if(nx<0||nx>8||ny<0||ny>9)return;if(b[y+d[1]/2][x+d[0]/2])return;add(nx,ny);});}
 else if(p.t==="N"){[[1,2],[1,-2],[-1,2],[-1,-2],[2,1],[2,-1],[-2,1],[-2,-1]].forEach(function(d){
   var lx=x+(Math.abs(d[0])===2?d[0]/2:0),ly=y+(Math.abs(d[1])===2?d[1]/2:0);
   if(lx>=0&&lx<=8&&ly>=0&&ly<=9&&b[ly][lx])return;add(x+d[0],y+d[1]);});}
 else if(p.t==="R"){dirs.forEach(function(d){var nx=x,ny=y;while(true){nx+=d[0];ny+=d[1];if(!add(nx,ny))break;}});}
 else if(p.t==="C"){dirs.forEach(function(d){var nx=x,ny=y,screen=false;
   while(true){nx+=d[0];ny+=d[1];if(nx<0||ny<0||nx>8||ny>9)break;var q=b[ny][nx];
    if(!screen){if(!q)ms.push([nx,ny]);else screen=true;}
    else{if(q){if(q.c!==p.c)ms.push([nx,ny]);break;}}}});}
 else if(p.t==="P"){var f=p.c==="r"?-1:1;add(x,y+f);
  var crossed=p.c==="r"?y<=4:y>=5;if(crossed){add(x-1,y);add(x+1,y);}}
 return ms;}
function xqKingPos(b,c){for(var y=0;y<10;y++)for(var x=0;x<9;x++){var p=b[y][x];if(p&&p.t==="K"&&p.c===c)return[x,y];}return null;}
function xqInCheck(b,c){var k=xqKingPos(b,c);if(!k)return true;
 for(var y=0;y<10;y++)for(var x=0;x<9;x++){var p=b[y][x];if(!p||p.c===c)continue;
  var ms=xqPseudoMoves(b,x,y);for(var i=0;i<ms.length;i++)if(ms[i][0]===k[0]&&ms[i][1]===k[1])return true;}
 return false;}
function xqLegalMoves(b,c){var out=[];
 for(var y=0;y<10;y++)for(var x=0;x<9;x++){var p=b[y][x];if(!p||p.c!==c)continue;
  xqPseudoMoves(b,x,y).forEach(function(m){var nb=xqClone(b);nb[m[1]][m[0]]=nb[y][x];nb[y][x]=null;
   if(!xqInCheck(nb,c))out.push({fx:x,fy:y,tx:m[0],ty:m[1]});});}
 return out;}
function xqApply(b,m){var nb=xqClone(b);nb[m.ty][m.tx]=nb[m.fy][m.fx];nb[m.fy][m.fx]=null;return nb;}
var XQ_VAL={K:100000,R:600,N:270,C:300,B:120,A:120,P:60};
function xqEval(b,me){var s=0;for(var y=0;y<10;y++)for(var x=0;x<9;x++){var p=b[y][x];if(!p)continue;
 var v=XQ_VAL[p.t];if(p.t==="P"){var crossed=p.c==="r"?y<=4:y>=5;if(crossed)v+=60;}
 s+=p.c===me?v:-v;}return s;}
function xqSearch(b,me,turn,depth,alpha,beta){var moves=xqLegalMoves(b,turn);
 if(!moves.length)return turn===me?-99999+ (3-depth):99999-(3-depth);
 if(depth===0)return xqEval(b,me);
 moves.sort(function(a,c){var va=b[a.ty][a.tx]?XQ_VAL[b[a.ty][a.tx].t]:0,vc=b[c.ty][c.tx]?XQ_VAL[b[c.ty][c.tx].t]:0;return vc-va;});
 var foe=turn==="r"?"b":"r",i,v;
 if(turn===me){var best=-Infinity;for(i=0;i<moves.length;i++){v=xqSearch(xqApply(b,moves[i]),me,foe,depth-1,alpha,beta);
   best=Math.max(best,v);alpha=Math.max(alpha,v);if(alpha>=beta)break;}return best;}
 var best2=Infinity;for(i=0;i<moves.length;i++){v=xqSearch(xqApply(b,moves[i]),me,foe,depth-1,alpha,beta);
  best2=Math.min(best2,v);beta=Math.min(beta,v);if(alpha>=beta)break;}return best2;}
function xqAI(b,me,level){var moves=xqLegalMoves(b,me);if(!moves.length)return null;
 if(level==="easy")return moves[Math.floor(Math.random()*moves.length)];
 var depth=level==="hard"?2:1,foe=me==="r"?"b":"r",best=-Infinity,bm=moves[0];
 moves.forEach(function(m){var v=depth===1?xqEval(xqApply(b,m),me):xqSearch(xqApply(b,m),me,foe,depth-1,-Infinity,Infinity);
  v+=Math.random()*5;if(v>best){best=v;bm=m;}});return bm;}
var XQ_NAME={r:{K:"帥",R:"俥",N:"傌",B:"相",A:"仕",C:"炮",P:"兵"},
             b:{K:"將",R:"車",N:"馬",B:"象",A:"士",C:"炮",P:"卒"}};

/* ===== 大老二 ===== */
function big2Val(c){var r=c.r===2?15:c.r===1?14:c.r;return r*4+c.s;} /* 2最大,花色黑桃最大 */
function big2Sort(hand){return hand.slice().sort(function(a,b){return big2Val(a)-big2Val(b);});}
var BIG2_STRAIGHTS=[[3,4,5,6,7],[4,5,6,7,8],[5,6,7,8,9],[6,7,8,9,10],[7,8,9,10,11],
 [8,9,10,11,12],[9,10,11,12,13],[10,11,12,13,1],[11,12,13,1,2]];
function big2Classify(cards){if(!cards||!cards.length)return null;
 var cs=big2Sort(cards),n=cs.length,ranks=cs.map(function(c){return c.r;});
 var counts={};ranks.forEach(function(r){counts[r]=(counts[r]||0)+1;});
 var groups=Object.keys(counts).map(function(r){return{r:+r,n:counts[r]};});
 if(n===1)return{type:"single",label:"單張",power:big2Val(cs[0])};
 if(n===2&&groups.length===1)return{type:"pair",label:"對子",power:big2Val(cs[1])};
 if(n===3&&groups.length===1)return{type:"triple",label:"三條",power:big2Val(cs[2])};
 if(n!==5)return null;
 var flush=cs.every(function(c){return c.s===cs[0].s;});
 var sortedRanks=ranks.slice().sort(function(a,b){return a-b;});
 var straightIdx=-1;
 BIG2_STRAIGHTS.forEach(function(s,i){var ss=s.slice().sort(function(a,b){return a-b;});
  if(JSON.stringify(ss)===JSON.stringify(sortedRanks))straightIdx=i;});
 var maxCard=cs[cs.length-1];
 if(straightIdx>=0&&flush)return{type:"straightFlush",label:"同花順",power:5000+straightIdx*10+maxCard.s};
 var four=groups.filter(function(g){return g.n===4;})[0];
 if(four)return{type:"four",label:"鐵支",power:4000+(four.r===2?15:four.r===1?14:four.r)};
 var three=groups.filter(function(g){return g.n===3;})[0];
 var pair=groups.filter(function(g){return g.n===2;})[0];
 if(three&&pair)return{type:"fullHouse",label:"葫蘆",power:3000+(three.r===2?15:three.r===1?14:three.r)};
 if(flush)return{type:"flush",label:"同花",power:2000+big2Val(maxCard)};
 if(straightIdx>=0)return{type:"straight",label:"順子",power:1000+straightIdx*10+maxCard.s};
 return null;}
function big2Beats(cards,last){var c=big2Classify(cards);if(!c)return false;if(!last)return true;
 if(cards.length!==last.cards.length)return false;return c.power>last.power;}
function big2Dragon(hand){var ranks={};hand.forEach(function(c){ranks[c.r]=1;});
 for(var r=1;r<=13;r++)if(!ranks[r])return false;return true;}
function combos(arr,k){var out=[];(function rec(start,cur){if(cur.length===k){out.push(cur.slice());return;}
 for(var i=start;i<arr.length;i++){cur.push(arr[i]);rec(i+1,cur);cur.pop();}})(0,[]);return out;}
function big2Candidates(hand){var out=[];[1,2,3,5].forEach(function(k){
 if(hand.length>=k)combos(hand,k).forEach(function(c){var cl=big2Classify(c);if(cl)out.push({cards:c,power:cl.power,type:cl.type});});});
 return out.sort(function(a,b){return a.power-b.power;});}
function big2AI(hand,last,level,mustClub3){var cands=big2Candidates(hand);
 if(mustClub3)cands=cands.filter(function(c){return c.cards.some(function(x){return x.s===0&&x.r===3;});});
 if(last)cands=cands.filter(function(c){return big2Beats(c.cards,last);});
 if(!cands.length)return null;
 if(level==="easy"&&Math.random()<0.4)return cands[Math.floor(Math.random()*Math.min(5,cands.length))].cards;
 /* 普通/困難:優先出能一次出完、其次最小牌型;困難保留2與鐵支 */
 var finish=cands.filter(function(c){return c.cards.length===hand.length;});
 if(finish.length)return finish[0].cards;
 if(level==="hard"&&last){var cheap=cands.filter(function(c){return c.type!=="four"&&c.type!=="straightFlush";});
  if(cheap.length)cands=cheap;}
 /* 領出時優先出多張牌型減少手牌 */
 if(!last){var multi=cands.filter(function(c){return c.cards.length>=3;});
  if(multi.length&&level!=="easy")return multi[0].cards;}
 return cands[0].cards;}

/* ===== 21點 / 射龍門 / 妞妞 ===== */
function bjValue(cards){var sum=0,aces=0;cards.forEach(function(c){if(c.r===1){aces++;sum+=11;}
 else sum+=Math.min(c.r,10);});while(sum>21&&aces>0){sum-=10;aces--;}return sum;}
function bjIsBlackjack(cards){return cards.length===2&&bjValue(cards)===21;}
function dragonResult(post1,post2,third,guess){ /* guess: 'big'|'small'|null */
 var a=Math.min(post1,post2),b=Math.max(post1,post2);
 if(a===b){if(third===a)return{result:"triple",mult:-3,label:"同牌開出同點，賠3倍"};
  var win=guess==="big"?third>a:third<a;
  return win?{result:"win",mult:1,label:"猜中大小"}:{result:"lose",mult:-1,label:"猜錯大小"};}
 if(third===a||third===b)return{result:"post",mult:-2,label:"撞柱，賠2倍"};
 if(third>a&&third<b)return{result:"win",mult:1,label:"射中龍門"};
 return{result:"lose",mult:-1,label:"開在門外"};}
function dragonOdds(post1,post2,guess){ /* A=1、K=13，不循環；只依自己的門柱估算剩餘 50 張 */
 var counts={};for(var r=1;r<=13;r++)counts[r]=4;
 counts[post1]--;counts[post2]--;
 var a=Math.min(post1,post2),b=Math.max(post1,post2),win=0,lose=0,post=0,triple=0;
 if(a===b){
  if(guess!=="big"&&guess!=="small")guess=a<=7?"big":"small";
  for(var r2=1;r2<=13;r2++){
   if(r2===a)triple+=counts[r2];
   else if(guess==="big"?r2>a:r2<a)win+=counts[r2];
   else lose+=counts[r2];}
 }else{
  guess=null;
  for(var r3=1;r3<=13;r3++){
   if(r3===a||r3===b)post+=counts[r3];
   else if(r3>a&&r3<b)win+=counts[r3];
   else lose+=counts[r3];}
 }
 return{guess:guess,win:win,lose:lose,post:post,triple:triple,
  ev:(win-lose-2*post-3*triple)/50,gap:Math.max(0,b-a-1)};}
function dragonAI(post1,post2,level,chips){
 if(!chips||chips<=0)return{shoot:false,amt:0,guess:null,ev:-1};
 var odds=dragonOdds(post1,post2,null);
 var threshold=level==="easy"?-0.25:level==="hard"?0.08:0;
 if(odds.ev<=threshold)return{shoot:false,amt:0,guess:odds.guess,ev:odds.ev};
 var amt=odds.ev>=0.5?100:odds.ev>=0.25?50:odds.ev>=0.1?20:10;
 if(level==="easy")amt=Math.min(amt,20);
 else if(level!=="hard")amt=Math.min(amt,50);
 return{shoot:true,amt:Math.min(amt,chips),guess:odds.guess,ev:odds.ev};}
function niuEval(cards){var vals=cards.map(function(c){return Math.min(c.r,10);});
 var face=cards.every(function(c){return c.r>=11;});
 var counts={};cards.forEach(function(c){counts[c.r]=(counts[c.r]||0)+1;});
 var four=Object.keys(counts).some(function(r){return counts[r]===4;});
 if(face)return{niu:13,mult:5,label:"五公"};
 if(four)return{niu:12,mult:4,label:"四炸"};
 var best=-1;
 combos([0,1,2,3,4],3).forEach(function(idx){
  var s=idx.reduce(function(a,i){return a+vals[i];},0);
  if(s%10===0){var rest=[0,1,2,3,4].filter(function(i){return idx.indexOf(i)<0;});
   var n=(vals[rest[0]]+vals[rest[1]])%10;best=Math.max(best,n===0?10:n);}});
 if(best<0)return{niu:0,mult:1,label:"沒牛"};
 return{niu:best,mult:best===10?3:best>=7?2:1,label:best===10?"牛牛":"牛"+best};}
function niuCompare(aCards,bCards){var a=niuEval(aCards),b=niuEval(bCards);
 if(a.niu!==b.niu)return a.niu>b.niu?1:-1;
 var am=Math.max.apply(null,aCards.map(big2Val)),bm=Math.max.apply(null,bCards.map(big2Val));
 return am>bm?1:am<bm?-1:0;}

/* ===== 13 支 ===== */
function pokerRankVal(r){return r===1?14:r;}
function evalRow3(cards){var rs=cards.map(function(c){return pokerRankVal(c.r);}).sort(function(a,b){return b-a;});
 var counts={};rs.forEach(function(r){counts[r]=(counts[r]||0)+1;});
 var groups=Object.keys(counts).map(function(r){return{r:+r,n:counts[r]};})
  .sort(function(a,b){return b.n-a.n||b.r-a.r;});
 if(groups[0].n===3)return{cat:3,label:"三條",power:[3,groups[0].r]};
 if(groups[0].n===2)return{cat:1,label:"一對",power:[1,groups[0].r,groups[1].r]};
 return{cat:0,label:"散牌",power:[0].concat(rs)};}
function evalRow5(cards){var rs=cards.map(function(c){return pokerRankVal(c.r);});
 var flush=cards.every(function(c){return c.s===cards[0].s;});
 var uniq=Array.from(new Set(rs)).sort(function(a,b){return b-a;});
 var straightHigh=0;
 if(uniq.length===5){if(uniq[0]-uniq[4]===4)straightHigh=uniq[0];
  else if(JSON.stringify(uniq)==="[14,5,4,3,2]")straightHigh=5;}
 var counts={};rs.forEach(function(r){counts[r]=(counts[r]||0)+1;});
 var groups=Object.keys(counts).map(function(r){return{r:+r,n:counts[r]};})
  .sort(function(a,b){return b.n-a.n||b.r-a.r;});
 var tb=groups.map(function(g){return g.r;});
 if(straightHigh&&flush)return{cat:8,label:"同花順",power:[8,straightHigh]};
 if(groups[0].n===4)return{cat:7,label:"鐵支",power:[7].concat(tb)};
 if(groups[0].n===3&&groups[1].n===2)return{cat:6,label:"葫蘆",power:[6].concat(tb)};
 if(flush)return{cat:5,label:"同花",power:[5].concat(rs.slice().sort(function(a,b){return b-a;}))};
 if(straightHigh)return{cat:4,label:"順子",power:[4,straightHigh]};
 if(groups[0].n===3)return{cat:3,label:"三條",power:[3].concat(tb)};
 if(groups[0].n===2&&groups[1].n===2)return{cat:2,label:"兩對",power:[2].concat(tb)};
 if(groups[0].n===2)return{cat:1,label:"一對",power:[1].concat(tb)};
 return{cat:0,label:"散牌",power:[0].concat(rs.slice().sort(function(a,b){return b-a;}))};}
function cmpPower(a,b){var n=Math.max(a.length,b.length);
 for(var i=0;i<n;i++){var d=(a[i]||0)-(b[i]||0);if(d)return d>0?1:-1;}return 0;}
function evalRow(cards){return cards.length===3?evalRow3(cards):evalRow5(cards);}
function thirteenFoul(rows){var f=evalRow3(rows[0]),m=evalRow5(rows[1]),b=evalRow5(rows[2]);
 return cmpPower(f.power,m.power)>0||cmpPower(m.power,b.power)>0;}
function thirteenDragon(hand){var ranks={};hand.forEach(function(c){ranks[c.r]=1;});
 for(var r=1;r<=13;r++)if(!ranks[r])return 0;
 return hand.every(function(c){return c.s===hand[0].s;})?2:1;}
function thirteenBonus(rows){var bonus=0,labels=[];
 if(evalRow3(rows[0]).cat===3){bonus+=3;labels.push("頭道三條+3");}
 var m=evalRow5(rows[1]),b=evalRow5(rows[2]);
 if(m.cat===7){bonus+=8;labels.push("中道鐵支+8");}
 if(m.cat===8){bonus+=10;labels.push("中道同花順+10");}
 if(b.cat===7){bonus+=4;labels.push("尾道鐵支+4");}
 if(b.cat===8){bonus+=5;labels.push("尾道同花順+5");}
 return{bonus:bonus,labels:labels};}
/* 回傳每家單位數增減（零和）。倒水：對非倒水家全賠（3 道＋對方特殊加分，不另計打槍）；倒水互不賠。
   一條龍亮牌即贏：每家付 36（同花 72），龍與龍互抵。特殊加分由每位對手支付，與該道勝負無關。 */
function settleThirteen(allRows){var n=allRows.length,deltas=Array(n).fill(0);
 var dragons=allRows.map(function(rows){return thirteenDragon(rows[0].concat(rows[1],rows[2]));});
 var fouls=allRows.map(function(rows){return thirteenFoul(rows);});
 var bonuses=allRows.map(function(rows){return thirteenBonus(rows).bonus;});
 var guns=Array(n).fill(0);
 for(var i=0;i<n;i++)for(var j=i+1;j<n;j++){
  if(dragons[i]||dragons[j]){
   var di=dragons[i]===2?72:dragons[i]===1?36:0,dj=dragons[j]===2?72:dragons[j]===1?36:0;
   deltas[i]+=di-dj;deltas[j]+=dj-di;continue;}
  if(fouls[i]&&fouls[j])continue;
  if(fouls[i]||fouls[j]){var loser=fouls[i]?i:j,winner=fouls[i]?j:i;
   var amt=3+bonuses[winner];deltas[winner]+=amt;deltas[loser]-=amt;continue;}
  var winsI=0,winsJ=0;
  for(var r=0;r<3;r++){var c=cmpPower(evalRow(allRows[i][r]).power,evalRow(allRows[j][r]).power);
   if(c>0){deltas[i]+=1;deltas[j]-=1;winsI++;}else if(c<0){deltas[j]+=1;deltas[i]-=1;winsJ++;}}
  if(winsI===3){deltas[i]+=3;deltas[j]-=3;guns[i]++;}
  if(winsJ===3){deltas[j]+=3;deltas[i]-=3;guns[j]++;}
  deltas[i]+=bonuses[i]-bonuses[j];deltas[j]+=bonuses[j]-bonuses[i];}
 for(var k=0;k<n;k++)if(guns[k]===n-1&&n>2){deltas[k]+=12;
  for(var m=0;m<n;m++)if(m!==k)deltas[m]-=12/(n-1);}
 return{deltas:deltas,dragons:dragons,fouls:fouls,bonuses:bonuses,guns:guns};}
function thirteenScoreRows(rows){if(thirteenFoul(rows))return -1e9;
 var s=thirteenBonus(rows).bonus*1000;
 s+=evalRow5(rows[2]).cat*120+evalRow5(rows[1]).cat*100+evalRow3(rows[0]).cat*80;
 s+=evalRow5(rows[2]).power[1]*2+evalRow5(rows[1]).power[1]*1.5+evalRow3(rows[0]).power[1];
 return s;}
function thirteenArrangeAI(hand,level){
 if(thirteenDragon(hand))return[hand.slice(0,3),hand.slice(3,8),hand.slice(8,13)];
 var best=null,bestScore=-Infinity,tries=0;
 var maxTries=level==="hard"?Infinity:level==="normal"?4000:200;
 var fronts=combos(hand,3);
 outer:for(var fi=0;fi<fronts.length;fi++){
  var rest1=hand.filter(function(c){return fronts[fi].indexOf(c)<0;});
  var mids=combos(rest1,5);
  for(var mi=0;mi<mids.length;mi++){
   var back=rest1.filter(function(c){return mids[mi].indexOf(c)<0;});
   var rows=[fronts[fi],mids[mi],back];
   if(level==="easy"){if(!thirteenFoul(rows)&&Math.random()<0.3)return rows;}
   else{var s=thirteenScoreRows(rows);if(s>bestScore){bestScore=s;best=rows;}}
   if(++tries>=maxTries)break outer;}}
 if(best)return best;
 /* 簡單或找不到：隨機洗到合法 */
 for(var t=0;t<500;t++){var sh=shuffleArr(hand);
  var r2=[sh.slice(0,3),sh.slice(3,8),sh.slice(8,13)];
  if(!thirteenFoul(r2))return r2;}
 var sorted=hand.slice().sort(function(a,b){return pokerRankVal(a.r)-pokerRankVal(b.r);});
 return[sorted.slice(0,3),sorted.slice(3,8),sorted.slice(8,13)];}

/* ===== 半盤暗棋 ===== */
var DARK_RANK={K:7,A:6,B:5,R:4,N:3,C:2,P:1};
var DARK_NAME={r:{K:"帥",A:"仕",B:"相",R:"俥",N:"傌",C:"炮",P:"兵"},
               b:{K:"將",A:"士",B:"象",R:"車",N:"馬",C:"包",P:"卒"}};
function darkInitial(){var pieces=[];
 ["r","b"].forEach(function(c){[["K",1],["A",2],["B",2],["R",2],["N",2],["C",2],["P",5]].forEach(function(tc){
  for(var i=0;i<tc[1];i++)pieces.push({t:tc[0],c:c,faceUp:false});});});
 pieces=shuffleArr(pieces);var board=[];
 for(var y=0;y<4;y++)board.push(pieces.slice(y*8,y*8+8));
 return board;}
function darkCanCapture(att,def){if(att.t==="P"&&def.t==="K")return true;
 if(att.t==="K"&&def.t==="P")return false;
 return DARK_RANK[att.t]>=DARK_RANK[def.t];}
function darkMoves(board,color){var moves=[],dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 for(var y=0;y<4;y++)for(var x=0;x<8;x++){var p=board[y][x];if(!p)continue;
  if(!p.faceUp){moves.push({kind:"flip",fx:x,fy:y,tx:x,ty:y});continue;}
  if(p.c!==color)continue;
  dirs.forEach(function(d){var nx=x+d[0],ny=y+d[1];
   if(nx<0||ny<0||nx>7||ny>3)return;var q=board[ny][nx];
   if(!q)moves.push({kind:"move",fx:x,fy:y,tx:nx,ty:ny});
   else if(p.t!=="C"&&q.faceUp&&q.c!==color&&darkCanCapture(p,q))
    moves.push({kind:"move",fx:x,fy:y,tx:nx,ty:ny,capture:q.t});});
  if(p.t==="C")dirs.forEach(function(d){var nx=x,ny=y,screen=false;
   while(true){nx+=d[0];ny+=d[1];if(nx<0||ny<0||nx>7||ny>3)break;var q=board[ny][nx];
    if(!screen){if(q)screen=true;}
    else if(q){if(q.faceUp&&q.c!==color)
     moves.push({kind:"move",fx:x,fy:y,tx:nx,ty:ny,capture:q.t});break;}}});}
 return moves;}
function darkApply(board,m,fullBoard){var nb=board.map(function(r){return r.slice();});
 if(m.kind==="flip"){var src=fullBoard?fullBoard[m.fy][m.fx]:nb[m.fy][m.fx];
  nb[m.fy][m.fx]={t:src.t,c:src.c,faceUp:true};}
 else{nb[m.ty][m.tx]=nb[m.fy][m.fx];nb[m.fy][m.fx]=null;}
 return nb;}
function darkCount(board,color){var n=0;
 board.forEach(function(row){row.forEach(function(p){if(p&&p.c===color)n++;});});return n;}
/* 選牌定先手/顏色：picks=[牌A,牌B]，回傳 {tie, first:0|1, colors:[c0,c1]} */
function darkDecidePick(picks){var ra=DARK_RANK[picks[0].t],rb=DARK_RANK[picks[1].t];
 if(ra===rb)return{tie:true};
 var first=ra>rb?0:1,colors=[null,null];
 if(picks[0].c===picks[1].c){colors[first]=picks[first].c;
  colors[1-first]=picks[first].c==="r"?"b":"r";}
 else{colors[0]=picks[0].c;colors[1]=picks[1].c;}
 return{tie:false,first:first,colors:colors};}
function darkAI(board,color,level){var moves=darkMoves(board,color);if(!moves.length)return null;
 if(level==="easy")return moves[Math.floor(Math.random()*moves.length)];
 var foe=color==="r"?"b":"r",best=-Infinity,bm=moves[0];
 moves.forEach(function(m){var s=Math.random()*4;
  if(m.kind==="flip")s+=level==="hard"?14:10;
  else if(m.capture)s+=DARK_RANK[m.capture]*10;
  /* 避免走到被吃的位置（困難更重視） */
  if(m.kind==="move"&&level!=="easy"){var nb=darkApply(board,m);
   var danger=darkMoves(nb,foe).some(function(om){
    return om.kind==="move"&&om.tx===m.tx&&om.ty===m.ty;});
   if(danger)s-=DARK_RANK[board[m.fy][m.fx].t]*(level==="hard"?9:5);}
  if(s>best){best=s;bm=m;}});
 return bm;}

/* ===== 跳棋 ===== */
/* 軸座標 (q,r)，s=-q-r；中央六角半徑4＋六個三角營地 */
function checkersCells(){var cells=[],seen={};
 function add(q,r){var k=q+","+r;if(!seen[k]){seen[k]=1;cells.push([q,r]);}}
 for(var q=-4;q<=4;q++)for(var r=-4;r<=4;r++){var s=-q-r;
  if(Math.abs(s)<=4)add(q,r);}
 checkersCamps().forEach(function(camp){camp.forEach(function(c){add(c[0],c[1]);});});
 return cells;}
function checkersCamps(){var camps=[];
 /* 六個方向的三角：以 q>4 為例，其餘旋轉 */
 var base=[];for(var q=5;q<=8;q++)for(var r=-4;r<=-4+(8-q);r++)base.push([q,r]);
 for(var k=0;k<6;k++){var camp=base.map(function(c){
   var qq=c[0],rr=c[1];
   for(var i=0;i<k;i++){var nq=-rr,nr=qq+rr;qq=nq;rr=nr;}
   return[qq,rr];});
  camps.push(camp);}
 return camps;}
var CHECKERS_DIRS=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
function checkersKey(q,r){return q+","+r;}
function checkersBoardSet(){var set={};
 checkersCells().forEach(function(c){set[checkersKey(c[0],c[1])]=1;});return set;}
function checkersMoves(board,seat,from){var set=checkersBoardSet(),out=[],seenDest={};
 var q=from[0],r=from[1];
 CHECKERS_DIRS.forEach(function(d){var nq=q+d[0],nr=r+d[1],k=checkersKey(nq,nr);
  if(set[k]&&board[k]==null){out.push([nq,nr]);seenDest[k]=1;}});
 /* 連跳 BFS */
 var visited={};visited[checkersKey(q,r)]=1;
 var queue=[[q,r]];
 while(queue.length){var cur=queue.shift();
  CHECKERS_DIRS.forEach(function(d){
   var mq=cur[0]+d[0],mr=cur[1]+d[1],tq=cur[0]+d[0]*2,tr=cur[1]+d[1]*2;
   var mk=checkersKey(mq,mr),tk=checkersKey(tq,tr);
   if(set[tk]&&board[mk]!=null&&board[tk]==null&&!visited[tk]){
    visited[tk]=1;queue.push([tq,tr]);
    if(!seenDest[tk]){out.push([tq,tr]);seenDest[tk]=1;}}});}
 return out;}
function checkersAllMoves(board,seat){var out=[];
 Object.keys(board).forEach(function(k){if(board[k]!==seat)return;
  var parts=k.split(",").map(Number);
  checkersMoves(board,seat,parts).forEach(function(to){
   out.push({from:parts,to:to});});});
 return out;}
function checkersCampForSeat(seat,n){var order={2:[0,3],3:[0,2,4],4:[0,1,3,4],5:[0,1,2,3,4],6:[0,1,2,3,4,5]};
 return order[n][seat];}
function checkersInitial(n){var board={},camps=checkersCamps();
 for(var seat=0;seat<n;seat++){var camp=camps[checkersCampForSeat(seat,n)];
  camp.forEach(function(c){board[checkersKey(c[0],c[1])]=seat;});}
 return board;}
function checkersTargetCamp(seat,n){return (checkersCampForSeat(seat,n)+3)%6;}
function checkersFinished(board,seat,n){var camp=checkersCamps()[checkersTargetCamp(seat,n)];
 return camp.every(function(c){return board[checkersKey(c[0],c[1])]===seat;});}
function checkersProgress(board,seat,n){var camp=checkersCamps()[checkersTargetCamp(seat,n)];
 var cx=0,cy=0;camp.forEach(function(c){cx+=c[0];cy+=c[1];});cx/=10;cy/=10;
 var s=0;Object.keys(board).forEach(function(k){if(board[k]!==seat)return;
  var p=k.split(",").map(Number);
  var dq=p[0]-cx,dr=p[1]-cy,ds=(-p[0]-p[1])-(-cx-cy);
  s+=(Math.abs(dq)+Math.abs(dr)+Math.abs(ds))/2;});
 return -s;}
function checkersAI(board,seat,n,level){var moves=checkersAllMoves(board,seat);
 if(!moves.length)return null;
 if(level==="easy"&&Math.random()<0.6)return moves[Math.floor(Math.random()*moves.length)];
 var base=checkersProgress(board,seat,n),best=-Infinity,bm=moves[0];
 moves.forEach(function(m){var nb=Object.assign({},board);
  delete nb[checkersKey(m.from[0],m.from[1])];
  nb[checkersKey(m.to[0],m.to[1])]=seat;
  var gain=checkersProgress(nb,seat,n)-base;
  var s=gain*(level==="hard"?10:7)+Math.random()*(level==="hard"?1:4);
  if(checkersFinished(nb,seat,n))s+=1000;
  if(s>best){best=s;bm=m;}});
 return bm;}

/* ===== 圍棋 ===== */
function goInitial(size){return Array.from({length:size},function(){return Array(size).fill("");});}
function goGroup(board,x,y){var size=board.length,color=board[y][x],stones=[],libs={},seen={};
 var stack=[[x,y]];seen[x+","+y]=1;
 while(stack.length){var cur=stack.pop();stones.push(cur);
  [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var nx=cur[0]+d[0],ny=cur[1]+d[1];
   if(nx<0||ny<0||nx>=size||ny>=size)return;var k=nx+","+ny;
   if(!board[ny][nx])libs[k]=1;
   else if(board[ny][nx]===color&&!seen[k]){seen[k]=1;stack.push([nx,ny]);}});}
 return{stones:stones,liberties:Object.keys(libs).length};}
function goHash(board){return board.map(function(r){return r.map(function(c){return c||".";}).join("");}).join("/");}
/* history: 之前盤面 hash 陣列（全域同形禁著，含劫） */
function goPlay(board,color,x,y,history){var size=board.length;
 if(x<0||y<0||x>=size||y>=size||board[y][x])return null;
 var nb=board.map(function(r){return r.slice();});nb[y][x]=color;
 var foe=color==="B"?"W":"B",captured=0;
 [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var nx=x+d[0],ny=y+d[1];
  if(nx<0||ny<0||nx>=size||ny>=size||nb[ny][nx]!==foe)return;
  var g=goGroup(nb,nx,ny);
  if(g.liberties===0){captured+=g.stones.length;
   g.stones.forEach(function(s){nb[s[1]][s[0]]="";});}});
 if(goGroup(nb,x,y).liberties===0)return null; /* 禁著點/自殺 */
 if(history&&history.indexOf(goHash(nb))>=0)return null; /* 劫/同形 */
 return{board:nb,captured:captured};}
function goScore(board){var size=board.length,black=0,white=0,seen={};
 for(var y=0;y<size;y++)for(var x=0;x<size;x++){var c=board[y][x];
  if(c==="B")black++;else if(c==="W")white++;
  else if(!seen[x+","+y]){var region=[],borders={},stack=[[x,y]];
   seen[x+","+y]=1;
   while(stack.length){var cur=stack.pop();region.push(cur);
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var nx=cur[0]+d[0],ny=cur[1]+d[1];
     if(nx<0||ny<0||nx>=size||ny>=size)return;var k=nx+","+ny;
     if(!board[ny][nx]){if(!seen[k]){seen[k]=1;stack.push([nx,ny]);}}
     else borders[board[ny][nx]]=1;});}
   var bs=Object.keys(borders);
   if(bs.length===1){if(bs[0]==="B")black+=region.length;else white+=region.length;}}}
 var komi=3.75; /* 中國規則黑貼 3 又 3/4 子 */
 return{black:black,white:white,komi:komi,
  winner:black-komi>white?"B":"W",margin:Math.abs(black-komi-white)};}
function goAI(board,color,level,history){var size=board.length,foe=color==="B"?"W":"B";
 var cands=[];
 for(var y=0;y<size;y++)for(var x=0;x<size;x++){if(board[y][x])continue;
  var near=false;
  for(var dy=-2;dy<=2&&!near;dy++)for(var dx=-2;dx<=2;dx++){
   var nx=x+dx,ny=y+dy;
   if(nx>=0&&ny>=0&&nx<size&&ny<size&&board[ny][nx]){near=true;break;}}
  if(near||(x===Math.floor(size/2)&&y===Math.floor(size/2)))cands.push([x,y]);}
 var legal=cands.map(function(c){return{c:c,res:goPlay(board,color,c[0],c[1],history)};})
  .filter(function(o){return o.res;});
 if(!legal.length)return null;
 if(level==="easy")return legal[Math.floor(Math.random()*legal.length)].c;
 var best=-Infinity,bm=null;
 legal.forEach(function(o){var x=o.c[0],y=o.c[1],s=Math.random()*(level==="hard"?2:6);
  s+=o.res.captured*30;
  /* 救自己被打吃的棋 */
  [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var nx=x+d[0],ny=y+d[1];
   if(nx<0||ny<0||nx>=size||ny>=size)return;
   if(board[ny][nx]===color&&goGroup(board,nx,ny).liberties===1)s+=18;
   if(board[ny][nx]===foe&&goGroup(board,nx,ny).liberties===2)s+=10;});
  var libs=goGroup(o.res.board,x,y).liberties;
  if(libs===1&&o.res.captured===0)s-=25; /* 自陷打吃 */
  s+=Math.min(libs,4)*2;
  /* 不填自己的眼（四鄰皆己方且無提子） */
  var eye=[[1,0],[-1,0],[0,1],[0,-1]].every(function(d){var nx=x+d[0],ny=y+d[1];
   return nx<0||ny<0||nx>=size||ny>=size||board[ny][nx]===color;});
  if(eye&&o.res.captured===0)s-=40;
  /* 靠近邊角的開局價值 */
  var edge=Math.min(x,y,size-1-x,size-1-y);
  if(edge===2||edge===3)s+=3;if(edge===0)s-=4;
  if(s>best){best=s;bm=o.c;}});
 if(best<-20)return null; /* 無好棋就停一手 */
 return bm;}

if(typeof module!=="undefined"&&module.exports){module.exports={
 CHESS_GAMES:CHESS_GAMES,makeDeck:makeDeck,cardLabel:cardLabel,rankLabel:rankLabel,SUITS:SUITS,
 tttWinner:tttWinner,tttAI:tttAI,gomokuWin:gomokuWin,gomokuAI:gomokuAI,
 xqInitial:xqInitial,xqLegalMoves:xqLegalMoves,xqApply:xqApply,xqInCheck:xqInCheck,xqAI:xqAI,XQ_NAME:XQ_NAME,
 big2Classify:big2Classify,big2Beats:big2Beats,big2Dragon:big2Dragon,big2AI:big2AI,big2Sort:big2Sort,big2Val:big2Val,
 bjValue:bjValue,bjIsBlackjack:bjIsBlackjack,dragonResult:dragonResult,dragonOdds:dragonOdds,dragonAI:dragonAI,niuEval:niuEval,niuCompare:niuCompare,
 shuffleArr:shuffleArr,combos:combos,
 evalRow:evalRow,evalRow3:evalRow3,evalRow5:evalRow5,cmpPower:cmpPower,
 thirteenFoul:thirteenFoul,thirteenDragon:thirteenDragon,thirteenBonus:thirteenBonus,
 settleThirteen:settleThirteen,thirteenArrangeAI:thirteenArrangeAI,
 DARK_RANK:DARK_RANK,DARK_NAME:DARK_NAME,darkInitial:darkInitial,darkCanCapture:darkCanCapture,
 darkMoves:darkMoves,darkApply:darkApply,darkCount:darkCount,darkDecidePick:darkDecidePick,darkAI:darkAI,
 checkersCells:checkersCells,checkersCamps:checkersCamps,checkersMoves:checkersMoves,
 checkersAllMoves:checkersAllMoves,checkersInitial:checkersInitial,checkersFinished:checkersFinished,
 checkersCampForSeat:checkersCampForSeat,checkersTargetCamp:checkersTargetCamp,checkersAI:checkersAI,checkersKey:checkersKey,
 goInitial:goInitial,goGroup:goGroup,goHash:goHash,goPlay:goPlay,goScore:goScore,goAI:goAI};}
