import { Link } from 'react-router-dom';
import { AlertTriangle, CalendarX2, Layers, Link2 } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useGetSocialStagingQuery } from '@/store/api/socialApi';
import { formatEurInt } from './socialFormatters';

export function SocialStagingPage() {
  const { data, isLoading } = useGetSocialStagingQuery();
  const staging = data?.data;

  return (
    <div className="space-y-5">
      <PageHeader
        objectLabel="Réseaux sociaux & Publicité — Contrôle & Qualité"
        title="Liens en Attente & Anomalies en Staging"
        description="Points ouverts à valider avec Myriam et Wilson : 30 liens campagne-publication absents, 3 semaines 2026-S40 hors période et 4 campagnes multicanales."
        icon={Link2}
        iconBg="bg-[#B86E00]"
        metrics={
          staging
            ? [
                {
                  label: 'Liens en attente',
                  value: staging.pendingLinks.length,
                  tone: 'warning',
                },
                {
                  label: 'Lignes hebdo staging',
                  value: staging.weeklyStagingSummary.totalRows,
                },
                {
                  label: 'Semaines hors période (S40)',
                  value: staging.weeklyStagingSummary.outOfPeriodCount,
                  tone: 'danger',
                },
                {
                  label: 'Multicanales à préciser',
                  value: staging.multichannelCampaigns.length,
                  tone: 'warning',
                },
              ]
            : undefined
        }
      />

      {isLoading || !staging ? (
        <Card className="h-48 animate-pulse bg-[#FAFAFB]" />
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            {/* 3 lignes hebdomadaires 2026-S40 hors période */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2.5 text-[14.5px]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#FBEAF0] text-[#A12D42]">
                    <CalendarX2 className="h-4 w-4" />
                  </span>
                  Semaines 2026-S40 antérieures au début de campagne ({staging.weeklyStagingSummary.outOfPeriodCount})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-[#5C5C5C]">
                  {staging.weeklyStagingSummary.rule} ({staging.weeklyStagingSummary.totalRows} lignes conservées en staging JSON).
                </p>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Campagne</TableHead>
                      <TableHead>Semaine fournie</TableHead>
                      <TableHead className="text-right">Dépenses</TableHead>
                      <TableHead className="text-right">Clics</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {staging.weeklyStagingSummary.outOfPeriodRows.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="font-mono text-xs font-semibold">
                          {row.campagne_id}
                        </TableCell>
                        <TableCell className="text-xs">
                          <Badge variant="destructive">{row.semaine_iso}</Badge>
                          <p className="mt-0.5 text-[11px] text-[#5C5C5C]">
                            {row.debut_semaine} → {row.fin_semaine}
                          </p>
                        </TableCell>
                        <TableCell className="text-right text-xs">
                          {formatEurInt(row.depenses_eur)}
                        </TableCell>
                        <TableCell className="text-right text-xs">{row.clics}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* 4 campagnes multicanales */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2.5 text-[14.5px]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#FFF1DF] text-[#994D14]">
                    <Layers className="h-4 w-4" />
                  </span>
                  Campagnes multicanales à préciser ({staging.multichannelCampaigns.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-[#5C5C5C]">
                  Le réseau principal source est conservé sans inventer de ventilation budgétaire entre plateformes.
                </p>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Campagne</TableHead>
                      <TableHead>Réseau conservé</TableHead>
                      <TableHead>Format créatif</TableHead>
                      <TableHead className="text-right">Budget</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {staging.multichannelCampaigns.map((cmp) => (
                      <TableRow key={cmp.id}>
                        <TableCell className="text-xs">
                          <Link
                            to={`/social/clients/${cmp.clientId}`}
                            className="font-mono font-bold text-[#254FBB] hover:underline"
                          >
                            {cmp.id}
                          </Link>
                          <p className="text-[#5C5C5C]">{cmp.client.name}</p>
                        </TableCell>
                        <TableCell className="text-xs">{cmp.sourceNetworkLabel}</TableCell>
                        <TableCell className="text-xs">
                          <Badge variant="warning">{cmp.creativeFormat}</Badge>
                        </TableCell>
                        <TableCell className="text-right text-xs font-semibold">
                          {formatEurInt(cmp.plannedBudgetEur)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>

          {/* 30 liens en attente */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2.5 text-[14.5px]">
                <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#FFF1DF] text-[#994D14]">
                  <AlertTriangle className="h-4 w-4" />
                </span>
                30 liens en attente de confirmation (25 Wilson + 5 Myriam)
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Origine</TableHead>
                    <TableHead>Dossier</TableHead>
                    <TableHead>Campagne source</TableHead>
                    <TableHead>Publication source</TableHead>
                    <TableHead>Motif &amp; Action attendue</TableHead>
                    <TableHead>Statut</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {staging.pendingLinks.map((lnk) => (
                    <TableRow key={lnk.id}>
                      <TableCell className="font-mono text-xs">{lnk.id}</TableCell>
                      <TableCell className="text-xs capitalize">{lnk.origin}</TableCell>
                      <TableCell className="text-xs">
                        <Link
                          to={`/social/clients/${lnk.clientId}`}
                          className="font-semibold text-[#254FBB] hover:underline"
                        >
                          {lnk.client?.name ?? lnk.clientId}
                        </Link>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{lnk.sourceCampaignId}</TableCell>
                      <TableCell className="font-mono text-xs">{lnk.sourcePublicationId}</TableCell>
                      <TableCell className="text-xs">
                        <p className="font-semibold text-[#172641]">{lnk.reason}</p>
                        <p className="text-[#51617A]">{lnk.expectedAction}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="warning">{lnk.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
