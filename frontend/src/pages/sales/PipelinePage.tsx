import { FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { AlertCircle, KanbanSquare, List, Plus } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { KanbanBoard } from '@/components/pipeline/KanbanBoard';
import { WonHandoverModal } from '@/components/pipeline/WonHandoverModal';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { usePermissions } from '@/hooks/usePermissions';
import { AppDispatch } from '@/store';
import { useGetCompaniesQuery } from '@/store/api/companiesApi';
import {
  useChangeOpportunityStageMutation,
  useCreateOpportunityMutation,
  useGetOpportunitiesKanbanQuery,
} from '@/store/api/opportunitiesApi';
import { addToast } from '@/store/slices/uiSlice';
import { OpportunityItem } from '@/types/crm.types';
import { OpportunityStage, POLE_LABELS, ServicePole } from '@/types/enums.types';
import { formatCurrencyHT } from '@/utils/currency.util';
import { formatDateFr } from '@/utils/date.util';

const POLES = Object.keys(POLE_LABELS) as ServicePole[];

export function PipelinePage() {
  const dispatch = useDispatch<AppDispatch>();
  const { canManageOpportunities } = usePermissions();

  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [poleFilter, setPoleFilter] = useState<ServicePole | ''>('');
  const [wonCandidate, setWonCandidate] = useState<OpportunityItem | null>(null);

  const kanbanQuery = useGetOpportunitiesKanbanQuery({
    pole: poleFilter || undefined,
    overdueOnly: overdueOnly || undefined,
  });

  const companiesQuery = useGetCompaniesQuery({ page: 1, limit: 100 });
  const [changeStage] = useChangeOpportunityStageMutation();
  const [createOpportunity, { isLoading: isCreating }] = useCreateOpportunityMutation();

  const [openCreate, setOpenCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [pole, setPole] = useState<ServicePole>('DEV_WEB_UX');
  const [amountHT, setAmountHT] = useState('25000');
  const [companyId, setCompanyId] = useState('');

  const columns = kanbanQuery.data?.data.columns ?? [];
  const flatList = columns.flatMap((c) => c.items);
  const openColumns = columns.filter((c) => c.stage !== 'WON' && c.stage !== 'LOST');
  const wonColumn = columns.find((c) => c.stage === 'WON');
  const openTotal = openColumns.reduce((sum, c) => sum + Number(c.totalAmountHT), 0);
  const overdueTotal = openColumns.reduce((sum, c) => sum + c.overdueCount, 0);

  const handleMoveStage = async (opp: OpportunityItem, targetStage: OpportunityStage) => {
    if (opp.stage === targetStage) return;

    if (targetStage === 'WON') {
      setWonCandidate(opp);
      return;
    }

    try {
      await changeStage({
        id: opp.id,
        stage: targetStage,
        ...(targetStage === 'LOST' ? { lostReason: 'Opportunité clôturée LOST depuis Kanban' } : {}),
      }).unwrap();
      dispatch(
        addToast({
          title: `${opp.reference} déplacé`,
          description: `Nouvelle étape : ${targetStage}`,
          variant: 'success',
        })
      );
    } catch {
      dispatch(
        addToast({
          title: 'Transition impossible',
          variant: 'destructive',
        })
      );
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!companyId) return;
    try {
      await createOpportunity({
        title: title.trim(),
        pole,
        amountHT: Number(amountHT),
        stage: 'PROSPECTION',
        companyId,
      }).unwrap();
      setTitle('');
      setOpenCreate(false);
      dispatch(addToast({ title: 'Opportunité créée', variant: 'success' }));
    } catch {
      dispatch(addToast({ title: 'Erreur création opportunité', variant: 'destructive' }));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        objectLabel="Sales Console"
        title="Pipeline Commercial & Relances"
        description="Glissez-déposez les opportunités. Le passage en WON déclenche le dossier de transmission Delivery."
        icon={KanbanSquare}
        iconBg="bg-[#2E844A]"
        metrics={[
          { label: 'Pipeline Ouvert', value: formatCurrencyHT(openTotal), tone: 'info' },
          {
            label: 'Gagné (WON)',
            value: formatCurrencyHT(wonColumn?.totalAmountHT ?? 0),
            tone: 'success',
          },
          {
            label: 'Relances en retard',
            value: overdueTotal,
            tone: overdueTotal > 0 ? 'danger' : 'default',
          },
          { label: 'Opportunités affichées', value: flatList.length },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={overdueOnly ? 'destructive' : 'outline'}
              onClick={() => setOverdueOnly((v) => !v)}
            >
              <AlertCircle className="h-4 w-4" />
              Relances en retard uniquement
            </Button>

            <select
              value={poleFilter}
              onChange={(e) => setPoleFilter(e.target.value as ServicePole | '')}
              className="h-8 rounded-md border border-input bg-white px-2.5 text-xs"
            >
              <option value="">Tous les pôles</option>
              {POLES.map((p) => (
                <option key={p} value={p}>
                  {POLE_LABELS[p]}
                </option>
              ))}
            </select>

            <div className="flex rounded-lg border bg-white p-0.5">
              <Button
                size="sm"
                variant={viewMode === 'kanban' ? 'default' : 'ghost'}
                onClick={() => setViewMode('kanban')}
              >
                <KanbanSquare className="h-4 w-4" />
                Kanban
              </Button>
              <Button
                size="sm"
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                onClick={() => setViewMode('list')}
              >
                <List className="h-4 w-4" />
                Liste
              </Button>
            </div>

            {canManageOpportunities && (
              <Button size="sm" onClick={() => setOpenCreate(true)}>
                <Plus className="h-4 w-4" />
                Nouvelle opportunité
              </Button>
            )}
          </div>
        }
      />

      {kanbanQuery.isLoading ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Chargement du pipeline...</p>
      ) : viewMode === 'kanban' ? (
        <KanbanBoard
          columns={columns}
          canEdit={canManageOpportunities}
          onMoveStage={(opp, st) => void handleMoveStage(opp, st)}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Réf & Titre</TableHead>
                  <TableHead>Entreprise</TableHead>
                  <TableHead>Étape</TableHead>
                  <TableHead>Montant HT</TableHead>
                  <TableHead>Relance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {flatList.map((opp) => (
                  <TableRow key={opp.id}>
                    <TableCell>
                      <Link
                        to={`/sales/opportunities/${opp.id}`}
                        className="font-semibold text-emerald-800 hover:underline"
                      >
                        {opp.reference} — {opp.title}
                      </Link>
                    </TableCell>
                    <TableCell className="text-xs">{opp.company.name}</TableCell>
                    <TableCell>
                      <StatusBadge kind="stage" value={opp.stage} />
                    </TableCell>
                    <TableCell className="font-semibold">{formatCurrencyHT(opp.amountHT)}</TableCell>
                    <TableCell>
                      {opp.isOverdueFollowUp ? (
                        <Badge variant="destructive">
                          En retard ({formatDateFr(opp.nextFollowUpAt)})
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {formatDateFr(opp.nextFollowUpAt)}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <WonHandoverModal opportunity={wonCandidate} onClose={() => setWonCandidate(null)} />

      <Dialog open={openCreate} onOpenChange={setOpenCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Créer une opportunité commerciale</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium">Entreprise *</label>
              <select
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                required
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              >
                <option value="">Sélectionner une entreprise...</option>
                {(companiesQuery.data?.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.size})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Titre de la mission *</label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Pôle d'expertise</label>
                <select
                  value={pole}
                  onChange={(e) => setPole(e.target.value as ServicePole)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                >
                  {POLES.map((p) => (
                    <option key={p} value={p}>
                      {POLE_LABELS[p]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Montant HT (€)</label>
                <Input
                  type="number"
                  min="1"
                  value={amountHT}
                  onChange={(e) => setAmountHT(e.target.value)}
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenCreate(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={isCreating}>
                Créer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
