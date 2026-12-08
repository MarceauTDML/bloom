import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Check,
  Filter,
  ListChecks,
  Repeat,
  TrendingUp,
} from 'lucide-react';
import { TopUtilityActions } from '@/components/layout/AppHeader';
import { useAuth } from '@/hooks/useAuth';
import { useGetDashboardSummaryQuery } from '@/store/api/dashboardApi';
import { OrderBookMonthItem, ProjectHealthItem } from '@/types/dashboard.types';
import { ROLE_LABELS } from '@/types/enums.types';
import { cn } from '@/utils/cn';
import { formatCurrencyHT } from '@/utils/currency.util';

const CHECKLIST_STORAGE_KEY = 'bloom_dashboard_checklist_v1';

interface ChecklistState {
  followUps: boolean;
  discovery: boolean;
  renewals: boolean;
}

function readChecklistState(): ChecklistState {
  try {
    const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return { followUps: true, discovery: true, renewals: true };
    const parsed = JSON.parse(raw) as Partial<ChecklistState>;
    return {
      followUps: parsed.followUps ?? true,
      discovery: parsed.discovery ?? true,
      renewals: parsed.renewals ?? true,
    };
  } catch {
    return { followUps: true, discovery: true, renewals: true };
  }
}

function OrderBookChart({
  months,
  capacityMaxKEur,
  alertText,
}: {
  months: OrderBookMonthItem[];
  capacityMaxKEur: number;
  alertText: string | null;
}) {
  const maxVal = Math.max(250, ...months.map((m) => m.totalKEur + 25));
  const yMax = Math.ceil(maxVal / 50) * 50;
  const ticks = [0, 50, 100, 150, 200, 250].filter((t) => t <= yMax);
  const chartHeight = 160;
  const capacityBottomPct = Math.min(100, (capacityMaxKEur / yMax) * 100);

  return (
    <div className="flex h-full flex-col justify-between rounded-[13px] border border-[#DFE6F0] bg-white p-5">
      <div>
        <h3 className="text-[14.5px] font-bold text-[#172641]">
          Carnet de commandes vs capacité
        </h3>
        <p className="mt-0.5 text-[12px] text-[#51617A]">
          CA HT sur 3 mois et seuil de capacité de production
        </p>

        {/* Légende */}
        <div className="mt-3 flex flex-wrap items-center gap-4 text-[11.5px] text-[#51617A]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#2854CF]" />
            CA signé &amp; TMA
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#9DBFFE]" />
            Devis pondérés
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#A12D42]" />
            Capacité max. : {capacityMaxKEur} k€
          </span>
        </div>

        {/* Graphique barres empilées */}
        <div className="mt-4">
          <p className="mb-1 text-[10.5px] font-medium text-[#64738B]">k€</p>
          <div className="flex items-end gap-3">
            {/* Axe Y */}
            <div
              className="flex w-7 shrink-0 flex-col justify-between text-right text-[10.5px] text-[#64738B]"
              style={{ height: `${chartHeight}px` }}
            >
              {[...ticks].reverse().map((tick) => (
                <span key={tick} className="leading-none">
                  {tick}
                </span>
              ))}
            </div>

            {/* Zone de barres */}
            <div className="relative flex-1" style={{ height: `${chartHeight}px` }}>
              {/* Lignes horizontales de grille */}
              {ticks.map((tick) => (
                <div
                  key={tick}
                  className="pointer-events-none absolute left-0 right-0 border-t border-[#EDF1F7]"
                  style={{ bottom: `${(tick / yMax) * 100}%` }}
                />
              ))}

              {/* Seuil capacité 200 k€ pointillé */}
              <div
                className="pointer-events-none absolute left-0 right-0 z-10 border-t border-dashed border-[#64738B]/70"
                style={{ bottom: `${capacityBottomPct}%` }}
              />

              {/* 3 colonnes empilées */}
              <div className="relative z-20 grid h-full grid-cols-3 items-end gap-6 px-4">
                {months.map((m) => {
                  const signedPct = Math.min(100, (m.signedAndTmaKEur / yMax) * 100);
                  const weightedPct = Math.min(
                    100 - signedPct,
                    (m.weightedQuotesKEur / yMax) * 100
                  );

                  return (
                    <div
                      key={m.label}
                      className="flex h-full flex-col items-center justify-end"
                    >
                      <span className="mb-1 text-[11.5px] font-bold text-[#172641]">
                        {m.totalKEur} k€
                      </span>
                      <div className="flex w-full max-w-[84px] flex-1 flex-col justify-end">
                        {m.weightedQuotesKEur > 0 && (
                          <div
                            className="flex w-full items-center justify-center rounded-t-[4px] bg-[#9DBFFE] text-[10.5px] font-semibold text-[#172641]"
                            style={{ height: `${Math.max(weightedPct, 6)}%` }}
                          >
                            {weightedPct >= 10 && `${m.weightedQuotesKEur} k€`}
                          </div>
                        )}
                        <div
                          className={cn(
                            'flex w-full items-center justify-center bg-[#2854CF] text-[11px] font-semibold text-white',
                            m.weightedQuotesKEur === 0 && 'rounded-t-[4px]'
                          )}
                          style={{ height: `${Math.max(signedPct, 8)}%` }}
                        >
                          {signedPct >= 14 && `${m.signedAndTmaKEur} k€`}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Étiquettes mois */}
          <div className="mt-2 flex gap-3">
            <div className="w-7 shrink-0" />
            <div className="grid flex-1 grid-cols-3 gap-6 px-4 text-center text-[11.5px] font-medium text-[#51617A]">
              {months.map((m) => (
                <span key={m.label}>{m.label}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Alerte dépassement seuil */}
      {alertText && (
        <div className="mt-4">
          <span className="inline-flex rounded-[6px] bg-[#FBEAF0] px-2.5 py-1 text-[11.5px] font-semibold text-[#A12D42]">
            {alertText}
          </span>
        </div>
      )}
    </div>
  );
}

function ActiveProjectsHealthChart({
  projects,
  alertText,
}: {
  projects: ProjectHealthItem[];
  alertText: string | null;
}) {
  const axisTicks = [0, 20, 40, 60, 80, 100];

  return (
    <div className="flex h-full flex-col justify-between rounded-[13px] border border-[#DFE6F0] bg-white p-5">
      <div>
        <h3 className="text-[14.5px] font-bold text-[#172641]">
          Santé des projets actifs
        </h3>
        <p className="mt-0.5 text-[12px] text-[#51617A]">
          Avancement réel et part du budget temps consommée
        </p>

        {/* Légende */}
        <div className="mt-3 flex flex-wrap items-center gap-4 text-[11.5px] text-[#51617A]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#2854CF]" />
            Avancement réel
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#00836D]" />
            Budget temps consommé
          </span>
        </div>

        {/* Barres horizontales */}
        {projects.length === 0 ? (
          <p className="py-12 text-center text-xs text-[#64738B]">
            Aucun projet actif en production.
          </p>
        ) : (
          <div className="mt-5">
            <div className="relative space-y-4">
              {/* Grille verticale discrète */}
              <div className="pointer-events-none absolute bottom-0 left-[138px] right-8 top-0 grid grid-cols-5">
                {[0, 1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="border-r border-[#EDF1F7] first:border-l"
                  />
                ))}
              </div>

              {projects.map((prj) => (
                <Link
                  key={prj.id}
                  to={`/delivery/projects/${prj.id}`}
                  className="group relative z-10 flex items-center gap-3 rounded-md transition hover:bg-[#F7F9FD]"
                >
                  <div className="w-[126px] shrink-0">
                    <p className="truncate text-[11.5px] font-bold text-[#172641] group-hover:text-[#254FBB]">
                      {prj.reference} · {prj.budgetKEur} k€
                    </p>
                    <p className="truncate text-[11px] text-[#64738B]">
                      {prj.companyName}
                    </p>
                  </div>

                  <div className="flex-1 space-y-1.5 pr-8">
                    {/* Avancement réel */}
                    <div className="flex items-center gap-2">
                      <div className="relative h-2.5 flex-1">
                        <div
                          className="h-full rounded-r-[3px] bg-[#2854CF] transition-all"
                          style={{ width: `${Math.min(100, prj.progressPct)}%` }}
                        />
                      </div>
                      <span className="w-8 shrink-0 text-[11px] font-bold text-[#172641]">
                        {prj.progressPct} %
                      </span>
                    </div>

                    {/* Budget temps consommé */}
                    <div className="flex items-center gap-2">
                      <div className="relative h-2.5 flex-1">
                        <div
                          className={cn(
                            'h-full rounded-r-[3px] transition-all',
                            prj.isMarginAlert ? 'bg-[#D97706]' : 'bg-[#00836D]'
                          )}
                          style={{ width: `${Math.min(100, prj.timeBudgetUsedPct)}%` }}
                        />
                      </div>
                      <span
                        className={cn(
                          'w-8 shrink-0 text-[11px] font-bold',
                          prj.isMarginAlert ? 'text-[#994D14]' : 'text-[#51617A]'
                        )}
                      >
                        {prj.timeBudgetUsedPct} %
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Axe X */}
            <div className="mt-3 flex items-center gap-3">
              <div className="w-[126px] shrink-0" />
              <div className="flex flex-1 justify-between pr-8 text-[10.5px] text-[#64738B]">
                {axisTicks.map((t) => (
                  <span key={t}>{t} %</span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bandeau alerte projet */}
      {alertText && (
        <div className="mt-4">
          <span className="inline-flex rounded-[6px] bg-[#FFF1DF] px-2.5 py-1 text-[11.5px] font-semibold text-[#994D14]">
            {alertText}
          </span>
        </div>
      )}
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const [scope, setScope] = useState<'global' | 'mine'>('global');
  const [checklist, setChecklist] = useState<ChecklistState>(readChecklistState);

  const { data, isLoading } = useGetDashboardSummaryQuery({ scope });
  const summary = data?.data;
  const widgets = summary?.overviewWidgets;

  const toggleCheck = (key: keyof ChecklistState) => {
    setChecklist((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const roleLabel = user ? ROLE_LABELS[user.role] : 'Direction';
  const activeChecklistCount = Object.values(checklist).filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* En-tête épuré façon Marie */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#254FBB]">
            PILOTAGE / {roleLabel.toUpperCase()}
          </p>
          <h1 className="mt-1 text-[26px] font-bold leading-tight tracking-tight text-[#172641]">
            Tableau de bord
          </h1>
          <p className="mt-1 text-[13px] text-[#51617A]">
            Vos indicateurs, vos actions du jour et vos points de vigilance.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {user?.role === 'SALES' && (
            <div
              data-tour="dashboard-actions"
              className="flex rounded-[9px] border border-[#DFE6F0] bg-white p-0.5"
            >
              <button
                type="button"
                onClick={() => setScope('global')}
                className={cn(
                  'rounded-[7px] px-3 py-1.5 text-xs font-semibold transition',
                  scope === 'global'
                    ? 'bg-[#EAF0FF] text-[#254FBB]'
                    : 'text-[#51617A] hover:text-[#172641]'
                )}
              >
                Équipe Bloom
              </button>
              <button
                type="button"
                onClick={() => setScope('mine')}
                className={cn(
                  'rounded-[7px] px-3 py-1.5 text-xs font-semibold transition',
                  scope === 'mine'
                    ? 'bg-[#EAF0FF] text-[#254FBB]'
                    : 'text-[#51617A] hover:text-[#172641]'
                )}
              >
                Mes KPIs
              </button>
            </div>
          )}

          <div className="hidden md:flex">
            <TopUtilityActions />
          </div>
        </div>
      </div>

      {/* 1. Indicateurs clés */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold text-[#172641]">Indicateurs clés</h2>
          <span className="text-[11.5px] font-medium text-[#64738B]">
            Données temps réel
          </span>
        </div>

        {isLoading || !summary || !widgets ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-[112px] animate-pulse rounded-[13px] border border-[#DFE6F0] bg-white"
              />
            ))}
          </div>
        ) : (
          <div
            data-tour="dashboard-kpis"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            {/* CA signé */}
            <div className="rounded-[13px] border border-[#DFE6F0] bg-white px-5 py-4">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-medium text-[#51617A]">CA signé</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#EAF0FF] text-[#254FBB]">
                  <TrendingUp className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2.5 text-[22px] font-bold tracking-tight text-[#172641]">
                {formatCurrencyHT(widgets.caSigneMoisHT)}
              </p>
              <p className="mt-1.5 text-[11.5px] text-[#64738B]">Ce mois-ci</p>
            </div>

            {/* Pipeline actif */}
            <div className="rounded-[13px] border border-[#DFE6F0] bg-white px-5 py-4">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-medium text-[#51617A]">
                  Pipeline actif
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#EAF0FF] text-[#254FBB]">
                  <Filter className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2.5 text-[22px] font-bold tracking-tight text-[#172641]">
                {formatCurrencyHT(widgets.pipelineActifHT)}
              </p>
              <p className="mt-1.5 text-[11.5px] text-[#64738B]">À 30 jours</p>
            </div>

            {/* Taux de charge équipe */}
            <div className="rounded-[13px] border border-[#DFE6F0] bg-white px-5 py-4">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-medium text-[#51617A]">
                  Taux de charge équipe
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#E8F7F0] text-[#117158]">
                  <BarChart3 className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2.5 text-[22px] font-bold tracking-tight text-[#172641]">
                {widgets.teamLoadPct} %
              </p>
              <p className="mt-1.5 text-[11.5px] text-[#64738B]">
                Capacité de production
              </p>
            </div>

            {/* MRR */}
            <div className="rounded-[13px] border border-[#DFE6F0] bg-white px-5 py-4">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-medium text-[#51617A]">MRR</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#EAF0FF] text-[#254FBB]">
                  <Repeat className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2.5 text-[22px] font-bold tracking-tight text-[#172641]">
                {formatCurrencyHT(widgets.mrrHT)}
              </p>
              <p className="mt-1.5 text-[11.5px] text-[#64738B]">
                Revenu mensuel récurrent
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 2. Priorités du jour */}
      {summary && widgets && (
        <section data-tour="dashboard-priorities" className="space-y-3">
          <h2 className="text-[15px] font-bold text-[#172641]">Priorités du jour</h2>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Alertes & blocages */}
            <div className="flex flex-col justify-between rounded-[13px] border border-[#DFE6F0] bg-white p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#FBEAF0] text-[#A12D42]">
                      <AlertTriangle className="h-4 w-4" />
                    </span>
                    <h3 className="text-[14.5px] font-bold text-[#172641]">
                      Alertes &amp; blocages
                    </h3>
                  </div>
                  <span className="rounded-[6px] bg-[#FBEAF0] px-2.5 py-1 text-[11px] font-semibold text-[#A12D42]">
                    Priorité absolue
                  </span>
                </div>

                <div className="mt-4 divide-y divide-[#EDF1F7]">
                  <Link
                    to="/sales/pipeline"
                    className="flex items-start justify-between gap-3 py-3 first:pt-1 hover:opacity-85"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-bold text-[#172641]">
                          Devis en retard
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wide text-[#A12D42]">
                          VENTE
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#51617A]">
                        Sans réponse depuis plus de 7 jours ou échus (montant en € HT).
                      </p>
                    </div>
                    <span className="shrink-0 rounded-[6px] bg-[#FBEAF0] px-2 py-0.5 text-[11px] font-bold text-[#A12D42]">
                      {widgets.overdueQuotesCount}
                    </span>
                  </Link>

                  <Link
                    to="/delivery/projects"
                    className="flex items-start justify-between gap-3 py-3 hover:opacity-85"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-bold text-[#172641]">
                          Projets à lancer
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wide text-[#994D14]">
                          HANDOVER
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#51617A]">
                        Affaires gagnées dont le kick-off ou la fiche projet reste à valider par un CP.
                      </p>
                    </div>
                    <span className="shrink-0 rounded-[6px] bg-[#FFF1DF] px-2 py-0.5 text-[11px] font-bold text-[#994D14]">
                      {widgets.handoverPendingCount}
                    </span>
                  </Link>

                  <Link
                    to="/delivery/projects"
                    className="flex items-start justify-between gap-3 py-3 hover:opacity-85"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-bold text-[#172641]">
                          Alerte marge
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wide text-[#A12D42]">
                          PROD
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#51617A]">
                        Projets actifs à plus de 80 % du budget temps vendu, hors recette.
                      </p>
                    </div>
                    <span className="shrink-0 rounded-[6px] bg-[#FBEAF0] px-2 py-0.5 text-[11px] font-bold text-[#A12D42]">
                      {widgets.marginAlertsCount}
                    </span>
                  </Link>
                </div>
              </div>

              <div className="mt-3 pt-1">
                <Link
                  to="/sales/pipeline"
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#254FBB] hover:underline"
                >
                  Voir plus
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Checklist du jour */}
            <div className="flex flex-col justify-between rounded-[13px] border border-[#DFE6F0] bg-white p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#EAF0FF] text-[#254FBB]">
                      <ListChecks className="h-4 w-4" />
                    </span>
                    <h3 className="text-[14.5px] font-bold text-[#172641]">
                      Checklist du jour
                    </h3>
                  </div>
                  <span className="rounded-[6px] bg-[#EAF0FF] px-2.5 py-1 text-[11px] font-semibold text-[#254FBB]">
                    {activeChecklistCount} élément{activeChecklistCount > 1 ? 's' : ''}
                  </span>
                </div>

                <div className="mt-4 divide-y divide-[#EDF1F7]">
                  <div className="flex items-start justify-between gap-3 py-3 first:pt-1">
                    <button
                      type="button"
                      onClick={() => toggleCheck('followUps')}
                      className="flex flex-1 items-start gap-3 text-left"
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition',
                          checklist.followUps
                            ? 'border-[#254FBB] bg-[#254FBB] text-white'
                            : 'border-[#CFDAEE] bg-white'
                        )}
                      >
                        {checklist.followUps && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-bold text-[#172641]">
                            Relances du jour
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-wide text-[#254FBB]">
                            VENTE
                          </span>
                        </div>
                        <p className="mt-0.5 text-[12px] text-[#51617A]">
                          Appels ou e-mails de suivi planifiés aujourd&apos;hui.
                        </p>
                      </div>
                    </button>
                    <span className="shrink-0 rounded-[6px] bg-[#F3F6FB] px-2 py-0.5 text-[11px] font-semibold text-[#51617A]">
                      {widgets.followUpsTodayCount}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-3 py-3">
                    <button
                      type="button"
                      onClick={() => toggleCheck('discovery')}
                      className="flex flex-1 items-start gap-3 text-left"
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition',
                          checklist.discovery
                            ? 'border-[#254FBB] bg-[#254FBB] text-white'
                            : 'border-[#CFDAEE] bg-white'
                        )}
                      >
                        {checklist.discovery && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-bold text-[#172641]">
                            RDV découverte
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-wide text-[#254FBB]">
                            VENTE
                          </span>
                        </div>
                        <p className="mt-0.5 text-[12px] text-[#51617A]">
                          Nouveaux prospects à qualifier aujourd&apos;hui.
                        </p>
                      </div>
                    </button>
                    <span className="shrink-0 rounded-[6px] bg-[#F3F6FB] px-2 py-0.5 text-[11px] font-semibold text-[#51617A]">
                      {widgets.leadsToQualifyCount}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-3 py-3">
                    <button
                      type="button"
                      onClick={() => toggleCheck('renewals')}
                      className="flex flex-1 items-start gap-3 text-left"
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition',
                          checklist.renewals
                            ? 'border-[#254FBB] bg-[#254FBB] text-white'
                            : 'border-[#CFDAEE] bg-white'
                        )}
                      >
                        {checklist.renewals && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-bold text-[#172641]">
                            Renouvellements J-60
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-wide text-[#254FBB]">
                            CP / UPSELL
                          </span>
                        </div>
                        <p className="mt-0.5 text-[12px] text-[#51617A]">
                          Contrats TMA ou hébergement à échéance sous 60 jours : anticiper le renouvellement ou une vente additionnelle.
                        </p>
                      </div>
                    </button>
                    <span className="shrink-0 rounded-[6px] bg-[#F3F6FB] px-2 py-0.5 text-[11px] font-semibold text-[#51617A]">
                      {widgets.renewalsJ60Count}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-1">
                <Link
                  to="/acquisition/leads"
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#254FBB] hover:underline"
                >
                  Voir plus
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. Suivi de l'activité */}
      {summary && widgets && (
        <section data-tour="dashboard-charts" className="space-y-3">
          <h2 className="text-[15px] font-bold text-[#172641]">
            Suivi de l&apos;activité
          </h2>

          <div className="grid gap-5 lg:grid-cols-2">
            <OrderBookChart
              months={widgets.orderBookMonths}
              capacityMaxKEur={widgets.capacityMaxKEur}
              alertText={widgets.orderBookAlert}
            />
            <ActiveProjectsHealthChart
              projects={widgets.projectsHealth}
              alertText={widgets.projectsHealthAlert}
            />
          </div>
        </section>
      )}
    </div>
  );
}
