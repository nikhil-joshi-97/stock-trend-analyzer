import './Watchlist.css';
import type {Instrument} from '../types/market.ts';
import { money, sameStock } from '../utils/market.ts';

export default function Watchlist({watchlist, stock, popular, price, onSelect}: {
  watchlist: Instrument[]; stock: Instrument; popular: Instrument[]; price?: number; onSelect: (item: Instrument) => void;
}) {
  const saved = watchlist.filter(item => item.market === stock.market);
  return <nav aria-label="Watchlist" className="flex min-h-[52px] items-center gap-[14px] overflow-auto px-[max(24px,4vw)] py-[14px] mobile:px-3">
    <small>{saved.length ? 'WATCHLIST' : 'POPULAR'}</small>
    {(saved.length ? saved : popular).map(item => {
      const selected = sameStock(item,stock);
      return <button type="button" key={item.id} aria-pressed={selected} onClick={() => onSelect(item)}>
        {item.symbol}{selected && price !== undefined && price > 0 ? '  '+money(price,item.market) : ''}
      </button>;
    })}
  </nav>;
}
