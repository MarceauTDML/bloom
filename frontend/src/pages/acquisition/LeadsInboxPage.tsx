import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { CheckCircle2, Inbox, Search, UserCheck, XCircle } from 'lucide-react';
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
import { usePermissions } from '@/hooks/usePermissions';
import { AppDispatch } from '@/store';
import { useGetContactsQuery, useQualifyContactMutation } from '@/store/api/contactsApi';
import { addToast } from '@/store/slices/uiSlice';
import { CHANNEL_LABELS, LEAD_STATUS_LABELS, LeadStatus } from '@/types/enums.types';

const STATUSES: readonly (LeadStatus | 'ALL')[] = [
  'ALL',
  'NEW',
  'QUALIFYING',
  'QUALIFIED',
  'DISQUALIFIED',
];

export function LeadsInboxPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { canQualifyLeads } = usePermissions();
  const [statusFilter, setStatusFilter] = useState<LeadStatus | 'ALL'>('NEW');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);

  const { data, isLoading } = useGetContactsQuery({
    page: 1,
    limit: 50,
    leadStatus: statusFilter === 'ALL' ? undefined : statusFilter,
    search: debouncedSearch || undefined,
  });

  const [qualifyContact, { isLoading: isQualifying }] = useQualifyContactMutation();

  const handleQualifyRoundRobin = async (id: string, fullName: string) => {
    try {
      const res = await qualifyContact({ id, leadStatus: 'QUALIFIED' }).unwrap();
      const assignee = res.data.contact.assignedTo;
      dispatch(
        addToast({
          title: `Lead ${fullName} qualifié`,
          description: assignee
            ? `Attribué en Round-Robin à ${assignee.firstName} ${assignee.lastName}.`
            : 'Statut mis à jour en QUALIFIED.',
          variant: 'success',
        })
      );
    } catch {
      dispatch(
        addToast({
          title: 'Erreur qualification',
          description: 'Impossible de qualifier ce lead.',
          variant: 'destructive',
        })
      );
    }
  };

  const handleDisqualify = async (id: string) => {
    try {
      await qualifyContact({
        id,
        leadStatus: 'DISQUALIFIED',
        disqualifiedReason: 'Hors cible / Budget insuffisant',
      }).unwrap();
      dispatch(addToast({ title: 'Lead disqualifié', variant: 'default' }));
    } catch {
      dispatch(addToast({ title: 'Erreur', variant: 'destructive' }));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        objectLabel="Acquisition Marketing"
        title="File de Qualification des Leads"
        description="Scoring automatique (0-100) et attribution Round-Robin au commercial le moins chargé."
        icon={Inbox}
        iconBg="bg-[#0176D3]"
        metrics={[
          { label: 'Leads affichés', value: (data?.data ?? []).length, tone: 'info' },
          {
            label: 'Total base',
            value: data?.meta?.total ?? (data?.data ?? []).length,
          },
        ]}
        actions={
          <Link to="/capture-lead">
            <Button variant="outline" size="sm">
              Ouvrir formulaire public démo
            </Button>
          </Link>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((st) => (
            <Button
              key={st}
              size="sm"
              variant={statusFilter === st ? 'default' : 'outline'}
              onClick={() => setStatusFilter(st)}
            >
              {st === 'ALL' ? 'Tous' : LEAD_STATUS_LABELS[st]}
            </Button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Filtrer par nom, email, société..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Contact</TableHead>
                <TableHead>Entreprise</TableHead>
                <TableHead>Origine & Campagne</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Commercial attribué</TableHead>
                {canQualifyLeads && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    Chargement des leads...
                  </TableCell>
                </TableRow>
              ) : (data?.data ?? []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    Aucun lead pour ce filtre.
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
                        {contact.email} {contact.jobTitle ? `• ${contact.jobTitle}` : ''}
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
                    <TableCell>
                      <p className="text-xs font-medium">
                        {contact.channel ? CHANNEL_LABELS[contact.channel] : '—'}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {contact.campaign?.code ?? contact.sourceDetail ?? '—'}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          contact.leadScore >= 70
                            ? 'success'
                            : contact.leadScore >= 40
                              ? 'warning'
                              : 'secondary'
                        }
                      >
                        {contact.leadScore}/100
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <StatusBadge kind="lead" value={contact.leadStatus} />
                    </TableCell>
                    <TableCell>
                      {contact.assignedTo ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium">
                          <UserCheck className="h-3.5 w-3.5 text-emerald-700" />
                          {contact.assignedTo.firstName} {contact.assignedTo.lastName}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">Non attribué</span>
                      )}
                    </TableCell>
                    {canQualifyLeads && (
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          {contact.leadStatus !== 'QUALIFIED' && (
                            <Button
                              size="sm"
                              disabled={isQualifying}
                              onClick={() =>
                                void handleQualifyRoundRobin(
                                  contact.id,
                                  `${contact.firstName} ${contact.lastName}`
                                )
                              }
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Qualifier & Attribuer
                            </Button>
                          )}
                          {contact.leadStatus !== 'DISQUALIFIED' &&
                            contact.leadStatus !== 'QUALIFIED' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={isQualifying}
                                onClick={() => void handleDisqualify(contact.id)}
                                title="Disqualifier"
                              >
                                <XCircle className="h-4 w-4 text-red-600" />
                              </Button>
                            )}
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
