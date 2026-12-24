import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';
import { getTheme, setTheme, subscribeToTheme } from '../utils/theme';

export default function ThemeButton() {
  // The quick search can change the theme too, so this follows every change
  const theme = useSyncExternalStore(subscribeToTheme, getTheme);
  const next = theme === 'dark' ? 'light' : 'dark';

  return (
    <button
      type="button"
      className="icon-button"
      title={`Use ${next} theme`}
      aria-label={`Use ${next} theme`}
      onClick={() => setTheme(next)}
    >
      {theme === 'dark' ? <Sun /> : <Moon />}
    </button>
  );
}
