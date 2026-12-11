import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

// Einstiegspunkt der React-Anwendung:
// Wir suchen das `<div id="root">` aus `index.html` und rendern dort `<App />`.
const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root-Element (#root) wurde in index.html nicht gefunden.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
