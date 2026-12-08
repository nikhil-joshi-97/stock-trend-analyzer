export type Market = 'US' | 'NSE';

export interface Instrument {
  id: string;
  symbol: string;
  name: string;
  market: Market;
}

export interface Bar {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

export interface Quote {
  price: number;
  previous?: number | null;
  volume?: number;
}

export interface Ipo {
  name: string;
  date?: string;
  low?: number;
  high?: number;
  lot?: number;
  subscription?: string | number;
  market: Market;
  url?: string;
}

export type Sentiment = 'positive' | 'negative' | 'neutral';
export interface Headline {
  title: string;
  source?: string;
  url?: string;
  symbol?: string;
  topic?: string;
  sentiment?: Sentiment;
}

export interface FeedConfig {
  US: boolean;
  NSE: boolean;
  nseProvider: 'Upstox' | null;
}

export interface MarketRoutes {
  config: FeedConfig;
  search: Instrument[];
  bars: Bar[];
  quotes: Record<string, Quote>;
  ipos: Ipo[];
  news: Headline[];
}

export type QueryParams = Record<string,string>;
export type Range = '1D' | '1W' | '1M' | '6M' | '1Y' | 'ALL';
export type IpoTab = 'open' | 'upcoming' | 'listed';
export type NewsFilter = 'all' | 'company' | 'macro';
export const errorMessage = (error: unknown) => error instanceof Error ? error.message : String(error);

