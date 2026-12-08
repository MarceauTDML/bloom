import { DragEvent, useState } from 'react';
import { OpportunityItem } from '@/types/crm.types';
import { OpportunityStage } from '@/types/enums.types';
import { cn } from '@/utils/cn';
import { OpportunityCard } from './OpportunityCard';

export interface VisualKanbanColumn {
  key: string;
  label: string;
  dropStage: OpportunityStage;
  bgClass: string;
  titleClass: string;
  countClass: string;
  items: OpportunityItem[];
}

interface KanbanColumnProps {
  column: VisualKanbanColumn;
  canEdit: boolean;
  onDragStartCard: (e: DragEvent<HTMLDivElement>, opp: OpportunityItem) => void;
  onDropOnStage: (targetStage: OpportunityStage) => void;
  onSelectCard: (opp: OpportunityItem) => void;
}

export function KanbanColumn({
  column,
  canEdit,
  onDragStartCard,
  onDropOnStage,
  onSelectCard,
}: KanbanColumnProps) {
  const [isOver, setIsOver] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (!canEdit) return;
    e.preventDefault();
    setIsOver(true);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    if (!canEdit) return;
    e.preventDefault();
    setIsOver(false);
    onDropOnStage(column.dropStage);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={() => setIsOver(false)}
      onDrop={handleDrop}
      className={cn(
        'flex min-h-[420px] flex-col rounded-[12px] p-3 transition-all',
        column.bgClass,
        isOver && 'ring-2 ring-[#254FBB]/40'
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2 px-0.5">
        <h3 className={cn('text-[12.5px] font-bold', column.titleClass)}>
          {column.label}
        </h3>
        <span
          className={cn(
            'inline-flex h-6 min-w-6 items-center justify-center rounded-[6px] bg-white px-2 text-[11px] font-bold shadow-2xs',
            column.countClass
          )}
        >
          {column.items.length}
        </span>
      </div>

      <div className="flex-1 space-y-2.5">
        {column.items.length === 0 ? (
          <p className="rounded-[10px] border border-dashed border-[#CFDAEE] py-8 text-center text-[11.5px] text-[#64738B]">
            Aucune opportunité
          </p>
        ) : (
          column.items.map((opp) => (
            <OpportunityCard
              key={opp.id}
              opportunity={opp}
              draggable={canEdit}
              onDragStart={onDragStartCard}
              onSelect={onSelectCard}
            />
          ))
        )}
      </div>
    </div>
  );
}
