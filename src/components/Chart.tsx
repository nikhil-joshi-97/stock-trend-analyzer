import './Chart.css';
import {useLayoutEffect, useRef, useState} from 'react';
import type {Bar, Instrument, Range} from '../types/market.ts';
import {average, compact, date, money} from '../utils/market.ts';
import Loading, {Status} from './Loading.tsx';
import Switch from './Switch.tsx';

type ChartStyle = 'Area' | 'Candles';

function PricePlot({bars, referenceBars, stock, intraday, style, sma}: {
  bars: Bar[]; referenceBars: Bar[]; stock: Instrument; intraday: boolean; style: ChartStyle; sma: boolean;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const chart = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  useLayoutEffect(() => {
    const element = chart.current;
    if (!element) return;
    const resize = () => setWidth(Math.max(220,Math.round(element.clientWidth)));
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    return () => observer.disconnect();
  },[]);
  const active = bars[selected ?? bars.length-1] ?? bars[bars.length-1];
  const narrow = width < 480;
  const height = narrow ? 290 : 416;
  const left = 12, right = width - (narrow ? 74 : 90), top = 25;
  const bottom = height - 106, volumeBottom = height - 41;
  const averages = new Map(referenceBars.slice(19).map((bar,i) => [bar.t,average(referenceBars.slice(i,i+20),'c')]));
  const visibleAverages = sma ? bars.map(bar => averages.get(bar.t)).filter(value => value !== undefined) : [];
  const low = Math.min(...bars.map(b => b.l),...visibleAverages);
  const high = Math.max(...bars.map(b => b.h),...visibleAverages);
  const padding = Math.max(high-low,Math.abs(high)*.015,0.01)*.1;
  const floor = low-padding, ceiling = high+padding;
  const x = (i: number) => left+(right-left)*(i+.5)/bars.length;
  const y = (price: number) => top+(bottom-top)*(ceiling-price)/(ceiling-floor);
  const maxVolume = Math.max(1,...bars.map(b => b.v));
  const line = bars.map((bar,i) => [x(i),y(bar.c)].join(',')).join(' ');
  const averageLine = bars.flatMap((bar,i) => {
    const value = averages.get(bar.t);
    return value === undefined ? [] : [[x(i),y(value)].join(',')];
  }).join(' ');
  const intervals = narrow ? 2 : 5;
  const labels = new Set(Array.from({length:intervals+1},(_,i) => Math.round(i*(bars.length-1)/intervals)));
  const format = (value: number) => money(value,stock.market);
  const inspect = (index: number) => setSelected(Math.min(bars.length-1,Math.max(0,index)));

  return <>
    <div className="strip"><span>● {date(active.t,stock.market,intraday)}</span><span>O {format(active.o)}　H {format(active.h)}　L {format(active.l)}　C {format(active.c)}　Vol {compact(active.v)}</span></div>
    <div id="chart" ref={chart}>
      <svg viewBox={`0 0 ${width} ${height}`} tabIndex={0} role="img" aria-label={stock.symbol+' price and volume chart. Use left and right arrow keys to inspect prices.'}
        onPointerMove={event => {
          const matrix = event.currentTarget.getScreenCTM();
          if (!matrix) return;
          const point = new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
          inspect(Math.floor((point.x-left)*bars.length/(right-left)));
        }}
        onPointerLeave={() => setSelected(null)}
        onKeyDown={event => {
          if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
          event.preventDefault();
          inspect((selected ?? bars.length-1)+(event.key === 'ArrowLeft' ? -1 : 1));
        }}>
        <defs><linearGradient id="area" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="var(--green)" stopOpacity=".28"/><stop offset="1" stopColor="var(--green)" stopOpacity=".02"/></linearGradient></defs>
        {Array.from({length:5},(_,i) => {
          const yy = top+(bottom-top)*i/4;
          return <g key={i}><path d={`M ${left} ${yy} H ${right}`} stroke="var(--chart-grid)" strokeDasharray="3 5"/><text x={right+8} y={yy+4}>{format(ceiling-(ceiling-floor)*i/4)}</text></g>;
        })}
        {style === 'Area' && <><polygon points={`${x(0)},${bottom} ${line} ${x(bars.length-1)},${bottom}`} fill="url(#area)"/><polyline points={line} stroke="var(--green)" strokeWidth="2.4" fill="none"/></>}
        {bars.map((bar,i) => {
          const color = bar.c >= bar.o ? 'var(--green)' : 'var(--red)';
          const width = Math.min(13,Math.max(1,(right-left)/bars.length*.58));
          const volume = bar.v/maxVolume*51;
          return <g key={bar.t}>
            <rect x={x(i)-width/2} y={volumeBottom-volume} width={width} height={volume} fill={color} opacity=".30"/>
            {style === 'Candles' && <><path d={`M ${x(i)} ${y(bar.h)} V ${y(bar.l)}`} stroke={color}/><rect x={x(i)-width/2} y={Math.min(y(bar.o),y(bar.c))} width={width} height={Math.max(1,Math.abs(y(bar.o)-y(bar.c)))} fill={color}/></>}
          </g>;
        })}
        {sma && <polyline points={averageLine} stroke="var(--sma)" strokeWidth="1.6" strokeDasharray="4 4" fill="none"/>}
        {[...labels].map(i => <text key={i} x={Math.max(29,x(i))} y={height-16} textAnchor="middle">{date(bars[i].t,stock.market,intraday)}</text>)}
        {selected !== null && <line x1={x(selected)} x2={x(selected)} y1={top} y2={volumeBottom} stroke="var(--chart-crosshair)"/>}
      </svg>
    </div>
  </>;
}
export default function Chart({stock,bars,daily,range,ranges,onRange,loading,error}: {
  stock: Instrument; bars: Bar[]; daily: Bar[]; range: Range; ranges: Range[]; onRange: (value: Range) => void;
  loading?: boolean; error?: string | null;
}) {
  const [style,setStyle] = useState<ChartStyle>('Area');
  const [sma,setSma] = useState(true);
  const intraday = range === '1D';
  return <section className="panel chart-panel">
    <div className="flex flex-wrap items-center justify-between gap-2.5 mobile:[&_button]:min-h-11">
      <Switch options={Object.fromEntries(ranges.map(value=>[value,value]))} value={range} onChange={onRange} label="Chart range"/>
      <div className="flex items-center gap-2.5"><button type="button" aria-pressed={sma} onClick={()=>setSma(value=>!value)}>SMA 20</button><Switch options={{Area:'Area',Candles:'Candles'}} value={style} onChange={setStyle} label="Chart style"/></div>
    </div>
    {loading || !bars.length ? <><div className="strip">OHLCV</div><div id="chart">
      {loading ? <Loading kind="chart" message="Loading price history…"/> : <Status>{error || 'No prices available for this period.'}</Status>}
    </div></> : <PricePlot key={stock.market+stock.id+range} bars={bars} referenceBars={intraday ? bars : daily} stock={stock} intraday={intraday} style={style} sma={sma}/>}
  </section>;
}
