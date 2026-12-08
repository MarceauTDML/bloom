import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardList, Target } from 'lucide-react';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { AppDispatch } from '@/store';
import { useValidateHandoverMutation } from '@/store/api/projectsApi';
import { addToast } from '@/store/slices/uiSlice';
import { ProjectItem } from '@/types/crm.types';
import { POLE_LABELS } from '@/types/enums.types';
import { formatCurrencyHT } from '@/utils/currency.util';

interface HandoverValidationCardProps {
  project: ProjectItem;
  canValidate: boolean;
}

export function HandoverValidationCard({ project, canValidate }: HandoverValidationCardProps) {
  const dispatch = useDispatch<AppDispatch>();
  const [validateHandover, { isLoading }] = useValidateHandoverMutation();
  const [comment, setComment] = useState('');

  const handleValidate = async () => {
    try {
      await validateHandover({
        id: project.id,
        comment: comment.trim() || undefined,
      }).unwrap();
      dispatch(
        addToast({
          title: `Projet ${project.reference} démarré`,
          description: 'Le brief commercial a été validé et l’équipe Delivery notifiée.',
          variant: 'success',
        })
      );
    } catch {
      dispatch(
        addToast({
          title: 'Erreur',
          description: 'Impossible de valider ce handover.',
          variant: 'destructive',
        })
      );
    }
  };

  return (
    <Card className="border-amber-200 bg-amber-50/30">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono text-xs font-semibold text-muted-foreground">
              {project.reference} • {POLE_LABELS[project.pole]}
            </span>
            <CardTitle className="mt-1 text-base">
              <Link to={`/delivery/projects/${project.id}`} className="hover:underline">
                {project.name}
              </Link>
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Client : {project.company.name} • Budget : {formatCurrencyHT(project.budgetHT)}
            </p>
          </div>
          <StatusBadge kind="project" value={project.status} />
        </div>
      </CardHeader>

      <CardContent className="space-y-3 text-sm">
        <div className="rounded-md border bg-white p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Brief client transmis
          </p>
          <p className="mt-1 whitespace-pre-line text-slate-700">{project.clientBrief}</p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-md border bg-white p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              <Target className="h-3.5 w-3.5" />
              KPIs cibles
            </p>
            <p className="mt-1 text-xs text-slate-700">
              {project.targetKpis ?? 'Non renseignés'}
            </p>
          </div>
          <div className="rounded-md border bg-white p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-sky-700">
              <ClipboardList className="h-3.5 w-3.5" />
              Périmètre livrables
            </p>
            <p className="mt-1 text-xs text-slate-700">
              {project.deliverablesScope ?? 'Non renseigné'}
            </p>
          </div>
        </div>
      </CardContent>

      {canValidate && (
        <CardFooter className="flex flex-col gap-2 border-t bg-white/70 pt-3 sm:flex-row">
          <Input
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Commentaire de prise en charge Delivery (optionnel)..."
            className="h-9"
          />
          <Button type="button" onClick={handleValidate} disabled={isLoading} className="shrink-0">
            <CheckCircle2 className="h-4 w-4" />
            {isLoading ? 'Validation...' : 'Accepter & Démarrer le projet'}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
