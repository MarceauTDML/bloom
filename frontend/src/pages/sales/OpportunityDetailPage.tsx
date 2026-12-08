import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Download, FilePlus, Send } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { QuoteBuilderModal } from '@/components/pipeline/QuoteBuilderModal';
import { WonHandoverModal } from '@/components/pipeline/WonHandoverModal';
import { ActivityTimeline } from '@/components/shared/ActivityTimeline';
import { DocumentList } from '@/components/shared/DocumentList';
import { StatusBadge } from '@/components/shared/StatusBadge';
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
import { usePermissions } from '@/hooks/usePermissions';
import { downloadAuthenticatedBlob } from '@/services/api.client';
import { AppDispatch } from '@/store';
import { useGetOpportunityByIdQuery, useSendQuoteMutation } from '@/store/api/opportunitiesApi';
import { addToast } from '@/store/slices/uiSlice';
import { POLE_LABELS } from '@/types/enums.types';
import { formatCurrencyHT } from '@/utils/currency.util';
import { formatDateFr } from '@/utils/date.util';

export function OpportunityDetailPage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const { canManageOpportunities } = usePermissions();

  const { data, isLoading } = useGetOpportunityByIdQuery(id ?? '', { skip: !id });
  const [sendQuote, { isLoading: isSending }] = useSendQuoteMutation();

  const [openQuoteModal, setOpenQuoteModal] = useState(false);
  const [openWonModal, setOpenWonModal] = useState(false);

  const opp = data?.data;

  if (isLoading) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Chargement...</p>;
  }
  if (!opp) {
    return <p className="py-10 text-center text-sm text-red-600">Opportunité introuvable.</p>;
  }

  const handleSendQuote = async (quoteId: string) => {
    try {
      await sendQuote({ id: quoteId, followUpDays: 7 }).unwrap();
      dispatch(
        addToast({
          title: 'Devis envoyé (PDF généré)',
          description: 'Relance planifiée à J+7.',
          variant: 'success',
        })
      );
    } catch {
      dispatch(addToast({ title: 'Erreur lors de l’envoi', variant: 'destructive' }));
    }
  };

  return (
    <div className="space-y-6">
      <Link to="/sales/pipeline">
        <Button variant="ghost" size="sm">
          <ArrowLeft className="h-4 w-4" />
          Retour Pipeline
        </Button>
      </Link>

      <PageHeader
        objectLabel="VENTES / FICHE OPPORTUNITÉ"
        title={`${opp.reference} — ${opp.title}`}
        description={`${opp.company.name} • ${POLE_LABELS[opp.pole]} • Propriétaire : ${opp.owner.firstName} ${opp.owner.lastName}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge kind="stage" value={opp.stage} />
            {opp.isOverdueFollowUp && <Badge variant="destructive">Relance en retard</Badge>}
            {canManageOpportunities && opp.stage !== 'WON' && opp.stage !== 'LOST' && (
              <>
                <Button size="sm" variant="outline" onClick={() => setOpenQuoteModal(true)}>
                  <FilePlus className="h-4 w-4" />
                  Nouveau devis
                </Button>
                <Button size="sm" onClick={() => setOpenWonModal(true)}>
                  <CheckCircle2 className="h-4 w-4" />
                  Passer en WON (Handover)
                </Button>
              </>
            )}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#51617A]">Montant HT</p>
            <p className="mt-1.5 text-xl font-bold text-[#172641]">{formatCurrencyHT(opp.amountHT)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#51617A]">Probabilité</p>
            <p className="mt-1.5 text-xl font-bold text-[#172641]">{opp.probability} %</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#51617A]">Prochaine relance</p>
            <p className="mt-1.5 text-sm font-bold text-[#172641]">{formatDateFr(opp.nextFollowUpAt)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#51617A]">Projet Delivery lié</p>
            {opp.project ? (
              <Link
                to={`/delivery/projects/${opp.project.id}`}
                className="mt-1.5 block text-sm font-bold text-[#254FBB] hover:underline"
              >
                {opp.project.reference} ({opp.project.status})
              </Link>
            ) : (
              <p className="mt-1.5 text-sm text-[#64738B]">Créé au passage Gagné</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Devis & Propositions commerciales</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Référence</TableHead>
                <TableHead>Version</TableHead>
                <TableHead>Montant HT</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Validité</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(opp.quotes ?? []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    Aucun devis généré sur cette opportunité.
                  </TableCell>
                </TableRow>
              ) : (
                (opp.quotes ?? []).map((quote) => (
                  <TableRow key={quote.id}>
                    <TableCell className="font-mono font-semibold">{quote.reference}</TableCell>
                    <TableCell>v{quote.version}</TableCell>
                    <TableCell className="font-semibold">{formatCurrencyHT(quote.amountHT)}</TableCell>
                    <TableCell>
                      <StatusBadge kind="quote" value={quote.status} />
                    </TableCell>
                    <TableCell className="text-xs">{formatDateFr(quote.validUntil)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            downloadAuthenticatedBlob(`/quotes/${quote.id}/pdf`, `${quote.reference}.pdf`)
                          }
                        >
                          <Download className="h-3.5 w-3.5" />
                          PDF
                        </Button>
                        {canManageOpportunities && quote.status === 'DRAFT' && (
                          <Button
                            size="sm"
                            disabled={isSending}
                            onClick={() => void handleSendQuote(quote.id)}
                          >
                            <Send className="h-3.5 w-3.5" />
                            Envoyer (J+7)
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Timeline des échanges</CardTitle>
          </CardHeader>
          <CardContent>
            <ActivityTimeline
              activities={opp.activities ?? []}
              companyId={opp.companyId}
              opportunityId={opp.id}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Documents & Pièces jointes</CardTitle>
          </CardHeader>
          <CardContent>
            <DocumentList
              documents={opp.documents ?? []}
              companyId={opp.companyId}
              opportunityId={opp.id}
            />
          </CardContent>
        </Card>
      </div>

      <QuoteBuilderModal
        open={openQuoteModal}
        onOpenChange={setOpenQuoteModal}
        opportunityId={opp.id}
        defaultAmountHT={opp.amountHT}
      />

      <WonHandoverModal
        opportunity={openWonModal ? opp : null}
        onClose={() => setOpenWonModal(false)}
      />
    </div>
  );
}
