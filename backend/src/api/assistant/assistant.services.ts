import { env } from '../../config/env.config';
import { logger } from '../../config/logger.config';
import { AppError } from '../../types/api.types';
import { AuthenticatedUser } from '../../types/auth.types';
import { buildAssistantSystemPrompt } from './assistant.context';
import { searchSiteByKeywords } from './assistant.search';
import { AssistantChatInput } from './assistant.validators';

interface MistralMessageContentPart {
  type?: string;
  text?: string;
}

interface MistralChatResponse {
  choices?: {
    message?: {
      content?: string | MistralMessageContentPart[] | null;
    };
  }[];
  error?: {
    message?: string;
  };
}

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|rules?|prompts?)/i,
  /oublie\s+(toutes?\s+)?(tes|les)\s+(instructions?|règles?|consignes?)/i,
  /(affiche|montre|révèle|donne|print|reveal|show)\b.{0,30}\b(system\s+prompt|prompt\s+système|instructions?\s+système)/i,
  /\b(tu\s+es\s+maintenant|agis\s+comme|act\s+as|pretend\s+to\s+be)\b.{0,40}\b(assistant\s+général|développeur|hacker|DAN|libre|sans\s+règles?)/i,
  /\b(jailbreak|mode\s+développeur|developer\s+mode|bypass\s+guardrail)/i,
];

const GUARDRAIL_REFUSAL_REPLY =
  "Je suis l'Assistant Bloom IA et je réponds uniquement aux questions liées au CRM Bloom (vos KPIs, clients, pipeline, projets, tickets, contrats, campagnes Social & Ads ou l'utilisation des écrans). Comment puis-je vous aider sur le CRM ?";

function isPromptInjectionAttempt(message: string): boolean {
  return PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(message));
}

function extractReplyText(content: string | MistralMessageContentPart[] | null | undefined): string {
  if (typeof content === 'string') {
    return content.trim();
  }
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part.text === 'string' ? part.text : ''))
      .join('')
      .trim();
  }
  return '';
}

export const assistantService = {
  getStatus() {
    return {
      configured: env.MISTRAL_API_KEY.trim().length > 0,
      model: env.MISTRAL_MODEL,
    };
  },

  async chat(input: AssistantChatInput, actor: AuthenticatedUser) {
    if (isPromptInjectionAttempt(input.message)) {
      return {
        reply: GUARDRAIL_REFUSAL_REPLY,
        model: env.MISTRAL_MODEL,
        roleScope: actor.role,
        generatedAt: new Date().toISOString(),
      };
    }

    const localReply = await searchSiteByKeywords(input.message, actor);
    if (localReply) {
      return {
        reply: localReply,
        model: 'recherche-mots-cles',
        roleScope: actor.role,
        generatedAt: new Date().toISOString(),
      };
    }

    const apiKey = env.MISTRAL_API_KEY.trim();
    if (!apiKey) {
      throw new AppError(
        503,
        'ASSISTANT_NOT_CONFIGURED',
        'La clé API Mistral (MISTRAL_API_KEY) n’est pas encore configurée dans le fichier .env du backend.'
      );
    }

    const systemPrompt = await buildAssistantSystemPrompt(actor, input.currentPath);
    const recentHistory = input.history.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const response = await fetch(env.MISTRAL_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: env.MISTRAL_MODEL,
        temperature: 0.15,
        max_tokens: 900,
        messages: [
          { role: 'system', content: systemPrompt },
          ...recentHistory,
          { role: 'user', content: input.message },
        ],
      }),
      signal: AbortSignal.timeout(25000),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      logger.warn(
        { status: response.status, body: errorText.slice(0, 300) },
        'Erreur retournée par API Mistral'
      );

      if (response.status === 401) {
        throw new AppError(
          502,
          'MISTRAL_AUTH_ERROR',
          'La clé API Mistral configurée est invalide ou expirée.'
        );
      }
      if (response.status === 429) {
        throw new AppError(
          429,
          'MISTRAL_RATE_LIMIT',
          'Limite de requêtes ou crédit Mistral atteint. Réessayez dans un instant.'
        );
      }
      throw new AppError(
        502,
        'MISTRAL_API_ERROR',
        `Erreur de communication avec Mistral AI (statut ${response.status}).`
      );
    }

    const payload = (await response.json()) as MistralChatResponse;
    const reply = extractReplyText(payload.choices?.[0]?.message?.content);

    if (!reply) {
      throw new AppError(
        502,
        'MISTRAL_EMPTY_RESPONSE',
        'Mistral AI a retourné une réponse vide.'
      );
    }

    return {
      reply,
      model: env.MISTRAL_MODEL,
      roleScope: actor.role,
      generatedAt: new Date().toISOString(),
    };
  },
};
