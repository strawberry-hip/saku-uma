import { z } from 'astro/zod';

export const VENUES = ['札幌', '函館', '福島', '新潟', '東京', '中山', '中京', '京都', '阪神', '小倉'] as const;

export const SURFACES = ['芝', 'ダート', '障害'] as const;

/** 券種ごとの、組み合わせに入る番号の数 */
export const BETS = { 単勝: 1, 複勝: 1, 枠連: 2, 馬連: 2, ワイド: 2, 馬単: 2, '3連複': 3, '3連単': 3 } as const;
type Bet = keyof typeof BETS;

/** CMSが空欄を null や ""、空の入れ物で保存しても「未入力」として扱う */
export function clean(value: unknown): unknown {
  if (value === null || value === '') return undefined;
  if (Array.isArray(value)) return value.map(clean).filter((v) => v !== undefined);
  if (typeof value === 'object' && value !== undefined && !(value instanceof Date)) {
    const entries = Object.entries(value).map(([k, v]) => [k, clean(v)]).filter(([, v]) => v !== undefined);
    return entries.length ? Object.fromEntries(entries) : undefined;
  }
  return value;
}

const horseNo = z.number().int().min(1).max(18);
const text = z.coerce.string();

// 馬番だけなら `first: 7` とも書ける
const placing = z.preprocess(
  (v) => (typeof v === 'number' ? { no: v } : v),
  z.object({
    no: horseNo,
    popularity: z.number().int().min(1).max(18).optional(),
    odds: z.number().min(1).optional(),
    jockey: text.optional(),
  }),
);

const payout = z
  .object({
    bet: z.enum(Object.keys(BETS) as [Bet, ...Bet[]]),
    combo: text.pipe(z.string().regex(/^\d{1,2}(-\d{1,2})*$/, '組み合わせは 3-7 のように半角の数字とハイフンで書いてください')),
    amount: z.number().int().min(100).multipleOf(10),
  })
  .superRefine((p, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message: `${p.bet} ${p.combo}: ${message}` });
    const nos = p.combo.split('-').map(Number);
    const max = p.bet === '枠連' ? 8 : 18;
    if (nos.length !== BETS[p.bet]) fail(`番号は${BETS[p.bet]}つ必要です`);
    if (nos.some((n) => n < 1 || n > max)) fail(`番号は1から${max}までです`);
    // 枠連だけは同じ枠どうし(ゾロ目)がある
    if (p.bet !== '枠連' && new Set(nos).size !== nos.length) fail('同じ番号が2回入っています');
  });

const result = z
  .object({
    first: placing.optional(),
    second: placing.optional(),
    third: placing.optional(),
    deadHeat: z.boolean().default(false),
    payouts: z.array(payout).default([]),
  })
  .superRefine((r, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
    if (!r.first && (r.second || r.third || r.payouts.length)) fail('1着の馬番が未入力です');
    if (r.deadHeat && !(r.first && r.second)) fail('1着同着のときは1着と2着の両方に馬番を入れてください');
    const nos = [r.first, r.second, r.third].flatMap((p) => (p ? [p.no] : []));
    if (new Set(nos).size !== nos.length) fail('着順に同じ馬番が2回入っています');
    const keys = r.payouts.map((p) => `${p.bet} ${p.combo}`);
    const dup = keys.find((k, i) => keys.indexOf(k) !== i);
    if (dup) fail(`払戻金の ${dup} が2回入っています`);
  });

const race = z.object({
  venue: z.enum(VENUES),
  raceNo: z.number().int().min(1).max(12),
  raceName: text.optional(),
  surface: z.enum(SURFACES).optional(),
  distance: z.number().int().min(800).max(5000).optional(),
  axisNo: horseNo,
  axisName: text,
  reason: text.optional(),
  result: result.optional(),
  review: text.optional(),
  void: z.boolean().default(false),
});

export const daySchema = z.preprocess(
  clean,
  z
    .object({
      // YAMLの日付は Date になることがあるので文字列へそろえる
      date: z.preprocess(
        (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v),
        z.iso.date(),
      ),
      comment: text.optional(),
      races: z.array(race).min(1),
    })
    .superRefine((d, ctx) => {
      const keys = d.races.map((r) => `${r.venue}${r.raceNo}R`);
      const dup = keys.find((k, i) => keys.indexOf(k) !== i);
      if (dup) ctx.addIssue({ code: 'custom', message: `${dup} が2回入っています` });
    }),
);

export type Day = z.infer<typeof daySchema>;
export type Race = Day['races'][number];
