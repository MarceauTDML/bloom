import { FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { Building2, Globe, Plus, Search } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { AppDispatch } from '@/store';
import { useCreateCompanyMutation, useGetCompaniesQuery } from '@/store/api/companiesApi';
import { addToast } from '@/store/slices/uiSlice';
import {
  ClientSector,
  COMPANY_SIZE_LABELS,
  CompanySize,
  SECTOR_LABELS,
} from '@/types/enums.types';

const SECTORS = Object.keys(SECTOR_LABELS) as ClientSector[];
const SIZES = Object.keys(COMPANY_SIZE_LABELS) as CompanySize[];

export function CompaniesListPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { canCreateCompany } = usePermissions();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [sectorFilter, setSectorFilter] = useState<ClientSector | ''>('');
  const [sizeFilter, setSizeFilter] = useState<CompanySize | ''>('');
  const [clientFilter, setClientFilter] = useState<'ALL' | 'CLIENT' | 'PROSPECT'>('ALL');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useGetCompaniesQuery({
    page,
    limit: 20,
    search: debouncedSearch || undefined,
    sector: sectorFilter || undefined,
    size: sizeFilter || undefined,
    isClient: clientFilter === 'ALL' ? undefined : clientFilter === 'CLIENT',
  });

  const [createCompany, { isLoading: isCreating }] = useCreateCompanyMutation();
  const [openCreate, setOpenCreate] = useState(false);
  const [name, setName] = useState('');
  const [sector, setSector] = useState<ClientSector>('COMMERCE_ECOMMERCE');
  const [size, setSize] = useState<CompanySize>('PME');
  const [city, setCity] = useState('Paris');
  const [country, setCountry] = useState('France');
  const [isInternational, setIsInternational] = useState(false);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createCompany({
        name: name.trim(),
        sector,
        size,
        city: city.trim() || null,
        country: country.trim() || 'France',
        isInternational,
        isClient: false,
      }).unwrap();
      setName('');
      setOpenCreate(false);
      dispatch(addToast({ title: 'Entreprise créée', variant: 'success' }));
    } catch {
      dispatch(addToast({ title: 'Erreur création entreprise', variant: 'destructive' }));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        objectLabel="Portefeuille B2B"
        title="Entreprises & Comptes Clients"
        description="Portefeuille segmenté par taille (PME, ETI, GE) et secteur d'activité."
        icon={Building2}
        iconBg="bg-[#0176D3]"
        metrics={[
          { label: 'Total portefeuille', value: data?.meta?.total ?? 80, tone: 'info' },
        ]}
        actions={
          canCreateCompany && (
            <Button onClick={() => setOpenCreate(true)}>
              <Plus className="h-4 w-4" />
              Nouvelle entreprise
            </Button>
          )
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Nom, SIRET, ville..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>

        <select
          value={sectorFilter}
          onChange={(e) => {
            setSectorFilter(e.target.value as ClientSector | '');
            setPage(1);
          }}
          className="h-9 rounded-md border border-input bg-white px-3 text-sm"
        >
          <option value="">Tous secteurs</option>
          {SECTORS.map((s) => (
            <option key={s} value={s}>
              {SECTOR_LABELS[s]}
            </option>
          ))}
        </select>

        <select
          value={sizeFilter}
          onChange={(e) => {
            setSizeFilter(e.target.value as CompanySize | '');
            setPage(1);
          }}
          className="h-9 rounded-md border border-input bg-white px-3 text-sm"
        >
          <option value="">Toutes tailles</option>
          {SIZES.map((sz) => (
            <option key={sz} value={sz}>
              {COMPANY_SIZE_LABELS[sz]}
            </option>
          ))}
        </select>

        <div className="flex rounded-lg border bg-white p-0.5">
          {(['ALL', 'CLIENT', 'PROSPECT'] as const).map((mode) => (
            <Button
              key={mode}
              size="sm"
              variant={clientFilter === mode ? 'default' : 'ghost'}
              onClick={() => {
                setClientFilter(mode);
                setPage(1);
              }}
            >
              {mode === 'ALL' ? 'Tous' : mode === 'CLIENT' ? 'Clients' : 'Prospects'}
            </Button>
          ))}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Entreprise</TableHead>
                <TableHead>Secteur</TableHead>
                <TableHead>Taille</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Référent</TableHead>
                <TableHead className="text-right">Activité (Opps / Projets)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    Chargement...
                  </TableCell>
                </TableRow>
              ) : (
                (data?.data ?? []).map((company) => (
                  <TableRow key={company.id}>
                    <TableCell>
                      <Link
                        to={`/crm/companies/${company.id}`}
                        className="flex items-center gap-2 font-semibold text-slate-900 hover:text-emerald-700"
                      >
                        <Building2 className="h-4 w-4 text-emerald-700" />
                        <span>{company.name}</span>
                        {company.isInternational && (
                          <Globe className="h-3.5 w-3.5 text-sky-600" aria-label="International" />
                        )}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {company.city ?? '—'}, {company.country}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs">
                      {company.sector ? SECTOR_LABELS[company.sector] : 'Non renseigné'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{company.size}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={company.isClient ? 'success' : 'secondary'}>
                        {company.isClient ? 'Client actif' : 'Prospect'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      {company.owner
                        ? `${company.owner.firstName} ${company.owner.lastName}`
                        : 'Non attribué'}
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">
                      {company._count?.opportunities ?? 0} opp. • {company._count?.projects ?? 0} proj. •{' '}
                      {company._count?.contracts ?? 0} ctr.
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {data?.meta && data.meta.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Page {data.meta.page} / {data.meta.totalPages} ({data.meta.total} entreprises)
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Précédent
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= data.meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Suivant
            </Button>
          </div>
        </div>
      )}

      <Dialog open={openCreate} onOpenChange={setOpenCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Créer une entreprise</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium">Raison sociale *</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Secteur</label>
                <select
                  value={sector}
                  onChange={(e) => setSector(e.target.value as ClientSector)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                >
                  {SECTORS.map((s) => (
                    <option key={s} value={s}>
                      {SECTOR_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Taille</label>
                <select
                  value={size}
                  onChange={(e) => setSize(e.target.value as CompanySize)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                >
                  {SIZES.map((sz) => (
                    <option key={sz} value={sz}>
                      {COMPANY_SIZE_LABELS[sz]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Ville</label>
                <Input value={city} onChange={(e) => setCity(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Pays</label>
                <Input value={country} onChange={(e) => setCountry(e.target.value)} />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isInternational}
                onChange={(e) => setIsInternational(e.target.checked)}
              />
              Compte international (hors France)
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenCreate(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={isCreating}>
                Créer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
