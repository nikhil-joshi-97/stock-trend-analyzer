import './Search.css';
import {useEffect, useRef, useState} from 'react';
import {errorMessage} from '../types/market.ts';
import type {Instrument, Market} from '../types/market.ts';
import {api} from '../api/client.ts';
import {missingKey} from '../utils/market.ts';
import Loading, {Status} from './Loading.tsx';

export default function Search({market,configured,onSelect}: {market: Market; configured: boolean; onSelect: (item: Instrument) => void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const [open,setOpen] = useState(false);
  const [query,setQuery] = useState('');
  const [response,setResponse] = useState<({term: string; market: Market} & ({items: Instrument[]; error?: never} | {error: string; items?: never})) | null>(null);
  const term = query.trim().toLowerCase();

  function show() {
    const element = dialog.current;
    if (!element || element.open) return;
    setQuery('');
    setResponse(null);
    setOpen(true);
    element.showModal();
    input.current?.focus();
  }

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        show();
      }
    }
    window.addEventListener('keydown',shortcut);
    return () => window.removeEventListener('keydown',shortcut);
  },[]);

  useEffect(() => {
    if (!open || !configured || term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const items = await api('search',{market,q:term},controller.signal);
        if (!controller.signal.aborted) setResponse({term,market,items});
      } catch (error) {
        if (!controller.signal.aborted) setResponse({term,market,error:errorMessage(error)});
      }
    },350);
    return () => { clearTimeout(timer);controller.abort(); };
  },[open,configured,market,term]);

  const current = response?.term === term && response.market === market ? response : null;
  let resultsContent;
  if (!configured) resultsContent = <Status>{missingKey(market)}</Status>;
  else if (term.length < 2) resultsContent = <Status>Enter at least two characters.</Status>;
  else if (!current) resultsContent = <Loading message="Searching instruments…"/>;
  else if (!current.items?.length) resultsContent = <Status>{current.error || 'No matching instruments.'}</Status>;
  else resultsContent = current.items.map(item => <button type="button" key={item.id} onClick={() => { dialog.current?.close(); onSelect(item); }}>
    {item.symbol} · {item.name} · {item.market}
  </button>);

  return <>
    <button type="button" className="search" onClick={show}>⌕ <span>Search {market} ticker or company</span><kbd>Ctrl / ⌘ K</kbd></button>
    <dialog ref={dialog} aria-label="Search instruments" onClose={() => setOpen(false)}>
      <form method="dialog"><button aria-label="Close search">×</button></form>
      <label htmlFor="query">Search instruments</label>
      <input id="query" ref={input} placeholder="Ticker or company name" autoComplete="off" value={query}
        onChange={event => setQuery(event.target.value)}
        onKeyDown={event => { if (event.key === 'ArrowDown') {event.preventDefault();results.current?.querySelector('button')?.focus();} }}/>
      <div id="results" ref={results} aria-live="polite">{resultsContent}</div>
    </dialog>
  </>;
}
