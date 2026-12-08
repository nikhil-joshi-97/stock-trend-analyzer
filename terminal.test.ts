import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createTerminalServer } from './server.ts';
import marketFunction from './api/market.ts';
import { createAppStore } from './src/store/store.ts';
import { selectInstrument, setChartRange, setIpoTab, setNewsFilter, toggleWatchlist } from './src/store/dashboardSlice.ts';
import type {Instrument} from './src/types/market.ts';

test('Vercel market function dispatches rewritten requests to the shared API', async () => {
  const config = await marketFunction.fetch(new Request('https://stoxmap.test/api/market?stoxmapEndpoint=config'));
  assert.equal(config.status,200);
  assert.equal(config.headers.get('cache-control'),'no-store');
  assert.deepEqual(Object.keys(await config.json()).sort(),['NSE','US','nseProvider']);

  const search = await marketFunction.fetch(new Request('https://stoxmap.test/api/market?stoxmapEndpoint=search&market=US&q=A'));
  assert.deepEqual(await search.json(),[]);
  assert.equal((await marketFunction.fetch(new Request('https://stoxmap.test/api/market'))).status,404);
  assert.equal((await marketFunction.fetch(new Request('https://stoxmap.test/api/market?stoxmapEndpoint=config',{method:'POST'}))).status,405);
});

test('Redux preserves per-market ranges and persists only watchlist updates', () => {
  const reliance: Instrument = {id:'NSE_EQ|INE002A01018',symbol:'RELIANCE',name:'Reliance Industries',market:'NSE'};
  const values = new Map([['watchlist',JSON.stringify([{symbol:'NVDA'}])]]);
  let writes = 0;
  const storage = {
    getItem:(key: string) => values.get(key) ?? null,
    setItem:(key: string,value: string) => { writes++; values.set(key,value); },
  };
  const store = createAppStore(storage);
  assert.deepEqual(store.getState().dashboard.marketRanges,{NSE:'1D',US:'1M'});
  assert.deepEqual(store.getState().dashboard.watchlist,[{id:'NVDA',symbol:'NVDA',name:'NVDA',market:'US'}]);

  store.dispatch(selectInstrument(reliance));
  store.dispatch(setChartRange({market:'NSE',range:'6M'}));
  store.dispatch(setChartRange({market:'US',range:'1D'}));
  store.dispatch(setIpoTab('listed'));
  store.dispatch(setNewsFilter('company'));
  const dashboard = store.getState().dashboard;
  assert.deepEqual(dashboard.selection,reliance);
  assert.deepEqual(dashboard.marketRanges,{NSE:'6M',US:'1M'});
  assert.equal(dashboard.ipoTab,'listed');
  assert.equal(dashboard.newsFilter,'company');
  assert.equal(writes,0);

  store.dispatch(toggleWatchlist(reliance));
  assert.deepEqual(createAppStore(storage).getState().dashboard.watchlist.at(-1),reliance);
  store.dispatch(toggleWatchlist(reliance));
  assert.deepEqual(createAppStore(storage).getState().dashboard.watchlist,dashboard.watchlist);
  assert.equal(writes,2);
});

test('server serves the US-only dashboard and blocks disabled NSE routes', async () => {
  const server = createTerminalServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const request = (path: string, options?: RequestInit) => fetch('http://127.0.0.1:' + address.port + path, options);
  try {
    const page = await request('/');
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /id="root"/);
    assert.match(html, /rel="icon" type="image\/svg\+xml" href="\/stoxmap\.svg"/);
    const logo = await request('/stoxmap.svg');
    assert.equal(logo.status, 200);
    assert.match(logo.headers.get('content-type') ?? '', /^image\/svg\+xml/);
    const assets = [...html.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g)].map(match => match[1]);
    assert.equal(assets.length, 2);
    for (const asset of assets) {
      assert.equal((await request(asset)).status, 200);
    }
    const config = await (await request('/api/config')).json();
    assert.deepEqual(Object.keys(config).sort(), ['NSE','US','nseProvider']);
    assert.equal(typeof config.US, 'boolean');
    assert.equal(config.NSE, false);
    assert.equal(config.nseProvider, null);
    assert.equal((await request('/sample.ts')).status, 404);
    for (const path of ['/api/search?market=NSE&q=RELIANCE','/api/bars?market=NSE','/api/ipos?market=NSE','/api/news?market=NSE','/api/quotes']) {
      const response = await request(path);
      assert.equal(response.status, 503);
      assert.deepEqual(await response.json(),{error:'Add UPSTOX_ANALYTICS_TOKEN to .env and restart StoxMap.'});
    }
    assert.equal((await request('/.env')).status, 404);
    assert.equal((await request('/src/api/provider.ts')).status, 404);
    assert.equal((await request('/src/api/routes.ts')).status, 404);
    assert.equal((await request('/api/config', {method:'POST'})).status, 405);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
