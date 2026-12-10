import './Loading.css';
import type {ReactNode} from 'react';

export function Status({children}: {children: ReactNode}) {
  return <p className="state">{children}</p>;
}

export default function Loading({message, kind, count = 0}: {message: string; kind?: 'chart' | 'metric' | 'card'; count?: number}) {
  return <div className={kind === 'metric' ? 'metrics' : undefined} aria-busy="true">
    <p className="loading-status" role="status"><span className="loading-spinner" aria-hidden="true"/>{message}</p>
    {kind && <div className="loading-placeholder" aria-hidden="true">
      {kind === 'chart' ? <div className="skeleton skeleton-chart"/> :
        Array.from({length:count}, (_, index) => <div className={kind === 'metric' ? 'metric' : 'card skeleton-card'} key={index}>
          <span className="skeleton"/><span className="skeleton"/>{kind === 'card' && <span className="skeleton"/>}
        </div>)}
    </div>}
  </div>;
}
