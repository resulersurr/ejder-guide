import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EjderColors } from '@/constants/colors';
import { useAuthStore } from '@/store/authStore';
import { useChatStore } from '@/store/chatStore';
import { ChatBubble } from '@/components/chat/ChatBubble';
import { Avatar } from '@/components/common/Avatar';
import { Ionicons } from '@expo/vector-icons';
import type { Message } from '@/types/database';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuthStore();
  const {
    messages,
    fetchMessages,
    sendMessage,
    subscribeToMessages,
    isLoadingMessages,
    setActiveConversation,
    conversations,
  } = useChatStore();

  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const conversation = conversations.find((c) => c.conversation_id === id);
  const msgList = messages[id] ?? [];
  const userId = user?.id ?? '';

  useEffect(() => {
    if (!id) return;
    setActiveConversation(id);
    fetchMessages(id);
    const unsub = subscribeToMessages(id);
    return () => {
      unsub();
      setActiveConversation(null);
    };
  }, [id]);

  const handleSend = useCallback(async () => {
    const trimmed = text.trim();
    if (!trimmed || !id) return;
    setSending(true);
    await sendMessage(id, trimmed, 'text', null);
    setSending(false);
    setText('');
    flatListRef.current?.scrollToEnd?.({ animated: true });
  }, [text, id, sendMessage]);

  const renderMessage = useCallback(
    ({ item }: { item: Message }) => {
      const isMe = item.sender_id === userId;
      return <ChatBubble message={item} isMe={isMe} />;
    },
    [userId]
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={EjderColors.textPrimary} />
        </Pressable>
        <Avatar
          url={conversation?.participant?.avatar_url}
          name={conversation?.participant?.full_name ?? conversation?.participant?.username}
          size={40}
          isOnline={conversation?.participant?.is_online ?? false}
        />
        <View style={styles.headerInfo}>
          <Text style={styles.headerName} numberOfLines={1}>
            {conversation?.participant?.full_name ?? conversation?.participant?.username ?? 'Bilinmeyen'}
          </Text>
          <Text style={styles.headerStatus}>
            {conversation?.participant?.is_online ? 'Çevrimiçi' : conversation?.participant?.last_seen ? 'Son görülme...' : 'Çevrimdışı'}
          </Text>
        </View>
        <Pressable style={styles.headerAction}>
          <Ionicons name="ellipsis-vertical" size={22} color={EjderColors.textPrimary} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {isLoadingMessages && msgList.length === 0 ? (
          <View style={styles.loadingCenter}>
            <ActivityIndicator color={EjderColors.primary} />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={msgList}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            contentContainerStyle={styles.messagesContent}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd?.({ animated: false })}
            ListEmptyComponent={
              <View style={styles.emptyChat}>
                <Text style={styles.emptyChatText}>Henüz mesaj yok</Text>
                <Text style={styles.emptyChatSub}>İlk mesajı sen gönder!</Text>
              </View>
            }
          />
        )}

        <View style={styles.inputBar}>
          <Pressable style={styles.inputAction}>
            <Ionicons name="add-circle" size={28} color={EjderColors.primary} />
          </Pressable>
          <View style={styles.inputBox}>
            <TextInput
              style={styles.textInput}
              placeholder="Mesaj yaz..."
              placeholderTextColor={EjderColors.textMuted}
              value={text}
              onChangeText={setText}
              multiline
              maxLength={1000}
            />
          </View>
          {text.trim().length > 0 ? (
            <Pressable style={styles.sendBtn} onPress={handleSend} disabled={sending}>
              {sending ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Ionicons name="send" size={20} color="#FFF" />
              )}
            </Pressable>
          ) : (
            <Pressable style={styles.inputAction}>
              <Ionicons name="mic" size={26} color={EjderColors.primary} />
            </Pressable>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: EjderColors.darkBg,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: EjderColors.darkBg,
    borderBottomWidth: 1,
    borderBottomColor: EjderColors.divider,
  },
  backBtn: {
    padding: 6,
    marginRight: 4,
  },
  headerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  headerName: {
    fontSize: 16,
    fontWeight: '700',
    color: EjderColors.textPrimary,
  },
  headerStatus: {
    fontSize: 12,
    color: EjderColors.textMuted,
    marginTop: 1,
  },
  headerAction: {
    padding: 6,
  },
  loadingCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  messagesContent: {
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  emptyChat: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 120,
  },
  emptyChatText: {
    fontSize: 18,
    fontWeight: '600',
    color: EjderColors.textSecondary,
  },
  emptyChatSub: {
    fontSize: 14,
    color: EjderColors.textMuted,
    marginTop: 6,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: EjderColors.darkBg,
    borderTopWidth: 1,
    borderTopColor: EjderColors.divider,
  },
  inputAction: {
    padding: 6,
    marginBottom: 2,
  },
  inputBox: {
    flex: 1,
    backgroundColor: EjderColors.darkCard,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 10 : 6,
    marginHorizontal: 6,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: EjderColors.divider,
  },
  textInput: {
    color: EjderColors.textPrimary,
    fontSize: 15,
    lineHeight: 20,
    paddingTop: 0,
    paddingBottom: 0,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: EjderColors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 2,
  },
});
