import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { CalendarClock, CheckCircle2, Image as ImageIcon, Plus } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { AppDispatch } from '@/store';
import {
  useGetSocialOverviewQuery,
  useGetSocialPublicationsQuery,
  useUpdateSocialPublicationStatusMutation,
} from '@/store/api/socialApi';
import { addToast } from '@/store/slices/uiSlice';
import { CreateSocialPublicationDialog } from './CreateSocialPublicationDialog';
import { PUB_STATUS_META, formatShortDateFr } from './socialFormatters';

export function SocialPublicationsPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { user } = useAuth();
  const canEditSocial =
    user?.role === 'ADMIN' || user?.role === 'MARKETING' || user?.role === 'SALES';

  const [clientId, setClientId] = useState<string>('');
  const [status, setStatus] = useState<string>('');
  const [network, setNetwork] = useState<string>('');
  const [createOpen, setCreateOpen] = useState(false);

  const overviewQuery = useGetSocialOverviewQuery();
  const pubsQuery = useGetSocialPublicationsQuery({
    clientId: clientId || undefined,
    status: status || undefined,
    network: network || undefined,
  });
  const [updatePubStatus, { isLoading: isUpdating }] =
    useUpdateSocialPublicationStatusMutation();

  const clients = overviewQuery.data?.data.clients ?? [];
  const publications = pubsQuery.data?.data ?? [];

  const handleSimulateStatus = async (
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
          description: `Publication ${pubId} passée en "${PUB_STATUS_META[targetStatus]?.label}".`,
          variant: 'success',
        })
      );
    } catch {
      dispatch(addToast({ title: 'Erreur mise à jour', variant: 'destructive' }));
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        objectLabel="Réseaux sociaux & Publicité — Myriam"
        title="Publications Sociales (Simulation)"
        description="Liste consolidée des 15 visuels et textes éditoriaux pour les 5 dossiers clients. Création de brouillons et programmation simulée sans publication réelle."
        icon={ImageIcon}
        iconBg="bg-[#0176D3]"
        metrics={[
          { label: 'Publications affichées', value: publications.length, tone: 'info' },
          {
            label: 'Publiées',
            value: publications.filter((p) => p.status === 'publiee').length,
            tone: 'success',
          },
          {
            label: 'Programmées',
            value: publications.filter((p) => p.status === 'programmee').length,
          },
          {
            label: 'Brouillons',
            value: publications.filter((p) => p.status === 'brouillon').length,
          },
        ]}
        actions={
          canEditSocial ? (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Créer une publication
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 p-4">
          <select
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            className="h-9 rounded-[9px] border border-[#DFE6F0] bg-white px-3 text-xs text-[#172641]"
          >
            <option value="">Tous les dossiers clients (5)</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id} — {c.name}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-9 rounded-[9px] border border-[#DFE6F0] bg-white px-3 text-xs text-[#172641]"
          >
            <option value="">Tous les statuts</option>
            <option value="publiee">Publiée</option>
            <option value="programmee">Programmée</option>
            <option value="brouillon">Brouillon</option>
          </select>

          <select
            value={network}
            onChange={(e) => setNetwork(e.target.value)}
            className="h-9 rounded-[9px] border border-[#DFE6F0] bg-white px-3 text-xs text-[#172641]"
          >
            <option value="">Tous les réseaux</option>
            <option value="instagram">Instagram</option>
            <option value="facebook">Facebook</option>
          </select>
        </CardContent>
      </Card>

      {pubsQuery.isLoading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <Card key={idx} className="h-72 animate-pulse bg-[#FAFAFB]" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {publications.map((pub) => {
            const stMeta = PUB_STATUS_META[pub.status] ?? {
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
                      <Link
                        to={`/social/clients/${pub.clientId}`}
                        className="text-xs font-bold text-[#254FBB] hover:underline"
                      >
                        {pub.client?.name ?? pub.clientId}
                      </Link>
                      <Badge variant={stMeta.variant}>{stMeta.label}</Badge>
                    </div>
                    <h3 className="text-[13.5px] font-bold text-[#172641]">
                      <span className="mr-1.5 font-mono text-xs text-[#64738B]">{pub.id}</span>
                      {pub.title}
                    </h3>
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
                            ? `Programmée le ${formatShortDateFr(pub.scheduledAt)}`
                            : 'Brouillon local'}
                      </span>
                      <span className="font-semibold text-[#994D14]">Mode simulation</span>
                    </div>

                    {canEditSocial && pub.status === 'brouillon' && (
                      <div className="flex gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 flex-1 text-[11px]"
                          disabled={isUpdating}
                          onClick={() => handleSimulateStatus(pub.id, 'programmee')}
                        >
                          <CalendarClock className="h-3 w-3" />
                          Programmer
                        </Button>
                        <Button
                          size="sm"
                          className="h-7 flex-1 text-[11px]"
                          disabled={isUpdating}
                          onClick={() => handleSimulateStatus(pub.id, 'publiee')}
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
      )}

      {clients.length > 0 && (
        <CreateSocialPublicationDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          clients={clients}
        />
      )}
    </div>
  );
}
