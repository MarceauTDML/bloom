import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type ToastVariant = 'default' | 'success' | 'destructive';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface UiState {
  sidebarCollapsed: boolean;
  toasts: ToastMessage[];
  tutorialOpen: boolean;
  tutorialStep: number;
}

const initialState: UiState = {
  sidebarCollapsed: true,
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
  addToast,
  dismissToast,
  openTutorial,
  closeTutorial,
  setTutorialStep,
} = uiSlice.actions;
export default uiSlice.reducer;
