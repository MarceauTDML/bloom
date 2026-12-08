import { FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Calendar, Mail, MessageSquare, Phone, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AppDispatch } from '@/store';
import { useCreateActivityMutation } from '@/store/api/companiesApi';
import { addToast } from '@/store/slices/uiSlice';
import { ActivityItem } from '@/types/crm.types';
import { ACTIVITY_TYPE_LABELS, ActivityType } from '@/types/enums.types';
import { formatDateTimeFr } from '@/utils/date.util';

interface ActivityTimelineProps {
  activities: ActivityItem[];
  companyId?: string;
  contactId?: string;
  opportunityId?: string;
  projectId?: string;
  allowCreate?: boolean;
}

const LOGGABLE_TYPES: readonly ActivityType[] = ['NOTE', 'CALL', 'EMAIL', 'MEETING'];

export function ActivityTimeline({
  activities,
  companyId,
  contactId,
  opportunityId,
  projectId,
  allowCreate = true,
}: ActivityTimelineProps) {
  const dispatch = useDispatch<AppDispatch>();
  const [createActivity, { isLoading }] = useCreateActivityMutation();

  const [type, setType] = useState<ActivityType>('NOTE');
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return;
    try {
      await createActivity({
        type,
        subject: subject.trim(),
        content: content.trim() || undefined,
        companyId,
        contactId,
        opportunityId,
        projectId,
      }).unwrap();
      setSubject('');
      setContent('');
      dispatch(addToast({ title: 'Activité enregistrée', variant: 'success' }));
    } catch {
      dispatch(
        addToast({
          title: 'Erreur',
          description: 'Impossible d’enregistrer cette activité.',
          variant: 'destructive',
        })
      );
    }
  };

  const renderIcon = (actType: ActivityType) => {
    switch (actType) {
      case 'CALL':
        return <Phone className="h-3.5 w-3.5" />;
      case 'EMAIL':
      case 'QUOTE_SENT':
        return <Mail className="h-3.5 w-3.5" />;
      case 'MEETING':
        return <Calendar className="h-3.5 w-3.5" />;
      default:
        return <MessageSquare className="h-3.5 w-3.5" />;
    }
  };

  return (
    <div className="space-y-5">
      {allowCreate && (
        <form onSubmit={handleSubmit} className="space-y-3 rounded-lg border bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-center gap-2">
            {LOGGABLE_TYPES.map((itemType) => (
              <Button
                key={itemType}
                type="button"
                size="sm"
                variant={type === itemType ? 'default' : 'outline'}
                onClick={() => setType(itemType)}
              >
                {ACTIVITY_TYPE_LABELS[itemType]}
              </Button>
            ))}
          </div>
          <Input
            placeholder="Objet de l'échange (ex: Appel de cadrage, Compte-rendu réunion...)"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
          />
          <Textarea
            placeholder="Notes détaillées (optionnel)..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={2}
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={isLoading || !subject.trim()}
              className="bg-[#0176D3] text-white hover:bg-[#014486] disabled:bg-[#0176D3] disabled:text-white disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Consigner l'échange
            </Button>
          </div>
        </form>
      )}

      {activities.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Aucune activité enregistrée pour le moment.
        </p>
      ) : (
        <ol className="relative ml-3 space-y-4 border-l border-slate-200 pl-6">
          {activities.map((act) => (
            <li key={act.id} className="relative rounded-lg border bg-card p-3.5 shadow-2xs">
              <span className="absolute -left-[33px] top-4 flex h-6 w-6 items-center justify-center rounded-full border bg-white text-emerald-700">
                {renderIcon(act.type)}
              </span>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{ACTIVITY_TYPE_LABELS[act.type]}</Badge>
                  <span className="text-sm font-semibold text-slate-900">{act.subject}</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {formatDateTimeFr(act.occurredAt)}
                </span>
              </div>
              {act.content && (
                <p className="mt-1.5 whitespace-pre-line text-sm text-slate-600">{act.content}</p>
              )}
              <p className="mt-2 text-xs text-muted-foreground">
                Par {act.author.firstName} {act.author.lastName}
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
