import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import '@fontsource-variable/gabarito';
import '@fontsource-variable/onest';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { applySavedTheme } from './utils/theme';
import './styles.css';

applySavedTheme();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        {/* Turns animations off for people who ask their system for less motion */}
        <MotionConfig reducedMotion="user">
          <App />
        </MotionConfig>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
