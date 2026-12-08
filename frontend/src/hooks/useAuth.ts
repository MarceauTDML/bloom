import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/store';
import { useLogoutMutation } from '@/store/api/authApi';
import { baseApi } from '@/store/api/baseApi';
import { clearCredentials } from '@/store/slices/authSlice';

export function useAuth() {
  const dispatch = useDispatch<AppDispatch>();
  const { user, accessToken, refreshToken } = useSelector((state: RootState) => state.auth);
  const [logoutMutation] = useLogoutMutation();

  const isAuthenticated = Boolean(user && accessToken);

  const logout = useCallback(async () => {
    try {
      if (refreshToken) {
        await logoutMutation({ refreshToken }).unwrap();
      }
    } catch {
      // On déconnecte toujours localement même si le token serveur est déjà expiré
    } finally {
      dispatch(clearCredentials());
      dispatch(baseApi.util.resetApiState());
    }
  }, [dispatch, logoutMutation, refreshToken]);

  return {
    user,
    accessToken,
    refreshToken,
    isAuthenticated,
    logout,
  };
}
