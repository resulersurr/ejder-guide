import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { EjderColors } from '@/constants/colors';
import type { Message } from '@/types/database';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

interface Props {
  message: Message;
  isMe: boolean;
  showAvatar?: boolean;
  onLongPress?: () => void;
}

export function ChatBubble({ message, isMe, showAvatar, onLongPress }: Props) {
  const time = format(new Date(message.created_at), 'HH:mm', { locale: tr });

  return (
    <View style={[styles.container, isMe ? styles.sentContainer : styles.receivedContainer]}>
      <Pressable
        onLongPress={onLongPress}
        style={[
          styles.bubble,
          isMe ? styles.sentBubble : styles.receivedBubble,
        ]}
      >
        <Text style={[styles.text, isMe ? styles.sentText : styles.receivedText]}>
          {message.content}
        </Text>
        <View style={styles.footer}>
          <Text style={[styles.time, isMe ? styles.sentTime : styles.receivedTime]}>
            {time}
          </Text>
          {isMe && (
            <View style={styles.statusDot}>
              <View style={[styles.dotBase, styles.dotRead]} />
              <View style={[styles.dotBase, styles.dotRead, styles.dotOffset]} />
            </View>
          )}
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 3,
    paddingHorizontal: 12,
    maxWidth: '80%',
  },
  sentContainer: {
    alignSelf: 'flex-end',
  },
  receivedContainer: {
    alignSelf: 'flex-start',
  },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
  },
  sentBubble: {
    backgroundColor: EjderColors.bubbleSent,
    borderBottomRightRadius: 4,
  },
  receivedBubble: {
    backgroundColor: EjderColors.bubbleReceived,
    borderBottomLeftRadius: 4,
  },
  text: {
    fontSize: 15,
    lineHeight: 20,
  },
  sentText: {
    color: EjderColors.textPrimary,
  },
  receivedText: {
    color: EjderColors.textPrimary,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  time: {
    fontSize: 11,
  },
  sentTime: {
    color: 'rgba(255,255,255,0.6)',
  },
  receivedTime: {
    color: EjderColors.textMuted,
  },
  statusDot: {
    flexDirection: 'row',
    marginLeft: 4,
  },
  dotBase: {
    width: 6,
    height: 6,
    borderRadius: 3,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  dotRead: {
    backgroundColor: '#81C784',
    borderColor: '#81C784',
  },
  dotOffset: {
    marginLeft: -3,
  },
});
