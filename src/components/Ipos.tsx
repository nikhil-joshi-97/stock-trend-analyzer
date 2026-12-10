import './Cards.css';
import type {Ipo, IpoTab, Market} from '../types/market.ts';
import {money,safeLink} from '../utils/market.ts';
import Loading, {Status} from './Loading.tsx';
import Switch from './Switch.tsx';

export default function Ipos({items = [], loading, error, tab, onChange, market}: {
  items?: Ipo[]; loading?: boolean; error?: string | null; tab: IpoTab; onChange: (tab: IpoTab) => void; market: Market;
}) {
  return <section className="panel">
    <h2><i/> IPO Listings &amp; Pipeline</h2>
    <Switch options={{open:'Live / Open',upcoming:'Upcoming',listed:'Listed'}} value={tab} onChange={onChange} label="IPO status" spread/>
    <div className="cards">{loading ? <Loading message="Loading IPOs…" kind="card" count={2}/> : error || !items.length ? <Status>{error || 'No IPOs in this category.'}</Status> : items.map((item,index) => {
      const link = safeLink(item.url);
      return <article className="card" key={index}><small>{item.market}</small><h3>{item.name}</h3>
        <div className="row"><div><small>PRICE BAND</small><p>{money(Number(item.low),market)} – {money(Number(item.high),market)}</p></div><div><small>LOT</small><p>{item.lot ?? '—'}</p></div></div>
        <div className="row"><small>{item.date ?? 'Date pending'}</small><small className="up">{item.subscription ? item.subscription+'× subscribed' : ''}</small></div>
        {link && <p><a href={link} target="_blank" rel="noopener noreferrer">View IPOs</a></p>}
      </article>;
    })}</div>
  </section>;
}
