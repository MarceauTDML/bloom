import { BaseQueryFn, createApi } from '@reduxjs/toolkit/query/react';
import { AxiosError, AxiosRequestConfig } from 'axios';
import { apiClient } from '@/services/api.client';
import { ApiErrorEnvelope } from '@/types/crm.types';

export interface AxiosBaseQueryArgs {
  url: string;
  method?: AxiosRequestConfig['method'];
  data?: unknown;
  params?: Record<string, string | number | boolean | undefined>;
}

export interface ApiQueryError {
  status: number;
  code: string;
  message: string;
  details?: unknown;
}

const axiosBaseQuery: BaseQueryFn<AxiosBaseQueryArgs, unknown, ApiQueryError> = async ({
  url,
  method = 'GET',
  data,
  params,
}) => {
  try {
    const result = await apiClient.request({
      url,
      method,
      data,
      params,
    });
    return { data: result.data };
  } catch (err: unknown) {
    const axiosError = err as AxiosError<ApiErrorEnvelope>;
    const status = axiosError.response?.status ?? 500;
    const envelope = axiosError.response?.data;
    return {
      error: {
        status,
        code: envelope?.error?.code ?? 'NETWORK_ERROR',
        message:
          envelope?.error?.message ??
          axiosError.message ??
          'Erreur de communication avec le serveur.',
        details: envelope?.error?.details,
      },
    };
  }
};

export const baseApi = createApi({
  reducerPath: 'bloomApi',
  baseQuery: axiosBaseQuery,
  tagTypes: [
    'Auth',
    'User',
    'AuditLog',
    'Notification',
    'Campaign',
    'Company',
    'Contact',
    'Opportunity',
    'Quote',
    'Project',
    'Ticket',
    'Contract',
    'Activity',
    'Document',
    'Dashboard',
    'Social',
  ],
  endpoints: () => ({}),
});
