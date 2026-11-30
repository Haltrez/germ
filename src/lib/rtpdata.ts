/**
 * RTP / Max-Win dataset built only from the official slot data (src/data/slots).
 * Missing values stay empty: nothing is estimated.
 */
import { getSlotViews, isTodo, type SlotView } from './slots.ts';
import { SITE_URL } from '../config/site.ts';

/** Slots with their own "<Slot> RTP: alle Versionen" page. Only games whose maker publishes several RTP versions. */
export const RTP_PAGES = [
  'wanted-dead-or-a-wild', 'le-bandit', 'chaos-crew', 'rip-city', 'chaos-crew-2',
  'benny-the-beer', 'mighty-masks', 'xmas-drop', 'le-prechaun', 'le-vampire',
] as const;

export const rtpPagePath = (slug: string) => `/rtp/${slug}/`;
export const hasRtpPage = (slug: string) => (RTP_PAGES as readonly string[]).includes(slug);

/** All published RTP versions, highest first. Empty when the maker publishes none. */
export function rtpVersions(v: SlotView): number[] {
  const r = v.data.rtp;
  if (isTodo(r)) return [];
  return (Array.isArray(r) ? [...r] : [r]).sort((a, b) => b - a);
}

export interface DataRow {
  slug: string;
  name: string;
  provider: string;
  providerName: string;
  rtpVersions: number[];
  maxWin: number | null;
  volatility: string;
  releaseDate: string;
  sourceUrl: string;
  lastVerified: string;
  path: string;
}

export const toRow = (v: SlotView): DataRow => ({
  slug: v.id,
  name: v.data.name,
  provider: v.data.provider,
  providerName: v.provider?.data.name ?? v.data.provider,
  rtpVersions: rtpVersions(v),
  maxWin: isTodo(v.data.maxWinMultiplier) ? null : v.data.maxWinMultiplier,
  volatility: isTodo(v.data.volatility) ? '' : v.data.volatility,
  releaseDate: isTodo(v.data.releaseDate) ? '' : String(v.data.releaseDate),
  sourceUrl: v.data.sourceUrls[0] ?? '',
  lastVerified: isTodo(v.data.lastVerified) ? '' : String(v.data.lastVerified),
  path: v.path,
});

export async function datasetRows(): Promise<DataRow[]> {
  return (await getSlotViews()).map(toRow).sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

/** Newest verification date in a set of rows (the dataset's "Stand"). */
export const standOf = (rows: DataRow[]) => rows.reduce((m, r) => (r.lastVerified > m ? r.lastVerified : m), '');

export const citation = (stand: string) => `Quelle: kostenlosespielautomaten.de, Herstellerangaben, Stand ${stand}`;

const cell = (v: string | number | null) => {
  const s = v === null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV (comma separated, dot decimals, UTF-8). RTP versions are joined with ";". */
export function toCsv(rows: DataRow[], first: string[] = [], extra: (r: DataRow, i: number) => (string | number)[] = () => []): string {
  const head = [...first, 'slug', 'name', 'provider', 'rtp_versions', 'rtp_max', 'rtp_min', 'rtp_version_count', 'max_win_x', 'volatility', 'release_date', 'source_url', 'last_verified', 'page_url'];
  const lines = rows.map((r, i) => [
    ...extra(r, i), r.slug, r.name, r.providerName, r.rtpVersions.join(';'),
    r.rtpVersions[0] ?? null, r.rtpVersions.at(-1) ?? null, r.rtpVersions.length,
    r.maxWin, r.volatility, r.releaseDate, r.sourceUrl, r.lastVerified, new URL(r.path, SITE_URL).href,
  ].map(cell).join(','));
  return `# ${citation(standOf(rows))}\n${head.join(',')}\n${lines.join('\n')}\n`;
}

export const csvResponse = (body: string) =>
  new Response(body, { headers: { 'Content-Type': 'text/csv; charset=utf-8' } });

export const pct = (n: number, d = 2) => `${n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })}\u00a0%`;
