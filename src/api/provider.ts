import type {Market, QueryParams} from '../types/market.ts';

export const massive = process.env.MASSIVE_API_KEY;
export const upstox = process.env.UPSTOX_ANALYTICS_TOKEN?.trim();
const cache = new Map<string,{data: unknown; expires: number}>();
const pending = new Map<string,Promise<unknown>>();
const lastCalls: number[] = [];

export async function provider<T>(market: Market, endpoint: string, params: QueryParams = {}, ttl = 60000): Promise<T> {
  const india = market === 'NSE';
  const key = india ? upstox : massive;
  if (!key) throw new Error('This market feed has no configured credential.');
  const url = new URL(endpoint, india ? 'https://api.upstox.com' : 'https://api.massive.com');
  url.search = new URLSearchParams(params).toString();
  const id = url.href;
  const cached = cache.get(id);
  if (cached && cached.expires > Date.now()) return cached.data as T;
  const existing = pending.get(id);
  if (existing) return existing as Promise<T>;
  if (!india) {
    while (lastCalls.length && Date.now() - lastCalls[0] >= 60000) lastCalls.shift();
    if (lastCalls.length >= 5) throw new Error('US feed quota reached. Try again in a minute.');
    lastCalls.push(Date.now());
  }
  const request = (async () => {
    const response = await fetch(url, { headers: { Authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('Market provider returned HTTP ' + response.status + '.');
    const data = await response.json() as T;
    const oldest = cache.keys().next().value;
    if (cache.size >= 250 && oldest !== undefined) cache.delete(oldest);
    cache.set(id, { data, expires: Date.now() + ttl });
    return data;
  })();
  pending.set(id, request);
  try { return await request; } finally { pending.delete(id); }
}
