import React, { lazy, Suspense, useState } from 'react';
import ReactDOM from 'react-dom/client';
import './fonts.css';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';

// The brief and the report are white print pages with none of the app around it, so they are chosen here and not inside App.
const Brief = lazy(() => import('./components/Brief'));
const Report = lazy(() => import('./components/Report'));
const Opening = lazy(() => import('./components/Opening'));
const KEY = 'geoindex-opened';
const first = () => { try { return window.location.pathname === '/' && !window.location.search && !sessionStorage.getItem(KEY); } catch { return false; } };
function Site() {
  const [open, setOpen] = useState(first);
  const done = () => { try { sessionStorage.setItem(KEY, '1'); } catch { /* shown again next time */ } setOpen(false); };
  return <>{open && <Suspense fallback={<div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: '#08090a' }} />}><Opening onDone={done} /></Suspense>}<App /></>;
}
const brief = /^\/brief\/([\w-]+)\/?$/.exec(window.location.pathname);

ReactDOM.createRoot(document.getElementById('root')).render(
  window.location.pathname === '/report' ? <ErrorBoundary><Suspense fallback={null}><Report /></Suspense></ErrorBoundary> :
  brief ? <ErrorBoundary><Suspense fallback={null}><Brief id={brief[1]} /></Suspense></ErrorBoundary> : <Site />
);
