import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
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
        objectLabel="ADMINISTRATION / SÉCURITÉ"
        title="Journal d'Audit & Traçabilité"
        description="Historique horodaté des connexions, mutations et transitions critiques."
      />

      <Card className="overflow-hidden">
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
                  <TableCell colSpan={5} className="text-center text-xs text-[#64738B]">
                    Chargement...
                  </TableCell>
                </TableRow>
              ) : (
                (data?.data ?? []).map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs text-[#51617A]">
                      {formatDateTimeFr(log.createdAt)}
                    </TableCell>
                    <TableCell className="text-xs font-semibold text-[#172641]">
                      {log.actor
                        ? `${log.actor.firstName} ${log.actor.lastName} (${log.actor.role})`
                        : 'Système'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="default">{log.action}</Badge>
                    </TableCell>
                    <TableCell className="text-xs font-semibold text-[#172641]">
                      {log.entityType}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-[#64738B]">
                      {log.entityId} {log.ipAddress ? `• ${log.ipAddress}` : ''}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>

        {data?.meta && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF1F7] px-5 py-3.5 text-[12px] text-[#64738B]">
            <span>
              Page {data.meta.page} / {data.meta.totalPages} ({data.meta.total} entrées)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 items-center gap-1 rounded-[7px] border border-[#DFE6F0] bg-white px-2.5 text-[12px] font-medium text-[#51617A] hover:bg-[#F3F6FB] disabled:opacity-45"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Précédent
              </button>
              <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-[7px] bg-[#EAF0FF] px-2.5 text-[12px] font-bold text-[#254FBB]">
                {page}
              </span>
              <button
                type="button"
                disabled={page >= data.meta.totalPages}
                onClick={() => setPage((p) => Math.min(data.meta!.totalPages, p + 1))}
                className="inline-flex h-8 items-center gap-1 rounded-[7px] border border-[#DFE6F0] bg-white px-2.5 text-[12px] font-medium text-[#51617A] hover:bg-[#F3F6FB] disabled:opacity-45"
              >
                Suivant
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
