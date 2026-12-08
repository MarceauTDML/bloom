import { useMemo } from 'react';
import { getPermissionsForRole, PermissionMatrix } from '@/utils/permissions.util';
import { useAuth } from './useAuth';

export function usePermissions(): PermissionMatrix {
  const { user } = useAuth();
  return useMemo(() => getPermissionsForRole(user?.role), [user?.role]);
}
