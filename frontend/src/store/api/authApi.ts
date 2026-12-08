import { AuditLogItem, DirectoryUser, LoginResponseData, NotificationItem, UserProfile } from '@/types/auth.types';
import { ApiSuccessEnvelope } from '@/types/crm.types';
import { Department, UserRole } from '@/types/enums.types';
import { baseApi } from './baseApi';

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<ApiSuccessEnvelope<LoginResponseData>, { email: string; password: string }>({
      query: (body) => ({ url: '/auth/login', method: 'POST', data: body }),
    }),
    logout: builder.mutation<ApiSuccessEnvelope<{ loggedOut: boolean }>, { refreshToken?: string }>({
      query: (body) => ({ url: '/auth/logout', method: 'POST', data: body }),
    }),
    getMe: builder.query<ApiSuccessEnvelope<UserProfile>, void>({
      query: () => ({ url: '/auth/me' }),
      providesTags: ['Auth'],
    }),
    getDirectory: builder.query<ApiSuccessEnvelope<DirectoryUser[]>, { role?: UserRole; department?: Department } | void>({
      query: (params) => ({
        url: '/users/directory',
        params: params ? { ...params } : undefined,
      }),
      providesTags: ['User'],
    }),
    getUsers: builder.query<
      ApiSuccessEnvelope<UserProfile[]>,
      { page?: number; limit?: number; search?: string; role?: UserRole }
    >({
      query: (params) => ({ url: '/users', params }),
      providesTags: ['User'],
    }),
    createUser: builder.mutation<
      ApiSuccessEnvelope<UserProfile>,
      {
        email: string;
        password: string;
        firstName: string;
        lastName: string;
        jobTitle: string;
        role: UserRole;
        department: Department;
      }
    >({
      query: (body) => ({ url: '/users', method: 'POST', data: body }),
      invalidatesTags: ['User'],
    }),
    updateUserRole: builder.mutation<
      ApiSuccessEnvelope<UserProfile>,
      { id: string; role: UserRole; department?: Department }
    >({
      query: ({ id, ...body }) => ({ url: `/users/${id}/role`, method: 'PATCH', data: body }),
      invalidatesTags: ['User', 'AuditLog'],
    }),
    toggleUserActive: builder.mutation<
      ApiSuccessEnvelope<UserProfile>,
      { id: string; isActive: boolean }
    >({
      query: ({ id, isActive }) => ({ url: `/users/${id}`, method: 'PATCH', data: { isActive } }),
      invalidatesTags: ['User', 'AuditLog'],
    }),
    getAuditLogs: builder.query<
      ApiSuccessEnvelope<AuditLogItem[]>,
      { page?: number; limit?: number; entityType?: string; action?: string }
    >({
      query: (params) => ({ url: '/users/audit-logs', params }),
      providesTags: ['AuditLog'],
    }),
    getNotifications: builder.query<
      ApiSuccessEnvelope<NotificationItem[]>,
      { page?: number; limit?: number; unreadOnly?: boolean }
    >({
      query: (params) => ({ url: '/notifications', params }),
      providesTags: ['Notification'],
    }),
    getUnreadCount: builder.query<ApiSuccessEnvelope<{ unreadCount: number }>, void>({
      query: () => ({ url: '/notifications/unread-count' }),
      providesTags: ['Notification'],
    }),
    markNotificationRead: builder.mutation<ApiSuccessEnvelope<NotificationItem>, string>({
      query: (id) => ({ url: `/notifications/${id}/read`, method: 'PATCH' }),
      invalidatesTags: ['Notification'],
    }),
    markAllNotificationsRead: builder.mutation<ApiSuccessEnvelope<{ updatedCount: number }>, void>({
      query: () => ({ url: '/notifications/read-all', method: 'PATCH' }),
      invalidatesTags: ['Notification'],
    }),
    runRemindersJob: builder.mutation<
      ApiSuccessEnvelope<{ scannedOverdueCount: number; notificationsCreated: number }>,
      void
    >({
      query: () => ({ url: '/admin/jobs/run-reminders', method: 'POST' }),
      invalidatesTags: ['Notification', 'Dashboard', 'Opportunity'],
    }),
    runContractAlertsJob: builder.mutation<
      ApiSuccessEnvelope<{ scannedEligibleCount: number; contractsTriggered: number }>,
      void
    >({
      query: () => ({ url: '/admin/jobs/run-contract-alerts', method: 'POST' }),
      invalidatesTags: ['Notification', 'Dashboard', 'Contract', 'Activity'],
    }),
  }),
});

export const {
  useLoginMutation,
  useLogoutMutation,
  useGetMeQuery,
  useGetDirectoryQuery,
  useGetUsersQuery,
  useCreateUserMutation,
  useUpdateUserRoleMutation,
  useToggleUserActiveMutation,
  useGetAuditLogsQuery,
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useRunRemindersJobMutation,
  useRunContractAlertsJobMutation,
} = authApi;
