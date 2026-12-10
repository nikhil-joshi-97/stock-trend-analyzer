import './components/Switch.css';
import './App.css';
import type {Bar, Instrument, Range} from './types/market.ts';
import useMarketData from './hooks/useMarketData.ts';
import Chart from './components/Chart.tsx';
import Quote from './components/Quote.tsx';
import Watchlist from './components/Watchlist.tsx';
import Signals from './components/Signals.tsx';
import News from './components/News.tsx';
import Ipos from './components/Ipos.tsx';
import Search from './components/Search.tsx';
import Brand from './components/Brand.tsx';
import ThemeSwitch from './components/ThemeSwitch.tsx';
import {barsWithin, missingKey, normalizeBars, sameStock} from './utils/market.ts';
import {useAppDispatch, useAppSelector} from './store/hooks.ts';
import {selectInstrument, setChartRange, setIpoTab, setNewsFilter, toggleWatchlist} from './store/dashboardSlice.ts';

const popular: Instrument[] = [
  ['NVDA','NVIDIA Corporation'], ['AAPL','Apple Inc.'], ['MSFT','Microsoft Corporation'], ['TSLA','Tesla, Inc.'],
].map(([symbol,name]) => ({id:symbol,symbol,name,market:'US'}));
const reliance: Instrument = {id:'NSE_EQ|INE002A01018',symbol:'RELIANCE',name:'Reliance Industries',market:'NSE'};
const rangeDays: Record<Exclude<Range,'1D'>,number> = {'1W':7,'1M':30,'6M':183,'1Y':365,ALL:Infinity};
const empty: Bar[] = [];
const ranges: Range[] = ['1W','1M','6M','1Y','ALL'];

export default function App() {
  const {selection,marketRanges,ipoTab,newsFilter,watchlist} = useAppSelector(state => state.dashboard);
  const dispatch = useAppDispatch();
  const config = useMarketData('config');
  const feeds = config.data ?? {US:false,NSE:false};
  const stock = selection ?? (config.loading || feeds.NSE ? reliance : popular[0]);
  const {market,id,symbol} = stock;
  const range = marketRanges[market];
  const configured = Boolean(feeds[market]);
  const dailyRequest = useMarketData('bars',{market,id},configured);
  const intraday = useMarketData('bars',{market,id,range:'1D'},configured && range === '1D');
  const quote = useMarketData('quotes',{market,ids:id},configured && market === 'NSE',60000);
  const ipos = useMarketData('ipos',{market,tab:ipoTab},configured);
  const news = useMarketData('news',{market,filter:newsFilter,symbol:newsFilter === 'company' ? symbol : '',id:newsFilter === 'company' ? id : ''},configured);
  const daily = normalizeBars(dailyRequest.data ?? empty);
  const bars = range === '1D' ? normalizeBars(intraday.data ?? empty) : barsWithin(daily,rangeDays[range]);
  const chartLoading = config.loading || (range === '1D' ? intraday.loading : dailyRequest.loading);
  const liveQuote = quote.data?.[id];
  const saved = watchlist.some(item => sameStock(item,stock));
  const feedError = !config.loading && !configured ? config.error ?? missingKey(market) : null;

  const setSelection = (instrument: Instrument) => dispatch(selectInstrument(instrument));

  return <>
    <header className="flex flex-wrap items-center justify-between gap-[14px] px-[max(24px,4vw)] py-[14px] mobile:gap-x-2 mobile:px-3">
      <Brand/>
      <Search market={market} configured={configured} onSelect={setSelection}/>
      <div className="flex items-center gap-[9px] mobile:gap-[5px] mobile:[&_button]:min-h-11">
      <div className="switch" role="group" aria-label="Markets">
        <div className="nse-option">
          <button type="button" aria-pressed={market === 'NSE'} aria-disabled={!feeds.NSE} aria-describedby={feeds.NSE ? undefined : 'nse-tooltip'}
            onClick={() => {if (feeds.NSE && market !== 'NSE') setSelection(reliance);}}>NSE</button>
          {!feeds.NSE && <span id="nse-tooltip" role="tooltip">Configure an Upstox token to enable NSE.</span>}
        </div>
        <button type="button" aria-pressed={market === 'US'} onClick={() => {if (market !== 'US') setSelection(popular[0]);}}>US</button>
      </div>
      <ThemeSwitch/>
      </div>
    </header>
    <Watchlist watchlist={watchlist} stock={stock} popular={market === 'NSE' ? [reliance] : popular}
      price={liveQuote?.price ?? daily.at(-1)?.c} onSelect={setSelection}/>
    <main className="mx-auto grid max-w-[1900px] grid-cols-[minmax(0,2.05fr)_minmax(300px,1fr)] gap-6 px-[max(24px,4vw)] pt-7 pb-[50px] tablet:grid-cols-1 mobile:gap-3 mobile:px-3">
      <div className="grid content-start gap-6 mobile:gap-3">
      <Quote stock={stock} daily={daily} liveQuote={liveQuote} loading={config.loading || dailyRequest.loading} saved={saved}
        onToggle={() => dispatch(toggleWatchlist(stock))}/>
      <Chart stock={stock} daily={daily} bars={bars} range={range} ranges={market === 'NSE' ? ['1D',...ranges] : ranges}
        onRange={value => dispatch(setChartRange({market,range:value}))}
        loading={chartLoading}
        error={feedError ?? (range === '1D' ? intraday.error : dailyRequest.error)}/>
      <Signals daily={daily} liveQuote={liveQuote} bars={bars} range={range} trendLoading={chartLoading}
        loading={config.loading || dailyRequest.loading}/>
    </div>
    <aside className="grid content-start gap-6 tablet:grid-cols-2 mobile:grid-cols-1 mobile:gap-3">
      <Ipos items={ipos.data} loading={config.loading || ipos.loading} error={feedError ?? ipos.error} market={market} tab={ipoTab} onChange={tab => dispatch(setIpoTab(tab))}/>
      <News items={news.data} loading={config.loading || news.loading} error={feedError ?? news.error} symbol={symbol} filter={newsFilter} onChange={filter => dispatch(setNewsFilter(filter))}/>
    </aside></main>
  </>;
}
