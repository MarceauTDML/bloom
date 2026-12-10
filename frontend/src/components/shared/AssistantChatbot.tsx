import { FormEvent, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  Bot,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ChatMarkdown } from './ChatMarkdown';
import { useAuth } from '@/hooks/useAuth';
import { RootState } from '@/store';
import {
  AssistantChatMessage,
  useGetAssistantStatusQuery,
  useSendAssistantMessageMutation,
} from '@/store/api/assistantApi';
import { ApiQueryError } from '@/store/api/baseApi';
import { ROLE_LABELS, UserRole } from '@/types/enums.types';
import { cn } from '@/utils/cn';

const STARTER_PROMPTS_BY_ROLE: Record<UserRole, string[]> = {
  ADMIN: [
    'Résume les 23 KPIs de novembre 2026 et les alertes en cours.',
    'Quelles sont les fiches clients incomplètes (A02) ?',
    'Compare les performances des 5 dossiers Réseaux sociaux & Publicité.',
  ],
  SALES: [
    'Quelles sont les 4 relances devis en retard ?',
    'Quels devis sont encore en attente de réponse ?',
    'Quels contrats arrivent à échéance et doivent être renouvelés ?',
  ],
  MARKETING: [
    'Quel est notre CPL, CTR et taux de conversion cohorte ?',
    'Quelles campagnes Réseaux sociaux & Publicité ont les meilleurs résultats ?',
    'Comment importer un CSV de leads sans doublon ?',
  ],
  DELIVERY: [
    'Quels sont les 3 projets en retard actuellement ?',
    'Quels tickets support sont encore ouverts ?',
    'Comment valider le handover d’un projet commercial ?',
  ],
};

export function AssistantChatbot() {
  const { user } = useAuth();
  const location = useLocation();
  const tutorialOpen = useSelector((state: RootState) => state.ui.tutorialOpen);

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AssistantChatMessage[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  const statusQuery = useGetAssistantStatusQuery(undefined, {
    skip: !user || !isOpen,
  });
  const [sendMessage, { isLoading }] = useSendAssistantMessageMutation();

  useEffect(() => {
    setMessages([]);
    setErrorMsg(null);
  }, [user?.id]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, isOpen]);

  if (!user || tutorialOpen) {
    return null;
  }

  const starterPrompts = STARTER_PROMPTS_BY_ROLE[user.role];
  const isConfigured = statusQuery.data?.data.configured ?? true;

  const submitQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    const historySnapshot = [...messages];
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setInput('');
    setErrorMsg(null);

    try {
      const res = await sendMessage({
        message: trimmed,
        history: historySnapshot.slice(-10),
        currentPath: location.pathname,
      }).unwrap();

      setMessages((prev) => [...prev, { role: 'assistant', content: res.data.reply }]);
    } catch (err: unknown) {
      const apiErr = err as ApiQueryError | undefined;
      setErrorMsg(
        apiErr?.message ??
          'Impossible de joindre Assistant Bloom IA. Vérifiez la clé API Mistral du backend.'
      );
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitQuestion(input);
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Ouvrir Assistant Bloom IA"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#192D55] px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition hover:bg-[#254FBB]"
      >
        <Sparkles className="h-4 w-4 text-[#A8D5F5]" />
        <span>Assistant IA</span>
      </button>
    );
  }

  return (
    <section
      aria-label="Assistant Bloom IA"
      className="fixed bottom-5 right-5 z-40 flex h-[540px] max-h-[calc(100vh-5rem)] w-[390px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[15px] border border-[#DFE6F0] bg-white shadow-2xl"
    >
      {/* En-tête Marie */}
      <div className="flex items-center justify-between gap-2 bg-[#192D55] px-4 py-3 text-white">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#4275C6]">
            <Bot className="h-4 w-4 text-white" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold">Assistant Bloom IA</h2>
            <p className="truncate text-[11px] text-[#A8D5F5]">
              Périmètre {ROLE_LABELS[user.role]} • Temps réel
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setErrorMsg(null);
              }}
              title="Nouvelle conversation"
              aria-label="Nouvelle conversation"
              className="rounded p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Fermer l’assistant"
            className="rounded p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Alerte si clé Mistral absente */}
      {!isConfigured && (
        <div className="flex items-start gap-2 border-b border-[#F6D7A3] bg-[#FEF6E7] px-3.5 py-2.5 text-[11px] text-[#8C4A00]">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Clé <code>MISTRAL_API_KEY</code> non configurée dans <code>backend/.env</code>. Ajoutez-la puis redémarrez le backend.
          </span>
        </div>
      )}

      {/* Zone de discussion */}
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-[#F3F6FB] p-3.5">
        {messages.length === 0 ? (
          <div className="space-y-3">
            <div className="rounded-[10px] border border-[#DFE6F0] bg-white p-3 text-xs text-[#51617A]">
              <p className="font-semibold text-[#172641]">
                Bonjour {user.firstName}, comment puis-je vous aider ?
              </p>
              <p className="mt-1 text-[#51617A]">
                Je connais le fonctionnement du CRM ainsi que vos données autorisées en temps réel (KPIs, entreprises, pipeline, projets et dossiers Réseaux sociaux &amp; Publicité).
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#51617A]">
                Suggestions pour votre profil
              </p>
              {starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isLoading}
                  onClick={() => void submitQuestion(prompt)}
                  className="block w-full rounded-[9px] border border-[#DFE6F0] bg-white px-3 py-2 text-left text-xs font-medium text-[#254FBB] transition hover:border-[#254FBB] hover:bg-[#EAF0FF]"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={`${msg.role}-${idx}`}
              className={cn(
                'flex',
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              )}
            >
              <div
                className={cn(
                  'rounded-xl px-3 py-2 text-xs leading-relaxed',
                  msg.role === 'user'
                    ? 'max-w-[85%] whitespace-pre-wrap bg-[#254FBB] text-white'
                    : 'max-w-[92%] border border-[#DFE6F0] bg-white text-[#172641]'
                )}
              >
                {msg.role === 'assistant' ? (
                  <ChatMarkdown content={msg.content} />
                ) : (
                  msg.content
                )}
              </div>
            </div>
          ))
        )}

        {isLoading && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-xl border border-[#E5E5E5] bg-white px-3 py-2 text-xs text-[#5C5C5C]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0176D3]" />
              <span>Analyse en cours...</span>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-lg border border-[#F7C4C6] bg-[#FDECEC] px-3 py-2 text-xs text-[#BA0517]">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Formulaire d'envoi */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-[#E5E5E5] bg-white p-2.5"
      >
        <div className="flex items-center gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Posez une question sur le CRM ou vos KPIs..."
            className="h-9 text-xs"
            disabled={isLoading}
          />
          <Button
            type="submit"
            size="icon"
            disabled={isLoading || input.trim().length === 0}
            aria-label="Envoyer"
            className="h-9 w-9 shrink-0 bg-[#0176D3] text-white hover:bg-[#014486]"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-1.5 text-center text-[10px] text-[#706E6B]">
          Lecture seule • Données filtrées selon vos droits RBAC ({user.role})
        </p>
      </form>
    </section>
  );
}
