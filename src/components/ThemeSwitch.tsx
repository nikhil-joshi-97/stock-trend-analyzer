import './ThemeSwitch.css';
import {useState} from 'react';

export default function ThemeSwitch() {
  const [theme,setTheme] = useState(() => document.documentElement.dataset.theme ?? 'dark');
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  function toggle() {
    document.documentElement.dataset.theme = nextTheme;
    setTheme(nextTheme);
    try { localStorage.setItem('stoxmap-theme',nextTheme); } catch { /* Keep the current session theme. */ }
  }

  return <button type="button" className="theme-toggle" aria-label={'Switch to '+nextTheme+' theme'} onClick={toggle}>
    <span className={'theme-symbol '+nextTheme} aria-hidden="true"/>
    <span>{nextTheme === 'light' ? 'Light' : 'Dark'}</span>
  </button>;
}
