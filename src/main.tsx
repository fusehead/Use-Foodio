import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { IS_APP } from './appMode';
import { initSafeArea } from './utils/safeArea';
import './index.css';

if (IS_APP) document.documentElement.classList.add('app-native');
initSafeArea();

createRoot(document.getElementById('root')!).render(<App />);
