import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { tg } from './telegram';
import './index.css';
import App from './App';

tg.ready();
tg.expand();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);