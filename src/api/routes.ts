import { massive, upstox, provider } from './provider.ts';

import type {Bar, Headline, Instrument, Ipo, Market, MarketRoutes, Quote, Sentiment} from '../types/market.ts';

type Route = (query: URLSearchParams, market: Market) => MarketRoutes[keyof MarketRoutes] | Promise<MarketRoutes[keyof MarketRoutes]>;
interface UpstoxResponse<T> { data?: T }
interface MassiveResponse<T> { results?: T[] }

const ago = (days: number) => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
const routes = new Map<string,Route>([
  ['/api/config', () => ({ US:!!massive, NSE:!!upstox, nseProvider:upstox ? 'Upstox' : null })],
  ['/api/search', search],
  ['/api/quotes', quotes],
  ['/api/bars', bars],
  ['/api/ipos', ipos],
  ['/api/news', news],
]);

export async function handleApi<T>(url: URL, send: (status: number, body: unknown) => T): Promise<T> {
  const market = url.searchParams.get('market') === 'NSE' ? 'NSE' : 'US';
  if (!upstox && (market === 'NSE' || url.pathname === '/api/quotes')) {
    return send(503, { error:'Add UPSTOX_ANALYTICS_TOKEN to .env and restart StoxMap.' });
  }
  const route = routes.get(url.pathname);
  if (!route) return send(404, { error:'Unknown endpoint.' });
  return send(200, await route(url.searchParams, market));
}

async function search(q: URLSearchParams, market: Market): Promise<Instrument[]> {
  const query = q.get('q')?.trim().slice(0, 50);
  if (!query || query.length < 2) return [];
  if (market === 'NSE') {
    const result = await provider<UpstoxResponse<{instrument_key: string; trading_symbol: string; name: string}[]>>(market, '/v2/instruments/search', { query, exchanges:'NSE', segments:'EQ', records:'10' });
    return (result.data ?? []).slice(0, 10).map(x => ({ id:x.instrument_key, symbol:x.trading_symbol, name:x.name, market }));
  }
  const result = await provider<MassiveResponse<{ticker: string; name: string}>>(market, '/v3/reference/tickers', { search:query, market:'stocks', active:'true', limit:'10' });
  return (result.results ?? []).map(x => ({ id:x.ticker, symbol:x.ticker, name:x.name, market }));
}

async function quotes(q: URLSearchParams): Promise<Record<string,Quote>> {
  const ids = [...new Set((q.get('ids') ?? '').split(',').filter(id => /^NSE_EQ\|[A-Z0-9]+$/.test(id)))].sort().slice(0,20);
  if (!ids.length) return {};
  const result = await provider<UpstoxResponse<Record<string,{instrument_token: string; last_price: number; cp?: number; volume?: number}>>>('NSE', '/v3/market-quote/ltp', {instrument_key:ids.join(',')});
  return Object.fromEntries(Object.values(result.data ?? {}).map(x => [x.instrument_token,{price:x.last_price,previous:x.cp,volume:x.volume}]));
}

async function bars(q: URLSearchParams, market: Market): Promise<Bar[]> {
  const id = q.get('id') ?? '';
  const intraday = q.get('range') === '1D';
  if (market === 'NSE') {
    if (!/^NSE_EQ\|[A-Z0-9]+$/.test(id)) throw new Error('Invalid NSE instrument.');
    const instrument = encodeURIComponent(id);
    const path = intraday ? '/v3/historical-candle/intraday/' + instrument + '/minutes/5' : '/v3/historical-candle/' + instrument + '/days/1/' + ago(0) + '/' + ago(729);
    const result = await provider<UpstoxResponse<{candles?: [string,number,number,number,number,number][]}>>(market, path, {}, intraday ? 60000 : 600000);
    return (result.data?.candles ?? []).map(([t,o,h,l,c,v]) => ({ t:new Date(t).getTime(),o,h,l,c,v })).reverse();
  }
  if (!/^[A-Z0-9.:-]{1,20}$/.test(id)) throw new Error('Invalid US ticker.');
  if (intraday) throw new Error('Current-session intraday requires a different US feed.');
  const result = await provider<MassiveResponse<Bar>>(market, '/v2/aggs/ticker/' + encodeURIComponent(id) + '/range/1/day/' + ago(729) + '/' + ago(0), { adjusted:'true', sort:'asc' }, 600000);
  return result.results ?? [];
}

async function ipos(q: URLSearchParams, market: Market): Promise<Ipo[]> {
  const selectedTab = q.get('tab');
  const tab = selectedTab === 'upcoming' || selectedTab === 'listed' ? selectedTab : 'open';
  if (market === 'NSE') {
    const result = await provider<UpstoxResponse<{id: string; name: string; bidding_end_date?: string; minimum_price?: number; maximum_price?: number; total_subscription?: string | number}[]>>(market, '/v2/ipos', { status:tab }, 300000);
    return Promise.all((result.data ?? []).slice(0, 5).map(async x => {
      const detail = /^[a-z0-9-]+$/.test(x.id) ? await provider<UpstoxResponse<{lot_size?: number}>>(market, '/v2/ipos/' + x.id, {}, 300000).catch(() => null) : null;
      return {name:x.name,date:x.bidding_end_date,low:x.minimum_price,high:x.maximum_price,lot:detail?.data?.lot_size,subscription:x.total_subscription,market,url:'https://upstox.com/ipo/'};
    }));
  }
  const result = await provider<MassiveResponse<{ipo_status: string; issuer_name: string; issue_start_date?: string; issue_end_date?: string; listing_date?: string; lowest_offer_price?: number; highest_offer_price?: number; lot_size?: number}>>(market, '/vX/reference/ipos', { limit:'20', sort:'listing_date', order:'desc', ...(tab === 'listed' ? {'listing_date.lte':ago(0)} : {'listing_date.gte':ago(0),order:'asc'}) }, 300000);
  const today = ago(0);
  return (result.results ?? []).filter(x => {
    if (tab === 'listed') return ['history','new'].includes(x.ipo_status);
    if (tab === 'open') return x.issue_start_date && x.issue_start_date <= today && (x.issue_end_date ?? '') >= today;
    return ['pending','rumor'].includes(x.ipo_status) && (!x.issue_start_date || x.issue_start_date > today);
  }).slice(0,5).map(x => ({name:x.issuer_name,date:tab === 'open' ? x.issue_end_date : x.listing_date,low:x.lowest_offer_price,high:x.highest_offer_price,lot:x.lot_size,market}));
}

async function news(q: URLSearchParams, market: Market): Promise<Headline[]> {
  const filter = q.get('filter');
  if (market === 'NSE') {
    const id = q.get('id') ?? '';
    const keys = filter === 'company' && /^NSE_EQ\|[A-Z0-9]+$/.test(id) ? id : 'NSE_EQ|INE002A01018,NSE_EQ|INE467B01029,NSE_EQ|INE040A01034';
    const result = await provider<UpstoxResponse<Record<string,{article_link: string; heading: string; published_time: number}[]>>>(market, '/v2/news', { category:'instrument_keys', instrument_keys:keys }, 300000);
    return [...new Map(Object.values(result.data ?? {}).flat().map(x => [x.article_link,x])).values()]
      .sort((a,b) => b.published_time-a.published_time).slice(0,12)
      .map(x => ({ title:x.heading, source:'Upstox', url:x.article_link, topic:x.heading }));
  }
  const result = await provider<MassiveResponse<{title: string; publisher?: {name?: string}; article_url?: string; keywords?: string[]; insights?: {ticker: string; sentiment?: Sentiment}[]}>>(market, '/v2/reference/news', { limit:'20', ...(filter === 'company' ? { ticker:(q.get('symbol') ?? '').slice(0,20) } : {}) }, 300000);
  return (result.results ?? []).map(x => ({title:x.title, source:x.publisher?.name, url:x.article_url, topic:x.keywords?.join(' '), sentiment:x.insights?.find(y => y.ticker === q.get('symbol'))?.sentiment}));
}
