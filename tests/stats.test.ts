import test from 'node:test';
import assert from 'node:assert/strict';
import { daySchema } from '../src/lib/schema.ts';
import { judge, rate, tally } from '../src/lib/stats.ts';

const race = (extra: object = {}) => ({ venue: '中山', raceNo: 1, axisNo: 7, axisName: 'テスト', ...extra });
const parse = (...races: object[]) => daySchema.parse({ date: '2027-01-09', races }).races;
const one = (extra: object) => judge(parse(race(extra))[0]!);

test('軸馬が1着のときだけ的中', () => {
  assert.equal(one({ result: { first: 7 } }), 'hit');
  assert.equal(one({ result: { first: 3, second: 7 } }), 'miss');
});
test('1着同着は的中', () => {
  assert.equal(one({ result: { first: 3, second: 7, deadHeat: true } }), 'hit');
});
test('CMSの空欄は結果待ち', () => {
  assert.equal(one({}), 'pending');
  assert.equal(one({ result: null }), 'pending');
  assert.equal(one({ raceName: '', result: { first: null, second: '', deadHeat: false } }), 'pending');
});
test('的中率の分母は結果が出たレースだけ', () => {
  const t = tally(parse(
    race({ result: { first: 7 } }),
    race({ raceNo: 2, result: { first: 1 } }),
    race({ raceNo: 3 }),
    race({ raceNo: 4, void: true, result: { first: 7 } }),
  ));
  assert.deepEqual(t, { hits: 1, decided: 2, pending: 1 });
  assert.equal(rate(t), '50.0%');
  assert.equal(rate({ hits: 0, decided: 0, pending: 1 }), '—');
});
test('入力ミスは弾く', () => {
  assert.throws(() => parse(race({ axisNo: 19 })));
  assert.throws(() => parse(race({ result: { second: 2 } })));
  assert.throws(() => parse(race({ result: { first: 2, second: 2 } })));
  assert.throws(() => parse(race(), race()));
});
test('引用符なしのYAML日付も受け付ける', () => {
  assert.equal(daySchema.parse({ date: new Date('2027-01-09'), races: [race()] }).date, '2027-01-09');
});
test('着順は馬番だけでも、人気などを付けても書ける', () => {
  const [r] = parse(race({ surface: '芝', distance: 2000, result: { first: { no: 7, popularity: 1, odds: 2.4, jockey: '架空' }, second: 3 } }));
  assert.equal(judge(r!), 'hit');
  assert.deepEqual(r!.result?.second, { no: 3 });
});
test('CMSで空のままの着順と払戻金は結果待ち', () => {
  const empty = { no: null, popularity: null, odds: null, jockey: '' };
  assert.equal(one({ surface: '', distance: null, result: { first: empty, second: empty, third: empty, deadHeat: false, payouts: [{ bet: '', combo: '', amount: null }] } }), 'pending');
});
test('払戻金の入力ミスは弾く', () => {
  const pay = (...payouts: object[]) => parse(race({ result: { first: 7, payouts } }));
  assert.equal(pay({ bet: '単勝', combo: 7, amount: 240 })[0]!.result!.payouts[0]!.combo, '7');
  pay({ bet: '枠連', combo: '4-4', amount: 900 });
  for (const bad of [
    { bet: '馬連', combo: '7', amount: 500 },
    { bet: '馬連', combo: '7-7', amount: 500 },
    { bet: '枠連', combo: '4-9', amount: 500 },
    { bet: '3連単', combo: '7→3→12', amount: 500 },
    { bet: '単勝', combo: '7', amount: 95 },
  ]) assert.throws(() => pay(bad), JSON.stringify(bad));
  assert.throws(() => pay({ bet: '単勝', combo: '7', amount: 240 }, { bet: '単勝', combo: '7', amount: 240 }));
  assert.throws(() => parse(race({ result: { payouts: [{ bet: '単勝', combo: '7', amount: 240 }] } })));
  assert.throws(() => parse(race({ result: { first: { jockey: '馬番なし' } } })));
});
