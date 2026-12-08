import { FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  KanbanSquare,
  MoreHorizontal,
  Plus,
  Search,
} from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { AppDispatch } from '@/store';
import {
  useArchiveCompanyMutation,
  useCreateCompanyMutation,
  useGetCompaniesQuery,
} from '@/store/api/companiesApi';
import { useCreateOpportunityMutation } from '@/store/api/opportunitiesApi';
import { addToast } from '@/store/slices/uiSlice';
import { CompanyItem } from '@/types/crm.types';
import {
  ClientSector,
  COMPANY_SIZE_LABELS,
  CompanySize,
  POLE_LABELS,
  ROLE_LABELS,
  SECTOR_LABELS,
  ServicePole,
} from '@/types/enums.types';

const SECTORS = Object.keys(SECTOR_LABELS) as ClientSector[];
const SIZES = Object.keys(COMPANY_SIZE_LABELS) as CompanySize[];
const POLES = Object.keys(POLE_LABELS) as ServicePole[];

function formatRevenueCell(raw: string | undefined): string {
  const num = Number(raw ?? 0);
  if (!Number.isFinite(num) || num <= 0) return '—';
  if (num >= 1000) {
    const k = num / 1000;
    const formatted = Number.isInteger(k)
      ? k.toLocaleString('fr-FR')
      : k.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
    return `${formatted} k€`;
  }
  return `${Math.round(num).toLocaleString('fr-FR')} €`;
}

export function CompaniesListPage() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { canCreateCompany } = usePermissions();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useGetCompaniesQuery({
    page,
    limit: 10,
    search: debouncedSearch || undefined,
  });

  const [createCompany, { isLoading: isCreating }] = useCreateCompanyMutation();
  const [createOpportunity, { isLoading: isCreatingOpp }] =
    useCreateOpportunityMutation();
  const [archiveCompany, { isLoading: isArchiving }] = useArchiveCompanyMutation();

  // Modale Ajouter une entreprise
  const [openCreate, setOpenCreate] = useState(false);
  const [name, setName] = useState('');
  const [sector, setSector] = useState<ClientSector>('COMMERCE_ECOMMERCE');
  const [size, setSize] = useState<CompanySize>('PME');
  const [city, setCity] = useState('Paris');
  const [country, setCountry] = useState('France');
  const [isInternational, setIsInternational] = useState(false);

  // Modale Créer une opportunité pour une entreprise
  const [oppTargetCompany, setOppTargetCompany] = useState<CompanyItem | null>(null);
  const [oppTitle, setOppTitle] = useState('');
  const [oppPole, setOppPole] = useState<ServicePole>('DEV_WEB_UX');
  const [oppAmountHT, setOppAmountHT] = useState('15000');

  // Confirmation Archiver une entreprise
  const [archiveTargetCompany, setArchiveTargetCompany] = useState<CompanyItem | null>(
    null
  );

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createCompany({
        name: name.trim(),
        sector,
        size,
        city: city.trim() || null,
        country: country.trim() || 'France',
        isInternational,
        isClient: false,
      }).unwrap();
      setName('');
      setOpenCreate(false);
      dispatch(addToast({ title: 'Entreprise créée', variant: 'success' }));
    } catch {
      dispatch(addToast({ title: 'Erreur création entreprise', variant: 'destructive' }));
    }
  };

  const handleCreateOpportunity = async (e: FormEvent) => {
    e.preventDefault();
    if (!oppTargetCompany) return;
    try {
      await createOpportunity({
        title: oppTitle.trim(),
        pole: oppPole,
        amountHT: Number(oppAmountHT),
        stage: 'PROSPECTION',
        companyId: oppTargetCompany.id,
      }).unwrap();
      setOppTitle('');
      setOppAmountHT('15000');
      setOppTargetCompany(null);
      dispatch(
        addToast({
          title: 'Opportunité créée',
          description: `Ajoutée au pipeline pour ${oppTargetCompany.name}.`,
          variant: 'success',
        })
      );
    } catch {
      dispatch(
        addToast({
          title: 'Création impossible',
          description: 'Vérifiez vos droits ou les champs saisis.',
          variant: 'destructive',
        })
      );
    }
  };

  const handleArchiveCompany = async () => {
    if (!archiveTargetCompany) return;
    try {
      await archiveCompany(archiveTargetCompany.id).unwrap();
      dispatch(
        addToast({
          title: `${archiveTargetCompany.name} archivée`,
          variant: 'success',
        })
      );
      setArchiveTargetCompany(null);
    } catch {
      dispatch(
        addToast({
          title: 'Archivage refusé',
          description: 'Seule la Direction (ADMIN) peut archiver une entreprise.',
          variant: 'destructive',
        })
      );
      setArchiveTargetCompany(null);
    }
  };

  const roleLabel = user ? ROLE_LABELS[user.role] : 'Direction';
  const companies = data?.data ?? [];
  const totalCount = data?.meta?.total ?? companies.length;
  const totalPages = data?.meta?.totalPages ?? 1;

  return (
    <div className="space-y-6">
      {/* En-tête Marie */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#254FBB]">
            RELATION CLIENT / {roleLabel.toUpperCase()}
          </p>
          <h1 className="mt-1 text-[26px] font-bold leading-tight tracking-tight text-[#172641]">
            Clients &amp; Contacts
          </h1>
          <p className="mt-1 text-[13px] text-[#51617A]">
            Vos entreprises, leurs contacts et leur activité commerciale au même endroit.
          </p>
        </div>

        {canCreateCompany && (
          <Button
            type="button"
            onClick={() => setOpenCreate(true)}
            className="h-10 rounded-[9px] bg-[#254FBB] px-4 text-[13px] font-semibold text-white shadow-xs hover:bg-[#1E40A0]"
          >
            <Plus className="h-4 w-4" />
            Ajouter une entreprise
          </Button>
        )}
      </div>

      {/* Carte principale */}
      <div className="overflow-hidden rounded-[13px] border border-[#DFE6F0] bg-white">
        {/* Barre recherche interne */}
        <div className="border-b border-[#EDF1F7] px-5 py-4">
          <div className="relative w-full sm:w-[300px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64738B]" />
            <Input
              placeholder="Rechercher une entreprise, un compte client..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-[9px] border-[#DFE6F0] bg-white pl-9 text-[12.5px] text-[#172641] placeholder:text-[#64738B]"
            />
          </div>
        </div>

        {/* Tableau 5 colonnes exactes — clic ligne = ouvre Fiche entreprise */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#EDF1F7] text-[11.5px] font-semibold text-[#51617A]">
                <th className="px-5 py-3.5">Entreprise</th>
                <th className="px-4 py-3.5">CA total et récurrent</th>
                <th className="px-4 py-3.5">Référent</th>
                <th className="px-4 py-3.5">Activité</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1F7] text-[13px]">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-xs text-[#64738B]">
                    Chargement des entreprises...
                  </td>
                </tr>
              ) : companies.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-xs text-[#64738B]">
                    Aucune entreprise trouvée.
                  </td>
                </tr>
              ) : (
                companies.map((company) => {
                  const mrr = Number(company.monthlyRecurringHT ?? 0);
                  const oppCount = company._count?.opportunities ?? 0;
                  const projCount = company._count?.projects ?? 0;
                  const ctrCount = company._count?.contracts ?? 0;

                  return (
                    <tr
                      key={company.id}
                      onClick={() => navigate(`/crm/companies/${company.id}`)}
                      className="cursor-pointer transition-colors hover:bg-[#F7F9FD]"
                    >
                      <td className="px-5 py-4 align-top">
                        <p className="text-[14px] font-bold text-[#172641]">
                          {company.name}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-[#64738B]">
                          {company.city ? `${company.city}, ` : ''}
                          {company.country}
                        </p>

                        {company.primaryContact && (
                          <div className="mt-2.5">
                            <p className="text-[12px] font-semibold text-[#172641]">
                              {company.primaryContact.firstName}{' '}
                              {company.primaryContact.lastName}
                              {company.primaryContact.jobTitle
                                ? ` (${company.primaryContact.jobTitle})`
                                : ''}
                            </p>
                            <p className="text-[11.5px] text-[#64738B]">
                              {company.primaryContact.phone ?? company.primaryContact.email}
                            </p>
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-4 align-middle">
                        <p className="text-[15px] font-bold text-[#172641]">
                          {formatRevenueCell(company.totalWonRevenueHT)}
                        </p>
                        {mrr > 0 && (
                          <p className="mt-0.5 text-[11.5px] text-[#64738B]">
                            TMA : {Math.round(mrr).toLocaleString('fr-FR')} €/mois
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-4 align-middle text-[13px] text-[#172641]">
                        {company.owner ? (
                          `${company.owner.firstName} ${company.owner.lastName}`
                        ) : (
                          <span className="text-[#64738B]">—</span>
                        )}
                      </td>

                      <td className="px-4 py-4 align-middle">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-[6px] bg-[#EAF0FF] px-2.5 py-1 text-[11.5px] font-semibold text-[#254FBB]">
                            {oppCount} opportunité{oppCount > 1 ? 's' : ''}
                          </span>
                          <span className="rounded-[6px] bg-[#F3F6FB] px-2.5 py-1 text-[11.5px] font-semibold text-[#172641]">
                            {projCount} projet{projCount > 1 ? 's' : ''}
                          </span>
                          <span className="rounded-[6px] bg-[#F3F6FB] px-2.5 py-1 text-[11.5px] font-semibold text-[#172641]">
                            {ctrCount} contrat{ctrCount > 1 ? 's' : ''}
                          </span>
                        </div>
                      </td>

                      <td
                        className="px-5 py-4 text-right align-middle"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              aria-label="Actions entreprise"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#DFE6F0] bg-white text-[#51617A] transition hover:bg-[#F3F6FB] hover:text-[#172641]"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52">
                            <DropdownMenuItem
                              onClick={() => {
                                setOppTitle('');
                                setOppAmountHT('15000');
                                setOppTargetCompany(company);
                              }}
                            >
                              <KanbanSquare className="mr-2 h-4 w-4 text-[#254FBB]" />
                              Créer une opportunité
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setArchiveTargetCompany(company)}
                              className="text-[#A12D42]"
                            >
                              <Archive className="mr-2 h-4 w-4" />
                              Archiver
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pied de tableau + pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF1F7] px-5 py-3.5 text-[12px] text-[#64738B]">
          <span>
            {totalCount} entreprise{totalCount > 1 ? 's' : ''} affichée
            {totalCount > 1 ? 's' : ''}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 items-center gap-1 rounded-[7px] border border-[#DFE6F0] bg-white px-2.5 text-[12px] font-medium text-[#51617A] hover:bg-[#F3F6FB] disabled:opacity-45"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Précédent
            </button>
            <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-[7px] bg-[#EAF0FF] px-2.5 text-[12px] font-bold text-[#254FBB]">
              {page}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 items-center gap-1 rounded-[7px] border border-[#DFE6F0] bg-white px-2.5 text-[12px] font-medium text-[#51617A] hover:bg-[#F3F6FB] disabled:opacity-45"
            >
              Suivant
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Modale Ajouter une entreprise */}
      <Dialog open={openCreate} onOpenChange={setOpenCreate}>
        <DialogContent className="sm:max-w-[460px] rounded-[15px] border-[#DFE6F0]">
          <DialogHeader>
            <DialogTitle className="text-[18px] font-bold text-[#172641]">
              Ajouter une entreprise
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#51617A]">Raison sociale *</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="rounded-[9px] border-[#DFE6F0]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">Secteur</label>
                <select
                  value={sector}
                  onChange={(e) => setSector(e.target.value as ClientSector)}
                  className="h-9 w-full rounded-[9px] border border-[#DFE6F0] bg-white px-2.5 text-xs text-[#172641]"
                >
                  {SECTORS.map((s) => (
                    <option key={s} value={s}>
                      {SECTOR_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">Taille</label>
                <select
                  value={size}
                  onChange={(e) => setSize(e.target.value as CompanySize)}
                  className="h-9 w-full rounded-[9px] border border-[#DFE6F0] bg-white px-2.5 text-xs text-[#172641]"
                >
                  {SIZES.map((sz) => (
                    <option key={sz} value={sz}>
                      {COMPANY_SIZE_LABELS[sz]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">Ville</label>
                <Input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="rounded-[9px] border-[#DFE6F0]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">Pays</label>
                <Input
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="rounded-[9px] border-[#DFE6F0]"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-[#51617A]">
              <input
                type="checkbox"
                checked={isInternational}
                onChange={(e) => setIsInternational(e.target.checked)}
              />
              Compte international (hors France)
            </label>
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

      {/* Modale Créer une opportunité pour l'entreprise sélectionnée */}
      <Dialog
        open={Boolean(oppTargetCompany)}
        onOpenChange={(open) => !open && setOppTargetCompany(null)}
      >
        <DialogContent className="sm:max-w-[460px] rounded-[15px] border-[#DFE6F0]">
          <DialogHeader>
            <DialogTitle className="text-[18px] font-bold text-[#172641]">
              Créer une opportunité — {oppTargetCompany?.name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateOpportunity} className="space-y-3.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#51617A]">
                Titre de l&apos;opportunité *
              </label>
              <Input
                value={oppTitle}
                onChange={(e) => setOppTitle(e.target.value)}
                placeholder="Ex. Refonte site vitrine, Campagne SEO..."
                required
                className="rounded-[9px] border-[#DFE6F0]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">Pôle</label>
                <select
                  value={oppPole}
                  onChange={(e) => setOppPole(e.target.value as ServicePole)}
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
                  value={oppAmountHT}
                  onChange={(e) => setOppAmountHT(e.target.value)}
                  required
                  className="rounded-[9px] border-[#DFE6F0]"
                />
              </div>
            </div>
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOppTargetCompany(null)}
                className="rounded-[9px] border-[#DFE6F0]"
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={isCreatingOpp}
                className="rounded-[9px] bg-[#254FBB] text-white hover:bg-[#1E40A0]"
              >
                Créer l&apos;opportunité
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirmation Archiver l'entreprise */}
      <AlertDialog
        open={Boolean(archiveTargetCompany)}
        onOpenChange={(open) => !open && setArchiveTargetCompany(null)}
      >
        <AlertDialogContent className="rounded-[15px] border-[#DFE6F0]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#172641]">
              Archiver {archiveTargetCompany?.name} ?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[#51617A]">
              L&apos;entreprise sera retirée de la liste active (archivage logique). Cette action
              est réservée au profil Direction.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-[9px] border-[#DFE6F0]">
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isArchiving}
              onClick={() => void handleArchiveCompany()}
              className="rounded-[9px] bg-[#A12D42] text-white hover:bg-[#8A2437]"
            >
              Archiver
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
