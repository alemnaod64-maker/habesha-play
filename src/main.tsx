import { createRoot } from 'react-dom/client';
import '@fontsource/noto-sans-ethiopic/ethiopic-500.css';
import '@fontsource/noto-sans-ethiopic/ethiopic-800.css';
import '@fontsource/noto-sans-ethiopic/latin-500.css';
import '@fontsource/noto-sans-ethiopic/latin-800.css';
import './ui/style.css';
import { App } from './ui/App';
import { Safe } from './ui/Safe';

createRoot(document.getElementById('root')!).render(<Safe><App /></Safe>);
