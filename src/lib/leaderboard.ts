// Shared data and labels for the reining leaderboard (QData, reining only).
// Data file: src/data/leaderboard.json, refreshed with `node scripts/update-leaderboard.mjs`.
import { getCollection } from 'astro:content';
import lb from '../data/leaderboard.json';

export type Lang = 'it' | 'en';
export type ListId = 'sires' | 'dams' | 'earners' | 'owners' | 'breeders' | 'bmsires' | 'grandsires';

export { lb };
export const LISTS = lb.lists as ListId[];
export const PERIODS = lb.periods as string[];
export const CURRENT = String(lb.currentYear);
export const periodSlug = (p: string) => (p === 'AllTime' ? 'all-time' : p);
export const periodLabel = (p: string) => (p === 'AllTime' ? 'All Time' : p);

// List names stay in English (official QData / AQHA terms); the line explains them.
export const NAMES: Record<ListId, { name: string; it: string; en: string; aqhaOnly?: boolean; paint?: boolean }> = {
  sires: { name: 'Sires', it: 'Gli stalloni, per vincite dei loro figli', en: 'Stallions ranked by their offspring’s earnings', paint: true },
  dams: { name: 'Dams', it: 'Le fattrici, per vincite dei loro figli', en: 'Mares ranked by their offspring’s earnings' },
  earners: { name: 'Money-Earners', it: 'I cavalli che hanno vinto di più', en: 'The highest-earning horses', paint: true },
  owners: { name: 'Owners', it: 'I proprietari, per vincite dei loro cavalli', en: 'Owners ranked by their horses’ earnings', aqhaOnly: true },
  breeders: { name: 'Breeders', it: 'Gli allevatori, per vincite dei cavalli che hanno allevato', en: 'Breeders ranked by the earnings of horses they bred', aqhaOnly: true },
  bmsires: { name: 'Broodmare Sires', it: 'Gli stalloni, per vincite dei figli delle loro figlie', en: 'Stallions ranked by their daughters’ offspring', aqhaOnly: true },
  grandsires: { name: 'Paternal Grandsires', it: 'Gli stalloni, per vincite dei figli dei loro figli', en: 'Stallions ranked by their sons’ offspring', aqhaOnly: true },
};

export const rowsFor = (period: string, list: ListId) => ((lb.data as any)[period]?.[list] ?? []) as any[];

export async function horseIndex(lang: Lang) {
  const map = new Map<string, { href: string; img?: string }>();
  for (const type of ['stalloni', 'fattrici'] as const) {
    for (const h of await getCollection(type)) {
      const d = h.data as any;
      const entry = { href: `/${lang}/${type}/${h.id}`, img: d.cardImage || d.mainImage };
      for (const n of [d.name, d.nickname]) if (n) map.set(String(n).toLowerCase().trim(), entry);
    }
  }
  return (name?: string | null) => (name ? map.get(name.toLowerCase().trim()) : undefined);
}

export const usd = (n: number) => '$' + n.toLocaleString('en-US');
export const short = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}K` : usd(n));

export function texts(lang: Lang) {
  const isEn = lang === 'en';
  const updated = new Date(lb.updated + 'T00:00:00Z').toLocaleDateString(isEn ? 'en-US' : 'it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const int = (n: number) => n.toLocaleString(isEn ? 'en-US' : 'it-IT');
  const SEX: Record<string, [string, string]> = { S: ['stallone', 'stallion'], M: ['femmina', 'mare'], G: ['castrone', 'gelding'] };
  return {
    isEn, int, updated,
    sex: (s?: string) => (s && SEX[s] ? SEX[s][isEn ? 1 : 0] : ''),
    place: (s?: string | null) => (s ? s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : ''),
    intro: isEn
      ? `Reining rankings by earnings. Top 50 of each list, QData figures updated ${updated}.`
      : `Le classifiche del reining per vincite. I primi 50 di ogni lista, dati QData aggiornati al ${updated}.`,
    list: isEn ? 'List' : 'Classifica',
    year: isEn ? 'Year' : 'Anno',
    updatedLabel: isEn ? `Updated ${updated}` : `Aggiornato al ${updated}`,
    source: isEn ? 'Source' : 'Fonte',
    provisional: isEn ? `${lb.currentYear} figures are provisional until mid-March.` : `I dati ${lb.currentYear} sono provvisori fino a metà marzo.`,
    aqha: isEn ? 'AQHA Quarter Horses only.' : 'Solo Quarter Horse AQHA.',
    paint: isEn ? 'Includes Paint Horses.' : 'Comprende anche i Paint.',
    partial: isEn ? 'QData publishes only part of this list for this year.' : 'Per quest’anno QData pubblica solo una parte della classifica.',
    leader: isEn ? 'No. 1' : 'N. 1',
    earnings: isEn ? 'Earnings' : 'Vincite',
    average: isEn ? 'Average' : 'Media',
    by: isEn ? 'by' : 'da',
    top: isEn ? 'Top earner' : 'Il migliore',
    // what the "count" column means in each list
    count: (list: ListId) =>
      list === 'owners' || list === 'breeders' ? (isEn ? 'horses' : 'cavalli a premio')
      : list === 'bmsires' || list === 'grandsires' ? (isEn ? 'grand-offspring' : 'nipoti a premio')
      : isEn ? 'money-earners' : 'figli a premio',
    // second line under a name, per list
    detail: (list: ListId, r: any, link: (n?: string | null) => any) => {
      switch (list) {
        case 'earners': return [r.foaled, SEX[r.sex]?.[isEn ? 1 : 0]].filter(Boolean).join(' · ');
        case 'dams': return [r.foaled, r.damSire && `${isEn ? 'by' : 'da'} ${r.damSire}`].filter(Boolean).join(' · ');
        case 'owners': case 'breeders': return r.location ? r.location.toLowerCase().replace(/\b\w/g, (c: string) => c.toUpperCase()) : '';
        default: return r.foaled ? String(r.foaled) : '';
      }
    },
  };
}
