import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronRight, Megaphone } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useGetSocialCampaignsQuery, useGetSocialOverviewQuery } from '@/store/api/socialApi';
import {
  CAMPAIGN_STATUS_META,
  DIAGNOSTIC_VARIANT_MAP,
  SOCIAL_CHANNEL_LABELS,
  formatEurDec,
  formatEurInt,
  formatPct,
  formatShortDateFr,
} from './socialFormatters';

export function SocialCampaignsPage() {
  const [clientId, setClientId] = useState('');
  const [status, setStatus] = useState('');
  const [channel, setChannel] = useState('');
  const [objective, setObjective] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const overviewQuery = useGetSocialOverviewQuery();
  const campaignsQuery = useGetSocialCampaignsQuery({
    clientId: clientId || undefined,
    status: status || undefined,
    channel: channel || undefined,
    objective: objective || undefined,
  });

  const clients = overviewQuery.data?.data.clients ?? [];
  const campaigns = campaignsQuery.data?.data.campaigns ?? [];
  const kpis = campaignsQuery.data?.data.kpis;

  return (
    <div className="space-y-5">
      <PageHeader
        objectLabel="Réseaux sociaux & Publicité — Wilson (25 Campagnes)"
        title="Campagnes Publicitaires & Analyses"
        description="Suivi des 25 campagnes retenues (20 mesurées + 5 programmées sans mesure). Les campagnes futures affichent « Pas encore diffusée »."
        icon={Megaphone}
        iconBg="bg-[#0176D3]"
        metrics={
          kpis
            ? [
                { label: 'Campagnes filtrées', value: kpis.nombreCampagnes, tone: 'info' },
                { label: 'Budget prévu', value: formatEurInt(kpis.budgetPrevuEur) },
                { label: 'Dépenses cumulées', value: formatEurInt(kpis.depensesEur), tone: 'warning' },
                { label: 'CTR pondéré', value: formatPct(kpis.ctrPonderePct), tone: 'success' },
                {
                  label: 'CA attribué (Annonceurs)',
                  value: formatEurInt(kpis.caAttribueDeclareEur),
                  tone: 'success',
                },
              ]
            : undefined
        }
      />

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 p-4">
          <select
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            className="h-9 rounded-[9px] border border-[#DFE6F0] bg-white px-3 text-xs text-[#172641]"
          >
            <option value="">Tous les dossiers clients (5)</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id} — {c.name}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-9 rounded-[9px] border border-[#DFE6F0] bg-white px-3 text-xs text-[#172641]"
          >
            <option value="">Tous les statuts</option>
            <option value="terminee">Terminée (10)</option>
            <option value="en_cours">En cours (10)</option>
            <option value="programmee">Programmée (5)</option>
          </select>

          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            className="h-9 rounded-[9px] border border-[#DFE6F0] bg-white px-3 text-xs text-[#172641]"
          >
            <option value="">Tous les réseaux</option>
            <option value="meta_ads">Meta Ads (12)</option>
            <option value="google_ads">Google Ads (7)</option>
            <option value="tiktok_ads">TikTok Ads (3)</option>
            <option value="linkedin_ads">LinkedIn Ads (3)</option>
          </select>

          <select
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            className="h-9 rounded-[9px] border border-[#DFE6F0] bg-white px-3 text-xs text-[#172641]"
          >
            <option value="">Tous les objectifs</option>
            <option value="Conversions">Conversions</option>
            <option value="Génération de leads">Génération de leads</option>
            <option value="Trafic">Trafic</option>
            <option value="Notoriété">Notoriété</option>
          </select>

          {(clientId || status || channel || objective) && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setClientId('');
                setStatus('');
                setChannel('');
                setObjective('');
              }}
            >
              Réinitialiser
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8" />
                <TableHead>Campagne &amp; Client</TableHead>
                <TableHead>Canal</TableHead>
                <TableHead>Statut &amp; Bornes</TableHead>
                <TableHead className="text-right">Dépenses / Budget</TableHead>
                <TableHead className="text-right">Clics / CTR</TableHead>
                <TableHead className="text-right">Résultats</TableHead>
                <TableHead className="text-right">CA / ROAS déclaré</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaignsQuery.isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-xs text-[#5C5C5C]">
                    Chargement des campagnes...
                  </TableCell>
                </TableRow>
              ) : (
                campaigns.map((cmp) => {
                  const isOpen = expandedId === cmp.id;
                  const stMeta = CAMPAIGN_STATUS_META[cmp.status] ?? {
                    label: cmp.status,
                    variant: 'secondary' as const,
                  };
                  return (
                    <Fragment key={cmp.id}>
                      <TableRow>
                        <TableCell>
                          <button
                            type="button"
                            onClick={() => setExpandedId(isOpen ? null : cmp.id)}
                            className="rounded-[7px] p-1 hover:bg-[#EAF0FF]"
                            aria-label="Afficher le rapport"
                          >
                            {isOpen ? (
                              <ChevronDown className="h-4 w-4 text-[#254FBB]" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-[#64738B]" />
                            )}
                          </button>
                        </TableCell>
                        <TableCell>
                          <p className="font-bold text-[#172641]">{cmp.name}</p>
                          <p className="text-[11px] text-[#64738B]">
                            <span className="font-mono font-semibold text-[#254FBB]">{cmp.id}</span> •{' '}
                            <Link
                              to={`/social/clients/${cmp.clientId}`}
                              className="font-medium text-[#51617A] hover:text-[#254FBB] hover:underline"
                            >
                              {cmp.client?.name ?? cmp.clientId}
                            </Link>{' '}
                            • {cmp.objective}
                          </p>
                        </TableCell>
                        <TableCell className="text-xs">
                          <span className="font-medium">
                            {SOCIAL_CHANNEL_LABELS[cmp.channel] ?? cmp.sourceNetworkLabel}
                          </span>
                          <p className="text-[11px] text-[#5C5C5C]">{cmp.creativeFormat}</p>
                          {cmp.multichannelToClarify && (
                            <Badge variant="warning" className="mt-1 text-[10px]">
                              Ventilation à préciser
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-xs">
                          <Badge variant={stMeta.variant}>{stMeta.label}</Badge>
                          <p className="mt-1 text-[11px] text-[#5C5C5C]">
                            {formatShortDateFr(cmp.startDate)} → {formatShortDateFr(cmp.endDate)}
                          </p>
                          {cmp.measure && (
                            <p className="text-[10px] text-[#706E6B]">
                              Cumul : {cmp.measure.sourcePeriod}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="text-right text-xs">
                          <p className="font-semibold">
                            {cmp.measure ? formatEurInt(cmp.measure.spendEur) : 'Pas encore diffusée'}
                          </p>
                          <p className="text-[11px] text-[#706E6B]">
                            Prévu : {formatEurInt(cmp.plannedBudgetEur)}
                          </p>
                        </TableCell>
                        <TableCell className="text-right text-xs">
                          {cmp.measure ? (
                            <>
                              <p className="font-semibold">
                                {cmp.measure.clicks.toLocaleString('fr-FR')}
                              </p>
                              <p className="text-[11px] text-[#5C5C5C]">
                                CTR {formatPct(cmp.measure.ctrPct)}
                              </p>
                            </>
                          ) : (
                            <span className="text-[#706E6B]">Pas encore diffusée</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right text-xs">
                          {cmp.measure ? (
                            <>
                              <p className="font-semibold">
                                {cmp.measure.results.toLocaleString('fr-FR')} ({cmp.resultType})
                              </p>
                              <p className="text-[11px] text-[#5C5C5C]">
                                Coût : {formatEurDec(cmp.measure.costPerResultEur)}
                              </p>
                            </>
                          ) : (
                            <span className="text-[#706E6B]">Pas encore diffusée</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right text-xs">
                          {cmp.measure ? (
                            <>
                              <p className="font-bold text-[#117158]">
                                {formatEurInt(cmp.measure.declaredAttributedRevEur)}
                              </p>
                              <p className="text-[11px] text-[#64738B]">
                                ROAS {cmp.measure.declaredRoas.toFixed(2)}x
                              </p>
                            </>
                          ) : (
                            <span className="text-[#64738B]">Pas encore diffusée</span>
                          )}
                        </TableCell>
                      </TableRow>

                      {isOpen && cmp.report && (
                        <TableRow className="bg-[#F7F9FD]">
                          <TableCell colSpan={8} className="p-5">
                            <div className="grid gap-4 md:grid-cols-2">
                              <div className="space-y-2 text-xs text-[#51617A]">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-[#172641]">
                                    Rapport de campagne ({cmp.report.id})
                                  </span>
                                  <Badge
                                    variant={
                                      DIAGNOSTIC_VARIANT_MAP[cmp.report.diagnostic] ?? 'secondary'
                                    }
                                  >
                                    {cmp.report.diagnostic}
                                  </Badge>
                                </div>
                                <p>
                                  <strong className="text-[#117158]">Points forts :</strong>{' '}
                                  {cmp.report.strengths}
                                </p>
                                <p>
                                  <strong className="text-[#994D14]">Vigilance :</strong>{' '}
                                  {cmp.report.warnings}
                                </p>
                                <p>
                                  <strong className="text-[#254FBB]">Améliorations :</strong>{' '}
                                  {cmp.report.improvements}
                                </p>
                              </div>
                              <div className="rounded-[10px] border border-[#F5D6AA] bg-[#FFF1DF] p-3.5 text-xs">
                                <Badge variant="warning" className="mb-1.5">
                                  Exemple de recommandation — À valider
                                </Badge>
                                <p className="text-[#172641]">{cmp.report.aiRecommendation}</p>
                                <p className="mt-1.5 text-[11px] text-[#994D14]">
                                  Réf. publication source : {cmp.sourcePublicationRef ?? '—'} (statut :{' '}
                                  {cmp.publicationLinkStatus ?? 'aucun'})
                                </p>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
