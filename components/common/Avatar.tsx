import React from 'react';
import { View, Text, StyleSheet, Image, type ViewStyle } from 'react-native';
import { EjderColors } from '@/constants/colors';

interface AvatarProps {
  url?: string | null;
  name?: string | null;
  size?: number;
  isOnline?: boolean;
  style?: ViewStyle;
}

export function Avatar({ url, name, size = 48, isOnline = false, style }: AvatarProps) {
  const initial = (name ?? '?').charAt(0).toUpperCase();

  return (
    <View style={[styles.container, { width: size, height: size }, style]}>
      {url ? (
        <Image source={{ uri: url }} style={[styles.image, { width: size, height: size, borderRadius: size / 2 }]} />
      ) : (
        <View style={[styles.fallback, { width: size, height: size, borderRadius: size / 2 }]}>
          <Text style={[styles.initial, { fontSize: size * 0.4 }]}>{initial}</Text>
        </View>
      )}
      {isOnline && (
        <View style={[styles.onlineIndicator, { width: size * 0.25, height: size * 0.25, borderRadius: size * 0.125, right: -size * 0.02, bottom: -size * 0.02, borderWidth: size * 0.04 }]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  image: {
    resizeMode: 'cover',
  },
  fallback: {
    backgroundColor: EjderColors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initial: {
    color: '#FFF',
    fontWeight: '700',
  },
  onlineIndicator: {
    position: 'absolute',
    backgroundColor: EjderColors.online,
    borderColor: EjderColors.darkBg,
  },
});
