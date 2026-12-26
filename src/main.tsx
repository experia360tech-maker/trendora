/// <reference types="vite/client" />
import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { store, NO_IMAGE } from './store';
import App from './App';
import './styles.css';
import './workspaces.css';
import './commerce.css';
import './home.css';
// Swap broken image links for a placeholder.
document.addEventListener('error',e=>{const img=e.target as HTMLImageElement;if(img.tagName==='IMG'&&img.src!==NO_IMAGE)img.src=NO_IMAGE},true);
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><Provider store={store}><BrowserRouter basename={import.meta.env.BASE_URL}><App /></BrowserRouter></Provider></React.StrictMode>);
