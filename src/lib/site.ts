import { getCollection } from 'astro:content';
import type { Day } from './schema';

export const TITLE = 'さくま名人のぐりぐり軸馬予想';
export const isSample = process.env.SAMPLE === '1';

export const url = (path = '') => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path}`;

export function formatDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  const w = '日月火水木金土'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${y}年${m}月${d}日(${w})`;
}

/** 新しい順 */
export async function getDays(): Promise<Day[]> {
  const days = (await getCollection('days')).map((e) => e.data);
  days.sort((a, b) => b.date.localeCompare(a.date));
  const dup = days.find((d, i) => days[i + 1]?.date === d.date);
  if (dup) throw new Error(`${dup.date} の予想ファイルが2つあります。1つにまとめてください。`);
  return days;
}
