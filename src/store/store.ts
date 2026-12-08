import {configureStore} from '@reduxjs/toolkit';
import dashboard, {createDashboardState} from './dashboardSlice.ts';
import type {Instrument} from '../types/market.ts';

type WatchlistStorage = Pick<Storage,'getItem' | 'setItem'>;
const watchlistKey = 'watchlist';

function readWatchlist(storage?: WatchlistStorage): Instrument[] {
  try {
    const saved: unknown = JSON.parse(storage?.getItem(watchlistKey) ?? '[]');
    if (!Array.isArray(saved)) return [];
    return saved.flatMap((item: unknown) => {
      if (!item || typeof item !== 'object' || !('symbol' in item) || typeof item.symbol !== 'string') return [];
      return [{
        symbol:item.symbol,
        id:'id' in item && typeof item.id === 'string' ? item.id : item.symbol,
        market:'market' in item && item.market === 'NSE' ? 'NSE' : 'US',
        name:'name' in item && typeof item.name === 'string' ? item.name : item.symbol,
      }];
    });
  } catch { return []; }
}

export function createAppStore(storage?: WatchlistStorage) {
  const store = configureStore({
    reducer:{dashboard},
    preloadedState:{dashboard:createDashboardState(readWatchlist(storage))},
  });

  if (storage) {
    let previous = store.getState().dashboard.watchlist;
    store.subscribe(() => {
      const {watchlist} = store.getState().dashboard;
      if (watchlist === previous) return;
      previous = watchlist;
      try { storage.setItem(watchlistKey,JSON.stringify(watchlist)); } catch { /* Keep the watchlist available in this session. */ }
    });
  }

  return store;
}

export type AppStore = ReturnType<typeof createAppStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
