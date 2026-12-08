import {useEffect, useState} from 'react';
import {errorMessage} from '../types/market.ts';
import type {MarketRoutes, QueryParams} from '../types/market.ts';
import {api} from '../api/client.ts';

interface Result<T> { data?: T; error?: string; loading?: boolean }

export default function useMarketData<K extends keyof MarketRoutes>(route: K, params: QueryParams = {}, enabled = true, refreshMs = 0): Result<MarketRoutes[K]> {
  const urlParams = new URLSearchParams(params).toString();
  const key = enabled ? route + '?' + urlParams : '';
  const [response,setResponse] = useState<(Result<MarketRoutes[K]> & {key: string}) | null>(null);

  useEffect(() => {
    if (!key) return;
    let active = true;
    let pending = false;
    const controller = new AbortController();
    async function load() {
      if (pending) return;
      pending = true;
      try {
        const data = await api(route,urlParams,controller.signal);
        if (active) setResponse({key,data});
      } catch (error) {
        if (active) setResponse(previous => previous?.key === key && previous.data !== undefined ? previous : {key,error:errorMessage(error)});
      } finally {
        pending = false;
      }
    }
    load();
    const timer = refreshMs ? setInterval(load,refreshMs) : null;
    return () => { active = false; controller.abort(); if (timer !== null) clearInterval(timer); };
  },[key,route,urlParams,refreshMs]);

  if (!key) return {};
  return response?.key === key ? response : {loading:true};
}
