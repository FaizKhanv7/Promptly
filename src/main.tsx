import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App.tsx';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProgressProvider } from './context/ProgressContext';
import { ProfileProvider } from './context/ProfileContext';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { ThemeProvider } from './context/ThemeContext';

function AccountProviders() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-[#FAF8F5]" />;
  const accountKey = user?.id ?? 'guest';
  return <ThemeProvider key={accountKey}>
    <AccessibilityProvider key={accountKey}>
      <ProfileProvider key={accountKey}>
        <ProgressProvider key={accountKey}>
          <App />
        </ProgressProvider>
      </ProfileProvider>
    </AccessibilityProvider>
  </ThemeProvider>;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AccountProviders />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
