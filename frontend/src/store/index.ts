import { configureStore } from '@reduxjs/toolkit';
import { registerAuthCallbacks } from '@/services/api.client';
import { baseApi } from './api/baseApi';
import authReducer, { clearCredentials, setCredentials } from './slices/authSlice';
import uiReducer from './slices/uiSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    ui: uiReducer,
    [baseApi.reducerPath]: baseApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(baseApi.middleware),
});

registerAuthCallbacks({
  onTokensUpdated: (data) => {
    store.dispatch(setCredentials(data));
  },
  onAuthCleared: () => {
    store.dispatch(clearCredentials());
    store.dispatch(baseApi.util.resetApiState());
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
