import { DragEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { formatOpportunityAmount } from '@/components/pipeline/OpportunityDetailModal';
import { OpportunityItem } from '@/types/crm.types';
import { cn } from '@/utils/cn';
import { formatDateFr } from '@/utils/date.util';

interface OpportunityCardProps {
  opportunity: OpportunityItem;
  draggable: boolean;
  onDragStart: (e: DragEvent<HTMLDivElement>, opp: OpportunityItem) => void;
  onSelect: (opp: OpportunityItem) => void;
}

export function resolveOpportunityFollowUpSummary(opp: OpportunityItem): string {
  if (opp.stage === 'LOST') {
    return opp.lostReason?.trim() || 'Opportunité non retenue';
  }
  if (opp.stage === 'WON') {
    return opp.project?.name
      ? `Projet ${opp.project.name}`
      : 'Projet transmis au Delivery';
  }
  if (opp.stage === 'NEGOTIATION') {
    return opp.isOverdueFollowUp
      ? 'Relance à effectuer'
      : 'Périmètre à ajuster';
  }
  if (opp.stage === 'PROPOSAL_SENT') {
    if (opp.isOverdueFollowUp) return 'Relance en retard';
    return opp.nextFollowUpAt
      ? `Relance le ${formatDateFr(opp.nextFollowUpAt)}`
      : 'Devis envoyé';
  }
  if (opp.stage === 'QUALIFICATION') {
    return Number(opp.amountHT) > 0 ? 'Chiffrage à finaliser' : 'Périmètre à cadrer';
  }
  return opp.lastContactedAt ? 'Prise de contact' : 'Découverte à planifier';
}

export function OpportunityCard({
  opportunity,
  draggable,
  onDragStart,
  onSelect,
}: OpportunityCardProps) {
  const followUpText = resolveOpportunityFollowUpSummary(opportunity);
  const isLost = opportunity.stage === 'LOST';
  const isNegotiation = opportunity.stage === 'NEGOTIATION';

  return (
    <div
      draggable={draggable}
      onDragStart={(e) => onDragStart(e, opportunity)}
      onClick={() => onSelect(opportunity)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(opportunity);
        }
      }}
      className={cn(
        'group rounded-[10px] border border-[#DFE6F0]/90 bg-white p-3.5 text-left shadow-2xs transition hover:border-[#254FBB]/40 hover:shadow-xs',
        draggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-bold leading-snug text-[#172641] group-hover:text-[#254FBB]">
          {opportunity.title}
        </p>
        <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#254FBB]" />
      </div>

      <p className="mt-1 truncate text-[11.5px] text-[#64738B]">
        {opportunity.company.name}
      </p>

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <p className="text-[12.5px] font-bold text-[#172641]">
          {formatOpportunityAmount(opportunity.amountHT)}
        </p>
        {isNegotiation && (
          <span className="rounded-[5px] bg-[#FFF1DF] px-2 py-0.5 text-[10.5px] font-semibold text-[#994D14]">
            Négociation
          </span>
        )}
      </div>

      <p
        className={cn(
          'mt-1.5 truncate text-[11.5px]',
          isLost ? 'font-medium text-[#A12D42]' : 'text-[#64738B]'
        )}
      >
        {followUpText}
      </p>
    </div>
  );
}
