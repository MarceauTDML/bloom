import { UserRole } from '@/types/enums.types';

export interface PermissionMatrix {
  canManageCampaigns: boolean;
  canQualifyLeads: boolean;
  canCreateCompany: boolean;
  canEditCompanyFull: boolean;
  canEditCompanyMarketing: boolean;
  canDeleteCompany: boolean;
  canManageOpportunities: boolean;
  canValidateHandover: boolean;
  canEditProjectMetrics: boolean;
  canCreateTicket: boolean;
  canResolveTicket: boolean;
  canManageContracts: boolean;
  canImportCsv: boolean;
  canManageUsersAndAudit: boolean;
}

export function getPermissionsForRole(role: UserRole | undefined): PermissionMatrix {
  const isAdmin = role === 'ADMIN';
  const isSales = role === 'SALES';
  const isMarketing = role === 'MARKETING';
  const isDelivery = role === 'DELIVERY';

  return {
    canManageCampaigns: isAdmin || isMarketing,
    canQualifyLeads: isAdmin || isMarketing || isSales,
    canCreateCompany: isAdmin || isSales,
    canEditCompanyFull: isAdmin || isSales,
    canEditCompanyMarketing: isAdmin || isSales || isMarketing,
    canDeleteCompany: isAdmin,
    canManageOpportunities: isAdmin || isSales,
    canValidateHandover: isAdmin || isDelivery,
    canEditProjectMetrics: isAdmin || isDelivery,
    canCreateTicket: isAdmin || isDelivery || isSales,
    canResolveTicket: isAdmin || isDelivery,
    canManageContracts: isAdmin || isSales,
    canImportCsv: isAdmin || isMarketing || isSales,
    canManageUsersAndAudit: isAdmin,
  };
}
