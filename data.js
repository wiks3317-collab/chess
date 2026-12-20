/* 棋牌對戰：規則引擎（純函式，可單元測試） */
"use strict";
var CHESS_GAMES=[
 {id:"ttt",name:"9 宮格圈圈叉叉",emoji:"⭕",players:2,desc:"三連線獲勝，贏家得 20 籌碼"},
 {id:"gomoku",name:"五子棋",emoji:"⚫",players:2,desc:"15×15 先連五子獲勝，贏家得 30 籌碼"},
 {id:"xiangqi",name:"全盤象棋",emoji:"♟️",players:2,desc:"完整規則，將死/困斃獲勝，贏家得 50 籌碼"},
 {id:"big2",name:"大老二",emoji:"🃏",players:4,desc:"梅花3先出、一條龍最大，依剩餘張數結算"},
 {id:"blackjack",name:"21 點",emoji:"🂡",players:4,desc:"輪莊、莊家17停、黑傑克1.5倍、過五關"},
 {id:"dragon",name:"射龍門",emoji:"🐉",players:4,desc:"輪莊，撞柱賠2倍、同牌賠3倍"},
 {id:"niu",name:"妞妞",emoji:"🐮",players:4,desc:"輪莊，牛牛3倍、五公/四炸特殊牌型"}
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

if(typeof module!=="undefined"&&module.exports){module.exports={
 CHESS_GAMES:CHESS_GAMES,makeDeck:makeDeck,cardLabel:cardLabel,rankLabel:rankLabel,SUITS:SUITS,
 tttWinner:tttWinner,tttAI:tttAI,gomokuWin:gomokuWin,gomokuAI:gomokuAI,
 xqInitial:xqInitial,xqLegalMoves:xqLegalMoves,xqApply:xqApply,xqInCheck:xqInCheck,xqAI:xqAI,XQ_NAME:XQ_NAME,
 big2Classify:big2Classify,big2Beats:big2Beats,big2Dragon:big2Dragon,big2AI:big2AI,big2Sort:big2Sort,big2Val:big2Val,
 bjValue:bjValue,bjIsBlackjack:bjIsBlackjack,dragonResult:dragonResult,niuEval:niuEval,niuCompare:niuCompare,
 shuffleArr:shuffleArr,combos:combos};}
