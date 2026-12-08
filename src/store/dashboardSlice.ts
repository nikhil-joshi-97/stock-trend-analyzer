import {createSlice} from '@reduxjs/toolkit';
import type {PayloadAction} from '@reduxjs/toolkit';
import type {Instrument, IpoTab, Market, NewsFilter, Range} from '../types/market.ts';
import {sameStock} from '../utils/market.ts';

interface DashboardState {
  selection: Instrument | null;
  marketRanges: Record<Market,Range>;
  ipoTab: IpoTab;
  newsFilter: NewsFilter;
  watchlist: Instrument[];
}

export function createDashboardState(watchlist: Instrument[] = []): DashboardState {
  return {
    selection:null,
    marketRanges:{NSE:'1D',US:'1M'},
    ipoTab:'open',
    newsFilter:'all',
    watchlist,
  };
}

const dashboardSlice = createSlice({
  name:'dashboard',
  initialState:createDashboardState(),
  reducers:{
    selectInstrument(state, {payload}: PayloadAction<Instrument>) {
      state.selection = payload;
    },
    setChartRange(state, {payload}: PayloadAction<{market: Market; range: Range}>) {
      if (payload.market === 'US' && payload.range === '1D') return;
      state.marketRanges[payload.market] = payload.range;
    },
    setIpoTab(state, {payload}: PayloadAction<IpoTab>) {
      state.ipoTab = payload;
    },
    setNewsFilter(state, {payload}: PayloadAction<NewsFilter>) {
      state.newsFilter = payload;
    },
    toggleWatchlist(state, {payload}: PayloadAction<Instrument>) {
      const index = state.watchlist.findIndex(item => sameStock(item,payload));
      if (index === -1) state.watchlist.push(payload);
      else state.watchlist.splice(index,1);
    },
  },
});

export const {selectInstrument,setChartRange,setIpoTab,setNewsFilter,toggleWatchlist} = dashboardSlice.actions;
export default dashboardSlice.reducer;
