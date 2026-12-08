import type {Bar, Instrument, Market} from '../types/market.ts';

const currencies = {
  US: new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}),
  NSE: new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}),
};
const dates = {
  US: new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'}),
  NSE: new Intl.DateTimeFormat('en-IN',{month:'short',day:'numeric',timeZone:'Asia/Kolkata'}),
  intraday: new Intl.DateTimeFormat('en-IN',{hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'}),
};
const volumes = new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1});
export const compact = (value?: number) => value !== undefined && Number.isFinite(value) ? volumes.format(value) : '—';
export const money = (value: number | null | undefined, market: Market) => typeof value === 'number' && Number.isFinite(value) && value > 0 ? currencies[market].format(value) : '—';
export const date = (time: number, market: Market, intraday: boolean) => dates[intraday ? 'intraday' : market].format(time);
export const sameStock = (a: Instrument,b: Instrument) => a.market === b.market && a.id === b.id;
export const missingKey = (market: Market) => 'Add ' + (market === 'NSE' ? 'UPSTOX_ANALYTICS_TOKEN' : 'MASSIVE_API_KEY') + ' to .env and restart StoxMap.';
export function safeLink(value?: string) {
  try { const url = new URL(value ?? ''); return url.protocol === 'https:' ? url.href : ''; }
  catch { return ''; }
}

export function average(bars: Bar[], key: keyof Bar) {
  return bars.reduce((sum, bar) => sum + bar[key], 0) / bars.length;
}

export function barsWithin(bars: Bar[], days: number) {
  const cutoff = (bars.at(-1)?.t ?? 0) - days * 86400000;
  return bars.filter(bar => bar.t >= cutoff);
}

export function normalizeBars(bars: Bar[]) {
  return bars.filter(b => [b.t,b.o,b.h,b.l,b.c,b.v].every(Number.isFinite)).sort((a,b) => a.t-b.t);
}
