import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import { useGetContactsQuery } from '@/store/api/contactsApi';

export function ContactsListPage() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useGetContactsQuery({
    page,
    limit: 25,
    search: debouncedSearch || undefined,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Annuaire des Contacts B2B"
        description="Ensemble des interlocuteurs clients et prospects (~160 contacts)."
      />

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher un contact ou une entreprise..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="pl-9"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Contact</TableHead>
                <TableHead>Entreprise</TableHead>
                <TableHead>Email & Téléphone</TableHead>
                <TableHead>Statut Lead</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Référent</TableHead>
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
                (data?.data ?? []).map((contact) => (
                  <TableRow key={contact.id}>
                    <TableCell>
                      <p className="font-semibold text-slate-900">
                        {contact.firstName} {contact.lastName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {contact.jobTitle ?? '—'}{' '}
                        {contact.isDecisionMaker ? '• Décisionnaire' : ''}
                      </p>
                    </TableCell>
                    <TableCell>
                      {contact.company ? (
                        <Link
                          to={`/crm/companies/${contact.company.id}`}
                          className="font-medium text-emerald-800 hover:underline"
                        >
                          {contact.company.name}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      <p>{contact.email}</p>
                      <p className="text-muted-foreground">{contact.phone ?? '—'}</p>
                    </TableCell>
                    <TableCell>
                      <StatusBadge kind="lead" value={contact.leadStatus} />
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{contact.leadScore}/100</Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      {contact.assignedTo
                        ? `${contact.assignedTo.firstName} ${contact.assignedTo.lastName}`
                        : '—'}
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
            Page {data.meta.page} / {data.meta.totalPages} ({data.meta.total} contacts)
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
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
    </div>
  );
}
