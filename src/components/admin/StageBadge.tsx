import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from '@/components/Text';
import type { Stage } from '@/lib/api';
import { stageColor, stageName } from '@/theme/status';
import { adminRadius } from '@/theme/tokens';

const NUMBER: Partial<Record<Stage, string>> = { stage1: '1단계 ', stage2: '2단계 ', stage3: '3단계 ' };

// 색 사각 + "3단계 위험 밀집" 글자. 색만으로 구분하지 않는다
export function StageBadge({ stage, style }: { stage: Stage; style?: StyleProp<ViewStyle> }) {
  const c = stageColor[stage];
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }, style]}>
      <View style={[styles.dot, { backgroundColor: c.fill }]} />
      <Text variant="caption" color={c.text} style={styles.text} numberOfLines={1}>
        {NUMBER[stage] ?? ''}
        {stageName[stage]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, paddingHorizontal: 8, paddingVertical: 4, borderRadius: adminRadius.sm },
  dot: { width: 8, height: 8, borderRadius: 2 },
  text: { fontWeight: '700' },
});
