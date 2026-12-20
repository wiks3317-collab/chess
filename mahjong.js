/* 麻將：純規則引擎（台灣16張／香港13張／美式傳牌輔助，純函式，可單元測試）
   牌編碼：0-8 萬1-9、9-17 筒1-9、18-26 條1-9、27-30 東南西北、
           31-33 中發白、34-37 春夏秋冬、38-41 梅蘭菊竹。花牌不進 counts（長度34）。 */
"use strict";
var MJ_NUM=["一","二","三","四","五","六","七","八","九"];
var MJ_WIND=["東","南","西","北"];
var MJ_DRAGON=["中","發","白"];
var MJ_FLOWER=["春","夏","秋","冬","梅","蘭","菊","竹"];
function mjIsFlower(t){return t>=34&&t<=41;}
function mjTileSuit(t){
 if(t>=0&&t<=8)return "wan";if(t>=9&&t<=17)return "tong";if(t>=18&&t<=26)return "tiao";
 if(t>=27&&t<=30)return "wind";if(t>=31&&t<=33)return "dragon";return "flower";}
function mjTileLabel(t){
 if(t>=0&&t<=8)return MJ_NUM[t]+"萬";
 if(t>=9&&t<=17)return MJ_NUM[t-9]+"筒";
 if(t>=18&&t<=26)return MJ_NUM[t-18]+"條";
 if(t>=27&&t<=30)return MJ_WIND[t-27];
 if(t>=31&&t<=33)return MJ_DRAGON[t-31];
 if(t>=34&&t<=41)return MJ_FLOWER[t-34];
 return "?";}
function mjSortTiles(arr){return arr.slice().sort(function(a,b){return a-b;});}
function mjIsNumber(t){return t>=0&&t<=26;}
function mjIsHonor(t){return t>=27&&t<=33;}
function mjIsTerminal(t){return mjIsNumber(t)&&(t%9===0||t%9===8);}
function mjShuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){
 var j=Math.floor(Math.random()*(i+1)),tmp=a[i];a[i]=a[j];a[j]=tmp;}return a;}
/* kind: 'tw'|'hk'|'us'。tw/us 144張含8花，flowersEnabled===false 則136張；hk 一律144張含花。 */
function mjCreateWall(kind,flowersEnabled){
 var wall=[],t,i;
 for(t=0;t<34;t++)for(i=0;i<4;i++)wall.push(t);
 var withFlowers=kind==="hk"||flowersEnabled!==false;
 if(withFlowers)for(t=34;t<=41;t++)wall.push(t);
 return mjShuffle(wall);}
function mjCounts(tiles){var c=[],i;for(i=0;i<34;i++)c.push(0);
 (tiles||[]).forEach(function(t){if(t>=0&&t<34)c[t]++;});return c;}
function mjSumCounts(counts){var s=0;for(var i=0;i<34;i++)s+=counts[i]||0;return s;}
var MJ_THIRTEEN=[0,8,9,17,18,26,27,28,29,30,31,32,33];
function mjIsThirteen(counts){
 if(mjSumCounts(counts)!==14)return false;
 var pair=-1;
 for(var i=0;i<MJ_THIRTEEN.length;i++){var t=MJ_THIRTEEN[i];
  if(counts[t]===2){if(pair>=0)return false;pair=t;}
  else if(counts[t]!==1)return false;}
 return pair>=0;}
function mjIsSevenPairs(counts){
 if(mjSumCounts(counts)!==14)return false;
 var pairs=0;for(var i=0;i<34;i++){if(counts[i]===2)pairs++;else if(counts[i]!==0)return false;}
 return pairs===7;}
/* 所有標準型分解：[{pair, sets:[{type:'seq'|'trip',tile}]}]，sets 數=(合計-2)/3。
   十三么（合計14）另以 {pair, sets:[], special:'thirteen'} 標記。meldCount 僅供一致性參考。 */
function mjDecompositions(counts,meldCount){
 var out=[],sum=mjSumCounts(counts);
 if(mjIsThirteen(counts)){
  var pr=-1;MJ_THIRTEEN.forEach(function(t){if(counts[t]===2)pr=t;});
  out.push({pair:pr,sets:[],special:"thirteen"});}
 if(sum<2||(sum-2)%3!==0)return out;
 var c=counts.slice();
 function rec(sets,pair){
  var i=0;while(i<34&&c[i]===0)i++;
  if(i>=34){if(pair>=0)out.push({pair:pair,sets:sets.slice()});return;}
  if(pair<0&&c[i]>=2){c[i]-=2;rec(sets,pair<0?i:pair);c[i]+=2;}
  if(c[i]>=3){c[i]-=3;sets.push({type:"trip",tile:i});rec(sets,pair);sets.pop();c[i]+=3;}
  if(mjIsNumber(i)&&i%9<=6&&c[i+1]>0&&c[i+2]>0){
   c[i]--;c[i+1]--;c[i+2]--;sets.push({type:"seq",tile:i});rec(sets,pair);sets.pop();
   c[i]++;c[i+1]++;c[i+2]++;}}
 rec([],-1);
 return out;}
/* opts: {sevenPairs:bool（預設 false）, thirteen:bool（預設 true）} */
function mjIsWin(counts,meldCount,opts){
 opts=opts||{};
 if(opts.sevenPairs&&!meldCount&&mjIsSevenPairs(counts))return true;
 var decs=mjDecompositions(counts,meldCount||0);
 for(var i=0;i<decs.length;i++){
  if(decs[i].special==="thirteen"&&opts.thirteen===false)continue;
  return true;}
 return false;}
var mjShantenCache={},mjShantenCacheSize=0;
function mjStandardShanten(counts,needed){
 var c=counts.slice(),memo={};
 function formula(m,t,p){
  var mm=Math.min(m,needed),tt=Math.min(t,Math.max(0,needed-mm));
  return 2*needed-2*mm-tt-(p?1:0);}
 function dfs(m,t,p){
  var i=0;while(i<34&&c[i]===0)i++;
  if(i>=34)return formula(m,t,p);
  var key=c.join(",")+"|"+m+"|"+t+"|"+p;
  if(memo[key]!==undefined)return memo[key];
  var best=99,v;
  c[i]--;v=dfs(m,t,p);c[i]++;if(v<best)best=v; /* 捨棄一張 */
  if(c[i]>=3){c[i]-=3;v=dfs(m+1,t,p);c[i]+=3;if(v<best)best=v;}
  if(mjIsNumber(i)&&i%9<=6&&c[i+1]>0&&c[i+2]>0){
   c[i]--;c[i+1]--;c[i+2]--;v=dfs(m+1,t,p);c[i]++;c[i+1]++;c[i+2]++;
   if(v<best)best=v;}
  if(c[i]>=2&&!p){c[i]-=2;v=dfs(m,t,1);c[i]+=2;if(v<best)best=v;}
  if(c[i]>=2&&t<needed){c[i]-=2;v=dfs(m,t+1,p);c[i]+=2;if(v<best)best=v;}
  if(mjIsNumber(i)&&i%9<=7&&c[i+1]>0){
   c[i]--;c[i+1]--;v=dfs(m,t+1,p);c[i]++;c[i+1]++;if(v<best)best=v;}
  if(mjIsNumber(i)&&i%9<=6&&c[i+2]>0){
   c[i]--;c[i+2]--;v=dfs(m,t+1,p);c[i]++;c[i+2]++;if(v<best)best=v;}
  memo[key]=best;return best;}
 return dfs(0,0,0);}
/* -1 胡、0 聽牌。opts: {sevenPairs:bool, thirteen:bool}，七對／十三么僅無副露13張手牌適用。 */
function mjShanten(counts,meldCount,opts){
 opts=opts||{};meldCount=meldCount||0;
 var sum=mjSumCounts(counts);
 var totalSets=Math.floor((sum+3*meldCount)/3);
 var needed=Math.max(0,totalSets-meldCount);
 var key=counts.join(",")+"|"+meldCount+"|"+(opts.sevenPairs?1:0)+"|"+(opts.thirteen===false?0:1);
 if(mjShantenCache[key]!==undefined)return mjShantenCache[key];
 var best=mjStandardShanten(counts,needed);
 if(!meldCount&&(sum===13||sum===14)){
  if(opts.thirteen!==false){
   var uniq=0,hasPair=0;
   MJ_THIRTEEN.forEach(function(t){if(counts[t]>0)uniq++;if(counts[t]>=2)hasPair=1;});
   best=Math.min(best,13-uniq-hasPair);}
  if(opts.sevenPairs){
   var pairs=0,types=0;
   for(var i=0;i<34;i++){if(counts[i]>=2)pairs++;if(counts[i]>0)types++;}
   best=Math.min(best,6-pairs+Math.max(0,7-types));}}
 if(mjShantenCacheSize>30000){mjShantenCache={};mjShantenCacheSize=0;}
 mjShantenCache[key]=best;mjShantenCacheSize++;
 return best;}
/* 聽哪些牌（counts 為摸牌前張數，如13/16張） */
function mjTenpaiTiles(counts,meldCount,opts){
 var out=[],sum=mjSumCounts(counts);
 if(sum%3!==1)return out;
 var c=counts.slice();
 for(var t=0;t<34;t++){if(c[t]>=4)continue;c[t]++;
  if(mjIsWin(c,meldCount||0,opts))out.push(t);c[t]--;}
 return out;}
/* 正花：東春梅、南夏蘭、西秋竹、北冬菊，每張1台。
   花槓：春夏秋冬或梅蘭菊竹一組2台，兩組疊加（正花照計）。seatIndex 0東1南2西3北。 */
var MJ_SEAT_FLOWERS=[[34,38],[35,39],[36,41],[37,40]];
function mjFlowerTai(flowers,seatIndex){
 var seat=(seatIndex>=0&&seatIndex<=3)?seatIndex:0;
 var items=[],tai=0,have={};
 (flowers||[]).forEach(function(f){have[f]=1;});
 MJ_SEAT_FLOWERS[seat].forEach(function(f){
  if(have[f]){items.push({label:"正花・"+mjTileLabel(f),tai:1});tai+=1;}});
 if([34,35,36,37].every(function(f){return have[f];})){
  items.push({label:"花槓（春夏秋冬）",tai:2});tai+=2;}
 if([38,39,40,41].every(function(f){return have[f];})){
  items.push({label:"花槓（梅蘭菊竹）",tai:2});tai+=2;}
 return{tai:tai,items:items};}

/* ===== 計分（台麻／港麻共用骨架） ===== */
function mjMeldSets(melds){
 return (melds||[]).map(function(m){
  return{type:m.type==="chi"?"seq":"trip",tile:m.tile,
   kong:m.type==="kong"||m.type==="ckong",
   open:m.open!==undefined?!!m.open:m.type!=="ckong"};});}
function mjScoreInternal(opts,isHK){
 opts=opts||{};
 var ctx=opts.context||{},melds=opts.melds||[];
 var counts=opts.counts||mjCounts([]);
 var seatWind=(opts.seatWind>=0&&opts.seatWind<=3)?opts.seatWind:0;
 var roundWind=(opts.roundWind>=0&&opts.roundWind<=3)?opts.roundWind:0;
 var baseTai=opts.baseTai||0;
 if(!isHK&&(ctx.specialFlower==="eight"||ctx.specialFlower==="seven")){
  var spLabel=ctx.specialFlower==="eight"?"八仙過海":"七搶一";
  return{tai:8,totalTai:8+baseTai,items:[{label:spLabel,tai:8}]};}
 var decs=mjDecompositions(counts,melds.length);
 if(!decs.length)return null;
 var meldSets=mjMeldSets(melds);
 var menqing=meldSets.every(function(s){return !s.open;});
 var handSum=mjSumCounts(counts);
 var best=null;
 decs.forEach(function(dec){
  if(dec.special==="thirteen"&&(!isHK||melds.length))return;
  var items=[];
  function add(label,tai){if(tai)items.push({label:label,tai:tai});}
  if(!isHK){
   if(opts.isDealer)add("莊家",1);
   if(opts.dealerStreak>0)add("連莊"+opts.dealerStreak,2*opts.dealerStreak);}
  if(opts.selfDraw)add("自摸",1);
  if(menqing)add(isHK?"門前清":"門清",1);
  if(menqing&&opts.selfDraw)add("門清自摸",1);
  /* 花牌 */
  if(opts.flowersEnabled!==false){
   if(isHK){
    var fl=opts.flowers||[];
    if(!fl.length)add("無花",1);
    else MJ_SEAT_FLOWERS[seatWind].forEach(function(f){
     if(fl.indexOf(f)>=0)add("正花・"+mjTileLabel(f),1);});
   }else{
    mjFlowerTai(opts.flowers||[],seatWind).items.forEach(function(it){add(it.label,it.tai);});}}
  if(dec.special==="thirteen"){
   add("十三么",13);
  }else{
   var sets=meldSets.concat(dec.sets),pair=dec.pair;
   var tripTiles={},seqTiles=[],kongCount=0;
   sets.forEach(function(s){
    if(s.type==="trip")tripTiles[s.tile]=(tripTiles[s.tile]||0)+1;
    else seqTiles.push(s.tile);
    if(s.kong)kongCount++;});
   /* 三元／四喜（大小三元、四喜不與刻子台重複計） */
   var dragonTrips=[31,32,33].filter(function(t){return tripTiles[t];});
   var windTrips=[27,28,29,30].filter(function(t){return tripTiles[t];});
   if(dragonTrips.length===3)add("大三元",8);
   else if(dragonTrips.length===2&&pair>=31&&pair<=33)add("小三元",isHK?5:4);
   else dragonTrips.forEach(function(t){add("三元刻・"+mjTileLabel(t),1);});
   if(windTrips.length===4)add("大四喜",isHK?13:16);
   else if(windTrips.length===3&&pair>=27&&pair<=30)add("小四喜",8);
   else{
    if(tripTiles[27+seatWind])add(isHK?"門風刻":"門風",1);
    if(tripTiles[27+roundWind])add(isHK?"圈風刻":"圈風",1);}
   /* 牌型 */
   var allTiles=sets.map(function(s){return s.tile;}).concat([pair]);
   var suits={},hasHonor=false,hasNumber=false,allTermHonor=true,allHonor=true,allTerminal=true;
   allTiles.forEach(function(t){
    /* 順子以起始牌代表，但花色判定仍正確；么九判定順子必含中張 */
    var isSeq=sets.some(function(s){return s.type==="seq"&&s.tile===t;});
    if(mjIsHonor(t))hasHonor=true;else{hasNumber=true;suits[mjTileSuit(t)]=1;}
    if(!mjIsHonor(t))allHonor=false;
    if(!mjIsTerminal(t))allTerminal=false;
    if(isSeq||(!mjIsHonor(t)&&!mjIsTerminal(t)))allTermHonor=false;});
   var suitCount=Object.keys(suits).length;
   if(allHonor)add("字一色",isHK?10:16);
   else if(suitCount===1&&hasNumber&&hasHonor)add("混一色",isHK?3:4);
   else if(suitCount===1&&hasNumber&&!hasHonor)add("清一色",isHK?7:8);
   if(allTermHonor&&hasHonor&&hasNumber)add("混么九",isHK?3:4);
   else if(allTermHonor&&!hasHonor)add("清么九",isHK?10:8);
   var allTrip=sets.every(function(s){return s.type==="trip";});
   if(isHK&&kongCount===4)add("十八羅漢",13);
   else if(allTrip)add(isHK?"對對糊":"碰碰胡",isHK?3:4);
   var allSeq=sets.every(function(s){return s.type==="seq";});
   if(allSeq&&!(pair>=31&&pair<=33)&&pair!==27+seatWind&&pair!==27+roundWind)
    add(isHK?"平糊":"平胡",1);
   if(!isHK){
    /* 一般高：同花色同起始的順子一對1台（兩對計2台） */
    var seqCount={},ippon=0;
    seqTiles.forEach(function(t){seqCount[t]=(seqCount[t]||0)+1;});
    Object.keys(seqCount).forEach(function(t){ippon+=Math.floor(seqCount[t]/2);});
    if(ippon)add(ippon>1?"一般高×"+ippon:"一般高",ippon);
    /* 老少副：同花色123＋789 */
    [0,9,18].forEach(function(base){
     if(seqTiles.indexOf(base)>=0&&seqTiles.indexOf(base+6)>=0)add("老少副",1);});
    /* 全求人／半求人：門前只剩一對（含胡牌張共2張），其餘全副露 */
    if(handSum===2&&melds.length===sets.length){
     if(opts.selfDraw)add("半求人",1);
     else if(meldSets.every(function(s){return s.open;}))add("全求人",2);}}
  }
  /* 情境台／番 */
  if(ctx.kongBloom)add("槓上開花",1);
  if(ctx.robKong)add("搶槓",1);
  if(ctx.lastTileWin)add("海底撈月",1);
  if(ctx.lastDiscardWin)add("河底撈魚",1);
  if(!isHK){
   if(ctx.tianTing)add("天聽",8);
   if(ctx.diTing)add("地聽",4);
  }else{
   if(ctx.heavenly)add("天糊",13);
   if(ctx.earthly)add("地糊",13);
   if(ctx.human)add("人糊",13);}
  var total=0;items.forEach(function(it){total+=it.tai;});
  if(!best||total>best.raw)best={raw:total,items:items};});
 if(!best)return null;
 if(isHK)return{fan:Math.min(13,best.raw),rawFan:best.raw,items:best.items};
 return{tai:best.raw,totalTai:best.raw+baseTai,items:best.items};}
/* opts 見任務規格；回傳最佳分解 {tai（不含底台）, totalTai（含底台）, items}，不能胡回 null */
function mjScoreTaiwan(opts){return mjScoreInternal(opts,false);}
/* 回傳 {fan（封頂13）, rawFan, items}，不能胡回 null */
function mjScoreHongKong(opts){return mjScoreInternal(opts,true);}

/* ===== 吃碰槓選項 ===== */
function mjClaimOptions(handTiles,melds,discardTile,isNextPlayer,kind){
 var counts=mjCounts(handTiles),chi=[];
 var c2=counts.slice();c2[discardTile]++;
 var win=mjIsWin(c2,(melds||[]).length);
 if(isNextPlayer&&mjIsNumber(discardTile)){
  var rank=discardTile%9,base=discardTile-rank;
  [[rank-2,rank-1],[rank-1,rank+1],[rank+1,rank+2]].forEach(function(pr){
   if(pr[0]<0||pr[1]>8)return;
   var a=base+pr[0],b=base+pr[1];
   if(counts[a]>0&&counts[b]>0)chi.push([a,b]);});}
 return{win:win,pong:counts[discardTile]>=2,kong:counts[discardTile]>=3,chi:chi};}
function mjSelfKongOptions(handTiles,melds){
 var counts=mjCounts(handTiles),out=[],t;
 for(t=0;t<34;t++)if(counts[t]>=4)out.push({type:"ckong",tile:t});
 (melds||[]).forEach(function(m){
  if(m.type==="pong"&&counts[m.tile]>=1)out.push({type:"akong",tile:m.tile});});
 return out;}

/* ===== AI ===== */
function mjUkeire(countsAfter,meldCount,baseShanten,visibleCounts){
 var total=0,c=countsAfter.slice();
 for(var t=0;t<34;t++){
  if(c[t]>=4)continue;
  c[t]++;
  if(mjShanten(c,meldCount)<baseShanten){
   var remain=4-countsAfter[t]-((visibleCounts&&visibleCounts[t])||0);
   total+=Math.max(0,remain);}
  c[t]--;}
 return total;}
function mjSafety(tile,visibleCounts){
 var v=(visibleCounts&&visibleCounts[tile])||0,s=0;
 if(v>=3)s+=30;else if(v===2)s+=18;else if(v===1)s+=8;
 if(mjIsHonor(tile))s+=v>=1?6:2;
 else if(mjIsTerminal(tile))s+=3;
 else if(tile%9>=2&&tile%9<=6)s-=2;
 return s;}
/* level: 'easy'|'normal'|'hard'；visibleCounts 長34已公開張數（困難防守用）。
   回傳要打的牌（手牌中存在、非花）。 */
function mjAIDiscard(handTiles,melds,level,visibleCounts){
 var hand=(handTiles||[]).filter(function(t){return !mjIsFlower(t);});
 if(!hand.length)return null;
 if(level==="easy"&&Math.random()<0.8)
  return hand[Math.floor(Math.random()*hand.length)];
 var meldCount=(melds||[]).length,counts=mjCounts(hand);
 var uniq=[],seen={};
 hand.forEach(function(t){if(!seen[t]){seen[t]=1;uniq.push(t);}});
 var cands=uniq.map(function(t){
  var c=counts.slice();c[t]--;
  return{tile:t,counts:c,shanten:mjShanten(c,meldCount)};});
 var minSh=Math.min.apply(null,cands.map(function(x){return x.shanten;}));
 var pool=cands.filter(function(x){return x.shanten<=minSh+(level==="hard"?1:0);});
 var best=null,bestScore=-Infinity;
 pool.forEach(function(x){
  var uke=mjUkeire(x.counts,meldCount,x.shanten,visibleCounts);
  var score=-x.shanten*60+uke*1.5+Math.random()*0.5;
  if(level==="hard")score+=mjSafety(x.tile,visibleCounts);
  /* 保留對子／刻子與三元牌的微小偏好 */
  if(counts[x.tile]>=2)score-=2;
  if(x.tile>=31&&x.tile<=33)score-=1;
  if(score>bestScore){bestScore=score;best=x.tile;}});
 return best;}
function mjBestShantenAfterClaim(handTiles,meldCount,removeTiles){
 var counts=mjCounts(handTiles);
 removeTiles.forEach(function(t){counts[t]--;});
 var uniq=[],seen={},best=99;
 for(var t=0;t<34;t++)if(counts[t]>0&&!seen[t]){seen[t]=1;uniq.push(t);}
 if(!uniq.length)return mjShanten(counts,meldCount+1);
 uniq.forEach(function(t){counts[t]--;
  var s=mjShanten(counts,meldCount+1);if(s<best)best=s;counts[t]++;});
 return best;}
/* 回傳 {action:'win'|'pong'|'kong'|'chi'|'pass', chi:[t1,t2]|null} */
function mjAIClaim(handTiles,melds,discardTile,isNextPlayer,level,kind){
 var opts=mjClaimOptions(handTiles,melds,discardTile,isNextPlayer,kind);
 if(opts.win)return{action:"win",chi:null};
 var meldCount=(melds||[]).length;
 var curSh=mjShanten(mjCounts(handTiles),meldCount);
 if(level==="easy"){
  if(opts.kong&&Math.random()<0.5)return{action:"kong",chi:null};
  if(opts.pong&&Math.random()<0.4)return{action:"pong",chi:null};
  if(opts.chi.length&&Math.random()<0.25)
   return{action:"chi",chi:opts.chi[Math.floor(Math.random()*opts.chi.length)]};
  return{action:"pass",chi:null};}
 var options=[];
 if(opts.kong)options.push({action:"kong",chi:null,bonus:3,
  sh:mjBestShantenAfterClaim(handTiles,meldCount,[discardTile,discardTile,discardTile])});
 if(opts.pong)options.push({action:"pong",chi:null,
  bonus:mjIsHonor(discardTile)?2:0,
  sh:mjBestShantenAfterClaim(handTiles,meldCount,[discardTile,discardTile])});
 opts.chi.forEach(function(pr){
  options.push({action:"chi",chi:pr,bonus:0,
   sh:mjBestShantenAfterClaim(handTiles,meldCount,pr)});});
 var best=null,bestScore=-Infinity;
 options.forEach(function(o){
  /* 吃牌門檻較高：困難須進向聽，普通進向聽或聽牌；碰槓不退向聽即可 */
  var ok;
  if(o.action==="chi")ok=level==="hard"?o.sh<curSh:(o.sh<curSh||o.sh===0);
  else ok=o.sh<=curSh||o.sh===0;
  if(!ok)return;
  var score=-o.sh*10+o.bonus;
  if(score>bestScore){bestScore=score;best=o;}});
 if(!best)return{action:"pass",chi:null};
 return{action:best.action,chi:best.chi};}
/* 選3張傳牌：優先孤張字牌／邊張，避免拆對子刻子順子。easy 偏隨機。 */
function mjAIPassTiles(handTiles,level){
 var hand=(handTiles||[]).filter(function(t){return !mjIsFlower(t);});
 if(hand.length<=3)return hand.slice();
 if(level==="easy")return mjShuffle(hand).slice(0,3);
 var counts=mjCounts(hand),suitCount=[0,0,0],picked=[];
 hand.forEach(function(t){if(mjIsNumber(t))suitCount[Math.floor(t/9)]++;});
 function badness(t){
  var s=0;
  if(counts[t]>=3)s-=60;else if(counts[t]===2)s-=35;else s+=10;
  if(t>=27&&t<=30)s+=30;else if(t>=31&&t<=33)s+=18;
  else{
   var rank=t%9;
   if(rank===0||rank===8)s+=12;else if(rank===1||rank===7)s+=6;
   if(rank>0&&counts[t-1]>0)s-=16;
   if(rank<8&&counts[t+1]>0)s-=16;
   if(rank>1&&counts[t-2]>0)s-=7;
   if(rank<7&&counts[t+2]>0)s-=7;
   s+=(17-suitCount[Math.floor(t/9)])*0.6;}
  return s+Math.random()*0.5;}
 for(var k=0;k<3;k++){
  var best=-1,bestScore=-Infinity;
  for(var t=0;t<34;t++){if(!counts[t])continue;
   var s=badness(t);if(s>bestScore){bestScore=s;best=t;}}
  picked.push(best);counts[best]--;}
 return picked;}

if(typeof module!=="undefined"&&module.exports){module.exports={
 mjTileLabel:mjTileLabel,mjTileSuit:mjTileSuit,mjIsFlower:mjIsFlower,mjSortTiles:mjSortTiles,
 mjCreateWall:mjCreateWall,mjCounts:mjCounts,mjDecompositions:mjDecompositions,
 mjIsWin:mjIsWin,mjShanten:mjShanten,mjTenpaiTiles:mjTenpaiTiles,mjFlowerTai:mjFlowerTai,
 mjScoreTaiwan:mjScoreTaiwan,mjScoreHongKong:mjScoreHongKong,
 mjClaimOptions:mjClaimOptions,mjSelfKongOptions:mjSelfKongOptions,
 mjAIDiscard:mjAIDiscard,mjAIClaim:mjAIClaim,mjAIPassTiles:mjAIPassTiles};}
