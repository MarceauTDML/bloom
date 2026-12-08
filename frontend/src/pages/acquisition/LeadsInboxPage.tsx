import { FormEvent, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Plus,
  Search,
  XCircle,
} from 'lucide-react';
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
import { usePermissions } from '@/hooks/usePermissions';
import { AppDispatch } from '@/store';
import { useGetCompaniesQuery } from '@/store/api/companiesApi';
import {
  useCreateContactMutation,
  useGetContactsQuery,
  useQualifyContactMutation,
} from '@/store/api/contactsApi';
import { addToast } from '@/store/slices/uiSlice';
import { ContactItem } from '@/types/crm.types';
import { AcquisitionChannel, ROLE_LABELS } from '@/types/enums.types';
import { cn } from '@/utils/cn';
import { formatCurrencyHT } from '@/utils/currency.util';

type InboxTab = 'TO_PROCESS' | 'CONVERTED' | 'ARCHIVED';

const SHORT_SOURCE_LABELS: Record<AcquisitionChannel, string> = {
  LINKEDIN_ADS: 'LinkedIn',
  GOOGLE_ADS_SEO: 'Google Ads',
  INBOUND_WEB_FORM: 'Formulaire Web',
  EMAIL_CAMPAIGN: 'Emailing',
  WEBINAR_EVENT: 'Événement',
  OUTBOUND_PROSPECTION: 'Outbound',
  REFERRAL: 'Recommandation',
};

const CHANNELS = Object.keys(SHORT_SOURCE_LABELS) as AcquisitionChannel[];
const PAGE_SIZE = 8;

function resolveNeedLabel(contact: ContactItem): string | null {
  const latestOpp = contact.opportunities?.[0];
  if (latestOpp?.title) return latestOpp.title;
  if (contact.sourceDetail && contact.sourceDetail.trim().length > 0) {
    return contact.sourceDetail.trim();
  }
  if (contact.campaign?.name) return contact.campaign.name;
  return null;
}

function resolveEstimatedBudget(contact: ContactItem): string | null {
  const latestOpp = contact.opportunities?.[0];
  if (!latestOpp) return null;
  const amount = Number(latestOpp.amountHT);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return formatCurrencyHT(amount);
}

export function LeadsInboxPage() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { canQualifyLeads } = usePermissions();

  const [tab, setTab] = useState<InboxTab>('TO_PROCESS');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [openAdd, setOpenAdd] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [channel, setChannel] = useState<AcquisitionChannel>('LINKEDIN_ADS');
  const [sourceDetail, setSourceDetail] = useState('');

  const { data, isLoading } = useGetContactsQuery({
    page: 1,
    limit: 100,
  });
  const companiesQuery = useGetCompaniesQuery({ page: 1, limit: 100 });
  const [qualifyContact, { isLoading: isQualifying }] = useQualifyContactMutation();
  const [createContact, { isLoading: isCreating }] = useCreateContactMutation();

  const filteredContacts = useMemo(() => {
    const items = data?.data ?? [];
    const q = search.trim().toLowerCase();

    return items.filter((contact) => {
      if (tab === 'TO_PROCESS') {
        if (contact.leadStatus !== 'NEW' && contact.leadStatus !== 'QUALIFYING') return false;
      } else if (tab === 'CONVERTED') {
        if (contact.leadStatus !== 'QUALIFIED') return false;
      } else if (contact.leadStatus !== 'DISQUALIFIED') {
        return false;
      }

      if (!q) return true;
      const fullName = `${contact.firstName} ${contact.lastName}`.toLowerCase();
      const companyName = (contact.company?.name ?? '').toLowerCase();
      const need = (resolveNeedLabel(contact) ?? '').toLowerCase();
      const mail = contact.email.toLowerCase();
      return (
        fullName.includes(q) ||
        companyName.includes(q) ||
        need.includes(q) ||
        mail.includes(q)
      );
    });
  }, [data?.data, search, tab]);

  const totalPages = Math.max(1, Math.ceil(filteredContacts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedContacts = filteredContacts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleQualify = async (contact: ContactItem) => {
    try {
      const res = await qualifyContact({ id: contact.id, leadStatus: 'QUALIFIED' }).unwrap();
      const assignee = res.data.contact.assignedTo;
      dispatch(
        addToast({
          title: `${contact.firstName} ${contact.lastName} converti`,
          description: assignee
            ? `Attribué en Round-Robin à ${assignee.firstName} ${assignee.lastName}.`
            : 'Prospect qualifié avec succès.',
          variant: 'success',
        })
      );
    } catch {
      dispatch(
        addToast({
          title: 'Erreur qualification',
          description: 'Impossible de qualifier ce prospect.',
          variant: 'destructive',
        })
      );
    }
  };

  const handleArchive = async (contact: ContactItem) => {
    try {
      await qualifyContact({
        id: contact.id,
        leadStatus: 'DISQUALIFIED',
        disqualifiedReason: 'Archivé depuis Demandes entrantes',
      }).unwrap();
      dispatch(addToast({ title: 'Prospect archivé', variant: 'default' }));
    } catch {
      dispatch(addToast({ title: 'Erreur archivage', variant: 'destructive' }));
    }
  };

  const handleCreateProspect = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createContact({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim() || null,
        companyId: companyId || null,
        channel,
        sourceDetail: sourceDetail.trim() || null,
        leadStatus: 'NEW',
      }).unwrap();

      setFirstName('');
      setLastName('');
      setEmail('');
      setPhone('');
      setCompanyId('');
      setSourceDetail('');
      setOpenAdd(false);
      setTab('TO_PROCESS');
      setPage(1);
      dispatch(addToast({ title: 'Prospect ajouté', variant: 'success' }));
    } catch {
      dispatch(
        addToast({
          title: 'Erreur création prospect',
          description: 'Vérifiez que cet email n’existe pas déjà.',
          variant: 'destructive',
        })
      );
    }
  };

  const roleLabel = user ? ROLE_LABELS[user.role] : 'Direction';

  return (
    <div className="space-y-6">
      {/* En-tête Marie */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#254FBB]">
            ACQUISITION / {roleLabel.toUpperCase()}
          </p>
          <h1 className="mt-1 text-[26px] font-bold leading-tight tracking-tight text-[#172641]">
            Demandes entrantes
          </h1>
          <p className="mt-1 text-[13px] text-[#51617A]">
            Nouveaux contacts à qualifier et convertir en opportunités commerciales.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setOpenAdd(true)}
          className="h-10 rounded-[9px] bg-[#254FBB] px-4 text-[13px] font-semibold text-white shadow-xs hover:bg-[#1E40A0]"
        >
          <Plus className="h-4 w-4" />
          Ajouter un prospect
        </Button>
      </div>

      {/* Carte principale */}
      <div className="overflow-hidden rounded-[13px] border border-[#DFE6F0] bg-white">
        {/* Barre filtres */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF1F7] px-5 py-4">
          <div className="inline-flex rounded-[9px] bg-[#F3F6FB] p-1">
            {(
              [
                { key: 'TO_PROCESS', label: 'À traiter' },
                { key: 'CONVERTED', label: 'Convertis' },
                { key: 'ARCHIVED', label: 'Archivés' },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setTab(item.key);
                  setPage(1);
                }}
                className={cn(
                  'rounded-[7px] px-3.5 py-1.5 text-[12.5px] font-semibold transition',
                  tab === item.key
                    ? 'bg-white text-[#254FBB] shadow-xs'
                    : 'text-[#51617A] hover:text-[#172641]'
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-[270px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64738B]" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Filtrer par nom, société ou service..."
              className="h-9 rounded-[9px] border-[#DFE6F0] bg-white pl-9 text-[12.5px] text-[#172641] placeholder:text-[#64738B]"
            />
          </div>
        </div>

        {/* Tableau 7 colonnes exactes */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#EDF1F7] text-[11.5px] font-semibold text-[#51617A]">
                <th className="px-5 py-3.5">Contact</th>
                <th className="px-4 py-3.5">Entreprise</th>
                <th className="px-4 py-3.5">Source</th>
                <th className="px-4 py-3.5">Commercial attribué</th>
                <th className="px-4 py-3.5">Besoin / Service demandé</th>
                <th className="px-4 py-3.5">Budget estimé</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1F7] text-[13px]">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-xs text-[#64738B]">
                    Chargement des demandes entrantes...
                  </td>
                </tr>
              ) : paginatedContacts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-xs text-[#64738B]">
                    Aucun prospect dans cet onglet.
                  </td>
                </tr>
              ) : (
                paginatedContacts.map((contact) => {
                  const needLabel = resolveNeedLabel(contact);
                  const budgetLabel = resolveEstimatedBudget(contact);

                  return (
                    <tr
                      key={contact.id}
                      className="transition-colors hover:bg-[#F7F9FD]"
                    >
                      <td className="px-5 py-4 align-top">
                        <p className="font-bold text-[#172641]">
                          {contact.firstName} {contact.lastName}
                        </p>
                        {contact.phone && (
                          <p className="mt-0.5 text-[11.5px] text-[#51617A]">
                            {contact.phone}
                          </p>
                        )}
                        <p className="mt-0.5 text-[11.5px] text-[#64738B]">
                          {contact.email}
                        </p>
                      </td>

                      <td className="px-4 py-4 align-middle text-[#172641]">
                        {contact.company ? (
                          <Link
                            to={`/crm/companies/${contact.company.id}`}
                            className="font-medium text-[#172641] hover:text-[#254FBB] hover:underline"
                          >
                            {contact.company.name}
                          </Link>
                        ) : (
                          <span className="text-[#64738B]">—</span>
                        )}
                      </td>

                      <td className="px-4 py-4 align-middle">
                        {contact.channel ? (
                          <span className="inline-flex rounded-[6px] bg-[#EAF0FF] px-2.5 py-1 text-[11.5px] font-semibold text-[#254FBB]">
                            {SHORT_SOURCE_LABELS[contact.channel]}
                          </span>
                        ) : (
                          <span className="text-[#64738B]">—</span>
                        )}
                      </td>

                      <td className="px-4 py-4 align-middle text-[#172641]">
                        {contact.assignedTo ? (
                          `${contact.assignedTo.firstName} ${contact.assignedTo.lastName}`
                        ) : (
                          <span className="text-[#64738B]">—</span>
                        )}
                      </td>

                      <td className="px-4 py-4 align-middle font-bold text-[#172641]">
                        {needLabel ?? <span className="font-normal text-[#64738B]">—</span>}
                      </td>

                      <td className="px-4 py-4 align-middle font-medium text-[#172641]">
                        {budgetLabel ?? <span className="font-normal text-[#64738B]">—</span>}
                      </td>

                      <td className="px-5 py-4 text-right align-middle">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              aria-label="Actions prospect"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#DFE6F0] bg-white text-[#51617A] transition hover:bg-[#F3F6FB] hover:text-[#172641]"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52">
                            {canQualifyLeads && contact.leadStatus !== 'QUALIFIED' && (
                              <DropdownMenuItem
                                disabled={isQualifying}
                                onClick={() => void handleQualify(contact)}
                              >
                                <CheckCircle2 className="mr-2 h-4 w-4 text-[#117158]" />
                                Qualifier &amp; attribuer
                              </DropdownMenuItem>
                            )}
                            {canQualifyLeads &&
                              contact.leadStatus !== 'DISQUALIFIED' &&
                              contact.leadStatus !== 'QUALIFIED' && (
                                <DropdownMenuItem
                                  disabled={isQualifying}
                                  onClick={() => void handleArchive(contact)}
                                  className="text-[#A12D42]"
                                >
                                  <XCircle className="mr-2 h-4 w-4" />
                                  Archiver le prospect
                                </DropdownMenuItem>
                              )}
                            {contact.company && (
                              <DropdownMenuItem
                                onClick={() =>
                                  navigate(`/crm/companies/${contact.company!.id}`)
                                }
                              >
                                <Building2 className="mr-2 h-4 w-4 text-[#254FBB]" />
                                Ouvrir la fiche entreprise
                              </DropdownMenuItem>
                            )}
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

        {/* Pied de tableau */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF1F7] px-5 py-3.5 text-[12px] text-[#64738B]">
          <span>— Information non renseignée</span>

          <div className="flex items-center gap-1.5">
            {safePage > 1 && (
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 items-center gap-1 rounded-[7px] border border-[#DFE6F0] bg-white px-2.5 text-[12px] font-medium text-[#51617A] hover:bg-[#F3F6FB]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Précédent
              </button>
            )}
            <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-[7px] bg-[#EAF0FF] px-2.5 text-[12px] font-bold text-[#254FBB]">
              {safePage}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 items-center gap-1 rounded-[7px] border border-[#DFE6F0] bg-white px-2.5 text-[12px] font-medium text-[#51617A] hover:bg-[#F3F6FB] disabled:opacity-45"
            >
              Suivant
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Modale Ajouter un prospect */}
      <Dialog open={openAdd} onOpenChange={setOpenAdd}>
        <DialogContent className="sm:max-w-[480px] rounded-[15px] border-[#DFE6F0]">
          <DialogHeader>
            <DialogTitle className="text-[18px] font-bold text-[#172641]">
              Ajouter un prospect
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateProspect} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">Prénom *</label>
                <Input
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                  className="rounded-[9px] border-[#DFE6F0]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">Nom *</label>
                <Input
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                  className="rounded-[9px] border-[#DFE6F0]"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">Email *</label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="rounded-[9px] border-[#DFE6F0]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">Téléphone</label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="06 12 34 56 78"
                  className="rounded-[9px] border-[#DFE6F0]"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">Entreprise</label>
                <select
                  value={companyId}
                  onChange={(e) => setCompanyId(e.target.value)}
                  className="h-9 w-full rounded-[9px] border border-[#DFE6F0] bg-white px-2.5 text-xs text-[#172641]"
                >
                  <option value="">Aucune / Indépendant</option>
                  {(companiesQuery.data?.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">Source</label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as AcquisitionChannel)}
                  className="h-9 w-full rounded-[9px] border border-[#DFE6F0] bg-white px-2.5 text-xs text-[#172641]"
                >
                  {CHANNELS.map((ch) => (
                    <option key={ch} value={ch}>
                      {SHORT_SOURCE_LABELS[ch]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#51617A]">
                Besoin / Service demandé
              </label>
              <Input
                value={sourceDetail}
                onChange={(e) => setSourceDetail(e.target.value)}
                placeholder="Ex. Site vitrine, SEO, Refonte E-commerce..."
                className="rounded-[9px] border-[#DFE6F0]"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpenAdd(false)}
                className="rounded-[9px] border-[#DFE6F0]"
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={isCreating}
                className="rounded-[9px] bg-[#254FBB] text-white hover:bg-[#1E40A0]"
              >
                Ajouter
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
