const THEME_KEY = 'notes_theme';

export const getTheme = () => document.documentElement.dataset.theme || 'light';

export function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // The browser storage is full or blocked. The theme still works until the page closes.
  }
  window.dispatchEvent(new Event('theme-change'));
}

export function subscribeToTheme(callback) {
  window.addEventListener('theme-change', callback);
  return () => window.removeEventListener('theme-change', callback);
}

// Uses the saved choice, or the system setting on the first visit
export function applySavedTheme() {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const saved = localStorage.getItem(THEME_KEY);
  document.documentElement.dataset.theme = saved || (prefersDark ? 'dark' : 'light');
}
