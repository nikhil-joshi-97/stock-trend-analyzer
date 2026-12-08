import type {Bar, Quote} from '../types/market.ts';
import {average, barsWithin, compact} from '../utils/market.ts';
import Loading from './Loading.tsx';

const percent = new Intl.NumberFormat('en-US',{style:'percent',signDisplay:'exceptZero',minimumFractionDigits:2,maximumFractionDigits:2});

function ema(prices: number[], count: number) {
  let previous = prices[0];
  return prices.map(price => (previous += (price-previous)*2/(count+1)));
}

function getMetrics(daily: Bar[], liveQuote?: Quote) {
  const closes = daily.map(x => x.c);
  const changes = closes.slice(1).map((price,i) => price-closes[i]);
  let rsi = '—';
  if (changes.length >= 14) {
    let gain = changes.slice(0,14).reduce((sum,x) => sum + Math.max(x,0),0)/14;
    let loss = changes.slice(0,14).reduce((sum,x) => sum + Math.max(-x,0),0)/14;
    for (const change of changes.slice(14)) {
      gain = (gain*13+Math.max(change,0))/14;
      loss = (loss*13+Math.max(-change,0))/14;
    }
    rsi = (loss ? 100-100/(1+gain/loss) : gain ? 100 : 50).toFixed(1);
  }
  const macd = closes.length >= 26
    ? (ema(closes,12)[closes.length-1]-ema(closes,26)[closes.length-1]).toFixed(2) : '—';
  const latest = daily.at(-1);
  const month = barsWithin(daily,30);
  const recent = daily.slice(-20);
  const sma20 = recent.length === 20 ? average(recent,'c') : null;
  return {
    '30-Day Return': latest && month.length >= 2 && month[0].c > 0 ? percent.format(latest.c/month[0].c-1) : '—',
    'Session Volume': compact(liveQuote?.volume ?? latest?.v),
    '20-Day Avg. Volume': recent.length === 20 ? compact(average(recent,'v')) : '—',
    'RSI (14)': rsi,
    'MACD (12, 26)': macd,
    'Distance from SMA 20': latest && sma20 !== null && sma20 > 0 ? percent.format(latest.c/sma20-1) : '—'
  };
}

export default function Signals({daily,liveQuote,loading}: {daily: Bar[]; liveQuote?: Quote; loading?: boolean}) {
  return <section className="panel"><h2>Price &amp; Volume Signals</h2>
    {loading ? <Loading message="Loading price and volume signals…" kind="metric" count={6}/> :
      <div className="metrics">{Object.entries(getMetrics(daily,liveQuote)).map(([label,value]) => <div className="metric" key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>}
  </section>;
}
