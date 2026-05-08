import { create } from 'zustand';
import { useColorScheme } from 'react-native';

interface ThemeState {
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (dark: boolean) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  isDark: true,
  toggleTheme: () => set((state) => ({ isDark: !state.isDark })),
  setTheme: (dark) => set({ isDark: dark }),
}));

export function useAppTheme() {
  const systemScheme = useColorScheme();
  const { isDark } = useThemeStore();
  return isDark;
}
