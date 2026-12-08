import {
  ApiSuccessEnvelope,
  KanbanColumnData,
  OpportunityItem,
  ProjectItem,
  QuoteItem,
} from '@/types/crm.types';
import { OpportunityStage, ServicePole } from '@/types/enums.types';
import { baseApi } from './baseApi';

export const opportunitiesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getOpportunities: builder.query<
      ApiSuccessEnvelope<OpportunityItem[]>,
      {
        page?: number;
        limit?: number;
        search?: string;
        stage?: OpportunityStage;
        pole?: ServicePole;
        overdueOnly?: boolean;
      }
    >({
      query: (params) => ({ url: '/opportunities', params }),
      providesTags: ['Opportunity'],
    }),
    getOpportunitiesKanban: builder.query<
      ApiSuccessEnvelope<{ columns: KanbanColumnData[] }>,
      { pole?: ServicePole; overdueOnly?: boolean } | void
    >({
      query: (params) => ({
        url: '/opportunities/kanban',
        params: params ? { ...params } : undefined,
      }),
      providesTags: ['Opportunity'],
    }),
    getOpportunityById: builder.query<ApiSuccessEnvelope<OpportunityItem>, string>({
      query: (id) => ({ url: `/opportunities/${id}` }),
      providesTags: (_res, _err, id) => [{ type: 'Opportunity', id }, 'Quote', 'Activity', 'Document'],
    }),
    createOpportunity: builder.mutation<
      ApiSuccessEnvelope<OpportunityItem>,
      {
        title: string;
        pole: ServicePole;
        amountHT: number;
        stage?: 'PROSPECTION' | 'QUALIFICATION' | 'PROPOSAL_SENT' | 'NEGOTIATION';
        companyId: string;
        expectedCloseAt?: string | null;
        nextFollowUpAt?: string | null;
        commercialSummary?: string | null;
      }
    >({
      query: (body) => ({ url: '/opportunities', method: 'POST', data: body }),
      invalidatesTags: ['Opportunity', 'Company', 'Dashboard', 'Activity'],
    }),
    changeOpportunityStage: builder.mutation<
      ApiSuccessEnvelope<{ opportunity: OpportunityItem; project: ProjectItem | null }>,
      {
        id: string;
        stage: OpportunityStage;
        lostReason?: string | null;
        commercialSummary?: string;
        targetKpis?: string;
        deliverablesScope?: string;
        projectManagerId?: string | null;
        deadline?: string | null;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/opportunities/${id}/stage`,
        method: 'PATCH',
        data: body,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        'Opportunity',
        { type: 'Opportunity', id },
        'Project',
        'Company',
        'Notification',
        'Dashboard',
        'Activity',
      ],
    }),
    createQuote: builder.mutation<
      ApiSuccessEnvelope<QuoteItem>,
      {
        opportunityId: string;
        amountHT: number;
        vatRate?: number;
        validUntil?: string | null;
        notes?: string | null;
      }
    >({
      query: (body) => ({ url: '/quotes', method: 'POST', data: body }),
      invalidatesTags: ['Quote', 'Opportunity'],
    }),
    sendQuote: builder.mutation<
      ApiSuccessEnvelope<QuoteItem>,
      { id: string; followUpDays?: number }
    >({
      query: ({ id, followUpDays = 7 }) => ({
        url: `/quotes/${id}/send`,
        method: 'POST',
        data: { followUpDays },
      }),
      invalidatesTags: ['Quote', 'Opportunity', 'Document', 'Activity', 'Dashboard'],
    }),
    updateQuoteStatus: builder.mutation<
      ApiSuccessEnvelope<QuoteItem>,
      { id: string; status: 'ACCEPTED' | 'REJECTED' | 'EXPIRED' }
    >({
      query: ({ id, status }) => ({
        url: `/quotes/${id}/status`,
        method: 'PATCH',
        data: { status },
      }),
      invalidatesTags: ['Quote', 'Opportunity'],
    }),
  }),
});

export const {
  useGetOpportunitiesQuery,
  useGetOpportunitiesKanbanQuery,
  useGetOpportunityByIdQuery,
  useCreateOpportunityMutation,
  useChangeOpportunityStageMutation,
  useCreateQuoteMutation,
  useSendQuoteMutation,
  useUpdateQuoteStatusMutation,
} = opportunitiesApi;
