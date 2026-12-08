import { useAuth } from './useAuth';
import {
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from '@/store/api/authApi';

export function useNotifications() {
  const { isAuthenticated } = useAuth();

  const unreadQuery = useGetUnreadCountQuery(undefined, {
    skip: !isAuthenticated,
    pollingInterval: 30000,
  });

  const listQuery = useGetNotificationsQuery(
    { page: 1, limit: 15 },
    {
      skip: !isAuthenticated,
      pollingInterval: 30000,
    }
  );

  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead] = useMarkAllNotificationsReadMutation();

  return {
    unreadCount: unreadQuery.data?.data.unreadCount ?? 0,
    notifications: listQuery.data?.data ?? [],
    isLoading: listQuery.isLoading,
    markRead,
    markAllRead,
  };
}
