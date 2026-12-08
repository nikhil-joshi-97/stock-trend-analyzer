import type {MarketRoutes, QueryParams} from '../types/market.ts';

export async function api<K extends keyof MarketRoutes>(path: K, params: QueryParams | string = {}, signal?: AbortSignal): Promise<MarketRoutes[K]> {
  const response = await fetch('/api/' + path + '?' + new URLSearchParams(params), {signal});
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? 'Unable to load data.');
  return result;
}
