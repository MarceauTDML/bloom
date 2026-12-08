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
    <div className="flex flex-col justify-between gap-3 rounded-[13px] border border-[#F3CCD7] bg-[#FBEAF0] p-4 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-white/80 text-[#A12D42]">
          <BellRing className="h-4 w-4" />
        </div>
        <div>
          <p className="text-[13.5px] font-bold text-[#172641]">
            {alertCount} contrat(s) en alerte de renouvellement (échéance &lt; 60 jours)
          </p>
          <p className="mt-0.5 text-xs text-[#A12D42]">
            Le moteur proactif Bloom bascule automatiquement les contrats éligibles en alerte J-60 et notifie le commercial référent.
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
          className="shrink-0 border-[#E5B8C6] bg-white text-[#A12D42] hover:bg-white/90 hover:text-[#862336]"
        >
          <Play className="h-3.5 w-3.5" />
          {isLoading ? 'Scan en cours...' : 'Lancer scan J-60'}
        </Button>
      )}
    </div>
  );
}
