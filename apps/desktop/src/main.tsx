import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './styles.css';
import { reportDiagnostic } from './Support';
window.addEventListener('error', () => reportDiagnostic('frontend.error'));
window.addEventListener('unhandledrejection', () =>
  reportDiagnostic('frontend.rejection'),
);
const root = document.getElementById('root');
if (!root) throw new Error('Élément racine absent.');
ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
