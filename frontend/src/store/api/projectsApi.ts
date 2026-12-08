import { ApiSuccessEnvelope, PaginationMeta, ProjectItem } from '@/types/crm.types';
import { ProjectStatus, ServicePole } from '@/types/enums.types';
import { baseApi } from './baseApi';

export interface ProjectsListEnvelope {
  success: true;
  data: ProjectItem[];
  statusCounts: Record<ProjectStatus, number>;
  meta: PaginationMeta;
}

export const projectsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getProjects: builder.query<
      ProjectsListEnvelope,
      {
        page?: number;
        limit?: number;
        search?: string;
        status?: ProjectStatus;
        pole?: ServicePole;
      }
    >({
      query: (params) => ({ url: '/projects', params }),
      providesTags: ['Project'],
    }),
    getProjectById: builder.query<ApiSuccessEnvelope<ProjectItem>, string>({
      query: (id) => ({ url: `/projects/${id}` }),
      providesTags: (_res, _err, id) => [{ type: 'Project', id }, 'Ticket', 'Activity', 'Document'],
    }),
    validateHandover: builder.mutation<
      ApiSuccessEnvelope<ProjectItem>,
      { id: string; projectManagerId?: string; comment?: string; deadline?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/projects/${id}/validate-handover`,
        method: 'POST',
        data: body,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        'Project',
        { type: 'Project', id },
        'Opportunity',
        'Notification',
        'Dashboard',
        'Activity',
      ],
    }),
    updateProjectMetrics: builder.mutation<
      ApiSuccessEnvelope<ProjectItem>,
      {
        id: string;
        performanceMetrics: Record<string, string | number | boolean | null>;
        performanceSummary?: string;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/projects/${id}/metrics`,
        method: 'PATCH',
        data: body,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        'Project',
        { type: 'Project', id },
        'Contract',
        'Activity',
      ],
    }),
    updateProjectStatus: builder.mutation<
      ApiSuccessEnvelope<ProjectItem>,
      { id: string; status: ProjectStatus }
    >({
      query: ({ id, status }) => ({ url: `/projects/${id}`, method: 'PATCH', data: { status } }),
      invalidatesTags: (_res, _err, { id }) => ['Project', { type: 'Project', id }, 'Dashboard'],
    }),
  }),
});

export const {
  useGetProjectsQuery,
  useGetProjectByIdQuery,
  useValidateHandoverMutation,
  useUpdateProjectMetricsMutation,
  useUpdateProjectStatusMutation,
} = projectsApi;
