import { FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/hooks/usePermissions';
import { AppDispatch } from '@/store';
import { useGetTicketsQuery, useResolveTicketMutation } from '@/store/api/ticketsApi';
import { addToast } from '@/store/slices/uiSlice';
import { TicketItem } from '@/types/crm.types';
import { TICKET_STATUS_LABELS, TicketStatus } from '@/types/enums.types';
import { formatDateFr } from '@/utils/date.util';

const STATUSES: readonly (TicketStatus | 'ALL')[] = [
  'ALL',
  'OPEN',
  'IN_PROGRESS',
  'WAITING_CLIENT',
  'RESOLVED',
];

export function TicketsBoardPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { canResolveTicket } = usePermissions();
  const [statusFilter, setStatusFilter] = useState<TicketStatus | 'ALL'>('ALL');
  const [resolvingTicket, setResolvingTicket] = useState<TicketItem | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');

  const { data, isLoading } = useGetTicketsQuery({
    page: 1,
    limit: 50,
    status: statusFilter === 'ALL' ? undefined : statusFilter,
  });

  const [resolveTicket, { isLoading: isResolving }] = useResolveTicketMutation();

  const handleResolveSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!resolvingTicket) return;
    try {
      await resolveTicket({
        id: resolvingTicket.id,
        resolutionNote: resolutionNote.trim(),
      }).unwrap();
      setResolutionNote('');
      setResolvingTicket(null);
      dispatch(addToast({ title: 'Ticket résolu', variant: 'success' }));
    } catch {
      dispatch(addToast({ title: 'Erreur résolution', variant: 'destructive' }));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tickets Support & Réclamations SLA"
        description="Suivi des demandes techniques, anomalies et évolutions clients."
      />

      <div className="flex flex-wrap gap-1.5">
        {STATUSES.map((st) => (
          <Button
            key={st}
            size="sm"
            variant={statusFilter === st ? 'default' : 'outline'}
            onClick={() => setStatusFilter(st)}
          >
            {st === 'ALL' ? 'Tous' : TICKET_STATUS_LABELS[st]}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ticket</TableHead>
                <TableHead>Projet / Client</TableHead>
                <TableHead>Priorité</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>SLA</TableHead>
                <TableHead>Assigné à</TableHead>
                {canResolveTicket && <TableHead className="text-right">Action</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    Chargement...
                  </TableCell>
                </TableRow>
              ) : (
                (data?.data ?? []).map((tck) => (
                  <TableRow key={tck.id}>
                    <TableCell>
                      <p className="font-semibold text-slate-900">
                        {tck.reference} — {tck.subject}
                      </p>
                      <p className="line-clamp-1 text-xs text-muted-foreground">{tck.description}</p>
                    </TableCell>
                    <TableCell className="text-xs">
                      {tck.project ? (
                        <Link
                          to={`/delivery/projects/${tck.project.id}`}
                          className="font-medium text-emerald-800 hover:underline"
                        >
                          {tck.project.reference} • {tck.project.company?.name ?? ''}
                        </Link>
                      ) : tck.company ? (
                        <Link
                          to={`/crm/companies/${tck.company.id}`}
                          className="font-medium text-[#0176D3] hover:underline"
                        >
                          {tck.company.name}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge kind="ticketPriority" value={tck.priority} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge kind="ticketStatus" value={tck.status} />
                    </TableCell>
                    <TableCell className="text-xs">{formatDateFr(tck.slaDeadline)}</TableCell>
                    <TableCell className="text-xs">
                      {tck.assignedTo
                        ? `${tck.assignedTo.firstName} ${tck.assignedTo.lastName}`
                        : '—'}
                    </TableCell>
                    {canResolveTicket && (
                      <TableCell className="text-right">
                        {tck.status !== 'RESOLVED' && tck.status !== 'CLOSED' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setResolvingTicket(tck)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Résoudre
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={Boolean(resolvingTicket)} onOpenChange={(o) => !o && setResolvingTicket(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Résoudre le ticket {resolvingTicket?.reference}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleResolveSubmit} className="space-y-3">
            <Textarea
              value={resolutionNote}
              onChange={(e) => setResolutionNote(e.target.value)}
              placeholder="Décrivez le correctif appliqué..."
              rows={4}
              required
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setResolvingTicket(null)}>
                Annuler
              </Button>
              <Button type="submit" disabled={isResolving}>
                Confirmer la résolution
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
