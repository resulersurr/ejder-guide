import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EjderColors } from '@/constants/colors';
import { useAuthStore } from '@/store/authStore';
import { useCreateConversation } from '@/hooks/useCreateConversation';
import { Avatar } from '@/components/common/Avatar';
import { supabase } from '@/services/supabase';
import { Ionicons } from '@expo/vector-icons';
import type { Profile } from '@/types/database';

export default function NewChatScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { createOrGetConversation, isCreating } = useCreateConversation();
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const userId = user?.id ?? '';

  const searchUsers = useCallback(async (search: string) => {
    if (!search.trim()) {
      setUsers([]);
      return;
    }
    setLoading(true);
    try {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .neq('id', userId)
        .or(`username.ilike.%${search.trim()}%,full_name.ilike.%${search.trim()}%`)
        .limit(20);
      setUsers((data ?? []) as Profile[]);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    const timer = setTimeout(() => searchUsers(query), 300);
    return () => clearTimeout(timer);
  }, [query, searchUsers]);

  const handleSelect = async (profile: Profile) => {
    const result = await createOrGetConversation(userId, profile.id);
    if (result.conversationId) {
      router.replace(`/(app)/chat/${result.conversationId}` as any);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="close" size={26} color={EjderColors.textPrimary} />
          </Pressable>
          <Text style={styles.headerTitle}>Yeni Sohbet</Text>
          <View style={styles.backBtn} />
        </View>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={EjderColors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Kullanıcı ara..."
            placeholderTextColor={EjderColors.textMuted}
            value={query}
            onChangeText={setQuery}
            autoFocus
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={EjderColors.textMuted} />
            </Pressable>
          )}
        </View>

        {loading && users.length === 0 ? (
          <View style={styles.center}>
            <ActivityIndicator color={EjderColors.primary} />
          </View>
        ) : (
          <FlatList
            data={users}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <Pressable
                style={styles.userRow}
                onPress={() => handleSelect(item)}
                disabled={isCreating}
                android_ripple={{ color: 'rgba(255,255,255,0.05)' }}
              >
                <Avatar url={item.avatar_url} name={item.full_name ?? item.username} size={48} isOnline={item.is_online} />
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>{item.full_name ?? item.username ?? 'Bilinmeyen'}</Text>
                  <Text style={styles.userStatus} numberOfLines={1}>
                    {item.status || (item.is_online ? 'Çevrimiçi' : 'Çevrimdışı')}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={EjderColors.textMuted} />
              </Pressable>
            )}
            ListEmptyComponent={
              query.trim().length > 0 && !loading ? (
                <View style={styles.empty}>
                  <Ionicons name="people-outline" size={48} color={EjderColors.divider} />
                  <Text style={styles.emptyText}>Kullanıcı bulunamadı</Text>
                </View>
              ) : null
            }
            ItemSeparatorComponent={() => <View style={styles.divider} />}
          />
        )}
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
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  backBtn: {
    padding: 6,
    width: 40,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: EjderColors.textPrimary,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: EjderColors.darkCard,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: EjderColors.divider,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    color: EjderColors.textPrimary,
    fontSize: 15,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  userInfo: {
    flex: 1,
    marginLeft: 14,
  },
  userName: {
    fontSize: 15,
    fontWeight: '600',
    color: EjderColors.textPrimary,
  },
  userStatus: {
    fontSize: 13,
    color: EjderColors.textMuted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: EjderColors.divider,
    marginLeft: 78,
  },
  empty: {
    alignItems: 'center',
    marginTop: 60,
  },
  emptyText: {
    fontSize: 15,
    color: EjderColors.textMuted,
    marginTop: 12,
  },
});
