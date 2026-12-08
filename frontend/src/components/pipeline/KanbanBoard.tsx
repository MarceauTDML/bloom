import { DragEvent, useState } from 'react';
import { KanbanColumnData, OpportunityItem } from '@/types/crm.types';
import { OpportunityStage } from '@/types/enums.types';
import { KanbanColumn, VisualKanbanColumn } from './KanbanColumn';

interface KanbanBoardProps {
  columns: KanbanColumnData[];
  canEdit: boolean;
  onMoveStage: (opp: OpportunityItem, targetStage: OpportunityStage) => void;
  onSelectOpportunity: (opp: OpportunityItem) => void;
}

export function KanbanBoard({
  columns,
  canEdit,
  onMoveStage,
  onSelectOpportunity,
}: KanbanBoardProps) {
  const [dragged, setDragged] = useState<OpportunityItem | null>(null);

  const byStage = (stage: OpportunityStage): OpportunityItem[] =>
    columns.find((c) => c.stage === stage)?.items ?? [];

  // Les 5 colonnes exactes du Figma de Marie
  const visualColumns: VisualKanbanColumn[] = [
    {
      key: 'PROSPECTION',
      label: 'Prospection',
      dropStage: 'PROSPECTION',
      bgClass: 'bg-[#EEF3FC]',
      titleClass: 'text-[#254FBB]',
      countClass: 'text-[#254FBB]',
      items: byStage('PROSPECTION'),
    },
    {
      key: 'QUALIFICATION',
      label: 'Demande de proposition',
      dropStage: 'QUALIFICATION',
      bgClass: 'bg-[#F2EFFA]',
      titleClass: 'text-[#5941A1]',
      countClass: 'text-[#5941A1]',
      items: byStage('QUALIFICATION'),
    },
    {
      key: 'PROPOSAL_SENT',
      label: 'Devis envoyé',
      dropStage: 'PROPOSAL_SENT',
      bgClass: 'bg-[#FAF4EC]',
      titleClass: 'text-[#994D14]',
      countClass: 'text-[#994D14]',
      items: [...byStage('PROPOSAL_SENT'), ...byStage('NEGOTIATION')],
    },
    {
      key: 'WON',
      label: 'Gagné',
      dropStage: 'WON',
      bgClass: 'bg-[#EBF5F0]',
      titleClass: 'text-[#117158]',
      countClass: 'text-[#117158]',
      items: byStage('WON'),
    },
    {
      key: 'LOST',
      label: 'Perdu',
      dropStage: 'LOST',
      bgClass: 'bg-[#F8EFF3]',
      titleClass: 'text-[#A12D42]',
      countClass: 'text-[#A12D42]',
      items: byStage('LOST'),
    },
  ];

  const handleDragStart = (e: DragEvent<HTMLDivElement>, opp: OpportunityItem) => {
    setDragged(opp);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', opp.id);
  };

  const handleDropOnStage = (targetStage: OpportunityStage) => {
    if (!dragged) return;
    if (dragged.stage !== targetStage) {
      onMoveStage(dragged, targetStage);
    }
    setDragged(null);
  };

  return (
    <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-5">
      {visualColumns.map((col) => (
        <KanbanColumn
          key={col.key}
          column={col}
          canEdit={canEdit}
          onDragStartCard={handleDragStart}
          onDropOnStage={handleDropOnStage}
          onSelectCard={onSelectOpportunity}
        />
      ))}
    </div>
  );
}
