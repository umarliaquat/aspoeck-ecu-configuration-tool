import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { EcuProvider } from './store/ecuStore';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <EcuProvider>
      <App />
    </EcuProvider>
  </React.StrictMode>
);
