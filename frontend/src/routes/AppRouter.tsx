import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ProtectedRoute } from '@/components/shared/ProtectedRoute';
import { CampaignsPage } from '@/pages/acquisition/CampaignsPage';
import { LeadCapturePublicPage } from '@/pages/acquisition/LeadCapturePublicPage';
import { LeadsInboxPage } from '@/pages/acquisition/LeadsInboxPage';
import { AuditLogsPage } from '@/pages/admin/AuditLogsPage';
import { ImportDataPage } from '@/pages/admin/ImportDataPage';
import { UsersRolesPage } from '@/pages/admin/UsersRolesPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { CompaniesListPage } from '@/pages/crm/CompaniesListPage';
import { CompanyDetailPage } from '@/pages/crm/CompanyDetailPage';
import { ContactsListPage } from '@/pages/crm/ContactsListPage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { ProjectDetailPage } from '@/pages/delivery/ProjectDetailPage';
import { ProjectsListPage } from '@/pages/delivery/ProjectsListPage';
import { TicketsBoardPage } from '@/pages/delivery/TicketsBoardPage';
import { ContractsRenewalPage } from '@/pages/retention/ContractsRenewalPage';
import { OpportunityDetailPage } from '@/pages/sales/OpportunityDetailPage';
import { PipelinePage } from '@/pages/sales/PipelinePage';
import { SocialCampaignsPage } from '@/pages/social/SocialCampaignsPage';
import { SocialClientDetailPage } from '@/pages/social/SocialClientDetailPage';
import { SocialOverviewPage } from '@/pages/social/SocialOverviewPage';
import { SocialPublicationsPage } from '@/pages/social/SocialPublicationsPage';
import { SocialStagingPage } from '@/pages/social/SocialStagingPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/capture-lead" element={<LeadCapturePublicPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<DashboardPage />} />

            <Route
              path="/acquisition/leads"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'MARKETING', 'SALES']}>
                  <LeadsInboxPage />
                </ProtectedRoute>
              }
            />
            <Route path="/acquisition/campaigns" element={<CampaignsPage />} />

            <Route path="/social/overview" element={<SocialOverviewPage />} />
            <Route path="/social/clients/:id" element={<SocialClientDetailPage />} />
            <Route path="/social/publications" element={<SocialPublicationsPage />} />
            <Route path="/social/campaigns" element={<SocialCampaignsPage />} />
            <Route path="/social/staging" element={<SocialStagingPage />} />

            <Route path="/crm/companies" element={<CompaniesListPage />} />
            <Route path="/crm/companies/:id" element={<CompanyDetailPage />} />
            <Route path="/crm/contacts" element={<ContactsListPage />} />

            <Route
              path="/sales/pipeline"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'SALES', 'DELIVERY']}>
                  <PipelinePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/sales/opportunities/:id"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'SALES', 'DELIVERY']}>
                  <OpportunityDetailPage />
                </ProtectedRoute>
              }
            />

            <Route path="/delivery/projects" element={<ProjectsListPage />} />
            <Route path="/delivery/projects/:id" element={<ProjectDetailPage />} />
            <Route
              path="/delivery/tickets"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'DELIVERY', 'SALES']}>
                  <TicketsBoardPage />
                </ProtectedRoute>
              }
            />

            <Route path="/retention/contracts" element={<ContractsRenewalPage />} />

            <Route
              path="/admin/import"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'MARKETING', 'SALES']}>
                  <ImportDataPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <UsersRolesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/audit-logs"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AuditLogsPage />
                </ProtectedRoute>
              }
            />
          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
