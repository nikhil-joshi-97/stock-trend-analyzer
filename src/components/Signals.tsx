import './Signals.css';
import type {Bar, Quote, Range} from '../types/market.ts';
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
  const distance = latest && sma20 !== null && sma20 > 0 ? latest.c/sma20-1 : null;
  return {
    '30-Day Return': latest && month.length >= 2 && month[0].c > 0 ? percent.format(latest.c/month[0].c-1) : '—',
    'Session Volume': compact(liveQuote?.volume ?? latest?.v),
    '20-Day Avg. Volume': recent.length === 20 ? compact(average(recent,'v')) : '—',
    'RSI (14)': rsi,
    'MACD (12, 26)': macd,
    'Distance from SMA 20': distance === null ? '—' : percent.format(distance)
  };
}

export default function Signals({daily,liveQuote,bars,range,trendLoading,loading}: {
  daily: Bar[]; liveQuote?: Quote; bars: Bar[]; range: Range; trendLoading?: boolean; loading?: boolean;
}) {
  const open = bars[0]?.o;
  const close = bars.at(-1)?.c;
  const change = !trendLoading && open > 0 && close !== undefined && close > 0 ? (close-open)/open : null;
  const trend = change === null ? null : Math.abs(change) < 0.00005 ? 'Neutral' : change > 0 ? 'Bullish' : 'Bearish';
  return <section className="panel">
    <div className="signals-heading mb-[18px] flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h2>Price &amp; Volume Signals</h2>
      <span className="trend-label" title="Price change from the first candle’s open to the last candle’s close in the selected chart range" role="status">
        {range === 'ALL' ? 'All History' : range} Trend <strong className={trend === 'Bullish' ? 'up' : trend === 'Bearish' ? 'down' : undefined}>
          {trendLoading ? 'Loading…' : trend ?? 'Unavailable'}{change !== null && ' · ' + percent.format(trend === 'Neutral' ? 0 : change)}
        </strong>
      </span>
    </div>
    {loading ? <Loading message="Loading price and volume signals…" kind="metric" count={6}/> :
      <div className="metrics">{Object.entries(getMetrics(daily,liveQuote)).map(([label,value]) => <div className="metric" key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>}
  </section>;
}
