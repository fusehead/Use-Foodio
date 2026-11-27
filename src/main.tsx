import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { IS_APP } from './appMode';
import './index.css';

if (IS_APP) document.documentElement.classList.add('app-native');

createRoot(document.getElementById('root')!).render(<App />);
