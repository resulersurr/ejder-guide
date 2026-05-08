export interface Profile {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  status: string | null;
  last_seen: string | null;
  is_online: boolean;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  created_at: string;
  updated_at: string;
  last_message_id: string | null;
  last_message_at: string | null;
  participant_ids: string[];
}

export interface ConversationParticipant {
  id: string;
  conversation_id: string;
  user_id: string;
  joined_at: string;
  profile: Profile | null;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  type: 'text' | 'image' | 'audio';
  media_url: string | null;
  created_at: string;
  updated_at: string;
  is_deleted: boolean;
  sender?: Profile | null;
}

export interface MessageStatus {
  id: string;
  message_id: string;
  user_id: string;
  status: 'sent' | 'delivered' | 'read';
  updated_at: string;
}

export interface ChatListItem {
  conversation_id: string;
  participant: Profile | null;
  last_message: Message | null;
  unread_count: number;
  updated_at: string;
}

export type AuthUser = {
  id: string;
  email: string;
  user_metadata?: {
    full_name?: string;
    avatar_url?: string;
  };
};
