import { FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { AppDispatch } from '@/store';
import { useGetDirectoryQuery } from '@/store/api/authApi';
import { useChangeOpportunityStageMutation } from '@/store/api/opportunitiesApi';
import { addToast } from '@/store/slices/uiSlice';
import { OpportunityItem } from '@/types/crm.types';
import { formatCurrencyHT } from '@/utils/currency.util';

interface WonHandoverModalProps {
  opportunity: OpportunityItem | null;
  onClose: () => void;
}

export function WonHandoverModal({ opportunity, onClose }: WonHandoverModalProps) {
  const dispatch = useDispatch<AppDispatch>();
  const [changeStage, { isLoading }] = useChangeOpportunityStageMutation();
  const directoryQuery = useGetDirectoryQuery({ role: 'DELIVERY', department: 'PROJECT_MANAGEMENT' });

  const [commercialSummary, setCommercialSummary] = useState(
    opportunity?.commercialSummary ?? ''
  );
  const [targetKpis, setTargetKpis] = useState('');
  const [deliverablesScope, setDeliverablesScope] = useState('');
  const [projectManagerId, setProjectManagerId] = useState('');

  if (!opportunity) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await changeStage({
        id: opportunity.id,
        stage: 'WON',
        commercialSummary: commercialSummary.trim(),
        targetKpis: targetKpis.trim(),
        deliverablesScope: deliverablesScope.trim(),
        projectManagerId: projectManagerId || null,
      }).unwrap();

      dispatch(
        addToast({
          title: 'Opportunité gagnée (WON) & Projet transmis !',
          description: `Projet ${res.data.project?.reference ?? ''} créé en attente de validation Delivery.`,
          variant: 'success',
        })
      );
      onClose();
    } catch {
      dispatch(
        addToast({
          title: 'Validation impossible',
          description: 'Veuillez renseigner un brief client, des KPIs cibles et le périmètre des livrables.',
          variant: 'destructive',
        })
      );
    }
  };

  return (
    <Dialog open={Boolean(opportunity)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-emerald-800">
            <CheckCircle2 className="h-5 w-5" />
            Transmission Commercial → Delivery (Passage en WON)
          </DialogTitle>
          <DialogDescription>
            {opportunity.reference} — {opportunity.company.name} ({formatCurrencyHT(opportunity.amountHT)}).
            Ces informations créent automatiquement le projet en statut HANDOVER_PENDING.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold">Brief client structuré *</label>
            <Textarea
              value={commercialSummary}
              onChange={(e) => setCommercialSummary(e.target.value)}
              placeholder="Contexte, enjeux business, contraintes techniques, interlocuteurs clés..."
              rows={3}
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold">KPIs cibles vendus au client *</label>
            <Textarea
              value={targetKpis}
              onChange={(e) => setTargetKpis(e.target.value)}
              placeholder="Ex: ROAS >= 4.0, +40% de leads qualifiés, Score Lighthouse >= 95..."
              rows={2}
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold">Périmètre exact des livrables *</label>
            <Textarea
              value={deliverablesScope}
              onChange={(e) => setDeliverablesScope(e.target.value)}
              placeholder="Ex: Audit sémantique, maquettes Figma, développement front/back, recette..."
              rows={2}
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold">
              Chef de projet Delivery (optionnel — attribution auto au moins chargé si vide)
            </label>
            <select
              value={projectManagerId}
              onChange={(e) => setProjectManagerId(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">Attribution automatique (Chef de projet le moins chargé)</option>
              {(directoryQuery.data?.data ?? []).map((pm) => (
                <option key={pm.id} value={pm.id}>
                  {pm.firstName} {pm.lastName} — {pm.jobTitle}
                </option>
              ))}
            </select>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Transmission en cours...' : 'Valider WON & Créer le Projet'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
