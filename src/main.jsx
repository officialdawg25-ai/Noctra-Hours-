import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './site.jsx';
import './styles.css';
import './ui/system.css';
createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);