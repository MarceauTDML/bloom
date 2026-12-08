import { z } from 'zod';

export const chatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(4000),
});

export const assistantChatSchema = z.object({
  message: z.string().trim().min(1, 'Le message est obligatoire').max(2000),
  history: z.array(chatMessageSchema).max(12).optional().default([]),
  currentPath: z.string().trim().max(200).optional(),
});

export type ChatMessageInput = z.infer<typeof chatMessageSchema>;
export type AssistantChatInput = z.infer<typeof assistantChatSchema>;
