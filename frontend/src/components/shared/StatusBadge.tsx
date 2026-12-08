import { Badge } from '@/components/ui/badge';
import {
  LEAD_STATUS_LABELS,
  PROJECT_STATUS_LABELS,
  QUOTE_STATUS_LABELS,
  RENEWAL_STATUS_LABELS,
  STAGE_LABELS,
  TICKET_PRIORITY_LABELS,
  TICKET_STATUS_LABELS,
} from '@/types/enums.types';

interface StatusBadgeProps {
  kind: 'lead' | 'stage' | 'quote' | 'project' | 'ticketStatus' | 'ticketPriority' | 'renewal';
  value: string;
}

export function StatusBadge({ kind, value }: StatusBadgeProps) {
  let label = value;
  let variant: 'default' | 'secondary' | 'destructive' | 'success' | 'warning' | 'info' | 'outline' =
    'secondary';

  if (kind === 'lead') {
    label = LEAD_STATUS_LABELS[value as keyof typeof LEAD_STATUS_LABELS] ?? value;
    if (value === 'NEW') variant = 'info';
    else if (value === 'QUALIFYING') variant = 'warning';
    else if (value === 'QUALIFIED') variant = 'success';
    else if (value === 'DISQUALIFIED') variant = 'destructive';
  } else if (kind === 'stage') {
    label = STAGE_LABELS[value as keyof typeof STAGE_LABELS] ?? value;
    if (value === 'WON') variant = 'success';
    else if (value === 'LOST') variant = 'destructive';
    else if (value === 'NEGOTIATION') variant = 'warning';
    else if (value === 'PROPOSAL_SENT') variant = 'info';
  } else if (kind === 'quote') {
    label = QUOTE_STATUS_LABELS[value as keyof typeof QUOTE_STATUS_LABELS] ?? value;
    if (value === 'ACCEPTED') variant = 'success';
    else if (value === 'SENT') variant = 'info';
    else if (value === 'REJECTED' || value === 'EXPIRED') variant = 'destructive';
  } else if (kind === 'project') {
    label = PROJECT_STATUS_LABELS[value as keyof typeof PROJECT_STATUS_LABELS] ?? value;
    if (value === 'HANDOVER_PENDING') variant = 'warning';
    else if (value === 'IN_PROGRESS') variant = 'info';
    else if (value === 'COMPLETED') variant = 'success';
    else if (value === 'CANCELED') variant = 'destructive';
  } else if (kind === 'ticketStatus') {
    label = TICKET_STATUS_LABELS[value as keyof typeof TICKET_STATUS_LABELS] ?? value;
    if (value === 'OPEN') variant = 'destructive';
    else if (value === 'IN_PROGRESS' || value === 'WAITING_CLIENT') variant = 'warning';
    else if (value === 'RESOLVED' || value === 'CLOSED') variant = 'success';
  } else if (kind === 'ticketPriority') {
    label = TICKET_PRIORITY_LABELS[value as keyof typeof TICKET_PRIORITY_LABELS] ?? value;
    if (value === 'URGENT' || value === 'HIGH') variant = 'destructive';
    else if (value === 'MEDIUM') variant = 'warning';
    else variant = 'outline';
  } else if (kind === 'renewal') {
    label = RENEWAL_STATUS_LABELS[value as keyof typeof RENEWAL_STATUS_LABELS] ?? value;
    if (value === 'ALERT_TRIGGERED') variant = 'destructive';
    else if (value === 'PROPOSAL_SENT') variant = 'warning';
    else if (value === 'RENEWED') variant = 'success';
    else if (value === 'ACTIVE') variant = 'info';
  }

  return <Badge variant={variant}>{label}</Badge>;
}
