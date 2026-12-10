import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Link2,
  Plus,
  Share2,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { AppDispatch } from '@/store';
import {
  useGetSocialClientDetailQuery,
  useUpdateSocialPublicationStatusMutation,
} from '@/store/api/socialApi';
import { addToast } from '@/store/slices/uiSlice';
import { CreateSocialPublicationDialog } from './CreateSocialPublicationDialog';
import {
  CAMPAIGN_STATUS_META,
  DIAGNOSTIC_VARIANT_MAP,
  PUB_STATUS_META,
  SOCIAL_CHANNEL_LABELS,
  formatEurDec,
  formatEurInt,
  formatPct,
  formatShortDateFr,
} from './socialFormatters';

export function SocialClientDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const { user } = useAuth();
  const canEditSocial =
    user?.role === 'ADMIN' || user?.role === 'MARKETING' || user?.role === 'SALES';

  const { data, isLoading } = useGetSocialClientDetailQuery(id, { skip: !id });
  const [updatePubStatus, { isLoading: isUpdatingPub }] =
    useUpdateSocialPublicationStatusMutation();

  const [createOpen, setCreateOpen] = useState(false);
  const [networkFilter, setNetworkFilter] = useState<'ALL' | 'instagram' | 'facebook'>('ALL');
  const [campaignStatusFilter, setCampaignStatusFilter] = useState<
    'ALL' | 'terminee' | 'en_cours' | 'programmee'
  >('ALL');

  const detail = data?.data;

  const handleSimulatePublish = async (
    pubId: string,
    targetStatus: 'programmee' | 'publiee'
  ) => {
    try {
      await updatePubStatus({
        id: pubId,
        status: targetStatus,
        scheduledAt:
          targetStatus === 'programmee' ? new Date('2026-12-20T10:00:00+01:00').toISOString() : null,
      }).unwrap();
      dispatch(
        addToast({
          title: 'Statut mis à jour (simulation)',
          description: `Publication ${pubId} passée en "${PUB_STATUS_META[targetStatus]?.label}" sans envoi réel.`,
          variant: 'success',
        })
      );
    } catch {
      dispatch(addToast({ title: 'Erreur mise à jour', variant: 'destructive' }));
    }
  };

  if (isLoading) {
    return <Card className="h-48 animate-pulse bg-[#FAFAFB]" />;
  }

  if (!detail) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-[#5C5C5C]">
          Dossier client introuvable.{' '}
          <Link to="/social/overview" className="text-[#0176D3] underline">
            Retour aux 5 dossiers
          </Link>
        </CardContent>
      </Card>
    );
  }

  const { client, accounts, publications, campaigns, pendingLinks, kpis } = detail;

  const filteredPublications = publications.filter((pub) =>
    networkFilter === 'ALL'
      ? true
      : pub.destinations.some((d) => d.network === networkFilter)
  );

  const filteredCampaigns = campaigns.filter((cmp) =>
    campaignStatusFilter === 'ALL' ? true : cmp.status === campaignStatusFilter
  );

  return (
    <div className="space-y-5">
      <PageHeader
        objectLabel={`Dossier Réseaux sociaux & Publicité • ${client.id}`}
        title={client.name}
        description={`${client.sector} (source Wilson : ${client.wilsonSector}) • ${client.legalName} (SIREN ${client.siren} — non vérifié) • Référent ${client.salesOwnerLabel}`}
        icon={Share2}
        iconBg="bg-[#0176D3]"
        metrics={[
          { label: 'Budget annuel scénario', value: formatEurInt(client.annualBloomBudgetEur) },
          { label: 'Dépenses cumulées', value: formatEurInt(kpis.depensesEur), tone: 'warning' },
          { label: 'Clics', value: kpis.clics.toLocaleString('fr-FR'), tone: 'info' },
          { label: 'CTR pondéré', value: formatPct(kpis.ctrPonderePct), tone: 'success' },
          { label: 'Liens en attente', value: pendingLinks.length, tone: 'danger' },
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/social/overview">
                <ArrowLeft className="h-3.5 w-3.5" />
                Tous les dossiers
              </Link>
            </Button>
            {canEditSocial && (
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Créer une publication
              </Button>
            )}
          </div>
        }
      />

      {/* Bandeau comptes sociaux simulés */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#172641]">Comptes rattachés :</span>
            {accounts.map((acc) => (
              <Badge key={acc.id} variant="outline" className="gap-1.5">
                <span className="capitalize font-semibold">{acc.network}</span>
                <span>{acc.handle}</span>
                <span className="text-[10px] text-[#994D14]">({acc.connectionMode})</span>
              </Badge>
            ))}
          </div>
          <span className="text-[11.5px] text-[#64738B]">
            Contact démo : {client.demoContact} ({client.demoEmail}) — envoi externe désactivé
          </span>
        </CardContent>
      </Card>

      <Tabs defaultValue="publications">
        <TabsList>
          <TabsTrigger value="publications">
            Publications Myriam ({publications.length})
          </TabsTrigger>
          <TabsTrigger value="campaigns">
            Campagnes &amp; Mesures Wilson ({campaigns.length})
          </TabsTrigger>
          <TabsTrigger value="reports">
            Rapports &amp; Recommandations ({campaigns.filter((c) => c.report).length})
          </TabsTrigger>
          <TabsTrigger value="pending">
            Liens en attente ({pendingLinks.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1 : PUBLICATIONS */}
        <TabsContent value="publications" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {(['ALL', 'instagram', 'facebook'] as const).map((net) => (
                <Button
                  key={net}
                  size="sm"
                  variant={networkFilter === net ? 'default' : 'outline'}
                  onClick={() => setNetworkFilter(net)}
                >
                  {net === 'ALL' ? 'Tous les réseaux' : net === 'instagram' ? 'Instagram' : 'Facebook'}
                </Button>
              ))}
            </div>
            <span className="text-xs text-[#5C5C5C]">
              Statuts livraison réseau non renseignés en source (mode simulation).
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {filteredPublications.map((pub) => {
              const statusMeta = PUB_STATUS_META[pub.status] ?? {
                label: pub.status,
                variant: 'secondary' as const,
              };
              return (
                <Card key={pub.id} className="flex flex-col overflow-hidden">
                  {pub.mediaPath ? (
                    <div className="aspect-square w-full overflow-hidden border-b border-[#EDF1F7] bg-[#F3F6FB]">
                      <img
                        src={pub.mediaPath}
                        alt={pub.title}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  ) : (
                    <div className="flex aspect-video items-center justify-center border-b border-[#EDF1F7] bg-[#F3F6FB] text-xs text-[#64738B]">
                      <ImageIcon className="mr-1.5 h-4 w-4" />
                      Sans visuel
                    </div>
                  )}
                  <CardContent className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#254FBB]">
                          {pub.id}
                        </span>
                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                      </div>
                      <h3 className="text-[13.5px] font-bold text-[#172641]">{pub.title}</h3>
                      <p className="text-xs leading-relaxed text-[#51617A]">{pub.body}</p>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {pub.destinations.map((dest) => (
                          <Badge key={dest.id} variant="outline" className="text-[10.5px]">
                            <span className="capitalize">{dest.network}</span> • {dest.account.handle}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-[#EDF1F7] pt-2.5 text-[11px] text-[#64738B]">
                      <div className="flex items-center justify-between">
                        <span>
                          {pub.status === 'publiee'
                            ? `Publiée le ${formatShortDateFr(pub.publishedAt)}`
                            : pub.status === 'programmee'
                              ? `Prévue le ${formatShortDateFr(pub.scheduledAt)}`
                              : 'Brouillon local'}
                        </span>
                        <span className="font-semibold text-[#994D14]">Simulation</span>
                      </div>

                      {canEditSocial && pub.status === 'brouillon' && (
                        <div className="flex gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 flex-1 text-[11px]"
                            disabled={isUpdatingPub}
                            onClick={() => handleSimulatePublish(pub.id, 'programmee')}
                          >
                            <CalendarClock className="h-3 w-3" />
                            Programmer (simulé)
                          </Button>
                          <Button
                            size="sm"
                            className="h-7 flex-1 text-[11px]"
                            disabled={isUpdatingPub}
                            onClick={() => handleSimulatePublish(pub.id, 'publiee')}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Publier (simulé)
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* TAB 2 : CAMPAGNES & MESURES */}
        <TabsContent value="campaigns" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {(['ALL', 'terminee', 'en_cours', 'programmee'] as const).map((st) => (
                <Button
                  key={st}
                  size="sm"
                  variant={campaignStatusFilter === st ? 'default' : 'outline'}
                  onClick={() => setCampaignStatusFilter(st)}
                >
                  {st === 'ALL' ? 'Toutes (5)' : CAMPAIGN_STATUS_META[st].label}
                </Button>
              ))}
            </div>
            <span className="text-xs text-[#5C5C5C]">
              Les campagnes programmées n&apos;ont aucune performance observée.
            </span>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Campagne</TableHead>
                    <TableHead>Canal &amp; Format</TableHead>
                    <TableHead>Statut &amp; Période</TableHead>
                    <TableHead className="text-right">Budget / Dépenses</TableHead>
                    <TableHead className="text-right">Impr. / Clics / CTR</TableHead>
                    <TableHead className="text-right">Résultats &amp; Coût</TableHead>
                    <TableHead className="text-right">CA / ROAS déclaré</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCampaigns.map((cmp) => {
                    const stMeta = CAMPAIGN_STATUS_META[cmp.status] ?? {
                      label: cmp.status,
                      variant: 'secondary' as const,
                    };
                    return (
                      <TableRow key={cmp.id}>
                        <TableCell>
                          <p className="font-semibold text-[#181818]">{cmp.name}</p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#706E6B]">
                            <span className="font-mono text-[#0176D3]">{cmp.id}</span>
                            <span>• {cmp.objective}</span>
                            <span>• Réf. pub: {cmp.sourcePublicationRef ?? '—'} (non rattachée)</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="flex flex-col gap-1">
                            <span className="font-medium">
                              {SOCIAL_CHANNEL_LABELS[cmp.channel] ?? cmp.sourceNetworkLabel}
                            </span>
                            <span className="text-[11px] text-[#5C5C5C]">{cmp.creativeFormat}</span>
                            {cmp.multichannelToClarify && (
                              <Badge variant="warning" className="w-fit text-[10px]">
                                Ventilation à préciser
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">
                          <Badge variant={stMeta.variant}>{stMeta.label}</Badge>
                          <p className="mt-1 text-[11px] text-[#5C5C5C]">
                            {formatShortDateFr(cmp.startDate)} → {formatShortDateFr(cmp.endDate)}
                          </p>
                          {cmp.measure && (
                            <p className="text-[10px] text-[#706E6B]">
                              Mesure : {cmp.measure.sourcePeriod}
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
                                {cmp.measure.clicks.toLocaleString('fr-FR')} clics
                              </p>
                              <p className="text-[11px] text-[#5C5C5C]">
                                {cmp.measure.impressions.toLocaleString('fr-FR')} impr. • CTR{' '}
                                {formatPct(cmp.measure.ctrPct)}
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
                              <p className="font-semibold text-[#1E6B38]">
                                {formatEurInt(cmp.measure.declaredAttributedRevEur)}
                              </p>
                              <p className="text-[11px] text-[#5C5C5C]">
                                ROAS {cmp.measure.declaredRoas.toFixed(2)}x
                              </p>
                            </>
                          ) : (
                            <span className="text-[#706E6B]">Pas encore diffusée</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3 : RAPPORTS & RECOMMANDATIONS */}
        <TabsContent value="reports" className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-[12px] border border-[#CFDAEE] bg-[#EAF0FF] px-4 py-3 text-xs text-[#254FBB]">
            <FileText className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>Textes de démonstration pré-rédigés :</strong> aucune génération temps réel ni application automatique de budget. Chaque recommandation reste étiquetée « Exemple de recommandation — À valider ».
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {campaigns.map((cmp) => {
              if (!cmp.report) return null;
              const rep = cmp.report;
              const diagVariant = DIAGNOSTIC_VARIANT_MAP[rep.diagnostic] ?? 'secondary';
              return (
                <Card key={rep.id}>
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="text-[14px]">
                        <span className="mr-2 font-mono text-xs text-[#254FBB]">{cmp.id}</span>
                        {cmp.name}
                      </CardTitle>
                      <Badge variant={diagVariant}>{rep.diagnostic}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2.5 text-xs">
                    <div>
                      <span className="font-bold text-[#117158]">Points forts : </span>
                      <span className="text-[#51617A]">{rep.strengths}</span>
                    </div>
                    <div>
                      <span className="font-bold text-[#994D14]">Vigilance : </span>
                      <span className="text-[#51617A]">{rep.warnings}</span>
                    </div>
                    <div>
                      <span className="font-bold text-[#254FBB]">Pistes d&apos;amélioration : </span>
                      <span className="text-[#51617A]">{rep.improvements}</span>
                    </div>
                    <div className="rounded-[10px] border border-[#F5D6AA] bg-[#FFF1DF] p-3">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <Badge variant="warning">Exemple de recommandation — À valider</Badge>
                        <span className="text-[10.5px] font-medium text-[#994D14]">
                          Validation humaine requise
                        </span>
                      </div>
                      <p className="text-[#172641]">{rep.aiRecommendation}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* TAB 4 : LIENS EN ATTENTE */}
        <TabsContent value="pending" className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-[12px] border border-[#F5D6AA] bg-[#FFF1DF] px-4 py-3 text-xs text-[#994D14]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Ces références proviennent des fichiers sources de Wilson et Myriam mais ne correspondent pas entre elles. Aucune clé étrangère forcée n&apos;a été inventée.
            </span>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2.5 text-[14.5px]">
                <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#EAF0FF] text-[#254FBB]">
                  <Link2 className="h-4 w-4" />
                </span>
                Liens en attente de validation ({pendingLinks.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Origine</TableHead>
                    <TableHead>Campagne source</TableHead>
                    <TableHead>Publication source</TableHead>
                    <TableHead>Motif &amp; Action attendue</TableHead>
                    <TableHead>Statut</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingLinks.map((lnk) => (
                    <TableRow key={lnk.id}>
                      <TableCell className="font-mono text-xs">{lnk.id}</TableCell>
                      <TableCell className="text-xs capitalize">{lnk.origin}</TableCell>
                      <TableCell className="font-mono text-xs">{lnk.sourceCampaignId}</TableCell>
                      <TableCell className="font-mono text-xs">{lnk.sourcePublicationId}</TableCell>
                      <TableCell className="text-xs">
                        <p className="font-medium text-[#181818]">{lnk.reason}</p>
                        <p className="text-[#5C5C5C]">{lnk.expectedAction}</p>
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
        </TabsContent>
      </Tabs>

      <CreateSocialPublicationDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        clients={[{ id: client.id, name: client.name, accounts }]}
        defaultClientId={client.id}
      />
    </div>
  );
}
