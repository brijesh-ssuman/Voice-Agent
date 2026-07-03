import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env';
import type { ConversationHistoryResponse, ConversationMessage, ConversationSummary } from '@shared/index';
import type { ConversationRow, MessageRow } from '../models/conversation.model';

const supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const supabasePublic = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export function getPublicSupabaseClient() {
  return supabasePublic;
}

export function getAdminSupabaseClient() {
  return supabaseAdmin;
}

export async function createConversation(userId: string) {
  const { data, error } = await supabaseAdmin
    .from('conversations')
    .insert({ user_id: userId })
    .select('id, user_id, started_at, ended_at, title')
    .single();

  if (error) {
    throw error;
  }

  const row = data as ConversationRow;
  return {
    id: row.id,
    userId: row.user_id,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    title: row.title,
  };
}

export async function endConversation(conversationId: string, userId: string) {
  const endedAt = new Date().toISOString();
  const { data, error } = await supabaseAdmin
    .from('conversations')
    .update({ ended_at: endedAt })
    .eq('id', conversationId)
    .eq('user_id', userId)
    .select('id, user_id, started_at, ended_at, title')
    .single();

  if (error) {
    throw error;
  }

  const row = data as ConversationRow;
  return {
    id: row.id,
    userId: row.user_id,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    title: row.title,
  };
}

export async function saveMessage(input: {
  conversationId: string;
  role: ConversationMessage['role'];
  content: string;
}) {
  const { data, error } = await supabaseAdmin
    .from('messages')
    .insert({
      conversation_id: input.conversationId,
      role: input.role,
      content: input.content,
    })
    .select('id, conversation_id, role, content, timestamp')
    .single();

  if (error) {
    throw error;
  }

  const row = data as MessageRow;
  return {
    id: row.id,
    conversationId: row.conversation_id,
    role: row.role,
    content: row.content,
    timestamp: row.timestamp,
  } satisfies ConversationMessage;
}

export async function getConversationMessages(conversationId: string) {
  const { data, error } = await supabaseAdmin
    .from('messages')
    .select('id, conversation_id, role, content, timestamp')
    .eq('conversation_id', conversationId)
    .order('timestamp', { ascending: true });

  if (error) {
    throw error;
  }

  return (data as MessageRow[]).map((row) => ({
    id: row.id,
    conversationId: row.conversation_id,
    role: row.role,
    content: row.content,
    timestamp: row.timestamp,
  })) satisfies ConversationMessage[];
}

export async function getConversationHistory(userId: string): Promise<ConversationHistoryResponse> {
  const { data, error } = await supabaseAdmin
    .from('conversations')
    .select('id, user_id, started_at, ended_at, title')
    .eq('user_id', userId)
    .order('started_at', { ascending: false });

  if (error) {
    throw error;
  }

  const conversations = (data as ConversationRow[]).map(async (row) => {
    const { count, error: countError } = await supabaseAdmin
      .from('messages')
      .select('id', { count: 'exact', head: true })
      .eq('conversation_id', row.id);

    if (countError) {
      throw countError;
    }

    return {
      id: row.id,
      userId: row.user_id,
      startedAt: row.started_at,
      endedAt: row.ended_at,
      messageCount: count ?? 0,
      title: row.title,
    } satisfies ConversationSummary;
  });

  return { conversations: await Promise.all(conversations) };
}

export async function getConversationOwner(conversationId: string) {
  const { data, error } = await supabaseAdmin
    .from('conversations')
    .select('id, user_id, started_at, ended_at, title')
    .eq('id', conversationId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data as ConversationRow | null)?.user_id ?? null;
}

export async function updateConversationTitle(conversationId: string, title: string) {
  const { error } = await supabaseAdmin
    .from('conversations')
    .update({ title })
    .eq('id', conversationId);

  if (error) {
    throw error;
  }
}