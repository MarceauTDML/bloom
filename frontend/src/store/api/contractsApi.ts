import { ApiSuccessEnvelope, ContractItem, OpportunityItem } from '@/types/crm.types';
import { RenewalStatus, ServicePole } from '@/types/enums.types';
import { baseApi } from './baseApi';

export const contractsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getContracts: builder.query<
      ApiSuccessEnvelope<ContractItem[]>,
      {
        page?: number;
        limit?: number;
        search?: string;
        renewalStatus?: RenewalStatus;
        pole?: ServicePole;
      }
    >({
      query: (params) => ({ url: '/contracts', params }),
      providesTags: ['Contract'],
    }),
    createContract: builder.mutation<
      ApiSuccessEnvelope<ContractItem>,
      {
        title: string;
        pole: ServicePole;
        annualValueHT: number;
        startDate: string;
        endDate: string;
        alertLeadDays?: number;
        autoRenew?: boolean;
        npsScore?: number | null;
        csatScore?: number | null;
        performanceRecap?: string | null;
        companyId: string;
      }
    >({
      query: (body) => ({ url: '/contracts', method: 'POST', data: body }),
      invalidatesTags: ['Contract', 'Company', 'Dashboard'],
    }),
    createRenewalProposal: builder.mutation<
      ApiSuccessEnvelope<{ contract: ContractItem; renewalOpportunity: OpportunityItem }>,
      {
        id: string;
        proposedAmountHT?: number;
        title?: string;
        performanceRecap?: string;
        npsScore?: number;
        csatScore?: number;
        followUpDays?: number;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/contracts/${id}/renew-proposal`,
        method: 'POST',
        data: body,
      }),
      invalidatesTags: ['Contract', 'Opportunity', 'Dashboard', 'Activity'],
    }),
  }),
});

export const {
  useGetContractsQuery,
  useCreateContractMutation,
  useCreateRenewalProposalMutation,
} = contractsApi;
