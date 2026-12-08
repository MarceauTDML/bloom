import { DragEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { OpportunityItem } from '@/types/crm.types';
import { OpportunityStage, POLE_LABELS, STAGE_LABELS } from '@/types/enums.types';
import { formatCurrencyHT } from '@/utils/currency.util';
import { formatDateFr } from '@/utils/date.util';

interface OpportunityCardProps {
  opportunity: OpportunityItem;
  canEdit: boolean;
  onMoveStage: (opp: OpportunityItem, targetStage: OpportunityStage) => void;
}

const OPEN_STAGES: readonly OpportunityStage[] = [
  'PROSPECTION',
  'QUALIFICATION',
  'PROPOSAL_SENT',
  'NEGOTIATION',
  'WON',
  'LOST',
];

export function OpportunityCard({ opportunity, canEdit, onMoveStage }: OpportunityCardProps) {
  const handleDragStart = (e: DragEvent<HTMLDivElement>) => {
    if (!canEdit || opportunity.stage === 'WON') return;
    e.dataTransfer.setData('text/plain', opportunity.id);
  };

  return (
    <div
      draggable={canEdit && opportunity.stage !== 'WON'}
      onDragStart={handleDragStart}
      className="rounded-lg border border-[#E5E5E5] bg-white p-3.5 shadow-xs transition hover:border-[#0176D3]"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-mono font-semibold text-[#5C5C5C]">
          {opportunity.reference}
        </span>
        {opportunity.isOverdueFollowUp && (
          <Badge variant="destructive" className="gap-1 px-1.5 py-0 text-[10px]">
            <AlertCircle className="h-3 w-3" />
            Relance
          </Badge>
        )}
      </div>

      <Link
        to={`/sales/opportunities/${opportunity.id}`}
        className="mt-1.5 block text-[13px] font-semibold text-[#181818] hover:text-[#0176D3]"
      >
        {opportunity.title}
      </Link>

      <Link
        to={`/crm/companies/${opportunity.company.id}`}
        className="mt-0.5 block text-xs text-muted-foreground hover:underline"
      >
        {opportunity.company.name}
      </Link>

      <div className="mt-3 flex items-center justify-between text-xs">
        <span className="font-bold text-slate-900">{formatCurrencyHT(opportunity.amountHT)}</span>
        <Badge variant="outline">{opportunity.probability}%</Badge>
      </div>

      <p className="mt-1.5 text-[11px] text-muted-foreground">
        {POLE_LABELS[opportunity.pole]} • {opportunity.owner.firstName} {opportunity.owner.lastName}
      </p>

      {opportunity.nextFollowUpAt && opportunity.stage !== 'WON' && opportunity.stage !== 'LOST' && (
        <p
          className={`mt-1 text-[11px] ${
            opportunity.isOverdueFollowUp ? 'font-semibold text-red-600' : 'text-muted-foreground'
          }`}
        >
          Relance : {formatDateFr(opportunity.nextFollowUpAt)}
        </p>
      )}

      {canEdit && opportunity.stage !== 'WON' && (
        <div className="mt-3 flex items-center gap-1.5 border-t pt-2">
          <ArrowRight className="h-3 w-3 text-muted-foreground" />
          <select
            aria-label="Changer d'étape"
            value={opportunity.stage}
            onChange={(e) => onMoveStage(opportunity, e.target.value as OpportunityStage)}
            className="h-7 w-full rounded border border-input bg-slate-50 px-2 text-xs"
          >
            {OPEN_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {STAGE_LABELS[stage]}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
