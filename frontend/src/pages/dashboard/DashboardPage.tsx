import { useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  Activity,
  Award,
  Clock,
  Euro,
  FolderCheck,
  LayoutDashboard,
  Play,
  TrendingUp,
} from 'lucide-react';
import { ConversionFunnelChart } from '@/components/dashboard/ConversionFunnelChart';
import { RevenueByPoleChart } from '@/components/dashboard/RevenueByPoleChart';
import { UpcomingAlertsWidget } from '@/components/dashboard/UpcomingAlertsWidget';
import { PageHeader } from '@/components/layout/PageHeader';
import { KpiCard } from '@/components/shared/KpiCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/hooks/useAuth';
import { AppDispatch } from '@/store';
import {
  useRunContractAlertsJobMutation,
  useRunRemindersJobMutation,
} from '@/store/api/authApi';
import { useGetDashboardSummaryQuery } from '@/store/api/dashboardApi';
import { addToast } from '@/store/slices/uiSlice';
import { ROLE_LABELS } from '@/types/enums.types';
import { formatCompactEur, formatCurrencyHT } from '@/utils/currency.util';

export function DashboardPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { user } = useAuth();
  const [scope, setScope] = useState<'global' | 'mine'>('global');
  const [kpiTab, setKpiTab] = useState<
    'DIRECTION_COMMERCIAL' | 'MARKETING' | 'PROJETS_SUPPORT' | 'ADOPTION'
  >('DIRECTION_COMMERCIAL');

  const { data, isLoading } = useGetDashboardSummaryQuery({ scope });
  const [runReminders, { isLoading: isRunningReminders }] = useRunRemindersJobMutation();
  const [runContracts, { isLoading: isRunningContracts }] = useRunContractAlertsJobMutation();

  const summary = data?.data;

  const handleRunReminders = async () => {
    try {
      const res = await runReminders().unwrap();
      dispatch(
        addToast({
          title: 'Relances devis vérifiées',
          description: `${res.data.scannedOverdueCount} opportunité(s) en retard, ${res.data.notificationsCreated} notification(s) générée(s).`,
          variant: 'success',
        })
      );
    } catch {
      dispatch(addToast({ title: 'Erreur exécution job', variant: 'destructive' }));
    }
  };

  const handleRunContracts = async () => {
    try {
      const res = await runContracts().unwrap();
      dispatch(
        addToast({
          title: 'Alertes contrats J-60 exécutées',
          description: `${res.data.contractsTriggered} contrat(s) basculé(s) en ALERT_TRIGGERED.`,
          variant: 'success',
        })
      );
    } catch {
      dispatch(addToast({ title: 'Erreur exécution job', variant: 'destructive' }));
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        objectLabel="Tableau de bord exécutif"
        title={`Pilotage — ${user ? ROLE_LABELS[user.role] : 'Bloom'}`}
        description="Vue analytique temps réel de l'acquisition, du pipeline commercial, du delivery et des renouvellements."
        icon={LayoutDashboard}
        iconBg="bg-[#0176D3]"
        metrics={
          summary
            ? [
                {
                  label: 'CA Réalisé (WON)',
                  value: formatCurrencyHT(summary.financials.wonRevenueHT),
                  tone: 'success',
                },
                {
                  label: 'Pipeline Ouvert',
                  value: formatCompactEur(summary.pipelineSummary.grossAmountHT),
                  tone: 'info',
                },
                {
                  label: 'Relances en retard',
                  value: summary.pipelineSummary.overdueFollowUpsCount,
                  tone: summary.pipelineSummary.overdueFollowUpsCount > 0 ? 'danger' : 'default',
                },
                {
                  label: 'Handovers à valider',
                  value: summary.deliverySummary.handoverPendingCount,
                  tone: summary.deliverySummary.handoverPendingCount > 0 ? 'warning' : 'default',
                },
                {
                  label: 'Contrats J-60',
                  value: summary.retentionSummary.alertTriggeredCount,
                  tone: summary.retentionSummary.alertTriggeredCount > 0 ? 'danger' : 'default',
                },
              ]
            : undefined
        }
        actions={
          <div data-tour="dashboard-actions" className="flex flex-wrap items-center gap-2">
            {user?.role === 'SALES' && (
              <div className="flex rounded-md border border-[#E5E5E5] bg-[#F3F3F3] p-0.5">
                <Button
                  size="sm"
                  variant={scope === 'global' ? 'default' : 'ghost'}
                  onClick={() => setScope('global')}
                >
                  Équipe Bloom
                </Button>
                <Button
                  size="sm"
                  variant={scope === 'mine' ? 'default' : 'ghost'}
                  onClick={() => setScope('mine')}
                >
                  Mes KPIs
                </Button>
              </div>
            )}

            {user?.role === 'ADMIN' && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleRunReminders}
                  disabled={isRunningReminders}
                >
                  <Play className="h-3.5 w-3.5" />
                  Scanner relances devis
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleRunContracts}
                  disabled={isRunningContracts}
                >
                  <Play className="h-3.5 w-3.5" />
                  Scanner contrats J-60
                </Button>
              </>
            )}
          </div>
        }
      />

      {isLoading || !summary ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((idx) => (
            <Card key={idx}>
              <CardContent className="h-24 animate-pulse bg-[#FAFAFB]" />
            </Card>
          ))}
        </div>
      ) : (
        <>
          <div data-tour="dashboard-kpis" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              title="CA Réalisé (WON)"
              value={formatCurrencyHT(summary.financials.wonRevenueHT)}
              subtitle={`${summary.financials.wonMissionsCount} missions • Objectif ${summary.financials.targetCompletionPct}%`}
              icon={Euro}
              tone="emerald"
            />
            <KpiCard
              title="Pipeline Pondéré"
              value={formatCurrencyHT(summary.pipelineSummary.weightedAmountHT)}
              subtitle={`${summary.pipelineSummary.openOpportunitiesCount} deals ouverts (${summary.pipelineSummary.overdueFollowUpsCount} en retard)`}
              icon={TrendingUp}
              tone="sky"
            />
            <KpiCard
              title="Conversion Leads → Deals"
              value={`${summary.acquisitionFunnel.leadToDealRatePct}%`}
              subtitle={`Cycle moyen : ${summary.financials.averageSalesCycleDays} jours`}
              icon={Activity}
              tone="amber"
            />
            <KpiCard
              title="Delivery & Contrats"
              value={`${summary.deliverySummary.handoverPendingCount} à valider`}
              subtitle={`${summary.retentionSummary.alertTriggeredCount} contrats J-60 • NPS ${summary.retentionSummary.averageNps ?? '—'}`}
              icon={FolderCheck}
              tone={summary.deliverySummary.handoverPendingCount > 0 ? 'red' : 'emerald'}
            />
          </div>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Award className="h-4 w-4 text-[#0176D3]" />
                  Atteinte objectif annuel Bloom (3 600 000 € HT)
                </CardTitle>
                <span className="text-xs font-semibold text-[#014486]">
                  {summary.financials.targetCompletionPct}% • International :{' '}
                  {summary.financials.internationalRevenuePct}% (
                  {formatCurrencyHT(summary.financials.internationalRevenueHT)})
                </span>
              </div>
            </CardHeader>
            <CardContent>
              <Progress value={summary.financials.targetCompletionPct} />
              <div className="mt-3 flex flex-wrap gap-5 text-xs text-[#5C5C5C]">
                <span>
                  Portefeuille :{' '}
                  <strong className="text-[#181818]">
                    {summary.portfolioSummary.activeClientsCount}
                  </strong>{' '}
                  clients actifs /{' '}
                  <strong className="text-[#181818]">
                    {summary.portfolioSummary.prospectsCount}
                  </strong>{' '}
                  prospects
                </span>
                <span>
                  ARR Contrats :{' '}
                  <strong className="text-[#181818]">
                    {formatCurrencyHT(summary.retentionSummary.annualRecurringRevenueHT)}
                  </strong>
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  Tickets ouverts :{' '}
                  <strong className="text-[#181818]">
                    {summary.deliverySummary.openTicketsCount}
                  </strong>{' '}
                  (dont {summary.deliverySummary.urgentTicketsCount} urgents/hauts)
                </span>
              </div>
            </CardContent>
          </Card>

          {summary.kpiControl && (
            <Card data-tour="dashboard-kpi-control">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-sm font-semibold text-[#181818]">
                      Référentiel des 23 KPIs Bloom (Novembre 2026 — Stock au 07/12 à 09:00)
                    </CardTitle>
                    <p className="mt-0.5 text-xs text-[#5C5C5C]">
                      Calculs de contrôle en temps réel sur les données importées
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1 rounded-md border border-[#E5E5E5] bg-[#F3F3F3] p-0.5">
                    {(
                      [
                        { key: 'DIRECTION_COMMERCIAL', label: 'Direction & Commercial' },
                        { key: 'MARKETING', label: 'Marketing' },
                        { key: 'PROJETS_SUPPORT', label: 'Projets & Support' },
                        { key: 'ADOPTION', label: 'Adoption' },
                      ] as const
                    ).map((tab) => (
                      <Button
                        key={tab.key}
                        size="sm"
                        variant={kpiTab === tab.key ? 'default' : 'ghost'}
                        className="h-7 px-2.5 text-xs"
                        onClick={() => setKpiTab(tab.key)}
                      >
                        {tab.label}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {summary.kpiControl.items
                    .filter((item) => item.category === kpiTab)
                    .map((item) => {
                      const formattedValue =
                        item.value === null
                          ? 'N.C.'
                          : item.unit === 'EUR HT'
                            ? `${item.value.toLocaleString('fr-FR')} € HT`
                            : item.unit === 'EUR'
                              ? `${item.value.toLocaleString('fr-FR')} €`
                              : item.unit === 'EUR/prospect' || item.unit === 'EUR/client'
                                ? `${item.value.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`
                                : item.unit === '%'
                                  ? `${item.value.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} %`
                                  : item.unit === 'j' || item.unit === 'jours'
                                    ? `${item.value.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} j`
                                    : item.unit === 'h' || item.unit === 'heures'
                                      ? `${item.value.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} h`
                                    : item.id === 'A01' && item.denominator !== null
                                      ? `${item.value} / ${item.denominator}`
                                      : `${item.value}`;

                      return (
                        <div
                          key={item.id}
                          className="rounded-md border border-[#E5E5E5] bg-[#FAFAFB] p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-semibold text-[#0176D3]">
                              {item.id}
                            </span>
                            <Badge variant={item.priority === 'P0' ? 'default' : 'outline'}>
                              {item.priority}
                            </Badge>
                          </div>
                          <p className="mt-1.5 text-lg font-bold text-[#181818]">
                            {formattedValue}
                          </p>
                          <p className="mt-0.5 text-xs font-medium text-[#3E3E3C]">
                            {item.label}
                          </p>
                          {item.numerator !== null && item.denominator !== null && (
                            <p className="mt-1 text-[11px] text-[#706E6B]">
                              Ratio : {item.numerator} / {item.denominator}
                            </p>
                          )}
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>
          )}

          <RevenueByPoleChart
            byPole={summary.financials.revenueByPole}
            bySector={summary.financials.revenueBySector}
          />

          <div className="grid gap-5 lg:grid-cols-2">
            <ConversionFunnelChart funnel={summary.acquisitionFunnel} />
            <UpcomingAlertsWidget urgentActions={summary.urgentActions} />
          </div>
        </>
      )}
    </div>
  );
}
