import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import './style.css';
import './motion.css';
import './guidance.css';
import './layout.css';
import { InterfaceProvider } from './InterfacePreferences';

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <BrowserRouter><InterfaceProvider><App /></InterfaceProvider></BrowserRouter>
  </QueryClientProvider>,
);
