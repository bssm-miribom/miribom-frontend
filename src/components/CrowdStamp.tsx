import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';
import type { Crowd } from '@/lib/api';
import { crowdColor, crowdName, crowdPending } from '@/theme/status';
import { radius } from '@/theme/tokens';

type Props = { crowd: Crowd; prefix?: string };

// 혼잡 배지. 색만으로 구분하지 않고 항상 글자를 같이 쓴다
export function CrowdStamp({ crowd, prefix = '내일' }: Props) {
  const c = crowd ? crowdColor[crowd] : crowdPending;
  const label = crowd ? crowdName[crowd] : '준비 중';
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <Text variant="caption" color={c.text} numberOfLines={1}>
        {prefix} {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.sm },
});
