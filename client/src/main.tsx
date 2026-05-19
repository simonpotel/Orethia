import './style.css';
import './i18n';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { SoundManager } from './components/audio/SoundManager';

SoundManager.init();

if (import.meta.env.ENV === 'dev' || import.meta.env.MODE === 'development') {
    (window as any).SoundManager = SoundManager;
}

const root = document.getElementById('app');
if (root) {
    createRoot(root).render(
        <StrictMode>
            <App />
        </StrictMode>
    );
}
