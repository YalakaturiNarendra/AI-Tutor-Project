import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

// Only import what exists in your config.js
import { firebaseConfigString } from './config.js';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App firebaseConfigString={firebaseConfigString} />
  </React.StrictMode>,
);