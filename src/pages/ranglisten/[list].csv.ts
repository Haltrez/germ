import type { GetStaticPaths } from 'astro';
import { RANKINGS, rankingRows } from '../../lib/rankings.ts';
import { toRow, toCsv, csvResponse } from '../../lib/rtpdata.ts';

export const getStaticPaths = (() => RANKINGS.map((r) => ({ params: { list: r.slug }, props: { slug: r.slug } }))) satisfies GetStaticPaths;
export async function GET({ props }: { props: { slug: string } }) {
  const r = RANKINGS.find((x) => x.slug === props.slug)!;
  return csvResponse(toCsv((await rankingRows(r)).map(toRow), ['rank'], (_r, i) => [i + 1]));
}
