import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, LifeBuoy, Plus } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { HandoverValidationCard } from '@/components/projects/HandoverValidationCard';
import { ProjectMetricsForm } from '@/components/projects/ProjectMetricsForm';
import { TicketDrawer } from '@/components/projects/TicketDrawer';
import { ActivityTimeline } from '@/components/shared/ActivityTimeline';
import { DocumentList } from '@/components/shared/DocumentList';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePermissions } from '@/hooks/usePermissions';
import { useGetProjectByIdQuery } from '@/store/api/projectsApi';
import { POLE_LABELS } from '@/types/enums.types';
import { formatCurrencyHT } from '@/utils/currency.util';
import { formatDateFr } from '@/utils/date.util';

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { canValidateHandover, canEditProjectMetrics, canCreateTicket } = usePermissions();
  const { data, isLoading } = useGetProjectByIdQuery(id ?? '', { skip: !id });
  const [openTicketDrawer, setOpenTicketDrawer] = useState(false);

  const project = data?.data;

  if (isLoading) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Chargement...</p>;
  }
  if (!project) {
    return <p className="py-10 text-center text-sm text-red-600">Projet introuvable.</p>;
  }

  return (
    <div className="space-y-6">
      <Link to="/delivery/projects">
        <Button variant="ghost" size="sm">
          <ArrowLeft className="h-4 w-4" />
          Retour Projets
        </Button>
      </Link>

      <PageHeader
        objectLabel="DELIVERY & PRODUCTION"
        title={`${project.reference} — ${project.name}`}
        description={`${project.company.name} • ${POLE_LABELS[project.pole]} • Budget ${formatCurrencyHT(project.budgetHT)}`}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge kind="project" value={project.status} />
            {canCreateTicket && (
              <Button size="sm" variant="outline" onClick={() => setOpenTicketDrawer(true)}>
                <Plus className="h-4 w-4" />
                Ouvrir un ticket
              </Button>
            )}
          </div>
        }
      />

      {project.status === 'HANDOVER_PENDING' && (
        <HandoverValidationCard project={project} canValidate={canValidateHandover} />
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4 text-xs">
            <p className="font-semibold text-[#51617A]">Chef de projet</p>
            <p className="mt-1.5 text-[15px] font-bold text-[#172641]">
              {project.projectManager
                ? `${project.projectManager.firstName} ${project.projectManager.lastName}`
                : 'Non assigné'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-xs">
            <p className="font-semibold text-[#51617A]">Handover validé le</p>
            <p className="mt-1.5 text-[15px] font-bold text-[#172641]">
              {formatDateFr(project.handoverValidatedAt)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-xs">
            <p className="font-semibold text-[#51617A]">Échéance livraison</p>
            <p className="mt-1.5 text-[15px] font-bold text-[#172641]">
              {formatDateFr(project.deadline)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Dossier de transmission (Brief, KPIs cibles &amp; Livrables)</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3 text-sm">
          <div className="rounded-[10px] border border-[#DFE6F0] bg-[#F3F6FB] p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#51617A]">Brief client</p>
            <p className="mt-1.5 whitespace-pre-line text-[13px] text-[#172641]">{project.clientBrief}</p>
          </div>
          <div className="rounded-[10px] border border-[#DFE6F0] bg-[#F3F6FB] p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#51617A]">KPIs cibles</p>
            <p className="mt-1.5 whitespace-pre-line text-[13px] text-[#172641]">{project.targetKpis ?? '—'}</p>
          </div>
          <div className="rounded-[10px] border border-[#DFE6F0] bg-[#F3F6FB] p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#51617A]">Livrables</p>
            <p className="mt-1.5 whitespace-pre-line text-[13px] text-[#172641]">{project.deliverablesScope ?? '—'}</p>
          </div>
        </CardContent>
      </Card>

      <ProjectMetricsForm project={project} canEdit={canEditProjectMetrics} />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2.5 text-[14.5px]">
            <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#EAF0FF] text-[#254FBB]">
              <LifeBuoy className="h-4 w-4" />
            </span>
            Tickets Support ({(project.tickets ?? []).length})
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y">
          {(project.tickets ?? []).length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">Aucun ticket sur ce projet.</p>
          ) : (
            (project.tickets ?? []).map((tck) => (
              <div key={tck.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="text-sm font-semibold">
                    {tck.reference} — {tck.subject}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Assigné :{' '}
                    {tck.assignedTo
                      ? `${tck.assignedTo.firstName} ${tck.assignedTo.lastName}`
                      : 'Non assigné'}{' '}
                    • SLA : {formatDateFr(tck.slaDeadline)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge kind="ticketPriority" value={tck.priority} />
                  <StatusBadge kind="ticketStatus" value={tck.status} />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Timeline projet</CardTitle>
          </CardHeader>
          <CardContent>
            <ActivityTimeline
              activities={project.activities ?? []}
              companyId={project.companyId}
              projectId={project.id}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Documents & Livrables</CardTitle>
          </CardHeader>
          <CardContent>
            <DocumentList
              documents={project.documents ?? []}
              companyId={project.companyId}
              projectId={project.id}
            />
          </CardContent>
        </Card>
      </div>

      <TicketDrawer
        open={openTicketDrawer}
        onOpenChange={setOpenTicketDrawer}
        projectId={project.id}
      />
    </div>
  );
}
