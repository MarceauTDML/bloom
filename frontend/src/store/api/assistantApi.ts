import { ApiSuccessEnvelope } from '@/types/crm.types';
import { UserRole } from '@/types/enums.types';
import { baseApi } from './baseApi';

export interface AssistantChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AssistantStatusResponse {
  configured: boolean;
  model: string;
}

export interface AssistantChatResponse {
  reply: string;
  model: string;
  roleScope: UserRole;
  generatedAt: string;
}

export const assistantApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAssistantStatus: builder.query<ApiSuccessEnvelope<AssistantStatusResponse>, void>({
      query: () => ({ url: '/assistant/status' }),
    }),
    sendAssistantMessage: builder.mutation<
      ApiSuccessEnvelope<AssistantChatResponse>,
      {
        message: string;
        history: AssistantChatMessage[];
        currentPath?: string;
      }
    >({
      query: (body) => ({
        url: '/assistant/chat',
        method: 'POST',
        data: body,
      }),
    }),
  }),
});

export const { useGetAssistantStatusQuery, useSendAssistantMessageMutation } = assistantApi;
