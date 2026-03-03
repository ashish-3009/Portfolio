import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

// Suppress benign THREE.Clock deprecation warning from drei internals
const _warn = console.warn.bind(console);
console.warn = (...args) => {
  if (typeof args[0] === 'string' && args[0].includes('THREE.Clock')) return;
  _warn(...args);
};

createRoot(document.getElementById('root')).render(<App />);
