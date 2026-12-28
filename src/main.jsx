import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';

// The brief is a white print page with none of the app around it, so it is chosen here and not inside App.
const Brief = lazy(() => import('./components/Brief'));
const brief = /^\/brief\/([\w-]+)\/?$/.exec(window.location.pathname);

ReactDOM.createRoot(document.getElementById('root')).render(
  brief ? <ErrorBoundary><Suspense fallback={null}><Brief id={brief[1]} /></Suspense></ErrorBoundary> : <App />
);
