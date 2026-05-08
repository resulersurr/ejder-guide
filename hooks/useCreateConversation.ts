import { useState, useCallback } from 'react';
import { supabase } from '@/services/supabase';

export function useCreateConversation() {
  const [isCreating, setIsCreating] = useState(false);

  const createOrGetConversation = useCallback(async (userId: string, otherUserId: string) => {
    setIsCreating(true);
    try {
      const { data: existing } = await supabase
        .rpc('get_direct_conversation', {
          user_a: userId,
          user_b: otherUserId,
        });

      if (existing && (existing as any).conversation_id) {
        setIsCreating(false);
        return { conversationId: (existing as any).conversation_id, error: null };
      }

      const { data: newConv, error: convError } = await supabase
        .from('conversations')
        .insert({})
        .select()
        .single();

      if (convError || !newConv) {
        setIsCreating(false);
        return { conversationId: null, error: convError?.message ?? 'Failed to create conversation' };
      }

      const conversationId = newConv.id;

      const { error: partError } = await supabase.from('conversation_participants').insert([
        { conversation_id: conversationId, user_id: userId },
        { conversation_id: conversationId, user_id: otherUserId },
      ]);

      if (partError) {
        setIsCreating(false);
        return { conversationId: null, error: partError.message };
      }

      setIsCreating(false);
      return { conversationId, error: null };
    } catch (err) {
      setIsCreating(false);
      return { conversationId: null, error: (err as Error).message };
    }
  }, []);

  return { createOrGetConversation, isCreating };
}
