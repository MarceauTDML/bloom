import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Euro,
  Eye,
  FileWarning,
  Megaphone,
  MousePointerClick,
  Share2,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { KpiCard } from '@/components/shared/KpiCard';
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
import { useGetSocialOverviewQuery } from '@/store/api/socialApi';
import { formatEurDec, formatEurInt, formatPct } from './socialFormatters';

export function SocialOverviewPage() {
  const { data, isLoading } = useGetSocialOverviewQuery();
  const overview = data?.data;

  return (
    <div className="space-y-5">
      <PageHeader
        objectLabel="Module additionnel — Myriam + Wilson"
        title="Social & Campagnes Clients (5 Dossiers)"
        description="Consolidation des publications sociales (15), campagnes publicitaires (25) et cumuls de performance (20) en mode démonstration."
        icon={Share2}
        iconBg="bg-[#0176D3]"
        metrics={
          overview
            ? [
                {
                  label: 'Dossiers clients',
                  value: overview.clients.length,
                  tone: 'info',
                },
                {
                  label: 'Budget prévu (25)',
                  value: formatEurInt(overview.kpis.budgetPrevuEur),
                },
                {
                  label: 'Dépenses cumulées (20)',
                  value: formatEurInt(overview.kpis.depensesEur),
                  tone: 'warning',
                },
                {
                  label: 'CTR pondéré',
                  value: formatPct(overview.kpis.ctrPonderePct),
                  tone: 'success',
                },
                {
                  label: 'Liens en attente',
                  value: overview.meta.pendingLinksCount,
                  tone: 'danger',
                },
              ]
            : undefined
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/social/publications">Voir les publications</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/social/campaigns">Toutes les campagnes</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/social/staging">Liens &amp; Staging ({overview?.meta.pendingLinksCount ?? 30})</Link>
            </Button>
          </div>
        }
      />

      <div className="flex items-start gap-2.5 rounded-[12px] border border-[#F5D6AA] bg-[#FFF1DF] px-4 py-3 text-xs text-[#994D14]">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="space-y-0.5">
          <p className="font-bold">
            Périmètre de démonstration séparé du CRM général (CO001–CO032)
          </p>
          <p className="leading-relaxed">
            Ces montants additionnent des cumuls de campagnes sur des périodes distinctes (septembre à décembre 2026) et ne représentent ni le mois de novembre seul, ni le chiffre d&apos;affaires de BLOOM. Aucune connexion réelle aux régies publicitaires ou comptes sociaux n&apos;est active.
          </p>
        </div>
      </div>

      {isLoading || !overview ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((idx) => (
            <Card key={idx}>
              <CardContent className="h-24 animate-pulse bg-[#FAFAFB]" />
            </Card>
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              title="Dépenses média cumulées"
              value={formatEurInt(overview.kpis.depensesEur)}
              subtitle={`Budget prévu (25 camp.) : ${formatEurInt(overview.kpis.budgetPrevuEur)}`}
              icon={Euro}
              tone="amber"
            />
            <KpiCard
              title="Impressions & Clics"
              value={overview.kpis.clics.toLocaleString('fr-FR')}
              subtitle={`${overview.kpis.impressionsNonDedupliquees.toLocaleString('fr-FR')} impressions (non dédupliquées)`}
              icon={MousePointerClick}
              tone="sky"
            />
            <KpiCard
              title="CTR & CPC pondérés"
              value={formatPct(overview.kpis.ctrPonderePct)}
              subtitle={`CPC moyen pondéré : ${formatEurDec(overview.kpis.cpcPondereEur)}`}
              icon={Eye}
              tone="emerald"
            />
            <KpiCard
              title="CA attribué déclaré (Annonceurs)"
              value={formatEurInt(overview.kpis.caAttribueDeclareEur)}
              subtitle={`Ratio CA / dépenses : ${overview.kpis.ratioCaAttribueSurDepenses?.toFixed(2) ?? 'N.C.'}x • Non dédupliqué`}
              icon={BarChart3}
              tone="emerald"
            />
          </div>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2.5 text-[14.5px]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#EAF0FF] text-[#254FBB]">
                    <Megaphone className="h-4 w-4" />
                  </span>
                  Les 5 Dossiers Clients Consolidés (CLI-001 à CLI-005)
                </CardTitle>
                <span className="text-xs text-[#51617A]">
                  Budgets annuels scénario : {formatEurInt(overview.meta.budgetAnnuelBloomEur)} (hors CA comptabilisé)
                </span>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Dossier</TableHead>
                    <TableHead>Secteur &amp; Référent</TableHead>
                    <TableHead>Publications</TableHead>
                    <TableHead>Campagnes</TableHead>
                    <TableHead className="text-right">Dépenses</TableHead>
                    <TableHead className="text-right">Clics / CTR</TableHead>
                    <TableHead className="text-right">CA attribué (Annonceur)</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {overview.clients.map((client) => (
                    <TableRow key={client.id}>
                      <TableCell>
                        <Link
                          to={`/social/clients/${client.id}`}
                          className="font-bold text-[#172641] hover:text-[#254FBB] hover:underline"
                        >
                          {client.name}
                        </Link>
                        <p className="font-mono text-[11px] text-[#64738B]">
                          {client.id} • {client.size} ({client.location})
                        </p>
                      </TableCell>
                      <TableCell className="text-xs">
                        <p className="font-semibold text-[#172641]">{client.sector}</p>
                        <p className="text-[#64738B]">Réf. {client.salesOwnerLabel}</p>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="flex flex-wrap gap-1">
                          <Badge variant="success">{client.publicationsParStatut.publiee} pub.</Badge>
                          <Badge variant="info">{client.publicationsParStatut.programmee} prog.</Badge>
                          <Badge variant="secondary">{client.publicationsParStatut.brouillon} br.</Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="flex flex-wrap gap-1">
                          <Badge variant="success">{client.campagnesParStatut.terminee} term.</Badge>
                          <Badge variant="info">{client.campagnesParStatut.en_cours} en cours</Badge>
                          <Badge variant="warning">{client.campagnesParStatut.programmee} à venir</Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-right text-xs font-bold text-[#172641]">
                        {formatEurInt(client.kpis.depensesEur)}
                        <p className="font-normal text-[11px] text-[#64738B]">
                          / {formatEurInt(client.kpis.budgetPrevuEur)} prévu
                        </p>
                      </TableCell>
                      <TableCell className="text-right text-xs">
                        <span className="font-bold text-[#172641]">
                          {client.kpis.clics.toLocaleString('fr-FR')}
                        </span>
                        <p className="text-[11px] text-[#64738B]">
                          CTR {formatPct(client.kpis.ctrPonderePct)}
                        </p>
                      </TableCell>
                      <TableCell className="text-right text-xs font-bold text-[#117158]">
                        {formatEurInt(client.kpis.caAttribueDeclareEur)}
                        <p className="font-normal text-[11px] text-[#64738B]">
                          Ratio {client.kpis.ratioCaAttribueSurDepenses?.toFixed(2) ?? 'N.C.'}x
                        </p>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link to={`/social/clients/${client.id}`}>
                            Ouvrir
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2.5 text-[14.5px]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#EAF0FF] text-[#254FBB]">
                    <FileWarning className="h-4 w-4" />
                  </span>
                  Résultats regroupés par type d&apos;objectif (aucun cumul multi-types)
                </CardTitle>
                <span className="text-xs text-[#51617A]">
                  Achats, devis, billets et clics boutique restent strictement séparés
                </span>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type de résultat</TableHead>
                    <TableHead className="text-right">Campagnes mesurées</TableHead>
                    <TableHead className="text-right">Volume observé</TableHead>
                    <TableHead className="text-right">Dépenses associées</TableHead>
                    <TableHead className="text-right">Coût moyen par résultat</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {overview.kpis.resultatsParType.map((row) => (
                    <TableRow key={row.typeResultat}>
                      <TableCell className="text-xs font-semibold text-[#172641]">
                        {row.typeResultat}
                      </TableCell>
                      <TableCell className="text-right text-xs">{row.campagnesAvecMesure}</TableCell>
                      <TableCell className="text-right text-xs font-bold text-[#172641]">
                        {row.resultats !== null ? (
                          row.resultats.toLocaleString('fr-FR')
                        ) : (
                          <span className="font-normal text-[#64738B]">Pas encore diffusée</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-xs">
                        {row.depensesEur !== null ? formatEurInt(row.depensesEur) : 'N.C.'}
                      </TableCell>
                      <TableCell className="text-right text-xs font-medium">
                        {row.coutParResultatEur !== null
                          ? formatEurDec(row.coutParResultatEur)
                          : 'N.C.'}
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
