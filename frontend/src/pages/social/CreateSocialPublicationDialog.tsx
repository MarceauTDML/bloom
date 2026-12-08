import { FormEvent, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { AlertTriangle, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AppDispatch } from '@/store';
import { useCreateSocialPublicationMutation } from '@/store/api/socialApi';
import { addToast } from '@/store/slices/uiSlice';
import { SocialAccountItem } from '@/types/social.types';

interface ClientOption {
  id: string;
  name: string;
  accounts: SocialAccountItem[];
}

interface CreateSocialPublicationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clients: ClientOption[];
  defaultClientId?: string;
}

const SAMPLE_MEDIA_OPTIONS = [
  { label: 'Aucun visuel', value: '' },
  ...Array.from({ length: 15 }, (_, idx) => {
    const code = `PUB-${String(idx + 1).padStart(3, '0')}`;
    return { label: `${code}.jpg`, value: `/social-medias/${code}.jpg` };
  }),
];

export function CreateSocialPublicationDialog({
  open,
  onOpenChange,
  clients,
  defaultClientId,
}: CreateSocialPublicationDialogProps) {
  const dispatch = useDispatch<AppDispatch>();
  const [createPublication, { isLoading }] = useCreateSocialPublicationMutation();

  const initialClientId = defaultClientId || clients[0]?.id || '';
  const [clientId, setClientId] = useState(initialClientId);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [status, setStatus] = useState<'brouillon' | 'programmee'>('brouillon');
  const [scheduledAt, setScheduledAt] = useState('2026-12-18T10:00');
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);
  const [mediaPath, setMediaPath] = useState('/social-medias/PUB-001.jpg');

  useEffect(() => {
    if (defaultClientId) {
      setClientId(defaultClientId);
    } else if (!clientId && clients[0]) {
      setClientId(clients[0].id);
    }
  }, [defaultClientId, clients, clientId]);

  const activeClient = clients.find((c) => c.id === clientId) ?? clients[0];

  useEffect(() => {
    if (activeClient) {
      setSelectedAccounts(activeClient.accounts[0] ? [activeClient.accounts[0].id] : []);
    }
  }, [activeClient?.id]);

  const toggleAccount = (accountId: string) => {
    setSelectedAccounts((prev) =>
      prev.includes(accountId) ? prev.filter((id) => id !== accountId) : [...prev, accountId]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeClient || selectedAccounts.length === 0) {
      dispatch(
        addToast({
          title: 'Destination requise',
          description: 'Sélectionnez au moins un compte social de destination.',
          variant: 'destructive',
        })
      );
      return;
    }

    try {
      await createPublication({
        clientId: activeClient.id,
        title,
        body,
        status,
        scheduledAt: status === 'programmee' ? new Date(scheduledAt).toISOString() : null,
        accountIds: selectedAccounts,
        mediaPath: mediaPath || null,
      }).unwrap();

      dispatch(
        addToast({
          title: 'Publication enregistrée (simulation)',
          description:
            status === 'programmee'
              ? 'Publication programmée en base locale. Aucun envoi réel effectué.'
              : 'Brouillon sauvegardé dans le dossier client.',
          variant: 'success',
        })
      );
      setTitle('');
      setBody('');
      onOpenChange(false);
    } catch {
      dispatch(
        addToast({
          title: 'Erreur création publication',
          description: 'Vérifiez les champs et réessayez.',
          variant: 'destructive',
        })
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-[#0176D3]" />
            Créer une publication (Simulation)
          </DialogTitle>
          <DialogDescription>
            Enregistre un brouillon ou une programmation locale dans le CRM. Aucune publication
            réelle n&apos;est envoyée vers Instagram ou Facebook.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-start gap-2 rounded-md border border-[#F6D7A3] bg-[#FEF6E7] p-2.5 text-xs text-[#8C4A00]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Mode simulation uniquement : comptes sociaux non connectés (`creation_reelle_autorisee = false`).
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-[#3E3E3C]">Dossier client</label>
              <select
                value={activeClient?.id ?? ''}
                onChange={(e) => setClientId(e.target.value)}
                disabled={Boolean(defaultClientId)}
                className="mt-1 h-9 w-full rounded-md border border-[#D8D8D8] bg-white px-2.5 text-xs"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} — {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#3E3E3C]">Statut initial</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'brouillon' | 'programmee')}
                className="mt-1 h-9 w-full rounded-md border border-[#D8D8D8] bg-white px-2.5 text-xs"
              >
                <option value="brouillon">Brouillon</option>
                <option value="programmee">Programmée (simulé)</option>
              </select>
            </div>
          </div>

          {status === 'programmee' && (
            <div>
              <label className="text-xs font-semibold text-[#3E3E3C]">
                Date &amp; heure de programmation
              </label>
              <Input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="mt-1 h-9 text-xs"
                required
              />
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-[#3E3E3C]">Titre de la publication</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex : Avant-première collection printemps"
              className="mt-1 h-9 text-xs"
              required
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#3E3E3C]">Texte éditorial</label>
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={3}
              placeholder="Rédigez le message de la publication..."
              className="mt-1 text-xs"
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-[#3E3E3C]">
                Comptes de destination ({activeClient?.name})
              </label>
              <div className="mt-1.5 space-y-1.5">
                {(activeClient?.accounts ?? []).map((acc) => {
                  const checked = selectedAccounts.includes(acc.id);
                  return (
                    <label
                      key={acc.id}
                      className="flex cursor-pointer items-center gap-2 rounded border border-[#E5E5E5] bg-[#FAFAFB] px-2.5 py-1.5 text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAccount(acc.id)}
                      />
                      <span className="capitalize font-medium">{acc.network}</span>
                      <span className="truncate text-[#5C5C5C]">{acc.handle}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#3E3E3C]">Visuel JPEG (1080×1080)</label>
              <select
                value={mediaPath}
                onChange={(e) => setMediaPath(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-[#D8D8D8] bg-white px-2.5 text-xs"
              >
                {SAMPLE_MEDIA_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Enregistrement...' : 'Enregistrer (Simulation)'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
