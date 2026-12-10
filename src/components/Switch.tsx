import './Switch.css';
export default function Switch<T extends string>({options, value, onChange, label, spread}: {
  options: Partial<Record<T,string>>; value: T; onChange: (value: T) => void; label: string; spread?: boolean;
}) {
  return <div className={spread ? 'switch spread' : 'switch'} role="group" aria-label={label}>
    {(Object.entries(options) as [T,string][]).map(([key, text]) => <button type="button" key={key} aria-pressed={key === value} onClick={() => onChange(key)}>{text}</button>)}
  </div>;
}
