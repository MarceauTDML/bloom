import { ApiSuccessEnvelope } from '@/types/crm.types';
import { DashboardSummary } from '@/types/dashboard.types';
import { baseApi } from './baseApi';

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDashboardSummary: builder.query<
      ApiSuccessEnvelope<DashboardSummary>,
      { scope?: 'global' | 'mine' } | void
    >({
      query: (params) => ({
        url: '/dashboard/summary',
        params: params ? { ...params } : undefined,
      }),
      providesTags: ['Dashboard'],
    }),
  }),
});

export const { useGetDashboardSummaryQuery } = dashboardApi;
