import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardList, ExternalLink, FolderKanban, Target } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermissions } from '@/hooks/usePermissions';
import { AppDispatch } from '@/store';
import { useGetProjectsQuery, useValidateHandoverMutation } from '@/store/api/projectsApi';
import { addToast } from '@/store/slices/uiSlice';
import { ProjectItem } from '@/types/crm.types';
import { POLE_LABELS, ProjectStatus } from '@/types/enums.types';
import { formatCurrencyHT } from '@/utils/currency.util';
import { formatDateFr } from '@/utils/date.util';

export function ProjectsListPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { canValidateHandover } = usePermissions();

  const [tab, setTab] = useState<'HANDOVER_PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'ALL'>(
    'HANDOVER_PENDING'
  );
  const [drawerProject, setDrawerProject] = useState<ProjectItem | null>(null);
  const [comment, setComment] = useState('');

  const statusParam: ProjectStatus | undefined = tab === 'ALL' ? undefined : tab;
  const { data, isLoading } = useGetProjectsQuery({
    page: 1,
    limit: 50,
    status: statusParam,
  });

  const [validateHandover, { isLoading: isValidating }] = useValidateHandoverMutation();

  const projects = data?.data ?? [];
  const counts = data?.statusCounts;
  const totalCount =
    (counts?.HANDOVER_PENDING ?? 0) +
    (counts?.IN_PROGRESS ?? 0) +
    (counts?.ON_HOLD ?? 0) +
    (counts?.COMPLETED ?? 0) +
    (counts?.CANCELED ?? 0);

  const handleValidate = async () => {
    if (!drawerProject) return;
    try {
      await validateHandover({
        id: drawerProject.id,
        comment: comment.trim() || undefined,
      }).unwrap();
      dispatch(
        addToast({
          title: `Projet ${drawerProject.reference} démarré`,
          description: 'Le brief commercial a été validé par Delivery.',
          variant: 'success',
        })
      );
      setComment('');
      setDrawerProject(null);
    } catch {
      dispatch(
        addToast({
          title: 'Erreur validation',
          description: 'Impossible de valider ce handover.',
          variant: 'destructive',
        })
      );
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        objectLabel="Production & Delivery"
        title="Projets & Transmissions (Handover)"
        description="Vue console dense des briefs commerciaux à valider, projets en production et prestations livrées."
        icon={FolderKanban}
        iconBg="bg-[#5867E8]"
        metrics={[
          {
            label: 'Handover à valider',
            value: counts?.HANDOVER_PENDING ?? 0,
            tone: (counts?.HANDOVER_PENDING ?? 0) > 0 ? 'warning' : 'default',
          },
          { label: 'En production', value: counts?.IN_PROGRESS ?? 0, tone: 'info' },
          { label: 'Livrés', value: counts?.COMPLETED ?? 0, tone: 'success' },
          { label: 'Total portefeuille', value: totalCount },
        ]}
      />

      <Card className="overflow-hidden">
        <div className="border-b border-[#EDF1F7] px-5 py-4">
          <Tabs
            value={tab}
            onValueChange={(val) =>
              setTab(val as 'HANDOVER_PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'ALL')
            }
          >
            <TabsList>
              <TabsTrigger value="HANDOVER_PENDING" className="gap-2">
                À valider (Handover)
                <Badge variant="warning">{counts?.HANDOVER_PENDING ?? 0}</Badge>
              </TabsTrigger>
              <TabsTrigger value="IN_PROGRESS" className="gap-2">
                En cours
                <Badge variant="info">{counts?.IN_PROGRESS ?? 0}</Badge>
              </TabsTrigger>
              <TabsTrigger value="COMPLETED" className="gap-2">
                Livrés
                <Badge variant="success">{counts?.COMPLETED ?? 0}</Badge>
              </TabsTrigger>
              <TabsTrigger value="ALL">Tous</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <CardContent className="p-0">
          {isLoading ? (
            <p className="py-10 text-center text-xs text-[#64738B]">Chargement des projets...</p>
          ) : projects.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={FolderKanban}
                title="Aucun projet dans cet onglet"
                description="Aucun projet ne correspond à ce statut actuellement."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Référence</TableHead>
                  <TableHead>Projet & Client</TableHead>
                  <TableHead>Pôle</TableHead>
                  <TableHead>Chef de Projet</TableHead>
                  <TableHead>Budget HT</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Action rapide</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((prj) => (
                  <TableRow
                    key={prj.id}
                    className="cursor-pointer"
                    onClick={() => setDrawerProject(prj)}
                  >
                    <TableCell className="font-mono text-xs font-bold text-[#254FBB]">
                      {prj.reference}
                    </TableCell>
                    <TableCell>
                      <p className="font-bold text-[#172641]">{prj.name}</p>
                      <p className="text-xs text-[#64738B]">
                        {prj.company.name} • Échéance {formatDateFr(prj.deadline)}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs text-[#51617A]">
                      {POLE_LABELS[prj.pole]}
                    </TableCell>
                    <TableCell className="text-xs text-[#51617A]">
                      {prj.projectManager
                        ? `${prj.projectManager.firstName} ${prj.projectManager.lastName}`
                        : 'Non assigné'}
                    </TableCell>
                    <TableCell className="font-bold text-[#172641]">
                      {formatCurrencyHT(prj.budgetHT)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge kind="project" value={prj.status} />
                    </TableCell>
                    <TableCell
                      className="text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex justify-end gap-1.5">
                        {prj.status === 'HANDOVER_PENDING' && canValidateHandover ? (
                          <Button
                            size="sm"
                            onClick={() => {
                              setComment('');
                              setDrawerProject(prj);
                            }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Valider le brief
                          </Button>
                        ) : (
                          <Link to={`/delivery/projects/${prj.id}`}>
                            <Button size="sm" variant="outline">
                              Ouvrir
                            </Button>
                          </Link>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Drawer latéral de prévisualisation & validation rapide du brief */}
      <Sheet open={Boolean(drawerProject)} onOpenChange={(o) => !o && setDrawerProject(null)}>
        <SheetContent className="max-w-lg">
          {drawerProject && (
            <div className="flex h-full flex-col gap-5">
              <SheetHeader>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#254FBB]">
                    {drawerProject.reference}
                  </span>
                  <StatusBadge kind="project" value={drawerProject.status} />
                </div>
                <SheetTitle className="text-[18px] font-bold text-[#172641]">
                  {drawerProject.name}
                </SheetTitle>
                <p className="text-xs text-[#51617A]">
                  {drawerProject.company.name} • {POLE_LABELS[drawerProject.pole]} •{' '}
                  {formatCurrencyHT(drawerProject.budgetHT)}
                </p>
              </SheetHeader>

              <div className="flex-1 space-y-4 overflow-y-auto text-sm">
                <div className="rounded-[10px] border border-[#DFE6F0] bg-[#F3F6FB] p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#51617A]">
                    Brief client transmis
                  </p>
                  <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-[#172641]">
                    {drawerProject.clientBrief}
                  </p>
                </div>

                <div className="rounded-[10px] border border-[#DFE6F0] bg-white p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#254FBB]">
                    <Target className="h-3.5 w-3.5" />
                    KPIs cibles vendus
                  </p>
                  <p className="mt-1.5 text-xs text-[#444444]">
                    {drawerProject.targetKpis ?? 'Non renseignés'}
                  </p>
                </div>

                <div className="rounded-lg border border-[#E5E5E5] bg-white p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#1E6B38]">
                    <ClipboardList className="h-3.5 w-3.5" />
                    Périmètre livrables
                  </p>
                  <p className="mt-1.5 text-xs text-[#444444]">
                    {drawerProject.deliverablesScope ?? 'Non renseigné'}
                  </p>
                </div>

                {drawerProject.status === 'HANDOVER_PENDING' && canValidateHandover && (
                  <div className="space-y-2 rounded-lg border border-[#C9DDFB] bg-[#F3F8FE] p-3.5">
                    <label className="text-xs font-semibold text-[#014486]">
                      Validation Delivery (passage en IN_PROGRESS)
                    </label>
                    <Input
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Commentaire de prise en charge (optionnel)..."
                      className="bg-white"
                    />
                    <Button
                      type="button"
                      className="w-full"
                      disabled={isValidating}
                      onClick={() => void handleValidate()}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {isValidating ? 'Validation...' : 'Accepter & Démarrer le projet'}
                    </Button>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-[#E5E5E5] pt-3">
                <Button variant="ghost" size="sm" onClick={() => setDrawerProject(null)}>
                  Fermer
                </Button>
                <Link to={`/delivery/projects/${drawerProject.id}`}>
                  <Button size="sm" variant="outline">
                    <ExternalLink className="h-3.5 w-3.5" />
                    Ouvrir la fiche complète
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
