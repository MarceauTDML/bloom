import { Link } from 'react-router-dom';
import { ArrowUpRight, X } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { OpportunityItem } from '@/types/crm.types';
import { OpportunityStage, POLE_LABELS } from '@/types/enums.types';
import { cn } from '@/utils/cn';
import { formatCurrencyHT } from '@/utils/currency.util';
import { formatDateFr } from '@/utils/date.util';

interface OpportunityDetailModalProps {
  opportunity: OpportunityItem | null;
  onClose: () => void;
}

export const MARIE_STAGE_CONFIG: Record<
  OpportunityStage,
  { label: string; modalLabel: string; badgeClass: string }
> = {
  PROSPECTION: {
    label: 'Prospection',
    modalLabel: 'Prospection',
    badgeClass: 'bg-[#EAF0FF] text-[#254FBB]',
  },
  QUALIFICATION: {
    label: 'Demande de proposition',
    modalLabel: 'Demande de proposition',
    badgeClass: 'bg-[#EFEAFF] text-[#5941A1]',
  },
  PROPOSAL_SENT: {
    label: 'Devis envoyé',
    modalLabel: 'Devis envoyé',
    badgeClass: 'bg-[#FFF1DF] text-[#994D14]',
  },
  NEGOTIATION: {
    label: 'Devis envoyé',
    modalLabel: 'En négociation',
    badgeClass: 'bg-[#FFF1DF] text-[#994D14]',
  },
  WON: {
    label: 'Gagné',
    modalLabel: 'Gagné',
    badgeClass: 'bg-[#E8F7F0] text-[#117158]',
  },
  LOST: {
    label: 'Perdu',
    modalLabel: 'Perdu',
    badgeClass: 'bg-[#FBEAF0] text-[#A12D42]',
  },
};

export function formatOpportunityAmount(amountHT: string | number): string {
  const num = Number(amountHT);
  if (!Number.isFinite(num) || num <= 0) return 'À chiffrer';
  return formatCurrencyHT(num);
}

export function resolveOpportunityContext(opp: OpportunityItem): string {
  if (opp.commercialSummary && opp.commercialSummary.trim().length > 0) {
    return opp.commercialSummary.trim();
  }
  if (opp.stage === 'WON') {
    const projectLabel = opp.project?.name ?? opp.project?.reference ?? opp.title;
    return `L’opportunité est gagnée. Le projet ${projectLabel} est suivi dans la fiche entreprise.`;
  }
  if (opp.stage === 'LOST') {
    return opp.lostReason
      ? `L’opportunité est clôturée comme perdue (${opp.lostReason}).`
      : 'L’opportunité est clôturée comme perdue.';
  }
  if (opp.stage === 'NEGOTIATION') {
    return `Le devis a été envoyé pour le pôle ${POLE_LABELS[opp.pole]}. Le client échange actuellement sur l’ajustement du périmètre ou du budget.`;
  }
  if (opp.stage === 'PROPOSAL_SENT') {
    return opp.lastContactedAt
      ? `Proposition commerciale transmise (${POLE_LABELS[opp.pole]}). Dernier contact le ${formatDateFr(opp.lastContactedAt)}.`
      : `Proposition commerciale transmise pour le pôle ${POLE_LABELS[opp.pole]}.`;
  }
  if (opp.stage === 'QUALIFICATION') {
    return `Demande de proposition en cours de cadrage sur le pôle ${POLE_LABELS[opp.pole]}. Le montant est une estimation.`;
  }
  return `Opportunité en phase de découverte (${POLE_LABELS[opp.pole]}) pour qualifier le besoin du prospect.`;
}

export function resolveOpportunityNextStep(opp: OpportunityItem): {
  heading: string;
  body: string;
} {
  if (opp.stage === 'LOST') {
    return {
      heading: 'Clôture',
      body: opp.lostReason
        ? `Motif de perte : ${opp.lostReason}.`
        : 'Motif de perte non renseigné.',
    };
  }
  if (opp.stage === 'WON') {
    return {
      heading: 'Prochaine étape',
      body: 'Consulter le suivi du projet dans la fiche entreprise.',
    };
  }
  if (opp.stage === 'NEGOTIATION') {
    return {
      heading: 'Prochaine étape',
      body: opp.nextFollowUpAt
        ? `Présenter une version ajustée du devis (relance prévue le ${formatDateFr(opp.nextFollowUpAt)}).`
        : 'Présenter une version ajustée du devis.',
    };
  }
  if (opp.stage === 'PROPOSAL_SENT') {
    return {
      heading: 'Prochaine étape',
      body: opp.nextFollowUpAt
        ? `Relance prévue le ${formatDateFr(opp.nextFollowUpAt)} pour confirmer la validation.`
        : 'Effectuer le suivi du devis envoyé.',
    };
  }
  if (opp.stage === 'QUALIFICATION') {
    return {
      heading: 'Prochaine étape',
      body: 'Valider le périmètre et finaliser le chiffrage avant l’envoi de la proposition.',
    };
  }
  return {
    heading: 'Prochaine étape',
    body: 'Planifier le rendez-vous de découverte et confirmer le besoin.',
  };
}

export function OpportunityDetailModal({
  opportunity,
  onClose,
}: OpportunityDetailModalProps) {
  if (!opportunity) return null;

  const stageCfg = MARIE_STAGE_CONFIG[opportunity.stage];
  const contextText = resolveOpportunityContext(opportunity);
  const nextStep = resolveOpportunityNextStep(opportunity);

  return (
    <Dialog open={Boolean(opportunity)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-[456px] rounded-[15px] border border-[#DFE6F0] bg-white p-6 shadow-xl [&>button]:hidden">
        <DialogTitle className="sr-only">
          Détail de l&apos;opportunité {opportunity.title}
        </DialogTitle>

        {/* En-tête du détail */}
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#254FBB]">
            DÉTAIL DE L&apos;OPPORTUNITÉ
            {opportunity.reference ? `  /  ${opportunity.reference}` : ''}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#F3F6FB] text-[#51617A] transition hover:bg-[#EAF0FF] hover:text-[#172641]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Titre + Entreprise */}
        <div className="mt-3">
          <h2 className="text-[22px] font-bold leading-snug tracking-tight text-[#172641]">
            {opportunity.title}
          </h2>
          <p className="mt-1 text-[13.5px] text-[#51617A]">
            {opportunity.company.name}
          </p>
        </div>

        {/* Encadré Montant & Étape */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded-[9px] bg-[#F3F6FB] px-4 py-3">
          <div>
            <p className="text-[11.5px] font-medium text-[#51617A]">Montant</p>
            <p className="mt-0.5 text-[16px] font-bold text-[#172641]">
              {formatOpportunityAmount(opportunity.amountHT)}
            </p>
          </div>
          <span
            className={cn(
              'rounded-[7px] px-3 py-1.5 text-[12px] font-semibold',
              stageCfg.badgeClass
            )}
          >
            {stageCfg.modalLabel}
          </span>
        </div>

        {/* Contexte */}
        <div className="mt-5">
          <h3 className="text-[13px] font-bold text-[#172641]">Contexte</h3>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#51617A]">
            {contextText}
          </p>
        </div>

        <div className="my-4 h-px bg-[#DFE6F0]" />

        {/* Prochaine étape ou Clôture */}
        <div>
          <h3 className="text-[13px] font-bold text-[#172641]">{nextStep.heading}</h3>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#51617A]">
            {nextStep.body}
          </p>
        </div>

        {/* Lien discret vers la fiche complète (devis PDF / transition WON) */}
        <div className="mt-5 flex items-center justify-end border-t border-[#EDF1F7] pt-3">
          <Link
            to={`/sales/opportunities/${opportunity.id}`}
            onClick={onClose}
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#254FBB] hover:underline"
          >
            Ouvrir la fiche complète (devis &amp; suivi)
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
}
