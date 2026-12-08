import { KanbanColumnData, OpportunityItem } from '@/types/crm.types';
import { OpportunityStage } from '@/types/enums.types';
import { KanbanColumn } from './KanbanColumn';

interface KanbanBoardProps {
  columns: KanbanColumnData[];
  canEdit: boolean;
  onMoveStage: (opp: OpportunityItem, targetStage: OpportunityStage) => void;
}

export function KanbanBoard({ columns, canEdit, onMoveStage }: KanbanBoardProps) {
  const allItems = columns.flatMap((c) => c.items);

  const handleDropOpportunityId = (oppId: string, targetStage: OpportunityStage) => {
    const found = allItems.find((o) => o.id === oppId);
    if (found && found.stage !== targetStage) {
      onMoveStage(found, targetStage);
    }
  };

  return (
    <div className="flex gap-3 overflow-x-auto pb-4">
      {columns.map((column) => (
        <KanbanColumn
          key={column.stage}
          column={column}
          canEdit={canEdit}
          onMoveStage={onMoveStage}
          onDropOpportunityId={handleDropOpportunityId}
        />
      ))}
    </div>
  );
}
