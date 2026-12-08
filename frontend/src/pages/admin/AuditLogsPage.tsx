import { useState } from 'react';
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
import { useGetAuditLogsQuery } from '@/store/api/authApi';
import { formatDateTimeFr } from '@/utils/date.util';

export function AuditLogsPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useGetAuditLogsQuery({ page, limit: 25 });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Journal d'Audit & Traçabilité Sécurité"
        description="Historique horodaté des connexions, mutations et transitions critiques."
      />

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Acteur</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entité</TableHead>
                <TableHead>Identifiant / IP</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    Chargement...
                  </TableCell>
                </TableRow>
              ) : (
                (data?.data ?? []).map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs">{formatDateTimeFr(log.createdAt)}</TableCell>
                    <TableCell className="text-xs">
                      {log.actor ? `${log.actor.firstName} ${log.actor.lastName} (${log.actor.role})` : 'Système'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{log.action}</Badge>
                    </TableCell>
                    <TableCell className="text-xs font-medium">{log.entityType}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {log.entityId} {log.ipAddress ? `• ${log.ipAddress}` : ''}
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
            Page {data.meta.page} / {data.meta.totalPages} ({data.meta.total} entrées)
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
