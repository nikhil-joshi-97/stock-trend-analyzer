import './Cards.css';
import type {Headline, NewsFilter} from '../types/market.ts';
import {safeLink} from '../utils/market.ts';
import Loading, {Status} from './Loading.tsx';
import Switch from './Switch.tsx';

const labels = {positive:'Bullish',negative:'Bearish',neutral:'Neutral'};
export default function News({items = [], loading, error, symbol, filter, onChange}: {
  items?: Headline[]; loading?: boolean; error?: string | null; symbol: string; filter: NewsFilter; onChange: (filter: NewsFilter) => void;
}) {
  const visible = items.filter(item => filter !== 'macro' || /earnings|macro|fiscal|monetary|economic/i.test(item.topic ?? '')).slice(0,8);
  return <section className="panel">
    <h2><i className="cyan"/> Intelligence &amp; News</h2>
    <Switch options={{all:'All News',company:symbol+' Only',macro:'Earnings & Macro'}} value={filter} onChange={onChange} label="News filter"/>
    <div className="cards">{loading ? <Loading message="Loading headlines…" kind="card" count={3}/> : error || !visible.length ? <Status>{error || 'No matching headlines.'}</Status> : visible.map((item,index) => {
      const link = safeLink(item.url);
      const sentiment = item.sentiment && Object.hasOwn(labels,item.sentiment) ? labels[item.sentiment] : null;
      return <article className="card" key={item.url || index}><div className="row"><small>{[item.symbol,item.source].filter(Boolean).join(' · ')}</small>
        {sentiment && <small className={item.sentiment === 'negative' ? 'down' : 'up'}>{sentiment}</small>}</div>
        <h3>{link ? <a href={link} target="_blank" rel="noopener noreferrer">{item.title}</a> : item.title}</h3>
      </article>;
    })}</div>
  </section>;
}
