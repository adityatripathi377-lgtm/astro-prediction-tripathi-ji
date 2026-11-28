import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import {SiteConfigProvider} from './context/SiteConfigContext.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  try {
    registerSW({
      immediate: true,
      onRegisterError() {
        // Silently ignore service worker registration errors in restricted WebViews/iframes
      },
    });
  } catch {
    // Ignore in browsers where Service Worker API is disabled (e.g., private mode)
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <SiteConfigProvider>
      <App />
    </SiteConfigProvider>
  </ErrorBoundary>
);
