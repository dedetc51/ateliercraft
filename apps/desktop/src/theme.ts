import { create } from 'zustand';
export type Theme = 'light' | 'dark' | 'system';
function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem('ateliercraft.theme');
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  } catch {
    return 'system';
  }
}
export const usePreferences = create<{
  theme: Theme;
  setTheme: (theme: Theme) => void;
}>((set) => ({
  theme: initialTheme(),
  setTheme: (theme) => {
    try {
      localStorage.setItem('ateliercraft.theme', theme);
    } catch {
      /* Theme remains available for this session. */
    }
    set({ theme });
  },
}));
