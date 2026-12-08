import { ApiSuccessEnvelope } from '@/types/crm.types';
import {
  SocialCampaignItem,
  SocialClientDetailResponse,
  SocialOverviewResponse,
  SocialPublicationItem,
  SocialStagingResponse,
  WeightedSocialKpis,
} from '@/types/social.types';
import { baseApi } from './baseApi';

export const socialApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSocialOverview: builder.query<
      ApiSuccessEnvelope<SocialOverviewResponse>,
      { clientId?: string } | void
    >({
      query: (params) => ({
        url: '/social/overview',
        params: params ? { clientId: params.clientId } : undefined,
      }),
      providesTags: ['Social'],
    }),
    getSocialClientDetail: builder.query<ApiSuccessEnvelope<SocialClientDetailResponse>, string>({
      query: (clientId) => ({ url: `/social/clients/${clientId}` }),
      providesTags: (_res, _err, clientId) => [{ type: 'Social', id: clientId }, 'Social'],
    }),
    getSocialPublications: builder.query<
      ApiSuccessEnvelope<SocialPublicationItem[]>,
      { clientId?: string; status?: string; network?: string } | void
    >({
      query: (params) => ({
        url: '/social/publications',
        params: params ?? undefined,
      }),
      providesTags: ['Social'],
    }),
    createSocialPublication: builder.mutation<
      ApiSuccessEnvelope<SocialPublicationItem>,
      {
        clientId: string;
        title: string;
        body: string;
        status: 'brouillon' | 'programmee';
        scheduledAt?: string | null;
        accountIds: string[];
        mediaPath?: string | null;
      }
    >({
      query: (body) => ({
        url: '/social/publications',
        method: 'POST',
        data: body,
      }),
      invalidatesTags: ['Social'],
    }),
    updateSocialPublicationStatus: builder.mutation<
      ApiSuccessEnvelope<SocialPublicationItem>,
      { id: string; status: 'brouillon' | 'programmee' | 'publiee'; scheduledAt?: string | null }
    >({
      query: ({ id, ...data }) => ({
        url: `/social/publications/${id}/status`,
        method: 'PATCH',
        data,
      }),
      invalidatesTags: ['Social'],
    }),
    getSocialCampaigns: builder.query<
      ApiSuccessEnvelope<{ campaigns: SocialCampaignItem[]; kpis: WeightedSocialKpis }>,
      { clientId?: string; status?: string; channel?: string; objective?: string } | void
    >({
      query: (params) => ({
        url: '/social/campaigns',
        params: params ?? undefined,
      }),
      providesTags: ['Social'],
    }),
    getSocialStaging: builder.query<ApiSuccessEnvelope<SocialStagingResponse>, void>({
      query: () => ({ url: '/social/staging' }),
      providesTags: ['Social'],
    }),
  }),
});

export const {
  useGetSocialOverviewQuery,
  useGetSocialClientDetailQuery,
  useGetSocialPublicationsQuery,
  useCreateSocialPublicationMutation,
  useUpdateSocialPublicationStatusMutation,
  useGetSocialCampaignsQuery,
  useGetSocialStagingQuery,
} = socialApi;
