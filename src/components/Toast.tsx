import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';
import { color, radius } from '@/theme/tokens';

// 잠깐 떴다 사라지는 안내 ("링크를 복사했어요")
export function Toast({ message, onDone }: { message: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDone, 2200);
    return () => clearTimeout(t);
  }, [message, onDone]);
  if (!message) return null;
  return (
    <View style={styles.wrap} pointerEvents="none" accessibilityRole="alert" accessibilityLiveRegion="polite">
      <View style={styles.toast}><Text variant="handLabel" color={color.white}>{message}</Text></View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 96, alignItems: 'center' },
  toast: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: radius.md, backgroundColor: color.navy900 },
});
