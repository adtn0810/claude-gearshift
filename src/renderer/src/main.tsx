import { createRoot } from 'react-dom/client';
import App from './App';
import { ThemeProvider } from './theme/ThemeProvider';
import './styles/global.css';

const container = document.getElementById('root');
if (container === null) {
  throw new Error('Gearshift: #root element missing from index.html');
}

createRoot(container).render(
  <ThemeProvider>
    <App />
  </ThemeProvider>,
);
