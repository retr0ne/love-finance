import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

const MODE_STORAGE_KEY = 'hogar_theme_mode';
const SUPPORTED_USER_THEMES = new Set(['dylan', 'anny']);

const ThemeContext = createContext(null);

function getInitialMode() {
  if (typeof window === 'undefined') return 'light';

  try {
    const saved = window.localStorage.getItem(MODE_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignora errores de almacenamiento restringido
  }

  return window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function ThemeProvider({ children }) {
  const { user, profile } = useAuth();
  const [mode, setMode] = useState(getInitialMode);

  const normalizedName = profile?.name?.trim().toLowerCase() || '';
  const theme =
    user && SUPPORTED_USER_THEMES.has(normalizedName) ? normalizedName : null;

  // Aplica data-mode y persiste en localStorage
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-mode', mode);

    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, mode);
    } catch {
      // Ignora errores de almacenamiento restringido
    }
  }, [mode]);

  // Aplica o remueve data-theme según el perfil conectado
  useEffect(() => {
    const root = document.documentElement;

    if (theme) {
      root.setAttribute('data-theme', theme);
    } else {
      root.removeAttribute('data-theme');
    }
  }, [theme]);

  // Sincroniza dinámicamente <meta name="theme-color"> para la barra de estado móvil (PWA)
  useEffect(() => {
    let themeColorHex = mode === 'dark' ? '#0A0A0C' : '#F5F5F7';
    if (theme === 'anny') {
      themeColorHex = mode === 'dark' ? '#14100E' : '#FCF8F4';
    }

    let metaTag = document.querySelector('meta[name="theme-color"]');
    if (!metaTag) {
      metaTag = document.createElement('meta');
      metaTag.setAttribute('name', 'theme-color');
      document.head.appendChild(metaTag);
    }
    metaTag.setAttribute('content', themeColorHex);
  }, [theme, mode]);

  const toggleMode = useCallback(() => {
    setMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        mode,
        theme,
        toggleMode,
        setMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme debe utilizarse dentro de un ThemeProvider');
  }
  return context;
}
