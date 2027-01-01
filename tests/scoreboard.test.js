const assert = require("assert");
const SB = require("../scoreboard.js");
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("PASS", name); }
  catch (e) { fail++; console.log("FAIL", name, e.message); } }

/* 撲克結算 */
t("poker nets", () => {
  const poker = { buyIn: 1000, players: [
    { name: "A", buyIns: 1, final: 2500 }, { name: "B", buyIns: 2, final: 500 },
    { name: "C", buyIns: 1, final: 1000 }] };
  assert.deepStrictEqual(SB.pokerNets(poker), [1500, -1500, 0]);
});
t("settle minimal transfers", () => {
  const tr = SB.settleTransfers([1500, -1000, -500, 0]);
  assert.strictEqual(tr.length, 2);
  assert.ok(tr.every(x => x.to === 0));
  assert.strictEqual(tr.reduce((a, x) => a + x.amt, 0), 1500);
});
t("settle balanced no transfers", () => {
  assert.deepStrictEqual(SB.settleTransfers([0, 0, 0]), []);
});

/* 麻將：底300 台100，起莊玩家0 */
function mj(rounds) {
  return { base: 300, taiValue: 100, dealer: 0,
    names: ["A", "B", "C", "D"], rounds };
}
t("mj self-draw by dealer includes dealer tai", () => {
  // 莊家自摸 2 台：每家付 300+(2+1)*100=600
  const st = SB.mjCompute(mj([{ winner: 0, type: "self", tai: 2 }]));
  assert.deepStrictEqual(st.scores, [1800, -600, -600, -600]);
  assert.strictEqual(st.dealer, 0); assert.strictEqual(st.streak, 1);
});
t("mj self-draw non-dealer, dealer pays extra", () => {
  // B 自摸 1 台：莊家 A 付 300+(1+1)*100=500，C/D 付 400
  const st = SB.mjCompute(mj([{ winner: 1, type: "self", tai: 1 }]));
  assert.deepStrictEqual(st.scores, [-500, 1300, -400, -400]);
  assert.strictEqual(st.dealer, 1); assert.strictEqual(st.streak, 0);
});
t("mj discard single payer", () => {
  // C 放槍給 B 3 台：C 付 300+300=600
  const st = SB.mjCompute(mj([{ winner: 1, type: "discard", loser: 2, tai: 3 }]));
  assert.deepStrictEqual(st.scores, [0, 600, -600, 0]);
  assert.strictEqual(st.dealer, 1);
});
t("mj dealer discard pays dealer tai", () => {
  // 莊家 A 放槍給 B 0 台：A 付 300+1*100=400
  const st = SB.mjCompute(mj([{ winner: 1, type: "discard", loser: 0, tai: 0 }]));
  assert.deepStrictEqual(st.scores, [-400, 400, 0, 0]);
});
t("mj streak adds 2 tai per streak", () => {
  // 莊家連莊後再自摸 0 台：莊家台=1+2=3，每家付 300+300=600
  const st = SB.mjCompute(mj([
    { winner: 0, type: "self", tai: 0 },
    { winner: 0, type: "self", tai: 0 }]));
  assert.deepStrictEqual(st.scores, [1200 + 1800, -400 - 600, -400 - 600, -400 - 600]);
  assert.strictEqual(st.streak, 2);
});
t("mj draw keeps dealer and streak", () => {
  const st = SB.mjCompute(mj([{ draw: true }]));
  assert.deepStrictEqual(st.scores, [0, 0, 0, 0]);
  assert.strictEqual(st.dealer, 0); assert.strictEqual(st.streak, 1);
});
t("mj wind rotates after full dealer rotation", () => {
  const rounds = [1, 2, 3, 0].map(w => ({ winner: w, type: "discard", loser: (w + 1) % 4, tai: 0 }));
  const st = SB.mjCompute(mj(rounds));
  assert.strictEqual(st.dealer, 0);
  assert.strictEqual(st.wind, 1); // 南風圈
  assert.strictEqual(SB.seatWind(mj(rounds), st, 0), "東");
  assert.strictEqual(SB.seatWind(mj(rounds), st, 1), "南");
});
t("mj delete round recomputes", () => {
  const rounds = [{ winner: 0, type: "self", tai: 0 },
                  { winner: 1, type: "self", tai: 0 }];
  const full = SB.mjCompute(mj(rounds));
  const cut = SB.mjCompute(mj(rounds.slice(0, 1)));
  assert.notDeepStrictEqual(full.scores, cut.scores);
  assert.deepStrictEqual(cut.scores, [1200, -400, -400, -400]);
});

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
