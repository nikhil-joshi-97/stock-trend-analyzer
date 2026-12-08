import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import App from './App.tsx';
import { createAppStore } from './store/store.ts';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing React root.');
let storage: Storage | undefined;
try { storage = window.localStorage; } catch { /* Start with an in-memory store when storage is blocked. */ }
const store = createAppStore(storage);
createRoot(root).render(<Provider store={store}><App /></Provider>);

