import { useDispatch } from 'react-redux';
import { BellRing, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppDispatch } from '@/store';
import { useRunContractAlertsJobMutation } from '@/store/api/authApi';
import { addToast } from '@/store/slices/uiSlice';

interface RenewalAlertBannerProps {
  alertCount: number;
  isAdmin: boolean;
}

export function RenewalAlertBanner({ alertCount, isAdmin }: RenewalAlertBannerProps) {
  const dispatch = useDispatch<AppDispatch>();
  const [runJob, { isLoading }] = useRunContractAlertsJobMutation();

  const handleTriggerJob = async () => {
    try {
      const res = await runJob().unwrap();
      dispatch(
        addToast({
          title: 'Scan des échéances J-60 exécuté',
          description: `${res.data.contractsTriggered} contrat(s) basculé(s) en ALERT_TRIGGERED.`,
          variant: 'success',
        })
      );
    } catch {
      dispatch(
        addToast({
          title: 'Erreur',
          description: 'Impossible d’exécuter le scan des contrats.',
          variant: 'destructive',
        })
      );
    }
  };

  return (
    <div className="mb-6 flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50/70 p-4 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-red-100 p-2 text-red-700">
          <BellRing className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-bold text-red-950">
            {alertCount} contrat(s) en alerte de renouvellement (échéance &lt; 60 jours)
          </p>
          <p className="text-xs text-red-800">
            Le moteur proactif Bloom bascule automatiquement les contrats éligibles en ALERT_TRIGGERED et notifie le commercial référent.
          </p>
        </div>
      </div>

      {isAdmin && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleTriggerJob}
          disabled={isLoading}
          className="shrink-0 border-red-300 bg-white text-red-800 hover:bg-red-100"
        >
          <Play className="h-3.5 w-3.5" />
          {isLoading ? 'Scan en cours...' : 'Lancer scan J-60 (Démo)'}
        </Button>
      )}
    </div>
  );
}
