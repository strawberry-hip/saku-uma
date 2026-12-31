import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { daySchema } from './lib/schema';

// SAMPLE=1 のときだけ架空のサンプルを使う。公開ビルドには混ざらない。
const base = process.env.SAMPLE === '1' ? './src/data/samples' : './src/data/days';

export const collections = {
  days: defineCollection({ loader: glob({ pattern: '*.{yml,yaml}', base }), schema: daySchema }),
};
