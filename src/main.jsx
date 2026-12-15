import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import '@fontsource/lilita-one/latin-400.css'; // display font (logo, titles, numbers)
import '@fontsource/nunito/latin-600.css'; // UI text
import '@fontsource/nunito/latin-800.css';
import '@fontsource/nunito/latin-900.css';
import './style.css';

createRoot(document.getElementById('root')).render(<App />);
