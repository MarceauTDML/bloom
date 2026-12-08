import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { readStoredAuth, writeStoredAuth } from '@/services/api.client';
import { AuthState, LoginResponseData, UserProfile } from '@/types/auth.types';

const initialState: AuthState = readStoredAuth();

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action: PayloadAction<LoginResponseData>) {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
      writeStoredAuth({
        user: action.payload.user,
        accessToken: action.payload.accessToken,
        refreshToken: action.payload.refreshToken,
      });
    },
    setUserProfile(state, action: PayloadAction<UserProfile>) {
      state.user = action.payload;
      writeStoredAuth({
        user: action.payload,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      });
    },
    clearCredentials(state) {
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      writeStoredAuth({ user: null, accessToken: null, refreshToken: null });
    },
  },
});

export const { setCredentials, setUserProfile, clearCredentials } = authSlice.actions;
export default authSlice.reducer;
