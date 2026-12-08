import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FileSignature, FileText, RefreshCw } from 'lucide-react';
import { RenewalAlertBanner } from '@/components/contracts/RenewalAlertBanner';
import { RenewalProposalModal } from '@/components/contracts/RenewalProposalModal';
import { PageHeader } from '@/components/layout/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAuth } from '@/hooks/useAuth';
import { usePermissions } from '@/hooks/usePermissions';
import { downloadAuthenticatedBlob } from '@/services/api.client';
import { useGetContractsQuery } from '@/store/api/contractsApi';
import { ContractItem } from '@/types/crm.types';
import { POLE_LABELS, RENEWAL_STATUS_LABELS, RenewalStatus } from '@/types/enums.types';
import { formatCurrencyHT } from '@/utils/currency.util';
import { formatDateFr } from '@/utils/date.util';

const STATUSES: readonly (RenewalStatus | 'ALL')[] = [
  'ALL',
  'ALERT_TRIGGERED',
  'PROPOSAL_SENT',
  'ACTIVE',
  'RENEWED',
];

export function ContractsRenewalPage() {
  const { user } = useAuth();
  const { canManageContracts } = usePermissions();
  const [statusFilter, setStatusFilter] = useState<RenewalStatus | 'ALL'>('ALL');
  const [selectedContract, setSelectedContract] = useState<ContractItem | null>(null);

  const { data, isLoading } = useGetContractsQuery({
    page: 1,
    limit: 50,
    renewalStatus: statusFilter === 'ALL' ? undefined : statusFilter,
  });

  const contracts = data?.data ?? [];
  const alertCount = contracts.filter((c) => c.renewalStatus === 'ALERT_TRIGGERED').length;
  const totalArr = contracts.reduce((sum, c) => sum + Number(c.annualValueHT), 0);

  return (
    <div className="space-y-5">
      <PageHeader
        objectLabel="Fidélisation & Renouvellements"
        title="Contrats & Alertes J-60"
        description="Tri automatique par urgence d'échéance, bilan NPS/KPIs projets et proposition en 1 clic."
        icon={FileSignature}
        iconBg="bg-[#FE9339]"
        metrics={[
          { label: 'Alertes J-60', value: alertCount, tone: alertCount > 0 ? 'danger' : 'default' },
          { label: 'Contrats suivis', value: contracts.length, tone: 'info' },
          { label: 'ARR Cumulé HT', value: formatCurrencyHT(totalArr), tone: 'success' },
        ]}
      />

      <RenewalAlertBanner alertCount={alertCount} isAdmin={user?.role === 'ADMIN'} />

      <Card className="overflow-hidden">
        <div className="border-b border-[#EDF1F7] px-5 py-4">
          <div className="inline-flex flex-wrap gap-1 rounded-[9px] bg-[#F3F6FB] p-1">
            {STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={
                  statusFilter === st
                    ? 'rounded-[7px] bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-[#254FBB] shadow-xs transition'
                    : 'rounded-[7px] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#51617A] transition hover:text-[#172641]'
                }
              >
                {st === 'ALL' ? 'Tous les contrats' : RENEWAL_STATUS_LABELS[st]}
              </button>
            ))}
          </div>
        </div>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Contrat & Client</TableHead>
                <TableHead>Valeur annuelle</TableHead>
                <TableHead>Échéance</TableHead>
                <TableHead>Satisfaction</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    Chargement des contrats...
                  </TableCell>
                </TableRow>
              ) : (
                contracts.map((ctr) => (
                  <TableRow key={ctr.id}>
                    <TableCell>
                      <p className="font-bold text-[#172641]">
                        {ctr.reference} — {ctr.title}
                      </p>
                      <p className="text-xs text-[#64738B]">
                        <Link
                          to={`/crm/companies/${ctr.company.id}`}
                          className="font-medium text-[#254FBB] hover:underline"
                        >
                          {ctr.company.name}
                        </Link>{' '}
                        • {POLE_LABELS[ctr.pole]} • {ctr.owner.firstName} {ctr.owner.lastName}
                      </p>
                    </TableCell>
                    <TableCell className="font-bold text-[#172641]">
                      {formatCurrencyHT(ctr.annualValueHT)}
                    </TableCell>
                    <TableCell className="text-xs">
                      <p className="font-semibold text-[#172641]">{formatDateFr(ctr.endDate)}</p>
                      <p
                        className={
                          ctr.daysUntilExpiration <= 60
                            ? 'font-bold text-[#A12D42]'
                            : 'text-[#64738B]'
                        }
                      >
                        J-{Math.max(0, ctr.daysUntilExpiration)}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs">
                      NPS {ctr.npsScore ?? '—'}/10 • CSAT {ctr.csatScore ?? '—'}/5
                    </TableCell>
                    <TableCell>
                      <StatusBadge kind="renewal" value={ctr.renewalStatus} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            downloadAuthenticatedBlob(
                              `/contracts/${ctr.id}/recap-pdf`,
                              `${ctr.reference}-bilan.pdf`
                            )
                          }
                        >
                          <FileText className="h-4 w-4" />
                          PDF
                        </Button>
                        {canManageContracts &&
                          ctr.renewalStatus !== 'RENEWED' &&
                          ctr.renewalStatus !== 'CHURNED' && (
                            <Button size="sm" onClick={() => setSelectedContract(ctr)}>
                              <RefreshCw className="h-3.5 w-3.5" />
                              Renouveler
                            </Button>
                          )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <RenewalProposalModal
        contract={selectedContract}
        onClose={() => setSelectedContract(null)}
      />
    </div>
  );
}
