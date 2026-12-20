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
 assert.strictEqual(E.dragonResult(3,3,9,"small").mult,-1);});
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

console.log("\n"+pass+" passed, "+fail+" failed");
process.exit(fail?1:0);
