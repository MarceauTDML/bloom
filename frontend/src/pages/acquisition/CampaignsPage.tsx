import { FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Megaphone, Plus } from 'lucide-react';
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
import { usePermissions } from '@/hooks/usePermissions';
import { AppDispatch } from '@/store';
import {
  useCreateCampaignMutation,
  useGetCampaignsQuery,
  useUpdateCampaignMutation,
} from '@/store/api/campaignsApi';
import { addToast } from '@/store/slices/uiSlice';
import {
  AcquisitionChannel,
  CHANNEL_LABELS,
  ClientSector,
  SECTOR_LABELS,
} from '@/types/enums.types';
import { formatCurrencyHT } from '@/utils/currency.util';
import { formatDateFr } from '@/utils/date.util';

const CHANNELS = Object.keys(CHANNEL_LABELS) as AcquisitionChannel[];
const SECTORS = Object.keys(SECTOR_LABELS) as ClientSector[];

export function CampaignsPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { canManageCampaigns } = usePermissions();
  const { data, isLoading } = useGetCampaignsQuery({ page: 1, limit: 50 });
  const [createCampaign, { isLoading: isCreating }] = useCreateCampaignMutation();
  const [updateCampaign] = useUpdateCampaignMutation();

  const [openCreate, setOpenCreate] = useState(false);
  const [name, setName] = useState('');
  const [channel, setChannel] = useState<AcquisitionChannel>('LINKEDIN_ADS');
  const [targetSector, setTargetSector] = useState<ClientSector | ''>('COMMERCE_ECOMMERCE');
  const [budgetHT, setBudgetHT] = useState('15000');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createCampaign({
        name: name.trim(),
        channel,
        targetSector: targetSector || null,
        budgetHT: budgetHT ? Number(budgetHT) : null,
        startDate,
        isActive: true,
      }).unwrap();
      setName('');
      setOpenCreate(false);
      dispatch(addToast({ title: 'Campagne créée', variant: 'success' }));
    } catch {
      dispatch(addToast({ title: 'Erreur création campagne', variant: 'destructive' }));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        objectLabel="ACQUISITION / CAMPAGNES"
        title="Campagnes Marketing & ROI"
        description="Suivi des canaux d'acquisition, leads générés, affaires gagnées et ROI."
        actions={
          canManageCampaigns && (
            <Button onClick={() => setOpenCreate(true)}>
              <Plus className="h-4 w-4" />
              Nouvelle campagne
            </Button>
          )
        }
      />

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code & Nom</TableHead>
                <TableHead>Canal</TableHead>
                <TableHead>Budget HT</TableHead>
                <TableHead>Leads (SQL)</TableHead>
                <TableHead>CA WON</TableHead>
                <TableHead>ROI</TableHead>
                <TableHead>Statut</TableHead>
                {canManageCampaigns && <TableHead className="text-right">Action</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground">
                    Chargement des campagnes...
                  </TableCell>
                </TableRow>
              ) : (
                (data?.data ?? []).map((camp) => (
                  <TableRow key={camp.id}>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] bg-[#EAF0FF] text-[#254FBB]">
                          <Megaphone className="h-3.5 w-3.5" />
                        </span>
                        <div>
                          <p className="font-bold text-[#172641]">{camp.name}</p>
                          <p className="text-xs text-[#64738B]">
                            {camp.code} • Début {formatDateFr(camp.startDate)}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="default">{CHANNEL_LABELS[camp.channel]}</Badge>
                    </TableCell>
                    <TableCell className="font-medium text-[#172641]">
                      {formatCurrencyHT(camp.budgetHT)}
                    </TableCell>
                    <TableCell>
                      <span className="font-bold text-[#172641]">{camp.metrics.leadsCount}</span>{' '}
                      <span className="text-xs text-[#64738B]">
                        ({camp.metrics.qualifiedLeadsCount} qualifiés)
                      </span>
                    </TableCell>
                    <TableCell className="font-bold text-[#117158]">
                      {formatCurrencyHT(camp.metrics.wonRevenueHT)}
                    </TableCell>
                    <TableCell>
                      {camp.metrics.roiPct !== null ? (
                        <Badge variant={camp.metrics.roiPct >= 0 ? 'success' : 'destructive'}>
                          {camp.metrics.roiPct}%
                        </Badge>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={camp.isActive ? 'success' : 'secondary'}>
                        {camp.isActive ? 'Active' : 'Terminée'}
                      </Badge>
                    </TableCell>
                    {canManageCampaigns && (
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            void updateCampaign({ id: camp.id, isActive: !camp.isActive })
                          }
                        >
                          {camp.isActive ? 'Clôturer' : 'Réactiver'}
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={openCreate} onOpenChange={setOpenCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Créer une campagne marketing</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium">Nom de la campagne *</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Canal</label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as AcquisitionChannel)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                >
                  {CHANNELS.map((ch) => (
                    <option key={ch} value={ch}>
                      {CHANNEL_LABELS[ch]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Secteur cible</label>
                <select
                  value={targetSector}
                  onChange={(e) => setTargetSector(e.target.value as ClientSector | '')}
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                >
                  <option value="">Tous secteurs</option>
                  {SECTORS.map((sec) => (
                    <option key={sec} value={sec}>
                      {SECTOR_LABELS[sec]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Budget HT (€)</label>
                <Input
                  type="number"
                  min="0"
                  value={budgetHT}
                  onChange={(e) => setBudgetHT(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Date de lancement</label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>
            </div>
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
