import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import './fonts.css';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';

// The brief and the report are white print pages with none of the app around it, so they are chosen here and not inside App.
const Brief = lazy(() => import('./components/Brief'));
const Report = lazy(() => import('./components/Report'));
const brief = /^\/brief\/([\w-]+)\/?$/.exec(window.location.pathname);

ReactDOM.createRoot(document.getElementById('root')).render(
  window.location.pathname === '/report' ? <ErrorBoundary><Suspense fallback={null}><Report /></Suspense></ErrorBoundary> :
  brief ? <ErrorBoundary><Suspense fallback={null}><Brief id={brief[1]} /></Suspense></ErrorBoundary> : <App />
);
