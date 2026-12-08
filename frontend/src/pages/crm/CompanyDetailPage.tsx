import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Euro,
  Globe,
  Mail,
  MapPin,
  Phone,
  Star,
  User,
} from 'lucide-react';
import { ActivityTimeline } from '@/components/shared/ActivityTimeline';
import { DocumentList } from '@/components/shared/DocumentList';
import { StatusBadge } from '@/components/shared/StatusBadge';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useGetCompany360Query } from '@/store/api/companiesApi';
import { COMPANY_SIZE_LABELS, POLE_LABELS, SECTOR_LABELS } from '@/types/enums.types';
import { formatCurrencyHT } from '@/utils/currency.util';
import { formatDateFr } from '@/utils/date.util';

export function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = useGetCompany360Query(id ?? '', { skip: !id });
  const company = data?.data;

  if (isLoading) {
    return (
      <p className="py-10 text-center text-sm text-[#5C5C5C]">
        Chargement de la fiche 360°...
      </p>
    );
  }

  if (!company) {
    return (
      <p className="py-10 text-center text-sm text-[#BA0517]">Entreprise introuvable.</p>
    );
  }

  const nps = company.aggregates.averageNpsScore;
  const healthBadge =
    nps === null
      ? { label: 'NPS non mesuré', variant: 'secondary' as const }
      : nps >= 8
        ? { label: `Santé Excellente (NPS ${nps}/10)`, variant: 'success' as const }
        : nps >= 6
          ? { label: `Santé Correcte (NPS ${nps}/10)`, variant: 'warning' as const }
          : { label: `À surveiller (NPS ${nps}/10)`, variant: 'destructive' as const };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link to="/crm/companies">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Retour aux entreprises
          </Button>
        </Link>
      </div>

      {/* Mise en page 2 colonnes façon Salesforce Service Console */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        {/* Colonne gauche fixe (320px) : Carte d'identité du compte */}
        <aside className="w-full shrink-0 space-y-4 lg:sticky lg:top-28 lg:w-[320px]">
          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#0176D3] text-white shadow-xs">
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5C5C5C]">
                    Compte Client 360°
                  </p>
                  <h1 className="text-base font-bold leading-snug text-[#181818]">
                    {company.name}
                  </h1>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Badge variant={company.isClient ? 'success' : 'secondary'}>
                      {company.isClient ? 'Client actif' : 'Prospect'}
                    </Badge>
                    {company.isInternational && <Badge variant="info">International</Badge>}
                  </div>
                </div>
              </div>

              {/* Badge Santé / NPS */}
              <div className="flex items-center justify-between rounded-md border border-[#E5E5E5] bg-[#FAFAFB] px-3 py-2">
                <span className="flex items-center gap-1.5 text-xs font-medium text-[#5C5C5C]">
                  <Star className="h-3.5 w-3.5 text-[#FE9339]" />
                  Santé compte
                </span>
                <Badge variant={healthBadge.variant}>{healthBadge.label}</Badge>
              </div>

              {/* CA cumulé & Commercial référent */}
              <div className="grid grid-cols-1 gap-2.5 border-y border-[#E5E5E5] py-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs text-[#5C5C5C]">
                    <Euro className="h-3.5 w-3.5 text-[#1E6B38]" />
                    CA cumulé (WON)
                  </span>
                  <span className="text-sm font-bold text-[#181818]">
                    {formatCurrencyHT(company.aggregates.totalWonRevenueHT)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs text-[#5C5C5C]">
                    <User className="h-3.5 w-3.5 text-[#0176D3]" />
                    Commercial référent
                  </span>
                  <span className="text-xs font-semibold text-[#181818]">
                    {company.owner
                      ? `${company.owner.firstName} ${company.owner.lastName}`
                      : 'Non attribué'}
                  </span>
                </div>
              </div>

              {/* Infos clés structurées */}
              <dl className="space-y-2.5 text-xs">
                <div>
                  <dt className="text-[11px] font-medium text-[#5C5C5C]">Secteur & Taille</dt>
                  <dd className="mt-0.5 font-semibold text-[#181818]">
                    {company.sector ? SECTOR_LABELS[company.sector] : 'Non renseigné'} •{' '}
                    {COMPANY_SIZE_LABELS[company.size]}
                  </dd>
                </div>
                {company.siret && (
                  <div>
                    <dt className="text-[11px] font-medium text-[#5C5C5C]">SIRET</dt>
                    <dd className="mt-0.5 font-mono text-[#181818]">{company.siret}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-[11px] font-medium text-[#5C5C5C]">Localisation</dt>
                  <dd className="mt-0.5 flex items-center gap-1 text-[#181818]">
                    <MapPin className="h-3.5 w-3.5 text-[#5C5C5C]" />
                    {company.city ?? '—'}, {company.country}
                  </dd>
                </div>
                {company.phone && (
                  <div>
                    <dt className="text-[11px] font-medium text-[#5C5C5C]">Téléphone</dt>
                    <dd className="mt-0.5 flex items-center gap-1 text-[#181818]">
                      <Phone className="h-3.5 w-3.5 text-[#5C5C5C]" />
                      {company.phone}
                    </dd>
                  </div>
                )}
                {company.website && (
                  <div>
                    <dt className="text-[11px] font-medium text-[#5C5C5C]">Site web</dt>
                    <dd className="mt-0.5 flex items-center gap-1">
                      <Globe className="h-3.5 w-3.5 text-[#0176D3]" />
                      <a
                        href={company.website}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate text-[#0176D3] hover:underline"
                      >
                        {company.website}
                      </a>
                    </dd>
                  </div>
                )}
                {company.notes && (
                  <div className="rounded-md bg-[#FAFAFB] p-2.5 text-[#444444]">
                    {company.notes}
                  </div>
                )}
              </dl>

              {/* Compteurs rapides */}
              <div className="grid grid-cols-4 gap-2 border-t border-[#E5E5E5] pt-3 text-center">
                <div>
                  <p className="text-sm font-bold text-[#181818]">{company.contacts.length}</p>
                  <p className="text-[10px] text-[#5C5C5C]">Contacts</p>
                </div>
                <div>
                  <p className="text-sm font-bold text-[#181818]">{company.opportunities.length}</p>
                  <p className="text-[10px] text-[#5C5C5C]">Opps</p>
                </div>
                <div>
                  <p className="text-sm font-bold text-[#181818]">{company.projects.length}</p>
                  <p className="text-[10px] text-[#5C5C5C]">Projets</p>
                </div>
                <div>
                  <p className="text-sm font-bold text-[#181818]">{company.contracts.length}</p>
                  <p className="text-[10px] text-[#5C5C5C]">Contrats</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </aside>

        {/* Colonne droite : Onglets épurés Service Console */}
        <section className="min-w-0 flex-1">
          <Card>
            <Tabs defaultValue="timeline">
              <div className="overflow-x-auto px-4 pt-2">
                <TabsList>
                  <TabsTrigger value="timeline">
                    Activités & Timeline ({company.activities.length})
                  </TabsTrigger>
                  <TabsTrigger value="contacts">
                    Contacts ({company.contacts.length})
                  </TabsTrigger>
                  <TabsTrigger value="opportunities">
                    Opportunités ({company.opportunities.length})
                  </TabsTrigger>
                  <TabsTrigger value="projects">
                    Projets ({company.projects.length})
                  </TabsTrigger>
                  <TabsTrigger value="contracts">
                    Contrats ({company.contracts.length})
                  </TabsTrigger>
                  <TabsTrigger value="documents">
                    Documents ({company.documents.length})
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="timeline" className="mt-0 p-5">
                <ActivityTimeline activities={company.activities} companyId={company.id} />
              </TabsContent>

              <TabsContent value="contacts" className="mt-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nom</TableHead>
                      <TableHead>Coordonnées</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Score</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {company.contacts.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell>
                          <p className="font-semibold text-[#181818]">
                            {c.firstName} {c.lastName}
                          </p>
                          <p className="text-xs text-[#5C5C5C]">
                            {c.jobTitle ?? '—'} {c.isDecisionMaker ? '• Décisionnaire' : ''}
                          </p>
                        </TableCell>
                        <TableCell className="text-xs">
                          <p className="flex items-center gap-1 text-[#181818]">
                            <Mail className="h-3 w-3 text-[#5C5C5C]" /> {c.email}
                          </p>
                          {c.phone && (
                            <p className="flex items-center gap-1 text-[#5C5C5C]">
                              <Phone className="h-3 w-3" /> {c.phone}
                            </p>
                          )}
                        </TableCell>
                        <TableCell>
                          <StatusBadge kind="lead" value={c.leadStatus} />
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{c.leadScore}/100</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TabsContent>

              <TabsContent value="opportunities" className="mt-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Référence & Titre</TableHead>
                      <TableHead>Pôle</TableHead>
                      <TableHead>Étape</TableHead>
                      <TableHead>Montant HT</TableHead>
                      <TableHead>Devis</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {company.opportunities.map((opp) => (
                      <TableRow key={opp.id}>
                        <TableCell>
                          <Link
                            to={`/sales/opportunities/${opp.id}`}
                            className="font-semibold text-[#0176D3] hover:underline"
                          >
                            {opp.reference} — {opp.title}
                          </Link>
                        </TableCell>
                        <TableCell className="text-xs">{POLE_LABELS[opp.pole]}</TableCell>
                        <TableCell>
                          <StatusBadge kind="stage" value={opp.stage} />
                        </TableCell>
                        <TableCell className="font-semibold">
                          {formatCurrencyHT(opp.amountHT)}
                        </TableCell>
                        <TableCell className="text-xs text-[#5C5C5C]">
                          {(opp.quotes ?? []).length} devis
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TabsContent>

              <TabsContent value="projects" className="mt-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Projet</TableHead>
                      <TableHead>Pôle</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Budget HT</TableHead>
                      <TableHead>Performances</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {company.projects.map((prj) => (
                      <TableRow key={prj.id}>
                        <TableCell>
                          <Link
                            to={`/delivery/projects/${prj.id}`}
                            className="font-semibold text-[#0176D3] hover:underline"
                          >
                            {prj.reference} — {prj.name}
                          </Link>
                        </TableCell>
                        <TableCell className="text-xs">{POLE_LABELS[prj.pole]}</TableCell>
                        <TableCell>
                          <StatusBadge kind="project" value={prj.status} />
                        </TableCell>
                        <TableCell>{formatCurrencyHT(prj.budgetHT)}</TableCell>
                        <TableCell className="text-xs text-[#5C5C5C]">
                          {prj.performanceMetrics
                            ? Object.entries(prj.performanceMetrics)
                                .map(([k, v]) => `${k}: ${String(v)}`)
                                .join(' • ')
                            : '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TabsContent>

              <TabsContent value="contracts" className="mt-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Contrat</TableHead>
                      <TableHead>Valeur annuelle</TableHead>
                      <TableHead>Échéance</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>NPS / CSAT</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {company.contracts.map((ctr) => (
                      <TableRow key={ctr.id}>
                        <TableCell className="font-semibold">
                          {ctr.reference} — {ctr.title}
                        </TableCell>
                        <TableCell>{formatCurrencyHT(ctr.annualValueHT)}</TableCell>
                        <TableCell className="text-xs">{formatDateFr(ctr.endDate)}</TableCell>
                        <TableCell>
                          <StatusBadge kind="renewal" value={ctr.renewalStatus} />
                        </TableCell>
                        <TableCell className="text-xs">
                          NPS {ctr.npsScore ?? '—'}/10 • CSAT {ctr.csatScore ?? '—'}/5
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TabsContent>

              <TabsContent value="documents" className="mt-0 p-5">
                <DocumentList documents={company.documents} companyId={company.id} />
              </TabsContent>
            </Tabs>
          </Card>
        </section>
      </div>
    </div>
  );
}
