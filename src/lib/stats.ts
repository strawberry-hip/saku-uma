import type { Day, Race } from './schema.ts';

export type Outcome = 'hit' | 'miss' | 'pending' | 'void';

/** 的中 = 軸馬が1着(1着同着を含む) */
export function judge(race: Race): Outcome {
  if (race.void) return 'void';
  const r = race.result;
  if (!r?.first) return 'pending';
  return r.first.no === race.axisNo || (r.deadHeat && r.second?.no === race.axisNo) ? 'hit' : 'miss';
}

export interface Tally { hits: number; decided: number; pending: number }

/** 結果待ちと集計対象外は的中率の分母に入れない */
export function tally(races: Race[]): Tally {
  const outcomes = races.map(judge);
  const count = (o: Outcome) => outcomes.filter((x) => x === o).length;
  return { hits: count('hit'), decided: count('hit') + count('miss'), pending: count('pending') };
}

export function rate(t: Tally): string {
  return t.decided === 0 ? '—' : `${((t.hits / t.decided) * 100).toFixed(1)}%`;
}

export function groupTally(days: Day[], key: (day: Day, race: Race) => string): [string, Tally][] {
  const groups = new Map<string, Race[]>();
  for (const day of days) {
    for (const race of day.races) {
      const k = key(day, race);
      groups.set(k, [...(groups.get(k) ?? []), race]);
    }
  }
  return [...groups].map(([k, races]) => [k, tally(races)]);
}
