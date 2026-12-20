const assert=require("assert");
const M=require("../mahjong.js");
let pass=0,fail=0;
function t(name,fn){try{fn();pass++;console.log("PASS",name);}catch(e){fail++;console.log("FAIL",name,e.message);}}
const W=n=>n-1,T=n=>8+n,B=n=>17+n; /* 萬/筒/條 */
const E=27,S=28,We=29,N=30,ZH=31,FA=32,BAI=33;
const C=tiles=>M.mjCounts(tiles);
const item=(res,label)=>res.items.find(i=>i.label.indexOf(label)>=0);

/* 牌面／牌牆 */
t("labels and suits",()=>{
 assert.strictEqual(M.mjTileLabel(W(1)),"一萬");
 assert.strictEqual(M.mjTileLabel(T(9)),"九筒");
 assert.strictEqual(M.mjTileLabel(B(5)),"五條");
 assert.strictEqual(M.mjTileLabel(E),"東");
 assert.strictEqual(M.mjTileLabel(ZH),"中");
 assert.strictEqual(M.mjTileLabel(34),"春");
 assert.strictEqual(M.mjTileLabel(41),"竹");
 assert.strictEqual(M.mjTileSuit(W(3)),"wan");
 assert.strictEqual(M.mjTileSuit(T(3)),"tong");
 assert.strictEqual(M.mjTileSuit(B(3)),"tiao");
 assert.strictEqual(M.mjTileSuit(N),"wind");
 assert.strictEqual(M.mjTileSuit(FA),"dragon");
 assert.strictEqual(M.mjTileSuit(38),"flower");
 assert.ok(M.mjIsFlower(34)&&M.mjIsFlower(41)&&!M.mjIsFlower(33));
 assert.deepStrictEqual(M.mjSortTiles([41,0,27,8]),[0,8,27,41]);});
t("wall sizes and composition",()=>{
 assert.strictEqual(M.mjCreateWall("tw",true).length,144);
 assert.strictEqual(M.mjCreateWall("tw",false).length,136);
 assert.strictEqual(M.mjCreateWall("us",true).length,144);
 assert.strictEqual(M.mjCreateWall("us",false).length,136);
 assert.strictEqual(M.mjCreateWall("hk",false).length,144);
 const wall=M.mjCreateWall("tw",true),counts=M.mjCounts(wall);
 assert.strictEqual(counts.length,34);
 assert.ok(counts.every(c=>c===4));
 assert.strictEqual(new Set(wall.filter(x=>x>=34)).size,8);});

/* 胡牌判定 */
const twWin=[W(1),W(2),W(3),W(4),W(5),W(6),W(7),W(8),W(9),
 T(1),T(2),T(3),T(4),T(5),T(6),B(5),B(5)]; /* 17張 */
const hkWin=[W(1),W(2),W(3),W(4),W(5),W(6),W(7),W(8),W(9),T(1),T(2),T(3),B(5),B(5)];
t("taiwan 16-tile win / tenpai",()=>{
 assert.ok(M.mjIsWin(C(twWin),0));
 const tenpai=twWin.slice(0,16);
 assert.ok(!M.mjIsWin(C(tenpai),0));
 assert.strictEqual(M.mjShanten(C(tenpai),0),0);
 assert.deepStrictEqual(M.mjTenpaiTiles(C(tenpai),0),[B(5)]);
 assert.strictEqual(M.mjShanten(C(twWin),0),-1);});
t("hong kong 13-tile win / tenpai",()=>{
 assert.ok(M.mjIsWin(C(hkWin),0));
 const tenpai=hkWin.slice(0,13);
 assert.ok(!M.mjIsWin(C(tenpai),0));
 assert.strictEqual(M.mjShanten(C(tenpai),0),0);
 assert.deepStrictEqual(M.mjTenpaiTiles(C(tenpai),0),[B(5)]);});
t("win with melds",()=>{
 const hand=[W(1),W(2),W(3),W(4),W(5),W(6),B(5),B(5)];
 assert.ok(M.mjIsWin(C(hand),3));
 assert.ok(!M.mjIsWin(C(hand.slice(0,7)),3));});
t("thirteen orphans",()=>{
 const types=[W(1),W(9),T(1),T(9),B(1),B(9),E,S,We,N,ZH,FA,BAI];
 assert.strictEqual(M.mjShanten(C(types),0),0);
 assert.deepStrictEqual(M.mjTenpaiTiles(C(types),0),types.slice().sort((a,b)=>a-b));
 const win=types.concat([E]);
 assert.ok(M.mjIsWin(C(win),0));
 const decs=M.mjDecompositions(C(win),0);
 assert.ok(decs.some(d=>d.special==="thirteen"&&d.pair===E));
 assert.strictEqual(M.mjShanten(C(win),0),-1);});
t("decompositions shape",()=>{
 const decs=M.mjDecompositions(C(twWin),0);
 assert.ok(decs.length>=1);
 decs.forEach(d=>{assert.strictEqual(d.sets.length,5);
  d.sets.forEach(s=>assert.ok(s.type==="seq"||s.type==="trip"));});
 assert.deepStrictEqual(M.mjDecompositions(C([W(1),W(2)]),0),[]);});
t("shanten values and seven pairs opt",()=>{
 const one=[W(1),W(2),W(3),W(4),W(5),W(6),W(7),W(8),W(9),T(1),T(2),B(5),B(9)];
 assert.strictEqual(M.mjShanten(C(one),0),1);
 const tenpai=[W(1),W(2),W(3),W(4),W(5),W(6),W(7),W(8),W(9),T(1),T(2),B(5),B(5)];
 assert.strictEqual(M.mjShanten(C(tenpai),0),0); /* 聽三筒 */
 const seven=[W(1),W(1),W(3),W(3),T(2),T(2),T(5),T(5),B(4),B(4),B(8),B(8),E];
 assert.strictEqual(M.mjShanten(C(seven),0,{sevenPairs:true}),0);
 assert.ok(M.mjIsWin(C(seven.concat([E])),0,{sevenPairs:true}));
 assert.ok(!M.mjIsWin(C(seven.concat([E])),0));});

/* 花台 */
t("flower tai seat flowers and flower kong",()=>{
 assert.strictEqual(M.mjFlowerTai([34,38],0).tai,2); /* 東：春梅 */
 assert.strictEqual(M.mjFlowerTai([35,39],1).tai,2); /* 南：夏蘭 */
 assert.strictEqual(M.mjFlowerTai([36,41],2).tai,2); /* 西：秋竹 */
 assert.strictEqual(M.mjFlowerTai([37,40],3).tai,2); /* 北：冬菊 */
 assert.strictEqual(M.mjFlowerTai([35],0).tai,0); /* 非正花 */
 assert.strictEqual(M.mjFlowerTai([34,35,36,37],0).tai,3); /* 正花春1+花槓2 */
 assert.strictEqual(M.mjFlowerTai([38,39,40,41],0).tai,3); /* 正花梅1+花槓2 */
 const all=M.mjFlowerTai([34,35,36,37,38,39,40,41],0);
 assert.strictEqual(all.tai,6); /* 正花2+兩組花槓4 */
 assert.strictEqual(all.items.filter(i=>i.label.indexOf("花槓")>=0).length,2);});

/* 台麻計台 */
t("taiwan pinghu menqing laoshaofu",()=>{
 const res=M.mjScoreTaiwan({counts:C(twWin),melds:[],winTile:B(5),
  selfDraw:false,seatWind:0,roundWind:0,flowers:[],flowersEnabled:true,baseTai:3});
 assert.ok(res);
 assert.strictEqual(item(res,"平胡").tai,1);
 assert.strictEqual(item(res,"門清").tai,1);
 assert.strictEqual(item(res,"老少副").tai,1);
 assert.strictEqual(res.tai,3);
 assert.strictEqual(res.totalTai,6);});
t("taiwan dealer streak menqing self-draw",()=>{
 const res=M.mjScoreTaiwan({counts:C(twWin),melds:[],winTile:B(5),
  selfDraw:true,isDealer:true,dealerStreak:2,seatWind:0,roundWind:0,flowers:[]});
 assert.strictEqual(item(res,"莊家").tai,1);
 assert.strictEqual(item(res,"連莊").tai,4);
 assert.strictEqual(item(res,"自摸").tai,1);
 assert.strictEqual(item(res,"門清自摸").tai,1);
 assert.strictEqual(res.tai,1+4+1+1+1+1+1); /* 莊+連莊+自摸+門清+門清自摸+平胡+老少副 */});
t("taiwan flower tai in score",()=>{
 const res=M.mjScoreTaiwan({counts:C(twWin),melds:[],selfDraw:false,
  seatWind:0,roundWind:1,flowers:[34,38],flowersEnabled:true});
 assert.strictEqual(item(res,"正花・春").tai,1);
 assert.strictEqual(item(res,"正花・梅").tai,1);
 const noFlower=M.mjScoreTaiwan({counts:C(twWin),melds:[],selfDraw:false,
  seatWind:0,roundWind:1,flowers:[34,38],flowersEnabled:false});
 assert.ok(!item(noFlower,"正花"));});
t("taiwan eight immortals and seven rob one",()=>{
 const eight=M.mjScoreTaiwan({counts:C([]),melds:[],baseTai:3,
  context:{specialFlower:"eight"}});
 assert.strictEqual(eight.tai,8);assert.strictEqual(eight.totalTai,11);
 assert.strictEqual(eight.items[0].label,"八仙過海");
 const seven=M.mjScoreTaiwan({counts:C([]),melds:[],context:{specialFlower:"seven"}});
 assert.strictEqual(seven.tai,8);assert.strictEqual(seven.items[0].label,"七搶一");});
t("taiwan flush (qing yi se)",()=>{
 const hand=[W(1),W(2),W(3),W(1),W(2),W(3),W(4),W(5),W(6),W(4),W(5),W(6),
  W(7),W(8),W(9),W(9),W(9)];
 const res=M.mjScoreTaiwan({counts:C(hand),melds:[],selfDraw:false,
  seatWind:1,roundWind:2,flowers:[]});
 assert.strictEqual(item(res,"清一色").tai,8);
 assert.strictEqual(item(res,"一般高").tai,2);
 assert.strictEqual(res.tai,8+1+1+2+1); /* 清一色+門清+平胡+一般高2+老少副 */});
t("taiwan all triplets and dragon tai",()=>{
 const hand=[W(1),W(1),W(1),T(2),T(2),T(2),B(3),B(3),B(3),
  E,E,E,ZH,ZH,ZH,W(5),W(5)];
 const res=M.mjScoreTaiwan({counts:C(hand),melds:[],selfDraw:false,
  seatWind:1,roundWind:2,flowers:[]});
 assert.strictEqual(item(res,"碰碰胡").tai,4);
 assert.strictEqual(item(res,"三元刻").tai,1);
 assert.strictEqual(res.tai,4+1+1); /* 碰碰胡+門清+三元刻 */});
t("taiwan wind tai seat and round stack",()=>{
 const hand=[E,E,E,W(1),W(2),W(3),T(4),T(5),T(6),B(7),B(8),B(9),
  W(5),W(5),W(5),T(9),T(9)];
 const res=M.mjScoreTaiwan({counts:C(hand),melds:[],selfDraw:false,
  seatWind:0,roundWind:0,flowers:[]});
 assert.strictEqual(item(res,"門風").tai,1);
 assert.strictEqual(item(res,"圈風").tai,1);});
t("taiwan small three dragons no double count",()=>{
 const hand=[ZH,ZH,ZH,FA,FA,FA,BAI,BAI,W(1),W(2),W(3),T(4),T(5),T(6),
  B(7),B(8),B(9)];
 const res=M.mjScoreTaiwan({counts:C(hand),melds:[],selfDraw:false,
  seatWind:1,roundWind:2,flowers:[]});
 assert.strictEqual(item(res,"小三元").tai,4);
 assert.ok(!item(res,"三元刻"));});
t("taiwan quanqiu / banqiu",()=>{
 const melds=[{type:"chi",tile:W(1),open:true},{type:"pong",tile:T(2),open:true},
  {type:"chi",tile:B(3),open:true},{type:"pong",tile:E,open:true},
  {type:"chi",tile:W(7),open:true}];
 const quan=M.mjScoreTaiwan({counts:C([B(5),B(5)]),melds,selfDraw:false,
  seatWind:1,roundWind:2,flowers:[]});
 assert.strictEqual(item(quan,"全求人").tai,2);
 assert.ok(!item(quan,"門清"));
 const ban=M.mjScoreTaiwan({counts:C([B(5),B(5)]),melds,selfDraw:true,
  seatWind:1,roundWind:2,flowers:[]});
 assert.strictEqual(item(ban,"半求人").tai,1);});
t("taiwan context tai and non-win null",()=>{
 const res=M.mjScoreTaiwan({counts:C(twWin),melds:[],selfDraw:true,
  seatWind:1,roundWind:2,flowers:[],context:{kongBloom:true,lastTileWin:true}});
 assert.strictEqual(item(res,"槓上開花").tai,1);
 assert.strictEqual(item(res,"海底撈月").tai,1);
 assert.strictEqual(M.mjScoreTaiwan({counts:C(twWin.slice(0,16)),melds:[]}),null);});

/* 港麻計番 */
t("hong kong pinghu below 3 fan",()=>{
 const res=M.mjScoreHongKong({counts:C([W(1),W(2),W(3),W(4),W(5),W(6),W(7),W(8),W(9),B(5),B(5)]),
  melds:[{type:"chi",tile:T(1),open:true}],selfDraw:false,
  seatWind:0,roundWind:0,flowers:[]});
 assert.ok(res);
 assert.strictEqual(item(res,"平糊").tai,1);
 assert.strictEqual(item(res,"無花").tai,1);
 assert.strictEqual(res.fan,2);
 assert.ok(res.fan<3);});
t("hong kong flush",()=>{
 const hand=[W(1),W(2),W(3),W(4),W(5),W(6),W(7),W(8),W(9),W(1),W(2),W(3),W(9),W(9)];
 const res=M.mjScoreHongKong({counts:C(hand),melds:[],selfDraw:false,
  seatWind:1,roundWind:2,flowers:[]});
 assert.strictEqual(item(res,"清一色").tai,7);
 assert.strictEqual(res.fan,7+1+1+1); /* 清一色+門前清+平糊+無花 */});
t("hong kong big four winds capped at 13",()=>{
 const hand=[E,E,E,S,S,S,We,We,We,N,N,N,ZH,ZH];
 const res=M.mjScoreHongKong({counts:C(hand),melds:[],selfDraw:false,
  seatWind:0,roundWind:0,flowers:[]});
 assert.strictEqual(item(res,"大四喜").tai,13);
 assert.ok(res.rawFan>13);
 assert.strictEqual(res.fan,13);});
t("hong kong thirteen orphans 13 fan",()=>{
 const types=[W(1),W(9),T(1),T(9),B(1),B(9),E,S,We,N,ZH,FA,BAI];
 const res=M.mjScoreHongKong({counts:C(types.concat([E])),melds:[],
  selfDraw:false,seatWind:0,roundWind:0,flowers:[]});
 assert.strictEqual(item(res,"十三么").tai,13);
 assert.strictEqual(res.fan,13);});
t("hong kong flower fan and menqing self-draw",()=>{
 const res=M.mjScoreHongKong({counts:C(hkWin),melds:[],selfDraw:true,
  seatWind:0,roundWind:1,flowers:[34]});
 assert.strictEqual(item(res,"正花・春").tai,1);
 assert.ok(!item(res,"無花"));
 assert.strictEqual(item(res,"門前清").tai,1);
 assert.strictEqual(item(res,"自摸").tai,1);
 assert.strictEqual(item(res,"門清自摸").tai,1);});
t("hong kong four kongs and heavenly",()=>{
 const melds=[{type:"kong",tile:W(1),open:true},{type:"ckong",tile:T(2),open:false},
  {type:"kong",tile:B(3),open:true},{type:"ckong",tile:E,open:false}];
 const res=M.mjScoreHongKong({counts:C([ZH,ZH]),melds,selfDraw:false,
  seatWind:1,roundWind:2,flowers:[]});
 assert.strictEqual(item(res,"十八羅漢").tai,13);
 assert.strictEqual(res.fan,13);
 const heaven=M.mjScoreHongKong({counts:C(hkWin),melds:[],selfDraw:true,
  seatWind:0,roundWind:0,flowers:[],context:{heavenly:true}});
 assert.strictEqual(item(heaven,"天糊").tai,13);
 assert.strictEqual(heaven.fan,13);
 assert.strictEqual(M.mjScoreHongKong({counts:C(hkWin.slice(0,13)),melds:[]}),null);});

/* 吃碰槓選項 */
t("claim options chi pong kong win",()=>{
 const hand=[W(2),W(3),W(5),W(5),W(5),T(1),T(9),B(3)];
 let o=M.mjClaimOptions(hand,[],W(4),true,"hk");
 assert.deepStrictEqual(o.chi,[[W(2),W(3)],[W(3),W(5)]]);
 assert.ok(!o.pong&&!o.kong&&!o.win);
 o=M.mjClaimOptions(hand,[],W(4),false,"hk");
 assert.deepStrictEqual(o.chi,[]); /* 非下家不能吃 */
 o=M.mjClaimOptions(hand,[],W(5),true,"hk");
 assert.ok(o.pong&&o.kong);
 o=M.mjClaimOptions(hand,[],E,true,"hk");
 assert.deepStrictEqual(o.chi,[]); /* 字牌不能吃 */
 const tenpai=hkWin.slice(0,13);
 o=M.mjClaimOptions(tenpai,[],B(5),false,"hk");
 assert.ok(o.win);});
t("self kong options",()=>{
 const hand=[W(1),W(1),W(1),W(1),T(2),B(3),B(4)];
 const melds=[{type:"pong",tile:T(2),open:true},{type:"chi",tile:B(1),open:true}];
 const opts=M.mjSelfKongOptions(hand,melds);
 assert.ok(opts.some(o=>o.type==="ckong"&&o.tile===W(1)));
 assert.ok(opts.some(o=>o.type==="akong"&&o.tile===T(2)));
 assert.strictEqual(opts.length,2);});

/* AI */
t("AI discard legal all levels",()=>{
 for(const lv of["easy","normal","hard"]){
  for(let g=0;g<10;g++){
   const wall=M.mjCreateWall("tw",false);
   const hand=M.mjSortTiles(wall.slice(0,17));
   const visible=M.mjCounts(wall.slice(100,130));
   const d=M.mjAIDiscard(hand,[],lv,visible);
   assert.ok(hand.indexOf(d)>=0&&!M.mjIsFlower(d),lv);}}
 const withFlower=twWin.slice(0,16).concat([34]);
 const d=M.mjAIDiscard(withFlower,[],"hard",M.mjCounts([]));
 assert.notStrictEqual(d,34);});
t("AI discard keeps tenpai",()=>{
 const hand=[W(1),W(2),W(3),W(4),W(5),W(6),W(7),W(8),W(9),
  T(1),T(2),T(3),T(4),T(5),B(5),B(5),E]; /* 17張，唯打東風聽牌 */
 for(const lv of["normal","hard"])
  assert.strictEqual(M.mjAIDiscard(hand,[],lv,M.mjCounts([])),E,lv);});
t("AI hard discard prefers safe tile",()=>{
 /* 兩張孤張字牌皆不影響向聽時，選已公開3張的安全牌 */
 const hand=[W(1),W(2),W(3),W(4),W(5),W(6),W(7),W(8),W(9),
  T(1),T(2),T(3),T(4),T(5),B(5),B(5),E];
 const visible=M.mjCounts([E,E,E]);
 /* 打東聽五條；打其他牌向聽變差，困難應打東 */
 assert.strictEqual(M.mjAIDiscard(hand,[],"hard",visible),E);});
t("AI claim win and pass",()=>{
 const tenpai=hkWin.slice(0,13);
 assert.strictEqual(M.mjAIClaim(tenpai,[],B(5),false,"normal","hk").action,"win");
 const junk=[W(1),W(4),W(7),T(2),T(5),T(8),B(3),B(6),B(9),E,S,We,N];
 const res=M.mjAIClaim(junk,[],ZH,false,"hard","hk");
 assert.strictEqual(res.action,"pass");
 assert.ok("chi" in res);});
t("AI pass tiles picks 3 isolated honors",()=>{
 const hand=[W(1),W(2),W(3),W(4),W(5),W(6),T(1),T(2),T(3),T(4),T(5),T(6),E,S,ZH,B(9)];
 const picked=M.mjAIPassTiles(hand,"normal");
 assert.strictEqual(picked.length,3);
 const rest=hand.slice();
 picked.forEach(p=>{const i=rest.indexOf(p);assert.ok(i>=0);rest.splice(i,1);});
 assert.ok(picked.indexOf(E)>=0&&picked.indexOf(S)>=0);
 const easy=M.mjAIPassTiles(hand,"easy");
 assert.strictEqual(easy.length,3);});

console.log("\n"+pass+" passed, "+fail+" failed");
process.exit(fail?1:0);
