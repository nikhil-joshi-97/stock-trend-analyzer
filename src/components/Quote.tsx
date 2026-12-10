import './Quote.css';
import type {Bar, Instrument, Quote as LiveQuote} from '../types/market.ts';
import { barsWithin, money } from '../utils/market.ts';

export default function Quote({stock,daily,liveQuote,loading,saved,onToggle}: {
  stock: Instrument; daily: Bar[]; liveQuote?: LiveQuote; loading?: boolean; saved: boolean; onToggle: () => void;
}) {
  const price = liveQuote?.price ?? daily.at(-1)?.c;
  const comparison = liveQuote?.previous ?? daily.at(-2)?.c;
  const change = price && comparison ? (price/comparison-1)*100 : null;
  const year = barsWithin(daily,365);
  const hasYear = daily.length > 0 && daily[daily.length-1].t-daily[0].t >= 350*86400000;
  const low = hasYear ? Math.min(...year.map(bar=>bar.l)) : null;
  const high = hasYear ? Math.max(...year.map(bar=>bar.h)) : null;
  const progress = price !== undefined && high !== null && low !== null && high > low ? Math.min(100,Math.max(0,(price-low)/(high-low)*100)) : 0;
  return <section className="panel" aria-live="polite">
    <div className="quote-head">
      <div className="company"><span className="monogram">{stock.symbol.slice(0,2)}</span><div>
        <h1>{stock.name}</h1><p className="identity">{stock.symbol} · {stock.market === 'NSE' ? 'NSE · Upstox' : 'US · Massive end-of-day'}</p>
      </div></div>
      <div className="value"><div className="price">{loading && !price ? <span className="skeleton skeleton-price" aria-hidden="true"/> : money(price,stock.market)}</div>
        <p className={change !== null && change < 0 ? 'down' : 'up'}>{loading && !price ? 'Loading price…' : change === null ? '—' : (change >= 0 ? '+' : '')+change.toFixed(2)+(liveQuote ? '% vs prior close' : '% last session')}</p>
        <button type="button" aria-pressed={saved} onClick={onToggle}>{saved ? '★ In Watchlist' : '☆ Add to Watchlist'}</button>
      </div>
    </div>
    <div className="range-line"><small>52W LOW {money(low,stock.market)}</small><div className="track"><div style={{width:progress+'%'}}/></div><small>52W HIGH {money(high,stock.market)}</small></div>
  </section>;
}
