const assert=require("assert");
const E=require("../data.js");
let pass=0,fail=0;
function t(name,fn){try{fn();pass++;console.log("PASS",name);}catch(e){fail++;console.log("FAIL",name,e.message);}}
const C=(s,r)=>({s,r});

/* 圈圈叉叉 */
t("ttt winner",()=>{assert.strictEqual(E.tttWinner(["X","X","X","","O","","O","",""]),"X");});
t("ttt hard AI blocks",()=>{const b=["X","X","","O","","","","",""];assert.strictEqual(E.tttAI(b,"O","hard"),2);});
t("ttt hard AI never loses vs random",()=>{for(let g=0;g<50;g++){const b=Array(9).fill("");let turn="X";
 while(!E.tttWinner(b)){let m;if(turn==="O")m=E.tttAI(b,"O","hard");
  else{const e=b.map((v,i)=>v?"":i).filter(v=>v!=="");m=e[Math.floor(Math.random()*e.length)];}
  b[m]=turn;turn=turn==="X"?"O":"X";}assert.notStrictEqual(E.tttWinner(b),"X");}});
/* 五子棋 */
t("gomoku win",()=>{const b=Array.from({length:15},()=>Array(15).fill(""));
 for(let i=0;i<5;i++)b[7][3+i]="B";assert.ok(E.gomokuWin(b,7,7,"B"));});
t("gomoku AI blocks four",()=>{const b=Array.from({length:15},()=>Array(15).fill(""));
 for(let i=0;i<4;i++)b[7][3+i]="B";b[7][2]="W";
 const m=E.gomokuAI(b,"W","hard");assert.deepStrictEqual(m,[7,7]);});
/* 象棋 */
t("xiangqi initial legal moves 44",()=>{assert.strictEqual(E.xqLegalMoves(E.xqInitial(),"r").length,44);});
t("xiangqi horse leg blocked",()=>{const b=E.xqInitial();b[8][4]={t:"P",c:"r"}; /* 擋傌腳? 傌在(1,9)腳(1,8) */
 b[8][1]={t:"P",c:"r"};const ms=E.xqLegalMoves(b,"r").filter(m=>m.fx===1&&m.fy===9);
 assert.ok(!ms.some(m=>m.tx===2&&m.ty===7));});
t("xiangqi cannon needs screen",()=>{const b=E.xqInitial();
 const ms=E.xqLegalMoves(b,"r").filter(m=>m.fx===1&&m.fy===7);
 assert.ok(ms.some(m=>m.tx===1&&m.ty===0)); /* 隔卒打車 */
 assert.ok(!ms.some(m=>m.tx===1&&m.ty===2)); /* 不能吃炮架 */});
t("xiangqi flying generals check",()=>{const b=Array.from({length:10},()=>Array(9).fill(null));
 b[9][4]={t:"K",c:"r"};b[0][4]={t:"K",c:"b"};assert.ok(E.xqInCheck(b,"r"));});
t("xiangqi AI legal",()=>{const b=E.xqInitial();const m=E.xqAI(b,"b","normal");
 assert.ok(E.xqLegalMoves(b,"b").some(x=>x.fx===m.fx&&x.fy===m.fy&&x.tx===m.tx&&x.ty===m.ty));});
t("xiangqi hard AI legal",()=>{const b=E.xqInitial();const m=E.xqAI(b,"r","hard");assert.ok(m);});
/* 大老二 */
t("big2 single 2 biggest",()=>{assert.ok(E.big2Val(C(3,2))>E.big2Val(C(3,1)));});
t("big2 straight JQKA2 highest",()=>{const a=E.big2Classify([C(0,11),C(1,12),C(2,13),C(3,1),C(0,2)]);
 const b=E.big2Classify([C(0,10),C(1,11),C(2,12),C(3,13),C(0,1)]);
 assert.ok(a&&b&&a.power>b.power);});
t("big2 four beats flush",()=>{const four=[C(0,5),C(1,5),C(2,5),C(3,5),C(0,3)];
 const flush=[C(3,3),C(3,5),C(3,7),C(3,9),C(3,11)];
 assert.ok(E.big2Beats(four,{cards:flush,power:E.big2Classify(flush).power}));});
t("big2 dragon",()=>{const hand=[];for(let r=1;r<=13;r++)hand.push(C(r%4,r));assert.ok(E.big2Dragon(hand));});
t("big2 AI plays legal beating card",()=>{const hand=[C(0,3),C(1,4),C(2,9),C(3,2)];
 const play=E.big2AI(hand,{cards:[C(0,8)],power:E.big2Classify([C(0,8)]).power},"normal",false);
 assert.ok(play&&E.big2Beats(play,{cards:[C(0,8)],power:E.big2Classify([C(0,8)]).power}));});
t("big2 AI must club3",()=>{const hand=[C(0,3),C(1,4),C(2,9)];
 const play=E.big2AI(hand,null,"normal",true);
 assert.ok(play.some(c=>c.s===0&&c.r===3));});
/* 21點 */
t("bj value ace",()=>{assert.strictEqual(E.bjValue([C(0,1),C(1,13)]),21);
 assert.strictEqual(E.bjValue([C(0,1),C(1,9),C(2,5)]),15);});
t("bj blackjack",()=>{assert.ok(E.bjIsBlackjack([C(0,1),C(1,12)]));});
/* 射龍門 */
t("dragon win/post/triple",()=>{
 assert.strictEqual(E.dragonResult(3,10,7).mult,1);
 assert.strictEqual(E.dragonResult(3,10,10).mult,-2);
 assert.strictEqual(E.dragonResult(3,3,3).mult,-3);
 assert.strictEqual(E.dragonResult(3,3,9,"big").mult,1);
 assert.strictEqual(E.dragonResult(3,3,9,"small").mult,-1);
 assert.strictEqual(E.dragonResult(1,13,7).mult,1); /* A-K 除撞柱必中 */
 assert.strictEqual(E.dragonResult(1,13,1).mult,-2);
 assert.strictEqual(E.dragonResult(1,2,13).mult,-1); /* A 最小不循環 */
 assert.strictEqual(E.dragonResult(12,13,1).mult,-1);}); /* K 最大不循環 */
t("dragon AI shoots wide gap, passes narrow",()=>{
 const wide=E.dragonAI(2,12,"normal",300);
 assert.ok(wide.shoot&&wide.amt>0&&wide.guess===null);
 assert.strictEqual(E.dragonAI(7,8,"normal",300).shoot,false);
 assert.strictEqual(E.dragonAI(7,9,"hard",300).shoot,false);
 assert.ok(E.dragonAI(1,13,"hard",300).shoot);});
t("dragon AI same posts guesses by boundary",()=>{
 const aa=E.dragonAI(1,1,"normal",300),kk=E.dragonAI(13,13,"normal",300);
 assert.ok(aa.shoot&&aa.guess==="big");
 assert.ok(kk.shoot&&kk.guess==="small");
 assert.strictEqual(E.dragonOdds(1,1).triple,2);
 assert.strictEqual(E.dragonOdds(3,10).gap,6);});
/* 妞妞 */
t("niu niu",()=>{const e=E.niuEval([C(0,10),C(1,10),C(2,10),C(3,5),C(0,5)]);
 assert.strictEqual(e.label,"牛牛");assert.strictEqual(e.mult,3);});
t("niu none",()=>{const e=E.niuEval([C(0,1),C(1,2),C(2,4),C(3,8),C(0,9)]);
 assert.strictEqual(e.niu,0);});
t("niu five face",()=>{const e=E.niuEval([C(0,11),C(1,12),C(2,13),C(3,11),C(0,12)]);
 assert.strictEqual(e.label,"五公");assert.strictEqual(e.mult,5);});
t("niu four",()=>{const e=E.niuEval([C(0,7),C(1,7),C(2,7),C(3,7),C(0,2)]);
 assert.strictEqual(e.label,"四炸");});
t("deck 52 unique",()=>{const d=E.makeDeck(false);assert.strictEqual(d.length,52);
 assert.strictEqual(new Set(d.map(c=>c.s+"-"+c.r)).size,52);});

/* 13 支 */
t("thirteen row eval categories",()=>{
 assert.strictEqual(E.evalRow5([C(3,10),C(3,11),C(3,12),C(3,13),C(3,1)]).label,"同花順");
 assert.strictEqual(E.evalRow5([C(0,5),C(1,5),C(2,5),C(3,5),C(0,3)]).label,"鐵支");
 assert.strictEqual(E.evalRow3([C(0,7),C(1,7),C(2,7)]).label,"三條");
 assert.ok(E.cmpPower(E.evalRow5([C(0,1),C(1,2),C(2,3),C(3,4),C(0,5)]).power,
  E.evalRow5([C(0,2),C(1,3),C(2,4),C(3,5),C(0,6)]).power)<0); /* A2345 < 23456 */});
t("thirteen foul detection",()=>{
 const foul=[[C(0,1),C(1,1),C(2,1)],[C(0,2),C(1,3),C(2,4),C(3,5),C(0,7)],
  [C(0,8),C(1,9),C(2,10),C(3,11),C(0,12)]];
 assert.ok(E.thirteenFoul(foul));
 const ok=[[C(0,2),C(1,3),C(2,4)],[C(0,5),C(1,5),C(2,6),C(3,7),C(0,8)],
  [C(0,9),C(1,9),C(2,9),C(3,10),C(0,11)]];
 assert.ok(!E.thirteenFoul(ok));});
t("thirteen bonus values",()=>{
 const rows=[[C(0,7),C(1,7),C(2,7)],
  [C(0,9),C(1,9),C(2,9),C(3,9),C(0,2)],
  [C(3,10),C(3,11),C(3,12),C(3,13),C(3,1)]];
 const b=E.thirteenBonus(rows);
 assert.strictEqual(b.bonus,3+8+5);});
t("thirteen dragon and suited dragon",()=>{
 const hand=[];for(let r=1;r<=13;r++)hand.push(C(3,r));
 assert.strictEqual(E.thirteenDragon(hand),2);
 hand[0]=C(0,1);assert.strictEqual(E.thirteenDragon(hand),1);});
t("thirteen settle gun and homerun zero-sum",()=>{
 /* A 三道全贏 B、C、D（構造明顯強弱） */
 const strong=[[C(0,13),C(1,13),C(2,12)],
  [C(0,11),C(1,11),C(2,11),C(3,10),C(0,9)],
  [C(0,8),C(1,8),C(2,8),C(3,8),C(0,7)]];
 const weak=[[C(0,2),C(1,3),C(2,4)],[C(0,5),C(1,6),C(2,7),C(3,9),C(0,10)],
  [C(0,11),C(1,11),C(2,12),C(3,12),C(0,13)]];
 /* weak 尾道兩對 > 中道散牌不倒水；strong 尾道鐵支+4 */
 const res=E.settleThirteen([strong,weak,weak,weak]);
 assert.strictEqual(res.deltas.reduce((a,b)=>a+b,0),0);
 assert.strictEqual(res.guns[0],3);
 /* 每家付：3道+打槍3+鐵支尾道4+全壘打分攤4 = 14 */
 assert.strictEqual(res.deltas[0],42);
 assert.strictEqual(res.deltas[1],-14);});
t("thirteen foul pays all",()=>{
 const foul=[[C(0,1),C(1,1),C(2,1)],[C(0,2),C(1,3),C(2,4),C(3,5),C(0,7)],
  [C(0,8),C(1,9),C(2,10),C(3,11),C(0,12)]];
 const ok=[[C(0,2),C(1,3),C(2,4)],[C(0,5),C(1,5),C(2,6),C(3,7),C(0,8)],
  [C(0,9),C(1,9),C(2,9),C(3,10),C(0,11)]];
 const res=E.settleThirteen([foul,ok,ok,ok]);
 assert.ok(res.fouls[0]&&res.deltas[0]<0);
 assert.strictEqual(res.deltas.reduce((a,b)=>a+b,0),0);});
t("thirteen AI arrange legal all levels",()=>{
 for(const lv of["easy","normal","hard"]){
  const d=E.makeDeck(false),hand=d.slice(0,13);
  const rows=E.thirteenArrangeAI(hand,lv);
  assert.strictEqual(rows[0].length+rows[1].length+rows[2].length,13);
  assert.ok(!E.thirteenFoul(rows),lv+" foul");}});
/* 暗棋 */
t("dark initial 32 pieces",()=>{
 const b=E.darkInitial();let n=0,r=0;
 b.forEach(row=>row.forEach(p=>{n++;if(p.c==="r")r++;assert.ok(!p.faceUp);}));
 assert.strictEqual(n,32);assert.strictEqual(r,16);});
t("dark capture rules soldier eats general",()=>{
 assert.ok(E.darkCanCapture({t:"P"},{t:"K"}));
 assert.ok(!E.darkCanCapture({t:"K"},{t:"P"}));
 assert.ok(E.darkCanCapture({t:"R"},{t:"N"}));
 assert.ok(!E.darkCanCapture({t:"N"},{t:"R"}));});
t("dark cannon jump capture",()=>{
 const b=Array.from({length:4},()=>Array(8).fill(null));
 b[0][0]={t:"C",c:"r",faceUp:true};
 b[0][2]={t:"P",c:"b",faceUp:false};
 b[0][4]={t:"K",c:"b",faceUp:true};
 const ms=E.darkMoves(b,"r").filter(m=>m.fx===0&&m.fy===0);
 assert.ok(ms.some(m=>m.tx===4&&m.ty===0&&m.capture==="K"));
 assert.ok(!ms.some(m=>m.tx===2));});
t("dark decide pick first and color",()=>{
 /* A 象(紅) B 炮(黑)：A 大先手，各持選色 */
 let d=E.darkDecidePick([{t:"B",c:"r"},{t:"C",c:"b"}]);
 assert.strictEqual(d.first,0);assert.deepStrictEqual(d.colors,["r","b"]);
 /* 兩人都選紅，較大者持紅 */
 d=E.darkDecidePick([{t:"C",c:"r"},{t:"B",c:"r"}]);
 assert.strictEqual(d.first,1);assert.deepStrictEqual(d.colors,["b","r"]);
 /* 同大小重選 */
 assert.ok(E.darkDecidePick([{t:"B",c:"r"},{t:"B",c:"b"}]).tie);});
t("dark AI legal",()=>{
 const b=E.darkInitial();
 b[0][0]={t:"R",c:"r",faceUp:true};b[0][1]={t:"P",c:"b",faceUp:true};
 const m=E.darkAI(b,"r","hard");assert.ok(m);});
/* 跳棋 */
t("checkers board 121 cells camps 10",()=>{
 assert.strictEqual(E.checkersCells().length,121);
 E.checkersCamps().forEach(c=>assert.strictEqual(c.length,10));});
t("checkers initial placement 2p",()=>{
 const b=E.checkersInitial(2);
 assert.strictEqual(Object.values(b).filter(v=>v===0).length,10);
 assert.strictEqual(Object.values(b).filter(v=>v===1).length,10);
 assert.ok(!E.checkersFinished(b,0,2));});
t("checkers hop chain",()=>{
 const b={};b[E.checkersKey(0,0)]=0;
 b[E.checkersKey(1,0)]=1;b[E.checkersKey(3,0)]=1;
 const dests=E.checkersMoves(b,0,[0,0]);
 assert.ok(dests.some(d=>d[0]===2&&d[1]===0)); /* 跳一格 */
 assert.ok(dests.some(d=>d[0]===4&&d[1]===0)); /* 連跳 */});
t("checkers AI legal move",()=>{
 const b=E.checkersInitial(6);
 const m=E.checkersAI(b,0,6,"normal");
 assert.ok(m&&E.checkersMoves(b,0,m.from).some(d=>d[0]===m.to[0]&&d[1]===m.to[1]));});
t("checkers finished detection",()=>{
 const b={};const camp=E.checkersCamps()[E.checkersTargetCamp(0,2)];
 camp.forEach(c=>{b[E.checkersKey(c[0],c[1])]=0;});
 assert.ok(E.checkersFinished(b,0,2));});
/* 圍棋 */
t("go capture",()=>{
 let b=E.goInitial(9);
 b[0][1]="B";b[1][0]="B";b[1][2]="B";b[1][1]="W";
 const res=E.goPlay(b,"B",1,2,[]);
 assert.ok(res&&res.captured===1&&res.board[1][1]==="");});
t("go suicide illegal",()=>{
 const b=E.goInitial(9);
 b[0][1]="B";b[1][0]="B";b[1][2]="B";b[2][1]="B";
 assert.strictEqual(E.goPlay(b,"W",1,1,[]),null);});
t("go ko forbidden",()=>{
 let b=E.goInitial(9);
 /* 經典劫形 */
 b[0][1]="B";b[1][0]="B";b[2][1]="B";
 b[0][2]="W";b[1][1]="W";b[1][3]="W";b[2][2]="W";
 const hist=[E.goHash(b)];
 const cap=E.goPlay(b,"B",2,1,hist);
 assert.ok(cap&&cap.captured===1);
 const hist2=hist.concat([E.goHash(cap.board)]);
 assert.strictEqual(E.goPlay(cap.board,"W",1,1,hist2),null);});
t("go score chinese komi",()=>{
 const b=E.goInitial(9);
 for(let y=0;y<9;y++)for(let x=0;x<9;x++)b[y][x]=x<4?"B":x>4?"W":"";
 const sc=E.goScore(b);
 assert.strictEqual(sc.black,36);assert.strictEqual(sc.white,36);
 assert.strictEqual(sc.winner,"W"); /* 黑貼 3.75，中間空列不算 */
 assert.strictEqual(sc.margin,3.75);});
t("go AI legal or pass",()=>{
 const b=E.goInitial(9);b[4][4]="B";
 const m=E.goAI(b,"W","normal",[E.goHash(b)]);
 assert.ok(m&&E.goPlay(b,"W",m[0],m[1],[E.goHash(b)]));});
/* 觀戰/客人消毒：publicState 改白名單組裝，暗棋秘密剝除（行為實證在 ui.test.js） */
t("spectator state strips dark secrets",()=>{
 const fs=require("fs");
 const app=fs.readFileSync(__dirname+"/../app.js","utf8");
 assert.ok(app.includes("function publicState()"));
 assert.ok(app.includes("function publicGame(g)"));
 assert.ok(app.includes('{faceUp:false}'));
 assert.ok(app.includes('msg.type==="spectate"'));});

/* 第三期：版面不跳動＋麻將註冊/觀戰保密 */
t("timer and msg reserve fixed height (no layout shift)",()=>{
 const fs=require("fs");
 const css=fs.readFileSync(__dirname+"/../style.css","utf8");
 assert.ok(/\.timer\{[^}]*height:24px/.test(css));
 assert.ok(/\.timer\{[^}]*min-height:24px/.test(css));
 assert.ok(/\.msg\{[^}]*min-height:1\.6em/.test(css));});
t("mahjong games registered",()=>{
 ["mjtw","mjhk","mjus"].forEach(id=>{
  const g=E.CHESS_GAMES.filter(x=>x.id===id)[0];
  assert.ok(g&&g.players===4,id);});});
t("spectator mahjong hand not in public state code",()=>{
 const fs=require("fs");
 const app=fs.readFileSync(__dirname+"/../app.js","utf8");
 assert.ok(app.includes("function mahjongHTML"));
 assert.ok(app.includes('role==="tv"'));
 /* 公開 state 只同步張數/牌河/副露/花牌，手牌走 private */
 assert.ok(app.includes("g.handCounts[pid]=hostMJ.hands[pid].length"));});

console.log("\n"+pass+" passed, "+fail+" failed");
process.exit(fail?1:0);
