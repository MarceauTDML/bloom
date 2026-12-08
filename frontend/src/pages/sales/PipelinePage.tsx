import { FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  KanbanSquare,
  Layers,
  List,
  MessageSquareText,
  Plus,
} from 'lucide-react';
import { KanbanBoard } from '@/components/pipeline/KanbanBoard';
import { resolveOpportunityFollowUpSummary } from '@/components/pipeline/OpportunityCard';
import {
  formatOpportunityAmount,
  MARIE_STAGE_CONFIG,
  OpportunityDetailModal,
} from '@/components/pipeline/OpportunityDetailModal';
import { WonHandoverModal } from '@/components/pipeline/WonHandoverModal';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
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
import {
  OpportunityStage,
  POLE_LABELS,
  ROLE_LABELS,
  ServicePole,
} from '@/types/enums.types';
import { cn } from '@/utils/cn';
import { formatCurrencyHT } from '@/utils/currency.util';

const POLES = Object.keys(POLE_LABELS) as ServicePole[];
const LIST_PAGE_SIZE = 10;

export function PipelinePage() {
  const dispatch = useDispatch<AppDispatch>();
  const { user } = useAuth();
  const { canManageOpportunities } = usePermissions();

  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [listPage, setListPage] = useState(1);
  const [selectedOpportunity, setSelectedOpportunity] = useState<OpportunityItem | null>(
    null
  );
  const [wonCandidate, setWonCandidate] = useState<OpportunityItem | null>(null);

  const kanbanQuery = useGetOpportunitiesKanbanQuery({});
  const companiesQuery = useGetCompaniesQuery({ page: 1, limit: 100 });
  const [changeStage] = useChangeOpportunityStageMutation();
  const [createOpportunity, { isLoading: isCreating }] = useCreateOpportunityMutation();

  const [openCreate, setOpenCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [pole, setPole] = useState<ServicePole>('DEV_WEB_UX');
  const [amountHT, setAmountHT] = useState('15000');
  const [companyId, setCompanyId] = useState('');

  const columns = kanbanQuery.data?.data.columns ?? [];
  const flatList = columns.flatMap((c) => c.items);

  const openOpportunitiesCount = columns
    .filter((c) => c.stage !== 'WON' && c.stage !== 'LOST')
    .reduce((sum, c) => sum + c.count, 0);
  const negotiationCount =
    columns.find((c) => c.stage === 'NEGOTIATION')?.count ?? 0;
  const wonTotalHT = Number(
    columns.find((c) => c.stage === 'WON')?.totalAmountHT ?? 0
  );

  const totalListPages = Math.max(1, Math.ceil(flatList.length / LIST_PAGE_SIZE));
  const safeListPage = Math.min(listPage, totalListPages);
  const paginatedList = flatList.slice(
    (safeListPage - 1) * LIST_PAGE_SIZE,
    safeListPage * LIST_PAGE_SIZE
  );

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
        ...(targetStage === 'LOST'
          ? { lostReason: 'Opportunité clôturée perdue depuis le pipeline' }
          : {}),
      }).unwrap();
      dispatch(
        addToast({
          title: `${opp.title} déplacée`,
          description: `Nouvelle étape : ${MARIE_STAGE_CONFIG[targetStage].modalLabel}`,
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

  const roleLabel = user ? ROLE_LABELS[user.role] : 'Direction';

  return (
    <div className="space-y-6">
      {/* En-tête Marie */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#254FBB]">
            VENTES / {roleLabel.toUpperCase()}
          </p>
          <h1 className="mt-1 text-[26px] font-bold leading-tight tracking-tight text-[#172641]">
            Pipeline commercial
          </h1>
          <p className="mt-1 text-[13px] text-[#51617A]">
            Suivez vos opportunités, du premier contact à la décision finale.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {canManageOpportunities && (
            <Button
              type="button"
              onClick={() => setOpenCreate(true)}
              className="h-10 rounded-[9px] bg-[#254FBB] px-4 text-[13px] font-semibold text-white shadow-xs hover:bg-[#1E40A0]"
            >
              <Plus className="h-4 w-4" />
              Nouvelle opportunité
            </Button>
          )}
        </div>
      </div>

      {/* 3 cartes KPI exactes */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-3.5 rounded-[13px] border border-[#DFE6F0] bg-white px-5 py-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#EAF0FF] text-[#254FBB]">
            <Layers className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[12px] font-medium text-[#51617A]">
              Opportunités ouvertes
            </p>
            <p className="mt-0.5 text-[22px] font-bold leading-tight text-[#172641]">
              {openOpportunitiesCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-[13px] border border-[#DFE6F0] bg-white px-5 py-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#FFF1DF] text-[#994D14]">
            <MessageSquareText className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[12px] font-medium text-[#51617A]">
              Devis en négociation
            </p>
            <p className="mt-0.5 text-[22px] font-bold leading-tight text-[#172641]">
              {negotiationCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-[13px] border border-[#DFE6F0] bg-white px-5 py-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#E8F7F0] text-[#117158]">
            <Check className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[12px] font-medium text-[#51617A]">Montant gagné</p>
            <p className="mt-0.5 text-[22px] font-bold leading-tight text-[#172641]">
              {formatCurrencyHT(wonTotalHT)}
            </p>
          </div>
        </div>
      </div>

      {/* Sélecteur Kanban / Liste */}
      <div>
        <div className="inline-flex rounded-[9px] bg-[#E8EEF6] p-1">
          <button
            type="button"
            onClick={() => setViewMode('kanban')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-[7px] px-3.5 py-1.5 text-[12.5px] font-semibold transition',
              viewMode === 'kanban'
                ? 'bg-white text-[#254FBB] shadow-xs'
                : 'text-[#51617A] hover:text-[#172641]'
            )}
          >
            <KanbanSquare className="h-3.5 w-3.5" />
            Kanban
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-[7px] px-3.5 py-1.5 text-[12.5px] font-semibold transition',
              viewMode === 'list'
                ? 'bg-white text-[#254FBB] shadow-xs'
                : 'text-[#51617A] hover:text-[#172641]'
            )}
          >
            <List className="h-3.5 w-3.5" />
            Liste
          </button>
        </div>
      </div>

      {/* Titre de section + Hint */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold text-[#172641]">
            {viewMode === 'kanban' ? 'Opportunités par étape' : 'Liste des opportunités'}
          </h2>
          <span className="inline-flex items-center gap-1.5 text-[12px] text-[#51617A]">
            <Info className="h-3.5 w-3.5 text-[#64738B]" />
            {viewMode === 'kanban'
              ? 'Cliquez sur une carte pour voir le détail'
              : 'Cliquez sur une ligne pour voir le détail'}
          </span>
        </div>

        {kanbanQuery.isLoading ? (
          <p className="py-12 text-center text-sm text-[#64738B]">
            Chargement du pipeline commercial...
          </p>
        ) : viewMode === 'kanban' ? (
          <KanbanBoard
            columns={columns}
            canEdit={canManageOpportunities}
            onMoveStage={(opp, st) => void handleMoveStage(opp, st)}
            onSelectOpportunity={setSelectedOpportunity}
          />
        ) : (
          <div className="overflow-hidden rounded-[13px] border border-[#DFE6F0] bg-white">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#EDF1F7] text-[11.5px] font-semibold text-[#51617A]">
                    <th className="px-5 py-3.5">Opportunité</th>
                    <th className="px-4 py-3.5">Entreprise</th>
                    <th className="px-4 py-3.5">Étape</th>
                    <th className="px-4 py-3.5">Montant</th>
                    <th className="px-4 py-3.5">Suivi</th>
                    <th className="px-5 py-3.5 text-right">Détail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1F7] text-[13px]">
                  {paginatedList.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-10 text-center text-xs text-[#64738B]"
                      >
                        Aucune opportunité trouvée.
                      </td>
                    </tr>
                  ) : (
                    paginatedList.map((opp) => {
                      const stageCfg = MARIE_STAGE_CONFIG[opp.stage];
                      const followUp = resolveOpportunityFollowUpSummary(opp);

                      return (
                        <tr
                          key={opp.id}
                          onClick={() => setSelectedOpportunity(opp)}
                          className="cursor-pointer transition-colors hover:bg-[#F7F9FD]"
                        >
                          <td className="px-5 py-3.5 font-bold text-[#172641]">
                            {opp.title}
                          </td>
                          <td className="px-4 py-3.5 text-[#51617A]">
                            {opp.company.name}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={cn(
                                  'rounded-[6px] px-2.5 py-1 text-[11.5px] font-semibold',
                                  stageCfg.badgeClass
                                )}
                              >
                                {stageCfg.label}
                              </span>
                              {opp.stage === 'NEGOTIATION' && (
                                <span className="rounded-[6px] bg-[#FFF1DF] px-2.5 py-1 text-[11.5px] font-semibold text-[#994D14]">
                                  Négociation
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 font-bold text-[#172641]">
                            {formatOpportunityAmount(opp.amountHT)}
                          </td>
                          <td
                            className={cn(
                              'px-4 py-3.5 text-[12.5px]',
                              opp.stage === 'LOST'
                                ? 'font-medium text-[#A12D42]'
                                : 'text-[#51617A]'
                            )}
                          >
                            {followUp}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <ArrowUpRight className="inline-block h-4 w-4 text-[#254FBB]" />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF1F7] px-5 py-3.5 text-[12px] text-[#64738B]">
              <span>
                {flatList.length} opportunité{flatList.length > 1 ? 's' : ''} affichée
                {flatList.length > 1 ? 's' : ''}
              </span>

              <div className="flex items-center gap-1.5">
                {safeListPage > 1 && (
                  <button
                    type="button"
                    onClick={() => setListPage((p) => Math.max(1, p - 1))}
                    className="inline-flex h-8 items-center gap-1 rounded-[7px] border border-[#DFE6F0] bg-white px-2.5 text-[12px] font-medium text-[#51617A] hover:bg-[#F3F6FB]"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Précédent
                  </button>
                )}
                <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-[7px] bg-[#EAF0FF] px-2.5 text-[12px] font-bold text-[#254FBB]">
                  {safeListPage}
                </span>
                <button
                  type="button"
                  disabled={safeListPage >= totalListPages}
                  onClick={() => setListPage((p) => Math.min(totalListPages, p + 1))}
                  className="inline-flex h-8 items-center gap-1 rounded-[7px] border border-[#DFE6F0] bg-white px-2.5 text-[12px] font-medium text-[#51617A] hover:bg-[#F3F6FB] disabled:opacity-45"
                >
                  Suivant
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modale Détail d'opportunité (pixel-perfect Marie) */}
      <OpportunityDetailModal
        opportunity={selectedOpportunity}
        onClose={() => setSelectedOpportunity(null)}
      />

      {/* Modale Handover au passage en Gagné */}
      <WonHandoverModal opportunity={wonCandidate} onClose={() => setWonCandidate(null)} />

      {/* Modale Nouvelle opportunité */}
      <Dialog open={openCreate} onOpenChange={setOpenCreate}>
        <DialogContent className="sm:max-w-[460px] rounded-[15px] border-[#DFE6F0]">
          <DialogHeader>
            <DialogTitle className="text-[18px] font-bold text-[#172641]">
              Nouvelle opportunité
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#51617A]">Entreprise *</label>
              <select
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                required
                className="h-9 w-full rounded-[9px] border border-[#DFE6F0] bg-white px-2.5 text-xs text-[#172641]"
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
              <label className="text-xs font-semibold text-[#51617A]">
                Titre de l&apos;opportunité *
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="rounded-[9px] border-[#DFE6F0]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">Pôle</label>
                <select
                  value={pole}
                  onChange={(e) => setPole(e.target.value as ServicePole)}
                  className="h-9 w-full rounded-[9px] border border-[#DFE6F0] bg-white px-2.5 text-xs text-[#172641]"
                >
                  {POLES.map((p) => (
                    <option key={p} value={p}>
                      {POLE_LABELS[p]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">
                  Montant HT (€) *
                </label>
                <Input
                  type="number"
                  min="1"
                  value={amountHT}
                  onChange={(e) => setAmountHT(e.target.value)}
                  required
                  className="rounded-[9px] border-[#DFE6F0]"
                />
              </div>
            </div>
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpenCreate(false)}
                className="rounded-[9px] border-[#DFE6F0]"
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={isCreating}
                className="rounded-[9px] bg-[#254FBB] text-white hover:bg-[#1E40A0]"
              >
                Créer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
