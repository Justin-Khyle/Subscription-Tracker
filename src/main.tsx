import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';
import '@fontsource-variable/red-hat-text';
import '@fontsource-variable/red-hat-display';
import { App } from './App';
import { SignInGate } from './components/SignIn';
import { start } from './state/draft';
import { StoreProvider } from './state/store';
import './styles.css';

// HashRouter keeps routes after "#", so a refresh works on any static file server.
start(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <HashRouter>
        <SignInGate>
          <StoreProvider>
            <App />
          </StoreProvider>
        </SignInGate>
      </HashRouter>
    </StrictMode>,
  ),
);
