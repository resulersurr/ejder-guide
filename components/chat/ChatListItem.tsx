import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Avatar } from '@/components/common/Avatar';
import { EjderColors } from '@/constants/colors';
import type { ChatListItem as ChatListItemType } from '@/types/database';
import { format, isToday, isYesterday, parseISO } from 'date-fns';
import { tr } from 'date-fns/locale';

interface Props {
  item: ChatListItemType;
  currentUserId: string;
  onPress: () => void;
}

function formatMessageDate(dateStr: string | null) {
  if (!dateStr) return '';
  const date = parseISO(dateStr);
  if (isToday(date)) return format(date, 'HH:mm', { locale: tr });
  if (isYesterday(date)) return 'Dün';
  return format(date, 'dd.MM.yyyy', { locale: tr });
}

export function ChatListItem({ item, currentUserId, onPress }: Props) {
  const lastMsg = item.last_message;
  const isUnread = false;
  const preview = lastMsg
    ? `${lastMsg.sender_id === currentUserId ? 'Sen: ' : ''}${lastMsg.content}`
    : 'Henüz mesaj yok';

  return (
    <Pressable style={styles.container} onPress={onPress} android_ripple={{ color: 'rgba(255,255,255,0.05)' }}>
      <Avatar
        url={item.participant?.avatar_url}
        name={item.participant?.full_name ?? item.participant?.username}
        size={56}
        isOnline={item.participant?.is_online ?? false}
      />
      <View style={styles.content}>
        <View style={styles.row}>
          <Text style={styles.name} numberOfLines={1}>
            {item.participant?.full_name ?? item.participant?.username ?? 'Bilinmeyen'}
          </Text>
          <Text style={styles.time}>{formatMessageDate(item.updated_at)}</Text>
        </View>
        <View style={styles.row}>
          <Text style={[styles.preview, isUnread && styles.previewUnread]} numberOfLines={1}>
            {preview}
          </Text>
          {item.unread_count > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{item.unread_count}</Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: EjderColors.darkBg,
  },
  content: {
    flex: 1,
    marginLeft: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: EjderColors.textPrimary,
    flex: 1,
    marginRight: 8,
  },
  time: {
    fontSize: 12,
    color: EjderColors.textMuted,
  },
  preview: {
    fontSize: 14,
    color: EjderColors.textSecondary,
    marginTop: 4,
    flex: 1,
    marginRight: 8,
  },
  previewUnread: {
    color: EjderColors.textPrimary,
    fontWeight: '500',
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: EjderColors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFF',
  },
});
