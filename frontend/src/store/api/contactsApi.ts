import {
  ApiSuccessEnvelope,
  ContactItem,
  CsvImportReport,
  InboundCaptureResult,
} from '@/types/crm.types';
import {
  AcquisitionChannel,
  ClientSector,
  CompanySize,
  LeadStatus,
} from '@/types/enums.types';
import { baseApi } from './baseApi';

export const contactsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getContacts: builder.query<
      ApiSuccessEnvelope<ContactItem[]>,
      {
        page?: number;
        limit?: number;
        search?: string;
        leadStatus?: LeadStatus;
        campaignId?: string;
        assignedToId?: string;
        unassignedOnly?: boolean;
      }
    >({
      query: (params) => ({ url: '/contacts', params }),
      providesTags: ['Contact'],
    }),
    createContact: builder.mutation<
      ApiSuccessEnvelope<ContactItem>,
      {
        firstName: string;
        lastName: string;
        email: string;
        phone?: string | null;
        jobTitle?: string | null;
        isDecisionMaker?: boolean;
        leadStatus?: LeadStatus;
        channel?: AcquisitionChannel | null;
        sourceDetail?: string | null;
        companyId?: string | null;
        campaignId?: string | null;
      }
    >({
      query: (body) => ({ url: '/contacts', method: 'POST', data: body }),
      invalidatesTags: ['Contact', 'Company', 'Notification', 'Dashboard'],
    }),
    qualifyContact: builder.mutation<
      ApiSuccessEnvelope<{ contact: ContactItem; assignedSalesRep: unknown }>,
      {
        id: string;
        leadStatus: 'QUALIFIED' | 'QUALIFYING' | 'DISQUALIFIED';
        disqualifiedReason?: string | null;
        assignedToId?: string | null;
      }
    >({
      query: ({ id, ...body }) => ({ url: `/contacts/${id}/qualify`, method: 'POST', data: body }),
      invalidatesTags: ['Contact', 'Company', 'Notification', 'Dashboard', 'Activity'],
    }),
    getPublicCampaigns: builder.query<
      ApiSuccessEnvelope<
        { id: string; code: string; name: string; channel: AcquisitionChannel; targetSector: ClientSector | null }[]
      >,
      void
    >({
      query: () => ({ url: '/inbound/campaigns' }),
    }),
    capturePublicLead: builder.mutation<
      ApiSuccessEnvelope<InboundCaptureResult>,
      {
        firstName: string;
        lastName: string;
        email: string;
        phone?: string;
        jobTitle?: string;
        isDecisionMaker?: boolean;
        companyName: string;
        sector: ClientSector;
        size: CompanySize;
        channel: AcquisitionChannel;
        campaignId?: string;
        sourceDetail?: string;
        message?: string;
        requestQuote: boolean;
      }
    >({
      query: (body) => ({ url: '/inbound/leads', method: 'POST', data: body }),
      invalidatesTags: ['Contact', 'Company', 'Notification', 'Dashboard'],
    }),
    importLeadsCsv: builder.mutation<
      ApiSuccessEnvelope<CsvImportReport>,
      {
        formData: FormData;
        duplicateStrategy: 'skip' | 'update';
        autoQualify: boolean;
      }
    >({
      query: ({ formData, duplicateStrategy, autoQualify }) => ({
        url: '/inbound/import',
        method: 'POST',
        data: formData,
        params: { duplicateStrategy, autoQualify },
      }),
      invalidatesTags: ['Contact', 'Company', 'Notification', 'Dashboard'],
    }),
  }),
});

export const {
  useGetContactsQuery,
  useCreateContactMutation,
  useQualifyContactMutation,
  useGetPublicCampaignsQuery,
  useCapturePublicLeadMutation,
  useImportLeadsCsvMutation,
} = contactsApi;
