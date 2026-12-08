import {
  ActivityItem,
  ApiSuccessEnvelope,
  Company360Detail,
  CompanyItem,
  DocumentItem,
} from '@/types/crm.types';
import { ActivityType, ClientSector, CompanySize } from '@/types/enums.types';
import { baseApi } from './baseApi';

export const companiesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCompanies: builder.query<
      ApiSuccessEnvelope<CompanyItem[]>,
      {
        page?: number;
        limit?: number;
        search?: string;
        sector?: ClientSector;
        size?: CompanySize;
        isClient?: boolean;
        isInternational?: boolean;
      }
    >({
      query: (params) => ({ url: '/companies', params }),
      providesTags: ['Company'],
    }),
    getCompany360: builder.query<ApiSuccessEnvelope<Company360Detail>, string>({
      query: (id) => ({ url: `/companies/${id}` }),
      providesTags: (_res, _err, id) => [{ type: 'Company', id }, 'Activity', 'Document'],
    }),
    createCompany: builder.mutation<
      ApiSuccessEnvelope<CompanyItem>,
      {
        name: string;
        siret?: string | null;
        sector: ClientSector;
        size: CompanySize;
        website?: string | null;
        phone?: string | null;
        city?: string | null;
        country?: string;
        isInternational?: boolean;
        isClient?: boolean;
        notes?: string | null;
      }
    >({
      query: (body) => ({ url: '/companies', method: 'POST', data: body }),
      invalidatesTags: ['Company', 'Dashboard'],
    }),
    updateCompany: builder.mutation<
      ApiSuccessEnvelope<CompanyItem>,
      { id: string; data: Partial<CompanyItem> }
    >({
      query: ({ id, data }) => ({ url: `/companies/${id}`, method: 'PATCH', data }),
      invalidatesTags: (_res, _err, { id }) => ['Company', { type: 'Company', id }],
    }),
    archiveCompany: builder.mutation<ApiSuccessEnvelope<unknown>, string>({
      query: (id) => ({ url: `/companies/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Company', 'Dashboard'],
    }),
    createActivity: builder.mutation<
      ApiSuccessEnvelope<ActivityItem>,
      {
        type: ActivityType;
        subject: string;
        content?: string;
        companyId?: string;
        contactId?: string;
        opportunityId?: string;
        projectId?: string;
      }
    >({
      query: (body) => ({ url: '/activities', method: 'POST', data: body }),
      invalidatesTags: ['Activity', 'Company', 'Opportunity', 'Project'],
    }),
    uploadDocument: builder.mutation<ApiSuccessEnvelope<DocumentItem>, FormData>({
      query: (formData) => ({ url: '/documents', method: 'POST', data: formData }),
      invalidatesTags: ['Document', 'Company', 'Opportunity', 'Project', 'Activity'],
    }),
  }),
});

export const {
  useGetCompaniesQuery,
  useGetCompany360Query,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
  useArchiveCompanyMutation,
  useCreateActivityMutation,
  useUploadDocumentMutation,
} = companiesApi;
