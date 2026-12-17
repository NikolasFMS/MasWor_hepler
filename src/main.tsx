import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

// Register scoped Service Worker for 100% offline GitHub Pages support
registerSW({
  immediate: true,
  onRegisterError(err) {
    console.warn('SW registration skipped:', err);
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
