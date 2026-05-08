import { ChatListItem } from '@/components/chat/ChatListItem';
import { Avatar } from '@/components/common/Avatar';
import { Skeleton } from '@/components/common/Skeleton';
import { EjderColors } from '@/constants/colors';
import { useAuthStore } from '@/store/authStore';
import { useChatStore } from '@/store/chatStore';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import {
    FlatList,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ChatListScreen() {
  const router = useRouter();
  const { user, profile } = useAuthStore();
  const { conversations, fetchConversations, isLoadingConversations, subscribeToConversations } = useChatStore();
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const userId = user?.id ?? '';

  useEffect(() => {
    if (userId) {
      fetchConversations(userId);
      const unsub = subscribeToConversations(userId);
      return unsub;
    }
  }, [userId]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    if (userId) await fetchConversations(userId);
    setRefreshing(false);
  }, [userId]);

  const filtered = conversations.filter((c) => {
    const name = c.participant?.full_name ?? c.participant?.username ?? '';
    return name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>EjderChat</Text>
            <Text style={styles.status}>{profile?.status ?? 'Durumunuzu ayarlayın...'}</Text>
          </View>
          <Pressable onPress={() => router.push('/(app)/profile' as any)}>
            <Avatar url={profile?.avatar_url} name={profile?.full_name} size={44} isOnline />
          </Pressable>
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={EjderColors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Ara..."
              placeholderTextColor={EjderColors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          <Pressable style={styles.newChatBtn} onPress={() => router.push('/(app)/new-chat' as any)}>
            <Ionicons name="add" size={22} color="#FFF" />
          </Pressable>
        </View>
      </View>

      {isLoadingConversations && conversations.length === 0 ? (
        <View style={styles.skeletonList}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <View key={i} style={styles.skeletonItem}>
              <Skeleton width={56} height={56} borderRadius={28} />
              <View style={styles.skeletonText}>
                <Skeleton width={160} height={16} />
                <Skeleton width={100} height={14} style={{ marginTop: 8 }} />
              </View>
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.conversation_id}
          renderItem={({ item }) => (
            <ChatListItem
              item={item}
              currentUserId={userId}
              onPress={() => router.push(`/(app)/chat/${item.conversation_id}` as any)}
            />
          )}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={EjderColors.primary} />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="chatbubbles-outline" size={64} color={EjderColors.divider} />
              <Text style={styles.emptyText}>Henüz sohbet yok</Text>
              <Text style={styles.emptySub}>Yeni bir sohbet başlatmak için + butonuna basın.</Text>
            </View>
          }
          contentContainerStyle={filtered.length === 0 ? { flex: 1 } : undefined}
          ItemSeparatorComponent={() => <View style={styles.divider} />}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: EjderColors.darkBg,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: EjderColors.darkBg,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '800',
    color: EjderColors.textPrimary,
    letterSpacing: -0.5,
  },
  status: {
    fontSize: 13,
    color: EjderColors.textMuted,
    marginTop: 2,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: EjderColors.darkCard,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    borderWidth: 1,
    borderColor: EjderColors.divider,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    color: EjderColors.textPrimary,
    fontSize: 15,
  },
  newChatBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: EjderColors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  skeletonList: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  skeletonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  skeletonText: {
    flex: 1,
    marginLeft: 14,
  },
  divider: {
    height: 1,
    backgroundColor: EjderColors.divider,
    marginLeft: 86,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: EjderColors.textSecondary,
    marginTop: 16,
  },
  emptySub: {
    fontSize: 14,
    color: EjderColors.textMuted,
    marginTop: 6,
    textAlign: 'center',
  },
});
