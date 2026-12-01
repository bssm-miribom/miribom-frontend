import { Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/Text';
import { color, paper, radius } from '@/theme/tokens';

type Props = { label: string; selected?: boolean; onPress: () => void };

// 구 필터 칩. 선택하면 하늘색 채움 + 굵은 글자, 아니면 흰 바탕 + 연회색 테두리
export function Chip({ label, selected, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={[styles.chip, selected && styles.selected]}
    >
      <Text variant={selected ? 'bodySmallBold' : 'bodySmall'} color={selected ? color.navy900 : color.textMuted}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: radius.sm,
    borderWidth: paper.borderWidth,
    borderColor: paper.border,
    backgroundColor: color.white,
  },
  selected: { backgroundColor: color.sky300, borderColor: color.sky300 },
});
