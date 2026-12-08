import { FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Download, Sparkles } from 'lucide-react';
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
import { downloadAuthenticatedBlob } from '@/services/api.client';
import { AppDispatch } from '@/store';
import { useCreateRenewalProposalMutation } from '@/store/api/contractsApi';
import { addToast } from '@/store/slices/uiSlice';
import { ContractItem } from '@/types/crm.types';
import { formatCurrencyHT } from '@/utils/currency.util';
import { formatDateFr } from '@/utils/date.util';

interface RenewalProposalModalProps {
  contract: ContractItem | null;
  onClose: () => void;
}

export function RenewalProposalModal({ contract, onClose }: RenewalProposalModalProps) {
  const dispatch = useDispatch<AppDispatch>();
  const [createProposal, { isLoading }] = useCreateRenewalProposalMutation();

  const [proposedAmountHT, setProposedAmountHT] = useState(
    contract ? String(contract.annualValueHT) : ''
  );
  const [npsScore, setNpsScore] = useState(contract?.npsScore !== null && contract?.npsScore !== undefined ? String(contract.npsScore) : '9');
  const [csatScore, setCsatScore] = useState(contract?.csatScore !== null && contract?.csatScore !== undefined ? String(contract.csatScore) : '5');
  const [performanceRecap, setPerformanceRecap] = useState(
    contract?.performanceRecap ?? ''
  );

  if (!contract) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await createProposal({
        id: contract.id,
        proposedAmountHT: Number(proposedAmountHT),
        npsScore: npsScore ? Number(npsScore) : undefined,
        csatScore: csatScore ? Number(csatScore) : undefined,
        performanceRecap: performanceRecap.trim() || undefined,
      }).unwrap();

      dispatch(
        addToast({
          title: 'Proposition de renouvellement créée',
          description: `Opportunité ${res.data.renewalOpportunity.reference} ajoutée au pipeline (PROPOSAL_SENT).`,
          variant: 'success',
        })
      );
      onClose();
    } catch {
      dispatch(
        addToast({
          title: 'Erreur',
          description: 'Impossible de générer la proposition de renouvellement.',
          variant: 'destructive',
        })
      );
    }
  };

  return (
    <Dialog open={Boolean(contract)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Bilan & Proposition de renouvellement — {contract.reference}</DialogTitle>
          <DialogDescription>
            {contract.company.name} • Échéance le {formatDateFr(contract.endDate)} ({contract.daysUntilExpiration} j restants)
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 md:grid-cols-2">
          {/* Colonne gauche : Bilan projets & KPIs Delivery */}
          <div className="space-y-3 rounded-lg border bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Performances Delivery & Projets
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  downloadAuthenticatedBlob(
                    `/contracts/${contract.id}/recap-pdf`,
                    `${contract.reference}-bilan.pdf`
                  )
                }
              >
                <Download className="h-3.5 w-3.5" />
                PDF Bilan
              </Button>
            </div>

            <div className="rounded border bg-white p-3 text-xs">
              <p className="font-semibold text-slate-900">Contrat actuel : {formatCurrencyHT(contract.annualValueHT)} / an</p>
              <p className="mt-1 text-muted-foreground">
                NPS : {contract.npsScore ?? '—'}/10 • CSAT : {contract.csatScore ?? '—'}/5
              </p>
            </div>

            {contract.company.projects.length === 0 ? (
              <p className="text-xs text-muted-foreground">Aucun projet associé pour ce client.</p>
            ) : (
              contract.company.projects.map((prj) => (
                <div key={prj.id} className="rounded border bg-white p-3 text-xs">
                  <p className="font-semibold text-slate-900">
                    {prj.reference} — {prj.name}
                  </p>
                  {prj.performanceSummary && (
                    <p className="mt-1 text-slate-600">{prj.performanceSummary}</p>
                  )}
                  {prj.performanceMetrics && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {Object.entries(prj.performanceMetrics).map(([k, v]) => (
                        <span
                          key={k}
                          className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800"
                        >
                          {k}: {String(v)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Colonne droite : Formulaire de renouvellement */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium">Montant annuel proposé (€ HT)</label>
              <Input
                type="number"
                min="1"
                step="0.01"
                value={proposedAmountHT}
                onChange={(e) => setProposedAmountHT(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">NPS (0 à 10)</label>
                <Input
                  type="number"
                  min="0"
                  max="10"
                  value={npsScore}
                  onChange={(e) => setNpsScore(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">CSAT (1 à 5)</label>
                <Input
                  type="number"
                  min="1"
                  max="5"
                  value={csatScore}
                  onChange={(e) => setCsatScore(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">Synthèse / Argumentaire valeur</label>
              <Textarea
                value={performanceRecap}
                onChange={(e) => setPerformanceRecap(e.target.value)}
                rows={4}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Annuler
              </Button>
              <Button type="submit" disabled={isLoading}>
                <Sparkles className="h-4 w-4" />
                {isLoading ? 'Création...' : 'Créer opportunité de renouvellement'}
              </Button>
            </DialogFooter>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
