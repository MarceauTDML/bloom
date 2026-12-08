import { FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import {
  BarChart2,
  ChevronRight,
  Clock,
  FileText,
  Folder,
  Info,
  Plus,
  Users,
} from 'lucide-react';
import {
  MARIE_STAGE_CONFIG,
  OpportunityDetailModal,
} from '@/components/pipeline/OpportunityDetailModal';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AppDispatch } from '@/store';
import {
  useCreateActivityMutation,
  useGetCompany360Query,
} from '@/store/api/companiesApi';
import { useCreateContactMutation } from '@/store/api/contactsApi';
import { useCreateOpportunityMutation } from '@/store/api/opportunitiesApi';
import { addToast } from '@/store/slices/uiSlice';
import { OpportunityItem, ProjectItem } from '@/types/crm.types';
import {
  POLE_LABELS,
  PROJECT_STATUS_LABELS,
  SECTOR_LABELS,
  ServicePole,
} from '@/types/enums.types';
import { cn } from '@/utils/cn';
import { formatCurrencyHT } from '@/utils/currency.util';
import { formatDateFr } from '@/utils/date.util';

const POLES = Object.keys(POLE_LABELS) as ServicePole[];

function computeProjectProgress(prj: ProjectItem): number {
  if (prj.status === 'COMPLETED') return 100;
  if (prj.status === 'HANDOVER_PENDING') return 15;
  if (prj.status === 'CANCELED') return 0;
  const startMs = new Date(prj.startDate ?? prj.createdAt).getTime();
  const endMs = prj.deadline
    ? new Date(prj.deadline).getTime()
    : startMs + 60 * 24 * 60 * 60 * 1000;
  const ratio = (Date.now() - startMs) / Math.max(1, endMs - startMs);
  return Math.max(15, Math.min(92, Math.round(ratio * 100)));
}

function formatShortDateFr(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function cleanWebsiteDisplay(url: string): string {
  return url.replace(/^https?:\/\//i, '').replace(/\/$/, '');
}

export function CompanyDetailPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = useGetCompany360Query(id ?? '', { skip: !id });
  const company = data?.data;

  const [createActivity, { isLoading: isCreatingNote }] = useCreateActivityMutation();
  const [createContact, { isLoading: isCreatingContact }] = useCreateContactMutation();
  const [createOpportunity, { isLoading: isCreatingOpp }] = useCreateOpportunityMutation();

  const [selectedOpp, setSelectedOpp] = useState<OpportunityItem | null>(null);

  // Modale + Nouvelle note
  const [openNote, setOpenNote] = useState(false);
  const [noteSubject, setNoteSubject] = useState('');
  const [noteContent, setNoteContent] = useState('');

  // Modale + Ajouter interlocuteur
  const [openContact, setOpenContact] = useState(false);
  const [contactFirstName, setContactFirstName] = useState('');
  const [contactLastName, setContactLastName] = useState('');
  const [contactJobTitle, setContactJobTitle] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactDecisionMaker, setContactDecisionMaker] = useState(false);

  // Modale + Nouveau devis (crée une opportunité en Devis envoyé ou Prospection)
  const [openQuoteOpp, setOpenQuoteOpp] = useState(false);
  const [oppTitle, setOppTitle] = useState('');
  const [oppPole, setOppPole] = useState<ServicePole>('DEV_WEB_UX');
  const [oppAmount, setOppAmount] = useState('15000');

  if (isLoading) {
    return (
      <p className="py-12 text-center text-sm text-[#51617A]">
        Chargement de la fiche entreprise...
      </p>
    );
  }

  if (!company) {
    return (
      <p className="py-12 text-center text-sm text-[#A12D42]">
        Entreprise introuvable.
      </p>
    );
  }

  const activeContracts = company.contracts.filter(
    (c) => c.renewalStatus !== 'CHURNED'
  );
  const mrrTma = activeContracts.reduce(
    (sum, c) => sum + Number(c.annualValueHT) / 12,
    0
  );

  const handleAddNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim() && !noteSubject.trim()) return;
    try {
      await createActivity({
        type: 'NOTE',
        subject: noteSubject.trim() || 'Note de suivi',
        content: noteContent.trim() || undefined,
        companyId: company.id,
      }).unwrap();
      setNoteSubject('');
      setNoteContent('');
      setOpenNote(false);
      dispatch(addToast({ title: 'Note ajoutée', variant: 'success' }));
    } catch {
      dispatch(addToast({ title: 'Erreur ajout note', variant: 'destructive' }));
    }
  };

  const handleAddContact = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createContact({
        firstName: contactFirstName.trim(),
        lastName: contactLastName.trim(),
        email: contactEmail.trim(),
        phone: contactPhone.trim() || null,
        jobTitle: contactJobTitle.trim() || null,
        isDecisionMaker: contactDecisionMaker,
        companyId: company.id,
      }).unwrap();
      setContactFirstName('');
      setContactLastName('');
      setContactJobTitle('');
      setContactEmail('');
      setContactPhone('');
      setContactDecisionMaker(false);
      setOpenContact(false);
      dispatch(addToast({ title: 'Interlocuteur ajouté', variant: 'success' }));
    } catch {
      dispatch(
        addToast({
          title: 'Erreur ajout interlocuteur',
          description: 'Vérifiez que cet email n’est pas déjà utilisé.',
          variant: 'destructive',
        })
      );
    }
  };

  const handleCreateOppForCompany = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createOpportunity({
        title: oppTitle.trim(),
        pole: oppPole,
        amountHT: Number(oppAmount),
        stage: 'PROPOSAL_SENT',
        companyId: company.id,
      }).unwrap();
      setOppTitle('');
      setOppAmount('15000');
      setOpenQuoteOpp(false);
      dispatch(addToast({ title: 'Nouveau devis / opportunité créé', variant: 'success' }));
    } catch {
      dispatch(addToast({ title: 'Erreur création devis', variant: 'destructive' }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Fil d'Ariane + En-tête Marie */}
      <div>
        <nav
          aria-label="Fil d'Ariane"
          className="flex items-center gap-1.5 text-[12px] font-medium text-[#51617A]"
        >
          <Link to="/crm/companies" className="font-semibold text-[#254FBB] hover:underline">
            Clients &amp; Contacts
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#64738B]" />
          <span>Fiche entreprise</span>
        </nav>

        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[28px] font-bold leading-tight tracking-tight text-[#172641]">
                {company.name}
              </h1>
              <span
                className={cn(
                  'rounded-[7px] px-2.5 py-1 text-[11.5px] font-semibold',
                  company.isClient
                    ? 'bg-[#E8F7F0] text-[#117158]'
                    : 'bg-[#EAF0FF] text-[#254FBB]'
                )}
              >
                {company.isClient ? 'Client actif' : 'Prospect'}
              </span>
            </div>
            <p className="mt-1 text-[13px] text-[#51617A]">
              {company.sector ? SECTOR_LABELS[company.sector] : 'Secteur non renseigné'}
              {' · '}
              {company.city ? `${company.city}, ` : ''}
              {company.country}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              onClick={() => setOpenQuoteOpp(true)}
              className="h-10 rounded-[9px] bg-[#254FBB] px-4 text-[13px] font-semibold text-white shadow-xs hover:bg-[#1E40A0]"
            >
              <Plus className="h-4 w-4" />
              Nouveau devis
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpenNote(true)}
              className="h-10 rounded-[9px] border-[#DFE6F0] bg-white px-4 text-[13px] font-semibold text-[#172641] hover:bg-[#F3F6FB]"
            >
              <Plus className="h-4 w-4" />
              Nouvelle note
            </Button>
          </div>
        </div>
      </div>

      {/* Grille 2 colonnes asymétriques (6 cartes exactes de Marie) */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Colonne gauche (4 cols) */}
        <div className="space-y-5 lg:col-span-4">
          {/* 1. Chiffres clés */}
          <div className="rounded-[13px] border border-[#DFE6F0] bg-white p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#EAF0FF] text-[#254FBB]">
                <BarChart2 className="h-4 w-4" />
              </span>
              <h2 className="text-[14.5px] font-bold text-[#172641]">Chiffres clés</h2>
            </div>

            <div className="mt-4 grid grid-cols-2 divide-x divide-[#DFE6F0] rounded-[10px] bg-[#F3F6FB] p-4">
              <div className="pr-3">
                <p className="text-[11.5px] font-medium text-[#51617A]">CA total</p>
                <p className="mt-1 text-[17px] font-bold text-[#172641]">
                  {formatCurrencyHT(company.aggregates.totalWonRevenueHT)}
                </p>
              </div>
              <div className="pl-4">
                <p className="text-[11.5px] font-medium text-[#51617A]">MRR TMA</p>
                <p className="mt-1 text-[17px] font-bold text-[#172641]">
                  {Math.round(mrrTma).toLocaleString('fr-FR')} € / mois
                </p>
              </div>
            </div>
          </div>

          {/* 2. Interlocuteurs */}
          <div className="rounded-[13px] border border-[#DFE6F0] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#EAF0FF] text-[#254FBB]">
                  <Users className="h-4 w-4" />
                </span>
                <h2 className="text-[14.5px] font-bold text-[#172641]">Interlocuteurs</h2>
              </div>
              <button
                type="button"
                onClick={() => setOpenContact(true)}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#254FBB] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                Ajouter
              </button>
            </div>

            {company.contacts.length === 0 ? (
              <p className="mt-4 text-xs text-[#64738B]">Aucun interlocuteur enregistré.</p>
            ) : (
              <div className="mt-3 divide-y divide-[#EDF1F7]">
                {company.contacts.map((c) => (
                  <div key={c.id} className="py-3 first:pt-1 last:pb-0">
                    <p className="text-[13px] text-[#172641]">
                      <span className="font-bold">
                        {c.firstName} {c.lastName}
                      </span>
                      {c.jobTitle && (
                        <span className="ml-1.5 text-[12px] text-[#51617A]">
                          {c.jobTitle}
                        </span>
                      )}
                      {c.isDecisionMaker && (
                        <span className="ml-1 text-[12px] font-bold text-[#172641]">
                          (Décideur)
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-[#64738B]">
                      {c.phone ? `${c.phone} · ` : ''}
                      {c.email}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Informations */}
          <div className="rounded-[13px] border border-[#DFE6F0] bg-white p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#EAF0FF] text-[#254FBB]">
                <Info className="h-4 w-4" />
              </span>
              <h2 className="text-[14.5px] font-bold text-[#172641]">Informations</h2>
            </div>

            <dl className="mt-3 divide-y divide-[#EDF1F7] text-[12.5px]">
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-[#51617A]">SIRET</dt>
                <dd className="font-bold text-[#172641]">{company.siret ?? '—'}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-[#51617A]">Site</dt>
                <dd className="truncate font-semibold">
                  {company.website ? (
                    <a
                      href={
                        company.website.startsWith('http')
                          ? company.website
                          : `https://${company.website}`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#254FBB] hover:underline"
                    >
                      {cleanWebsiteDisplay(company.website)}
                    </a>
                  ) : (
                    <span className="font-normal text-[#64738B]">—</span>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5 last:pb-0">
                <dt className="text-[#51617A]">Référent</dt>
                <dd className="font-bold text-[#172641]">
                  {company.owner
                    ? `${company.owner.firstName} ${company.owner.lastName}`
                    : 'Non attribué'}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Colonne droite (8 cols) */}
        <div className="space-y-5 lg:col-span-8">
          {/* 4. Projets & contrats actifs */}
          <div className="rounded-[13px] border border-[#DFE6F0] bg-white p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#EAF0FF] text-[#254FBB]">
                <Folder className="h-4 w-4" />
              </span>
              <h2 className="text-[14.5px] font-bold text-[#172641]">
                Projets &amp; contrats actifs
              </h2>
            </div>

            {company.projects.length === 0 && company.contracts.length === 0 ? (
              <p className="mt-4 text-xs text-[#64738B]">
                Aucun projet ni contrat actif pour cette entreprise.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-[#EDF1F7]">
                {company.projects.map((prj) => {
                  const pct = computeProjectProgress(prj);
                  return (
                    <div
                      key={prj.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1"
                    >
                      <div>
                        <Link
                          to={`/delivery/projects/${prj.id}`}
                          className="text-[13.5px] font-bold text-[#172641] hover:text-[#254FBB] hover:underline"
                        >
                          {prj.name}
                        </Link>
                        <p className="mt-0.5 text-[12px] text-[#64738B]">
                          {formatCurrencyHT(prj.budgetHT)}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-[#E5ECF7] sm:block">
                          <div
                            className="h-full rounded-full bg-[#2854CF]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="rounded-[7px] bg-[#EAF0FF] px-2.5 py-1 text-[11.5px] font-semibold text-[#254FBB]">
                          {PROJECT_STATUS_LABELS[prj.status]} · {pct} %
                        </span>
                      </div>
                    </div>
                  );
                })}

                {company.contracts.map((ctr) => (
                  <div
                    key={ctr.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 last:pb-0"
                  >
                    <div>
                      <p className="text-[13.5px] font-bold text-[#172641]">{ctr.title}</p>
                      <p className="mt-0.5 text-[12px] text-[#64738B]">
                        {Math.round(Number(ctr.annualValueHT) / 12).toLocaleString('fr-FR')} € / mois
                      </p>
                    </div>

                    <span className="rounded-[7px] bg-[#F3F6FB] px-3 py-1 text-[11.5px] font-semibold text-[#51617A]">
                      Renouvellement · {formatDateFr(ctr.endDate)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 5. Opportunités & devis */}
          <div className="rounded-[13px] border border-[#DFE6F0] bg-white p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#EAF0FF] text-[#254FBB]">
                <FileText className="h-4 w-4" />
              </span>
              <h2 className="text-[14.5px] font-bold text-[#172641]">
                Opportunités &amp; devis
              </h2>
            </div>

            {company.opportunities.length === 0 ? (
              <p className="mt-4 text-xs text-[#64738B]">
                Aucune opportunité liée à cette entreprise.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-[#EDF1F7]">
                {company.opportunities.map((opp) => {
                  const stageCfg = MARIE_STAGE_CONFIG[opp.stage];
                  const oppForModal: OpportunityItem = {
                    ...opp,
                    company: {
                      id: company.id,
                      name: company.name,
                      sector: company.sector,
                      size: company.size,
                      isClient: company.isClient,
                    },
                  };
                  return (
                    <button
                      key={opp.id}
                      type="button"
                      onClick={() => setSelectedOpp(oppForModal)}
                      className="flex w-full items-center justify-between gap-3 py-3 text-left transition first:pt-1 last:pb-0 hover:opacity-85"
                    >
                      <div>
                        <p className="text-[13.5px] font-bold text-[#172641]">{opp.title}</p>
                        <p className="mt-0.5 text-[12px] text-[#64738B]">
                          {opp.reference} · {formatCurrencyHT(opp.amountHT)}
                        </p>
                      </div>

                      <span
                        className={cn(
                          'shrink-0 rounded-[7px] px-2.5 py-1 text-[11.5px] font-semibold',
                          stageCfg.badgeClass
                        )}
                      >
                        {stageCfg.modalLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 6. Fil d'activité & notes */}
          <div className="rounded-[13px] border border-[#DFE6F0] bg-white p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#EAF0FF] text-[#254FBB]">
                <Clock className="h-4 w-4" />
              </span>
              <h2 className="text-[14.5px] font-bold text-[#172641]">
                Fil d&apos;activité &amp; notes
              </h2>
            </div>

            {company.activities.length === 0 ? (
              <p className="mt-4 text-xs text-[#64738B]">
                Aucune activité enregistrée pour le moment.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-[#EDF1F7]">
                {company.activities.slice(0, 10).map((act) => (
                  <div
                    key={act.id}
                    className="flex items-start gap-4 py-3 first:pt-1 last:pb-0"
                  >
                    <span className="mt-0.5 shrink-0 rounded-[6px] bg-[#EAF0FF] px-2.5 py-1 text-[11px] font-semibold text-[#254FBB]">
                      {formatShortDateFr(act.occurredAt)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-bold text-[#172641]">
                        {act.author.firstName} {act.author.lastName}
                      </p>
                      <p className="mt-0.5 text-[12.5px] text-[#51617A]">
                        {act.content || act.subject}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modale Détail d'opportunité */}
      <OpportunityDetailModal
        opportunity={selectedOpp}
        onClose={() => setSelectedOpp(null)}
      />

      {/* Modale + Nouvelle note */}
      <Dialog open={openNote} onOpenChange={setOpenNote}>
        <DialogContent className="sm:max-w-[440px] rounded-[15px] border-[#DFE6F0]">
          <DialogHeader>
            <DialogTitle className="text-[18px] font-bold text-[#172641]">
              Nouvelle note — {company.name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddNote} className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#51617A]">Objet</label>
              <Input
                value={noteSubject}
                onChange={(e) => setNoteSubject(e.target.value)}
                placeholder="Ex. Appel de suivi devis SEO"
                className="rounded-[9px] border-[#DFE6F0]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#51617A]">Note *</label>
              <Textarea
                rows={4}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Saisissez votre compte-rendu..."
                required
                className="rounded-[9px] border-[#DFE6F0]"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpenNote(false)}
                className="rounded-[9px] border-[#DFE6F0]"
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={isCreatingNote}
                className="rounded-[9px] bg-[#254FBB] text-white hover:bg-[#1E40A0]"
              >
                Enregistrer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modale + Ajouter interlocuteur */}
      <Dialog open={openContact} onOpenChange={setOpenContact}>
        <DialogContent className="sm:max-w-[440px] rounded-[15px] border-[#DFE6F0]">
          <DialogHeader>
            <DialogTitle className="text-[18px] font-bold text-[#172641]">
              Ajouter un interlocuteur
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddContact} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">Prénom *</label>
                <Input
                  value={contactFirstName}
                  onChange={(e) => setContactFirstName(e.target.value)}
                  required
                  className="rounded-[9px] border-[#DFE6F0]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">Nom *</label>
                <Input
                  value={contactLastName}
                  onChange={(e) => setContactLastName(e.target.value)}
                  required
                  className="rounded-[9px] border-[#DFE6F0]"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#51617A]">Fonction</label>
              <Input
                value={contactJobTitle}
                onChange={(e) => setContactJobTitle(e.target.value)}
                placeholder="Ex. Dirigeant, Resp. Marketing"
                className="rounded-[9px] border-[#DFE6F0]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">Email *</label>
                <Input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  required
                  className="rounded-[9px] border-[#DFE6F0]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">Téléphone</label>
                <Input
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="06 12 34 56 78"
                  className="rounded-[9px] border-[#DFE6F0]"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-[#51617A]">
              <input
                type="checkbox"
                checked={contactDecisionMaker}
                onChange={(e) => setContactDecisionMaker(e.target.checked)}
              />
              Décideur principal
            </label>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpenContact(false)}
                className="rounded-[9px] border-[#DFE6F0]"
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={isCreatingContact}
                className="rounded-[9px] bg-[#254FBB] text-white hover:bg-[#1E40A0]"
              >
                Ajouter
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modale + Nouveau devis */}
      <Dialog open={openQuoteOpp} onOpenChange={setOpenQuoteOpp}>
        <DialogContent className="sm:max-w-[440px] rounded-[15px] border-[#DFE6F0]">
          <DialogHeader>
            <DialogTitle className="text-[18px] font-bold text-[#172641]">
              Nouveau devis — {company.name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateOppForCompany} className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#51617A]">
                Intitulé de la prestation *
              </label>
              <Input
                value={oppTitle}
                onChange={(e) => setOppTitle(e.target.value)}
                placeholder="Ex. Campagne SEO Q1 2027"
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
                  value={oppAmount}
                  onChange={(e) => setOppAmount(e.target.value)}
                  required
                  className="rounded-[9px] border-[#DFE6F0]"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpenQuoteOpp(false)}
                className="rounded-[9px] border-[#DFE6F0]"
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={isCreatingOpp}
                className="rounded-[9px] bg-[#254FBB] text-white hover:bg-[#1E40A0]"
              >
                Créer le devis
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
