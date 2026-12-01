import { Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/Text';
import { color, paper, radius } from '@/theme/tokens';

type Props = { label: string; selected?: boolean; onPress: () => void };

// 구 필터 칩. 선택 상태는 하늘색 채움 + 글자
export function Chip({ label, selected, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={[styles.chip, selected && styles.selected]}
    >
      <Text variant="handLabel">{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: radius.md,
    borderWidth: paper.borderWidth,
    borderColor: paper.border,
    backgroundColor: color.white,
  },
  selected: { backgroundColor: color.sky300 },
});
