import { Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/Text';
import { color, paper, radius } from '@/theme/tokens';

type Props = { label: string; onPress: () => void; variant?: 'primary' | 'secondary' };

// Primary: 하늘색 채움 / Secondary: 흰 바탕 + 네이비 테두리. 모바일 높이 48
export function Button({ label, onPress, variant = 'primary' }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' ? styles.primary : styles.secondary,
        pressed && styles.pressed,
      ]}
    >
      <Text variant="handLabel">{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    minWidth: 200,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    borderRadius: radius.md,
    borderWidth: paper.borderWidth,
    borderColor: paper.border,
  },
  primary: { backgroundColor: color.sky300 },
  secondary: { backgroundColor: color.white },
  pressed: { opacity: 0.8 },
});
