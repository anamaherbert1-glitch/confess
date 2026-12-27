import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

declare global {
  interface Window {
    __confessMarkReactReady?: () => void;
  }
}

function dismissSplash(): void {
  if (typeof window.__confessMarkReactReady === 'function') {
    window.__confessMarkReactReady();
    return;
  }
  document.documentElement.classList.remove('confess-js-boot');
  const splash = document.getElementById('confess-splash');
  if (!splash) return;
  splash.classList.add('is-hiding');
  window.setTimeout(() => {
    splash.remove();
  }, 440);
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

if (typeof window !== 'undefined') {
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(dismissSplash);
  });
}
