import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type ToastVariant = 'default' | 'success' | 'destructive';
export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'bloom_theme';

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota errors
  }
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface UiState {
  sidebarCollapsed: boolean;
  theme: ThemeMode;
  toasts: ToastMessage[];
  tutorialOpen: boolean;
  tutorialStep: number;
}

const initialState: UiState = {
  sidebarCollapsed: true,
  theme: readInitialTheme(),
  toasts: [],
  tutorialOpen: false,
  tutorialStep: 0,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setSidebarCollapsed(state, action: PayloadAction<boolean>) {
      state.sidebarCollapsed = action.payload;
    },
    toggleTheme(state) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      applyThemeToDocument(state.theme);
    },
    setTheme(state, action: PayloadAction<ThemeMode>) {
      state.theme = action.payload;
      applyThemeToDocument(state.theme);
    },
    addToast(state, action: PayloadAction<Omit<ToastMessage, 'id'>>) {
      state.toasts.push({
        ...action.payload,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      });
    },
    dismissToast(state, action: PayloadAction<string>) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
    openTutorial(state) {
      state.tutorialOpen = true;
      state.tutorialStep = 0;
    },
    closeTutorial(state) {
      state.tutorialOpen = false;
    },
    setTutorialStep(state, action: PayloadAction<number>) {
      state.tutorialStep = action.payload;
    },
  },
});

export const {
  toggleSidebar,
  setSidebarCollapsed,
  toggleTheme,
  setTheme,
  addToast,
  dismissToast,
  openTutorial,
  closeTutorial,
  setTutorialStep,
} = uiSlice.actions;
export default uiSlice.reducer;
