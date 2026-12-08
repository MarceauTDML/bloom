import { DragEvent, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { KanbanColumnData, OpportunityItem } from '@/types/crm.types';
import { OpportunityStage, STAGE_LABELS } from '@/types/enums.types';
import { formatCompactEur } from '@/utils/currency.util';
import { cn } from '@/utils/cn';
import { OpportunityCard } from './OpportunityCard';

interface KanbanColumnProps {
  column: KanbanColumnData;
  canEdit: boolean;
  onMoveStage: (opp: OpportunityItem, targetStage: OpportunityStage) => void;
  onDropOpportunityId: (oppId: string, targetStage: OpportunityStage) => void;
}

export function KanbanColumn({
  column,
  canEdit,
  onMoveStage,
  onDropOpportunityId,
}: KanbanColumnProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (!canEdit) return;
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    if (!canEdit) return;
    e.preventDefault();
    setIsDragOver(false);
    const oppId = e.dataTransfer.getData('text/plain');
    if (oppId) {
      onDropOpportunityId(oppId, column.stage);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
      className={cn(
        'flex min-w-[248px] flex-1 flex-col rounded-lg border border-[#E5E5E5] bg-[#FAFAFB] p-3 transition-colors',
        isDragOver && 'border-[#0176D3] bg-[#EEF4FF]/60'
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-slate-900">{STAGE_LABELS[column.stage]}</p>
          <p className="text-xs text-muted-foreground">
            {formatCompactEur(column.totalAmountHT)} • pondéré {formatCompactEur(column.weightedAmountHT)}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {column.overdueCount > 0 && (
            <Badge variant="destructive">{column.overdueCount}</Badge>
          )}
          <Badge variant="secondary">{column.count}</Badge>
        </div>
      </div>

      <div className="flex max-h-[65vh] flex-col gap-2.5 overflow-y-auto pr-1">
        {column.items.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">Aucune opportunité</p>
        ) : (
          column.items.map((opp) => (
            <OpportunityCard
              key={opp.id}
              opportunity={opp}
              canEdit={canEdit}
              onMoveStage={onMoveStage}
            />
          ))
        )}
      </div>
    </div>
  );
}
