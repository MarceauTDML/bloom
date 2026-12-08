import { FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { AppDispatch } from '@/store';
import { useGetDirectoryQuery } from '@/store/api/authApi';
import { useCreateTicketMutation } from '@/store/api/ticketsApi';
import { addToast } from '@/store/slices/uiSlice';
import { TICKET_PRIORITY_LABELS, TicketPriority } from '@/types/enums.types';

interface TicketDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
}

const PRIORITIES: readonly TicketPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

export function TicketDrawer({ open, onOpenChange, projectId }: TicketDrawerProps) {
  const dispatch = useDispatch<AppDispatch>();
  const [createTicket, { isLoading }] = useCreateTicketMutation();
  const deliveryDirectory = useGetDirectoryQuery({ role: 'DELIVERY' });

  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('MEDIUM');
  const [assignedToId, setAssignedToId] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createTicket({
        projectId,
        subject: subject.trim(),
        description: description.trim(),
        priority,
        assignedToId: assignedToId || null,
      }).unwrap();
      setSubject('');
      setDescription('');
      dispatch(addToast({ title: 'Ticket support créé', variant: 'success' }));
      onOpenChange(false);
    } catch {
      dispatch(
        addToast({
          title: 'Erreur',
          description: 'Impossible de créer le ticket.',
          variant: 'destructive',
        })
      );
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Nouveau ticket support / réclamation</SheetTitle>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium">Sujet *</label>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Ex: Correction tracking GA4 / Mise à jour SSL"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium">Priorité</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TicketPriority)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {TICKET_PRIORITY_LABELS[p]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium">Collaborateur Delivery assigné</label>
            <select
              value={assignedToId}
              onChange={(e) => setAssignedToId(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">Chef de projet par défaut</option>
              {(deliveryDirectory.data?.data ?? []).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.firstName} {u.lastName} — {u.jobTitle}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium">Description détaillée *</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Création...' : 'Créer le ticket'}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
