import { FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AppDispatch } from '@/store';
import { useCreateQuoteMutation, useSendQuoteMutation } from '@/store/api/opportunitiesApi';
import { addToast } from '@/store/slices/uiSlice';

interface QuoteBuilderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  opportunityId: string;
  defaultAmountHT: string;
}

export function QuoteBuilderModal({
  open,
  onOpenChange,
  opportunityId,
  defaultAmountHT,
}: QuoteBuilderModalProps) {
  const dispatch = useDispatch<AppDispatch>();
  const [createQuote, { isLoading: isCreating }] = useCreateQuoteMutation();
  const [sendQuote, { isLoading: isSending }] = useSendQuoteMutation();

  const [amountHT, setAmountHT] = useState(defaultAmountHT);
  const [vatRate, setVatRate] = useState('20');
  const [notes, setNotes] = useState('Validité 30 jours. Acompte de 40% à la signature.');
  const [sendImmediately, setSendImmediately] = useState(true);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const created = await createQuote({
        opportunityId,
        amountHT: Number(amountHT),
        vatRate: Number(vatRate),
        notes: notes.trim() || null,
      }).unwrap();

      if (sendImmediately) {
        await sendQuote({ id: created.data.id, followUpDays: 7 }).unwrap();
        dispatch(
          addToast({
            title: 'Devis généré en PDF et envoyé',
            description: 'Opportunité passée en Devis envoyé avec relance automatique à J+7.',
            variant: 'success',
          })
        );
      } else {
        dispatch(addToast({ title: 'Devis brouillon créé', variant: 'success' }));
      }
      onOpenChange(false);
    } catch {
      dispatch(
        addToast({
          title: 'Erreur',
          description: 'Impossible de créer le devis.',
          variant: 'destructive',
        })
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nouveau devis client</DialogTitle>
          <DialogDescription>
            L’envoi génère automatiquement le PDF et planifie une relance commerciale à J+7.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium">Montant HT (€)</label>
              <Input
                type="number"
                min="1"
                step="0.01"
                value={amountHT}
                onChange={(e) => setAmountHT(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">TVA (%)</label>
              <Input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={vatRate}
                onChange={(e) => setVatRate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium">Conditions & Notes</label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={sendImmediately}
              onChange={(e) => setSendImmediately(e.target.checked)}
              className="h-4 w-4 rounded border-input"
            />
            Envoyer immédiatement (génération PDF + relance J+7)
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={isCreating || isSending}>
              {isCreating || isSending ? 'Traitement...' : sendImmediately ? 'Créer & Envoyer' : 'Enregistrer brouillon'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
