import { create } from 'zustand';
import { supabase } from '@/services/supabase';
import type { Message, ChatListItem, Profile, Conversation } from '@/types/database';

interface ChatState {
  conversations: ChatListItem[];
  messages: Record<string, Message[]>;
  onlineUsers: string[];
  typingUsers: Record<string, boolean>;
  isLoadingConversations: boolean;
  isLoadingMessages: boolean;
  activeConversation: string | null;
  fetchConversations: (userId: string) => Promise<void>;
  fetchMessages: (conversationId: string, page?: number) => Promise<void>;
  sendMessage: (conversationId: string, content: string, type?: string, mediaUrl?: string | null) => Promise<{ error: string | null }>;
  markAsRead: (conversationId: string, userId: string) => Promise<void>;
  subscribeToMessages: (conversationId: string) => () => void;
  subscribeToConversations: (userId: string) => () => void;
  setActiveConversation: (id: string | null) => void;
  addMessage: (message: Message) => void;
  updateConversationLastMessage: (conversationId: string, message: Message) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  messages: {},
  onlineUsers: [],
  typingUsers: {},
  isLoadingConversations: false,
  isLoadingMessages: false,
  activeConversation: null,

  fetchConversations: async (userId) => {
    set({ isLoadingConversations: true });
    try {
      const { data: participants } = await supabase
        .from('conversation_participants')
        .select('conversation_id')
        .eq('user_id', userId);

      if (!participants?.length) {
        set({ conversations: [], isLoadingConversations: false });
        return;
      }

      const conversationIds = participants.map((p) => p.conversation_id);

      const { data: convData } = await supabase
        .from('conversations')
        .select(`
          *,
          conversation_participants!inner(
            user_id,
            profiles:user_id(*)
          ),
          last_message:messages!conversations_last_message_id_fkey(*)
        `)
        .in('id', conversationIds)
        .order('last_message_at', { ascending: false });

      const items: ChatListItem[] = (convData ?? []).map((conv: any) => {
        const otherParticipant = (conv.conversation_participants ?? []).find(
          (p: any) => p.user_id !== userId
        );
        return {
          conversation_id: conv.id,
          participant: otherParticipant?.profiles ?? null,
          last_message: conv.last_message ?? null,
          unread_count: 0,
          updated_at: conv.last_message_at ?? conv.updated_at,
        };
      });

      set({ conversations: items });
    } catch (err) {
      console.error('fetchConversations error', err);
    } finally {
      set({ isLoadingConversations: false });
    }
  },

  fetchMessages: async (conversationId, page = 0) => {
    set({ isLoadingMessages: true });
    try {
      const { data } = await supabase
        .from('messages')
        .select(`*, sender:sender_id(*)`)
        .eq('conversation_id', conversationId)
        .eq('is_deleted', false)
        .order('created_at', { ascending: false })
        .range(page * 50, (page + 1) * 50 - 1);

      const fetched = (data ?? []).reverse();
      set((state) => ({
        messages: {
          ...state.messages,
          [conversationId]: page === 0 ? fetched : [...fetched, ...(state.messages[conversationId] ?? [])],
        },
      }));
    } catch (err) {
      console.error('fetchMessages error', err);
    } finally {
      set({ isLoadingMessages: false });
    }
  },

  sendMessage: async (conversationId, content, type = 'text', mediaUrl = null) => {
    try {
      const { data: session } = await supabase.auth.getSession();
      const userId = session?.session?.user?.id;
      if (!userId) return { error: 'Not authenticated' };

      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: userId,
          content,
          type,
          media_url: mediaUrl,
        })
        .select(`*, sender:sender_id(*)`)
        .single();

      if (error) return { error: error.message };

      await supabase
        .from('conversations')
        .update({ last_message_id: data.id, last_message_at: new Date().toISOString() })
        .eq('id', conversationId);

      get().addMessage(data as Message);
      get().updateConversationLastMessage(conversationId, data as Message);
      return { error: null };
    } catch (err) {
      return { error: (err as Error).message };
    }
  },

  markAsRead: async (conversationId, userId) => {
    try {
      await supabase
        .from('messages')
        .update({ status: 'read' })
        .eq('conversation_id', conversationId)
        .neq('sender_id', userId);
    } catch (err) {
      console.error('markAsRead error', err);
    }
  },

  subscribeToMessages: (conversationId) => {
    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        async (payload) => {
          const { data } = await supabase
            .from('messages')
            .select(`*, sender:sender_id(*)`)
            .eq('id', payload.new.id)
            .single();
          if (data) {
            get().addMessage(data as Message);
            get().updateConversationLastMessage(conversationId, data as Message);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  subscribeToConversations: (userId) => {
    const channel = supabase
      .channel('conversations')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
        },
        () => {
          get().fetchConversations(userId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  setActiveConversation: (id) => set({ activeConversation: id }),

  addMessage: (message) =>
    set((state) => {
      const existing = state.messages[message.conversation_id] ?? [];
      if (existing.some((m) => m.id === message.id)) return state;
      return {
        messages: {
          ...state.messages,
          [message.conversation_id]: [...existing, message],
        },
      };
    }),

  updateConversationLastMessage: (conversationId, message) =>
    set((state) => ({
      conversations: state.conversations.map((conv) =>
        conv.conversation_id === conversationId
          ? { ...conv, last_message: message, updated_at: message.created_at }
          : conv
      ),
    })),
}));
