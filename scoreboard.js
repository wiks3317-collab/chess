/* 實體計分板：撲克籌碼 + 台麻計分。資料存 localStorage，中斷續玩。
   純邏輯函式可被 node 測試 require；UI 用 data-sb-act 委派（CSP 禁 inline onclick）。 */
(function () {
"use strict";
var WINDS = ["東", "南", "西", "北"];
var TAI_ITEMS = [
  ["門清", 1], ["平胡", 2], ["碰碰胡", 4], ["混一色", 4], ["清一色", 8],
  ["三暗刻", 2], ["四暗刻", 5], ["大三元", 8], ["小三元", 4], ["字一色", 8],
  ["槓上開花", 1], ["海底撈月", 1], ["搶槓", 1], ["聽牌", 1], ["地聽", 4],
  ["天聽", 8], ["全求人", 2], ["半求人", 1], ["門風", 1], ["圈風", 1], ["三元刻子", 1]
];

/* ---------- 純邏輯 ---------- */
// 最少轉帳結算：nets 為每人輸贏（正=贏），回傳 [{from,to,amt}]
function settleTransfers(nets) {
  var debtors = [], creditors = [], out = [];
  nets.forEach(function (n, i) {
    if (n < 0) debtors.push({ i: i, amt: -n });
    else if (n > 0) creditors.push({ i: i, amt: n });
  });
  debtors.sort(function (a, b) { return b.amt - a.amt; });
  creditors.sort(function (a, b) { return b.amt - a.amt; });
  var d = 0, c = 0;
  while (d < debtors.length && c < creditors.length) {
    var pay = Math.min(debtors[d].amt, creditors[c].amt);
    if (pay > 0) out.push({ from: debtors[d].i, to: creditors[c].i, amt: pay });
    debtors[d].amt -= pay; creditors[c].amt -= pay;
    if (debtors[d].amt === 0) d++;
    if (creditors[c].amt === 0) c++;
  }
  return out;
}
function pokerNets(poker) {
  return poker.players.map(function (p) {
    return (Number(p.final) || 0) - (Number(p.buyIns) || 0) * (Number(poker.buyIn) || 0);
  });
}
// 麻將重算：依序套用每局，推導莊家/連莊/圈風與每人分數變化
// round: {draw} 或 {winner, type:'self'|'discard', loser, tai}（tai=點選+花牌+手填修正後的總台，不含莊家台）
function mjCompute(mj) {
  var dealer = mj.dealer || 0, streak = 0, wind = 0;
  var scores = [0, 0, 0, 0], details = [];
  (mj.rounds || []).forEach(function (r) {
    var deltas = [0, 0, 0, 0];
    var info = { dealer: dealer, streak: streak, wind: wind, deltas: deltas };
    if (!r.draw) {
      var dealerTai = 1 + 2 * streak;
      var payers = r.type === "self"
        ? [0, 1, 2, 3].filter(function (i) { return i !== r.winner; })
        : [r.loser];
      payers.forEach(function (p) {
        var tai = (Number(r.tai) || 0) +
          ((r.winner === dealer || p === dealer) ? dealerTai : 0);
        var amt = (Number(mj.base) || 0) + tai * (Number(mj.taiValue) || 0);
        deltas[p] -= amt; deltas[r.winner] += amt;
      });
      info.dealerTai = dealerTai;
    }
    deltas.forEach(function (v, i) { scores[i] += v; });
    details.push(info);
    // 推進莊家/連莊/圈風
    if (r.draw || r.winner === dealer) { streak++; }
    else {
      dealer = (dealer + 1) % 4; streak = 0;
      if (dealer === (mj.dealer || 0)) wind = (wind + 1) % 4;
    }
  });
  return { scores: scores, details: details, dealer: dealer, streak: streak, wind: wind };
}
function seatWind(mj, state, idx) { // 門風：莊家為東，依序南西 北
  return WINDS[(idx - state.dealer + 4) % 4];
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { settleTransfers: settleTransfers, pokerNets: pokerNets,
    mjCompute: mjCompute, seatWind: seatWind, TAI_ITEMS: TAI_ITEMS, WINDS: WINDS };
}
if (typeof document === "undefined") return;

/* ---------- 狀態 ---------- */
var KEY = "chess-scoreboard-v1";
function defaults() {
  return {
    tab: "poker",
    poker: { buyIn: 1000, players: [1, 2, 3, 4].map(function (n) {
      return { name: "玩家" + n, buyIns: 1, final: "" }; }), history: [] },
    mj: { base: 300, taiValue: 100, dealer: 0,
      names: ["玩家1", "玩家2", "玩家3", "玩家4"], rounds: [] },
    draft: null
  };
}
var S;
try { S = JSON.parse(localStorage.getItem(KEY)) || defaults(); }
catch (e) { S = defaults(); }
if (!S.poker || !S.mj) S = defaults();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>\"']/g, function (c) {
  return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function fmt(n) { return (n < 0 ? "-$" : "$") + Math.abs(Math.round(n)).toLocaleString(); }
function draft() {
  if (!S.draft) S.draft = { winner: 0, type: "self", loser: 1, items: {}, flowers: 0, manual: "" };
  return S.draft;
}
function draftTai() {
  var d = draft(), sum = 0;
  TAI_ITEMS.forEach(function (it) { if (d.items[it[0]]) sum += it[1]; });
  sum += Number(d.flowers) || 0;
  if (d.manual !== "" && d.manual != null) sum = Number(d.manual) || 0;
  return sum;
}

/* ---------- UI ---------- */
function openScoreboard() { document.body.classList.remove("at-home"); renderSB(); }
function closeScoreboard() { save(); if (typeof render === "function") render(); }
function renderSB() {
  save();
  var app = document.getElementById("app");
  var tabs = '<div class="row-btns sb-tabs">' +
    '<button data-sb-act="tab" data-v="poker" class="' + (S.tab === "poker" ? "btn-gold" : "") + '">🃏 撲克籌碼</button>' +
    '<button data-sb-act="tab" data-v="mj" class="' + (S.tab === "mj" ? "btn-gold" : "") + '">🀄 麻將計分</button>' +
    '<button data-sb-act="close">🚪 回首頁</button></div>';
  app.innerHTML = '<div class="panel wide"><h2>🧮 實體計分板</h2>' + tabs +
    (S.tab === "poker" ? pokerHTML() : mjHTML()) + "</div>";
}
function pokerHTML() {
  var p = S.poker, nets = pokerNets(p);
  var rows = p.players.map(function (pl, i) {
    return '<div class="sb-row"><input type="text" maxlength="10" value="' + esc(pl.name) +
      '" data-sb-field="pname" data-i="' + i + '" aria-label="玩家姓名">' +
      '<span class="sb-ctl"><button data-sb-act="buyin" data-i="' + i + '" data-v="-1">−</button>' +
      "<b>" + pl.buyIns + " 買</b>" +
      '<button data-sb-act="buyin" data-i="' + i + '" data-v="1">＋補碼</button></span>' +
      '<input type="number" inputmode="numeric" placeholder="剩餘籌碼" value="' + esc(pl.final) +
      '" data-sb-field="pfinal" data-i="' + i + '" aria-label="剩餘籌碼">' +
      '<b class="' + (nets[i] >= 0 ? "sb-win" : "sb-lose") + '">' + fmt(nets[i]) + "</b>" +
      '<button data-sb-act="pdel" data-i="' + i + '" aria-label="刪除玩家">✕</button></div>';
  }).join("");
  var totalFinal = p.players.reduce(function (a, pl) { return a + (Number(pl.final) || 0); }, 0);
  var totalBuy = p.players.reduce(function (a, pl) { return a + pl.buyIns * p.buyIn; }, 0);
  var transfers = settleTransfers(nets);
  var settle = transfers.length ? transfers.map(function (t) {
    return "<div>" + esc(p.players[t.from].name) + " → " + esc(p.players[t.to].name) +
      " <b>" + fmt(t.amt) + "</b></div>"; }).join("") : "<div>目前無需轉帳</div>";
  var hist = (p.history || []).slice().reverse().map(function (h) {
    return '<div class="sb-hist">' + esc(h.date) + "：" + h.lines.map(esc).join("、") + "</div>";
  }).join("");
  return '<label class="lab">每買入金額</label>' +
    '<input type="number" inputmode="numeric" value="' + p.buyIn + '" data-sb-field="buyIn">' +
    rows +
    '<div class="row-btns"><button data-sb-act="padd">＋ 新增玩家</button>' +
    '<button class="btn-gold" data-sb-act="psave">💾 存入歷史並開新局</button></div>' +
    '<p class="hint">總買入 ' + fmt(totalBuy) + "，剩餘籌碼合計 " + fmt(totalFinal) +
    (totalFinal !== totalBuy ? "（差額 " + fmt(totalFinal - totalBuy) + "，請確認籌碼數）" : "，帳目平衡 ✅") + "</p>" +
    '<h3>結算（最少轉帳）</h3>' + settle +
    (hist ? "<h3>歷史紀錄</h3>" + hist : "");
}
function mjHTML() {
  var mj = S.mj, st = mjCompute(mj), d = draft();
  var head = '<div class="sb-grid2">' +
    '<label>底<input type="number" inputmode="numeric" value="' + mj.base + '" data-sb-field="base"></label>' +
    '<label>每台<input type="number" inputmode="numeric" value="' + mj.taiValue + '" data-sb-field="taiValue"></label></div>' +
    '<p class="hint">目前：<b>' + WINDS[st.wind] + "風圈</b>，莊家 <b>" + esc(mj.names[st.dealer]) +
    "</b>" + (st.streak ? "（連 " + st.streak + " 拉 " + (st.streak * 2) + "）" : "") + "</p>";
  var board = mj.names.map(function (n, i) {
    return '<div class="sb-row"><span class="sb-wind">' + seatWind(mj, st, i) + "</span>" +
      '<input type="text" maxlength="10" value="' + esc(n) + '" data-sb-field="mname" data-i="' + i + '">' +
      (i === st.dealer ? '<span class="badge">莊</span>' : "") +
      '<b class="' + (st.scores[i] >= 0 ? "sb-win" : "sb-lose") + '">' + fmt(st.scores[i]) + "</b></div>";
  }).join("");
  var dealerSel = '<label class="lab">起莊</label><div class="row-btns">' + mj.names.map(function (n, i) {
    return '<button data-sb-act="dealer" data-v="' + i + '" class="' +
      (mj.dealer === i ? "btn-gold" : "") + '">' + esc(n) + "</button>"; }).join("") + "</div>";
  var winnerSel = '<label class="lab">胡牌者</label><div class="row-btns">' + mj.names.map(function (n, i) {
    return '<button data-sb-act="winner" data-v="' + i + '" class="' +
      (d.winner === i ? "btn-gold" : "") + '">' + esc(n) + "</button>"; }).join("") + "</div>";
  var typeSel = '<div class="row-btns">' +
    '<button data-sb-act="type" data-v="self" class="' + (d.type === "self" ? "btn-gold" : "") + '">自摸（三家付）</button>' +
    '<button data-sb-act="type" data-v="discard" class="' + (d.type === "discard" ? "btn-gold" : "") + '">放槍（一家付）</button></div>';
  var loserSel = d.type === "discard" ? '<label class="lab">放槍者</label><div class="row-btns">' +
    mj.names.map(function (n, i) {
      return '<button data-sb-act="loser" data-v="' + i + '" class="' +
        (d.loser === i ? "btn-red" : "") + '">' + esc(n) + "</button>"; }).join("") + "</div>" : "";
  var items = '<label class="lab">台數點選（目前 ' + draftTai() + ' 台，不含莊家台）</label><div class="sb-items">' +
    TAI_ITEMS.map(function (it) {
      return '<button data-sb-act="item" data-v="' + it[0] + '" class="' +
        (d.items[it[0]] ? "btn-gold" : "") + '">' + it[0] + " " + it[1] + "</button>"; }).join("") + "</div>" +
    '<div class="sb-grid2"><label>花牌張數<input type="number" inputmode="numeric" min="0" max="8" value="' +
    d.flowers + '" data-sb-field="flowers"></label>' +
    '<label>手填總台（覆蓋點選）<input type="number" inputmode="numeric" placeholder="留空用點選" value="' +
    esc(d.manual) + '" data-sb-field="manual"></label></div>';
  var actions = '<div class="row-btns"><button class="btn-green big-btn" data-sb-act="mjadd">✅ 記錄本局</button>' +
    '<button class="big-btn" data-sb-act="mjdraw">流局（莊家連莊）</button></div>';
  var hist = mj.rounds.map(function (r, i) {
    var info = st.details[i];
    var txt = r.draw ? "流局" :
      esc(mj.names[r.winner]) + (r.type === "self" ? " 自摸" : " 胡 " + esc(mj.names[r.loser]) + " 放槍") +
      " " + r.tai + " 台";
    return '<div class="sb-hist">第 ' + (i + 1) + " 局（" + WINDS[info.wind] + "圈 莊" +
      esc(mj.names[info.dealer]) + (info.streak ? " 連" + info.streak : "") + "）" + txt +
      ' <button data-sb-act="mjdel" data-v="' + i + '">刪除</button></div>';
  }).reverse().join("");
  var transfers = settleTransfers(st.scores);
  var settle = transfers.length ? transfers.map(function (t) {
    return "<div>" + esc(mj.names[t.from]) + " → " + esc(mj.names[t.to]) +
      " <b>" + fmt(t.amt) + "</b></div>"; }).join("") : "<div>目前無需轉帳</div>";
  return head + board + dealerSel + winnerSel + typeSel + loserSel + items + actions +
    "<h3>結算（最少轉帳）</h3>" + settle +
    (hist ? "<h3>每局歷史</h3>" + hist : "") +
    '<div class="row-btns"><button class="btn-red" data-sb-act="mjreset">🗑 清除麻將紀錄</button></div>';
}

/* ---------- 事件委派 ---------- */
document.addEventListener("click", function (e) {
  var el = e.target && e.target.closest ? e.target.closest("[data-sb-act]") : null;
  if (!el) return;
  var act = el.getAttribute("data-sb-act"), v = el.getAttribute("data-v"),
      i = Number(el.getAttribute("data-i")), d = draft();
  if (act === "open") return openScoreboard();
  if (act === "close") return closeScoreboard();
  if (act === "tab") S.tab = v;
  else if (act === "padd") S.poker.players.push({ name: "玩家" + (S.poker.players.length + 1), buyIns: 1, final: "" });
  else if (act === "pdel") { if (S.poker.players.length > 2) S.poker.players.splice(i, 1); }
  else if (act === "buyin") S.poker.players[i].buyIns = Math.max(0, S.poker.players[i].buyIns + Number(v));
  else if (act === "psave") {
    var nets = pokerNets(S.poker);
    S.poker.history = (S.poker.history || []).concat([{
      date: new Date().toLocaleDateString("zh-TW"),
      lines: S.poker.players.map(function (pl, j) { return pl.name + " " + fmt(nets[j]); })
    }]).slice(-10);
    S.poker.players.forEach(function (pl) { pl.buyIns = 1; pl.final = ""; });
  }
  else if (act === "dealer") { if (!S.mj.rounds.length) S.mj.dealer = Number(v); }
  else if (act === "winner") d.winner = Number(v);
  else if (act === "loser") d.loser = Number(v);
  else if (act === "type") d.type = v;
  else if (act === "item") d.items[v] = !d.items[v];
  else if (act === "mjadd") {
    if (d.type === "discard" && d.loser === d.winner) { alert("放槍者不能是胡牌者"); return; }
    S.mj.rounds.push({ winner: d.winner, type: d.type, loser: d.loser, tai: draftTai() });
    S.draft = null;
  }
  else if (act === "mjdraw") { S.mj.rounds.push({ draw: true }); S.draft = null; }
  else if (act === "mjdel") S.mj.rounds.splice(Number(v), 1);
  else if (act === "mjreset") { if (confirm("清除全部麻將紀錄？")) { S.mj.rounds = []; S.draft = null; } }
  renderSB();
});
document.addEventListener("change", function (e) {
  var el = e.target, f = el.getAttribute && el.getAttribute("data-sb-field");
  if (!f) return;
  var i = Number(el.getAttribute("data-i")), d = draft();
  if (f === "pname") S.poker.players[i].name = el.value;
  else if (f === "pfinal") S.poker.players[i].final = el.value;
  else if (f === "buyIn") S.poker.buyIn = Number(el.value) || 0;
  else if (f === "mname") S.mj.names[i] = el.value;
  else if (f === "base") S.mj.base = Number(el.value) || 0;
  else if (f === "taiValue") S.mj.taiValue = Number(el.value) || 0;
  else if (f === "flowers") d.flowers = Number(el.value) || 0;
  else if (f === "manual") d.manual = el.value;
  renderSB();
});
})();
