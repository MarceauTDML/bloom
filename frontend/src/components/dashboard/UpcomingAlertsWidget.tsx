import { Link } from 'react-router-dom';
import { AlertTriangle, Clock, FileCheck2, Inbox } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DashboardSummary } from '@/types/dashboard.types';
import { formatCurrencyHT } from '@/utils/currency.util';
import { formatDateFr } from '@/utils/date.util';

interface UpcomingAlertsWidgetProps {
  urgentActions: DashboardSummary['urgentActions'];
}

export function UpcomingAlertsWidget({ urgentActions }: UpcomingAlertsWidgetProps) {
  const hasAny =
    urgentActions.overdueOpportunities.length > 0 ||
    urgentActions.pendingHandoverProjects.length > 0 ||
    urgentActions.renewalAlertContracts.length > 0 ||
    urgentActions.newLeadsToQualify.length > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          Actions urgentes
        </CardTitle>
        <CardDescription>Relances devis, handovers à valider, contrats J-60 et leads entrants</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!hasAny && (
          <p className="py-6 text-center text-sm text-[#5C5C5C]">
            Aucune alerte urgente en attente pour votre profil.
          </p>
        )}

        {urgentActions.overdueOpportunities.length > 0 && (
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#BA0517]">
              <Clock className="h-3.5 w-3.5" />
              Relances devis en retard ({urgentActions.overdueOpportunities.length})
            </p>
            <div className="divide-y divide-[#EFEFEF] rounded-lg border border-[#F7C4C6] bg-[#FFFBFB]">
              {urgentActions.overdueOpportunities.slice(0, 4).map((opp) => (
                <Link
                  key={opp.id}
                  to={`/sales/opportunities/${opp.id}`}
                  className="flex items-center justify-between gap-3 px-3 py-2 text-xs hover:bg-[#FDECEC]/40"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#181818]">
                      {opp.reference} — {opp.company.name}
                    </p>
                    <p className="truncate text-[#5C5C5C]">{opp.title}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <Badge variant="destructive">Échéance {formatDateFr(opp.nextFollowUpAt)}</Badge>
                    <p className="mt-1 font-medium text-[#181818]">{formatCurrencyHT(opp.amountHT)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {urgentActions.pendingHandoverProjects.length > 0 && (
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-700">
              <FileCheck2 className="h-3.5 w-3.5" />
              Briefs Delivery à valider ({urgentActions.pendingHandoverProjects.length})
            </p>
            <div className="divide-y rounded-lg border border-amber-200 bg-amber-50/40">
              {urgentActions.pendingHandoverProjects.slice(0, 4).map((prj) => (
                <Link
                  key={prj.id}
                  to={`/delivery/projects/${prj.id}`}
                  className="flex items-center justify-between gap-3 px-3 py-2 text-xs hover:bg-amber-50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {prj.reference} — {prj.company.name}
                    </p>
                    <p className="truncate text-muted-foreground">{prj.name}</p>
                  </div>
                  <Badge variant="warning">Valider</Badge>
                </Link>
              ))}
            </div>
          </div>
        )}

        {urgentActions.renewalAlertContracts.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-red-700">
              Contrats à renouveler J-60 ({urgentActions.renewalAlertContracts.length})
            </p>
            <div className="divide-y rounded-lg border border-red-200 bg-white">
              {urgentActions.renewalAlertContracts.slice(0, 4).map((ctr) => (
                <Link
                  key={ctr.id}
                  to="/retention/contracts"
                  className="flex items-center justify-between gap-3 px-3 py-2 text-xs hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {ctr.reference} — {ctr.company.name}
                    </p>
                    <p className="text-muted-foreground">Fin le {formatDateFr(ctr.endDate)}</p>
                  </div>
                  <span className="font-semibold text-slate-900">
                    {formatCurrencyHT(ctr.annualValueHT)}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {urgentActions.newLeadsToQualify.length > 0 && (
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-sky-700">
              <Inbox className="h-3.5 w-3.5" />
              Leads entrants à qualifier ({urgentActions.newLeadsToQualify.length})
            </p>
            <div className="divide-y rounded-lg border bg-white">
              {urgentActions.newLeadsToQualify.slice(0, 4).map((lead) => (
                <Link
                  key={lead.id}
                  to="/acquisition/leads"
                  className="flex items-center justify-between gap-3 px-3 py-2 text-xs hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {lead.firstName} {lead.lastName}
                    </p>
                    <p className="truncate text-muted-foreground">
                      {lead.company?.name ?? lead.email}
                    </p>
                  </div>
                  <Badge variant="info">Score {lead.leadScore}/100</Badge>
                </Link>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
