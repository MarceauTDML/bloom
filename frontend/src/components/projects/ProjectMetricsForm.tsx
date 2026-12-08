import { FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import { BarChart3, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AppDispatch } from '@/store';
import { useUpdateProjectMetricsMutation } from '@/store/api/projectsApi';
import { addToast } from '@/store/slices/uiSlice';
import { ProjectItem } from '@/types/crm.types';

interface ProjectMetricsFormProps {
  project: ProjectItem;
  canEdit: boolean;
}

export function ProjectMetricsForm({ project, canEdit }: ProjectMetricsFormProps) {
  const dispatch = useDispatch<AppDispatch>();
  const [updateMetrics, { isLoading }] = useUpdateProjectMetricsMutation();

  const existing = project.performanceMetrics ?? {};
  const [roas, setRoas] = useState(String(existing.roas ?? ''));
  const [leadsGenerated, setLeadsGenerated] = useState(String(existing.leadsGenerated ?? ''));
  const [lighthouseScore, setLighthouseScore] = useState(String(existing.lighthouseScore ?? ''));
  const [trafficGrowth, setTrafficGrowth] = useState(
    String(existing.organicTrafficGrowthPct ?? '')
  );
  const [summary, setSummary] = useState(project.performanceSummary ?? '');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const metrics: Record<string, number | string> = {};
    if (roas.trim()) metrics.roas = Number(roas);
    if (leadsGenerated.trim()) metrics.leadsGenerated = Number(leadsGenerated);
    if (lighthouseScore.trim()) metrics.lighthouseScore = Number(lighthouseScore);
    if (trafficGrowth.trim()) metrics.organicTrafficGrowthPct = Number(trafficGrowth);

    try {
      await updateMetrics({
        id: project.id,
        performanceMetrics: metrics,
        performanceSummary: summary.trim() || undefined,
      }).unwrap();
      dispatch(addToast({ title: 'KPIs de performance mis à jour', variant: 'success' }));
    } catch {
      dispatch(
        addToast({
          title: 'Erreur',
          description: 'Impossible de sauvegarder les métriques.',
          variant: 'destructive',
        })
      );
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-emerald-700" />
          Résultats & KPIs de la prestation
        </CardTitle>
        <CardDescription>
          Partagés en temps réel avec les commerciaux et marketeurs pour préparer le renouvellement.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <label className="text-xs font-medium">ROAS (x)</label>
              <Input
                type="number"
                step="0.1"
                value={roas}
                onChange={(e) => setRoas(e.target.value)}
                disabled={!canEdit}
                placeholder="ex: 4.5"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Leads générés</label>
              <Input
                type="number"
                value={leadsGenerated}
                onChange={(e) => setLeadsGenerated(e.target.value)}
                disabled={!canEdit}
                placeholder="ex: 320"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Score Lighthouse (/100)</label>
              <Input
                type="number"
                min="0"
                max="100"
                value={lighthouseScore}
                onChange={(e) => setLighthouseScore(e.target.value)}
                disabled={!canEdit}
                placeholder="ex: 96"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Croissance trafic (%)</label>
              <Input
                type="number"
                value={trafficGrowth}
                onChange={(e) => setTrafficGrowth(e.target.value)}
                disabled={!canEdit}
                placeholder="ex: 48"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium">Synthèse résultats pour le client</label>
            <Textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              disabled={!canEdit}
              rows={3}
              placeholder="Bilan des campagnes, conversions, points forts..."
            />
          </div>

          {canEdit && (
            <div className="flex justify-end">
              <Button type="submit" disabled={isLoading}>
                <Save className="h-4 w-4" />
                {isLoading ? 'Enregistrement...' : 'Enregistrer les KPIs'}
              </Button>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
