import { ApiSuccessEnvelope, TicketItem } from '@/types/crm.types';
import { TicketPriority, TicketStatus } from '@/types/enums.types';
import { baseApi } from './baseApi';

export const ticketsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTickets: builder.query<
      ApiSuccessEnvelope<TicketItem[]>,
      {
        page?: number;
        limit?: number;
        search?: string;
        projectId?: string;
        status?: TicketStatus;
        priority?: TicketPriority;
      }
    >({
      query: (params) => ({ url: '/tickets', params }),
      providesTags: ['Ticket'],
    }),
    createTicket: builder.mutation<
      ApiSuccessEnvelope<TicketItem>,
      {
        projectId: string;
        subject: string;
        description: string;
        priority: TicketPriority;
        assignedToId?: string | null;
      }
    >({
      query: (body) => ({ url: '/tickets', method: 'POST', data: body }),
      invalidatesTags: ['Ticket', 'Project', 'Notification', 'Dashboard', 'Activity'],
    }),
    resolveTicket: builder.mutation<
      ApiSuccessEnvelope<TicketItem>,
      { id: string; resolutionNote: string }
    >({
      query: ({ id, resolutionNote }) => ({
        url: `/tickets/${id}/resolve`,
        method: 'PATCH',
        data: { resolutionNote },
      }),
      invalidatesTags: ['Ticket', 'Project', 'Dashboard', 'Activity'],
    }),
    updateTicketStatus: builder.mutation<
      ApiSuccessEnvelope<TicketItem>,
      { id: string; status: TicketStatus }
    >({
      query: ({ id, status }) => ({ url: `/tickets/${id}`, method: 'PATCH', data: { status } }),
      invalidatesTags: ['Ticket', 'Project', 'Dashboard'],
    }),
  }),
});

export const {
  useGetTicketsQuery,
  useCreateTicketMutation,
  useResolveTicketMutation,
  useUpdateTicketStatusMutation,
} = ticketsApi;
