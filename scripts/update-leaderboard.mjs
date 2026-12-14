// Downloads the reining leaderboards from QData (qstallions.com/leaders)
// and saves them to src/data/leaderboard.json.
// Run: node scripts/update-leaderboard.mjs
import { writeFile } from 'node:fs/promises';

const API = 'https://api.robinglenn.com/QStallionsAPI';
const FIRST_YEAR = 2018;

// QData report id -> our list id
const LISTS = {
  LeadingSires: 'sires',
  LeadingDams: 'dams',
  MoneyEarners: 'earners',
  Owners: 'owners',
  Breeders: 'breeders',
  LeadingBMSires: 'bmsires',
  LeadingDamSires: 'grandsires',
};

// QData wraps some names in a link + logo: keep only the text
const clean = (v = '') =>
  String(v)
    .replace(/<br\s*\/?>/gi, ', ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s*&\s*/g, ' & ')
    .replace(/\s+/g, ' ')
    .replace(/,\s*$/, '')
    .trim();
const num = (v) => {
  const n = Number(String(v ?? '').replace(/[$,\s]/g, ''));
  return Number.isFinite(n) ? n : 0;
};
// "GOLDEN COINS, 2020, $625,252" -> { name, year, earnings }
const topEarner = (v) => {
  const m = clean(v).match(/^(.*?),\s*(\d{4}),\s*\$([\d,]+)$/);
  return m ? { name: m[1], year: Number(m[2]), earnings: num(m[3]) } : null;
};

function row(list, r) {
  const base = { rank: num(r.rank), name: clean(r.sireName), earnings: num(r.earnings) };
  switch (list) {
    case 'sires':
      return { ...base, foaled: num(r.yearFoaled) || null, earners: num(r.moneyEarners), average: num(r.averageEarnings), top: topEarner(r.topMoneyEarner) };
    case 'dams':
      return { ...base, foaled: num(r.yearFoaled) || null, damSire: clean(r.damSire) || null, earners: num(r.moneyEarners), average: num(r.averageEarnings), top: topEarner(r.topMoneyEarner) };
    case 'earners':
      return { ...base, foaled: num(r.yearFoaled) || null, sex: clean(r.sex) || null, sire: clean(r.sire), dam: clean(r.dam), damSire: clean(r.damSire) || null, breeder: clean(r.breeder), owner: clean(r.owner) };
    case 'owners':
    case 'breeders':
      return { ...base, location: clean(r.location) || null, earners: num(r.moneyEarners), average: num(r.averageEarnings), top: topEarner(r.topMoneyEarner) };
    case 'bmsires':
      return { ...base, foaled: num(r.yearFoaled) || null, daughters: num(r.numbProducingDaughters), earners: num(r.moneyEarners), average: num(r.averageEarnings), topDaughter: clean(r.topProducingDaughter) || null };
    case 'grandsires':
      return { ...base, foaled: num(r.yearFoaled) || null, sons: num(r.siringSonCount), earners: num(r.moneyEarners), average: num(r.averageEarnings), topSon: clean(r.topSiringSon) || null };
  }
}

async function get(path, params = {}) {
  const qs = new URLSearchParams({ ...params, format: 'json' });
  const res = await fetch(`${API}/${path}?${qs}`, { headers: { 'User-Agent': 'Mozilla/5.0 (ReiningFactory leaderboard update)' } });
  if (!res.ok) throw new Error(`${path} ${JSON.stringify(params)}: HTTP ${res.status}`);
  return res.json();
}

const updated = (await get('GetLBLastUpdated')).result;
const currentYear = Number(updated.slice(0, 4));
const periods = [];
for (let y = currentYear; y >= FIRST_YEAR; y--) periods.push(String(y));
periods.push('AllTime');

const data = { source: 'https://qstallions.com/leaders/', updated, currentYear, periods, lists: Object.values(LISTS), data: {} };

for (const period of periods) {
  data.data[period] = {};
  for (const [which, list] of Object.entries(LISTS)) {
    const json = await get('getLeadingSires', { which, code: 'Reining', timeCode: period });
    const rows = (json.result ?? []).map((r) => row(list, r)).sort((a, b) => a.rank - b.rank);
    data.data[period][list] = rows;
    console.log(period.padEnd(8), list.padEnd(11), rows.length);
  }
}

await writeFile(new URL('../src/data/leaderboard.json', import.meta.url), JSON.stringify(data));
console.log('Saved src/data/leaderboard.json, QData updated', updated);
