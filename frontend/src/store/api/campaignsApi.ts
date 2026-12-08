import { ApiSuccessEnvelope, CampaignItem } from '@/types/crm.types';
import { AcquisitionChannel, ClientSector } from '@/types/enums.types';
import { baseApi } from './baseApi';

export const campaignsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCampaigns: builder.query<
      ApiSuccessEnvelope<CampaignItem[]>,
      { page?: number; limit?: number; search?: string; channel?: AcquisitionChannel; isActive?: boolean }
    >({
      query: (params) => ({ url: '/campaigns', params }),
      providesTags: ['Campaign'],
    }),
    createCampaign: builder.mutation<
      ApiSuccessEnvelope<CampaignItem>,
      {
        code?: string;
        name: string;
        channel: AcquisitionChannel;
        targetSector?: ClientSector | null;
        budgetHT?: number | null;
        startDate: string;
        endDate?: string | null;
        isActive?: boolean;
      }
    >({
      query: (body) => ({ url: '/campaigns', method: 'POST', data: body }),
      invalidatesTags: ['Campaign', 'Dashboard'],
    }),
    updateCampaign: builder.mutation<
      ApiSuccessEnvelope<CampaignItem>,
      { id: string; isActive?: boolean; name?: string; budgetHT?: number | null }
    >({
      query: ({ id, ...body }) => ({ url: `/campaigns/${id}`, method: 'PATCH', data: body }),
      invalidatesTags: ['Campaign', 'Dashboard'],
    }),
  }),
});

export const {
  useGetCampaignsQuery,
  useCreateCampaignMutation,
  useUpdateCampaignMutation,
} = campaignsApi;
