import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { CrowdStamp } from '@/components/CrowdStamp';
import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import type { PlaceSearchResult } from '@/lib/api';
import { formatDistance } from '@/lib/format/date';
import { color, paper } from '@/theme/tokens';

// 장소 행: 이름 + (구, 거리, 별칭) + 내일 혼잡 스탬프. 별칭은 한 줄 말줄임
export function PlaceCard({ place }: { place: PlaceSearchResult }) {
  const sub = [
    `부산 ${place.district}`,
    place.distance_m != null ? formatDistance(place.distance_m) : null,
  ]
    .filter(Boolean)
    .join(', ');
  const alias = place.matched_alias ? `, '${place.matched_alias}'로 검색됨` : '';

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${place.name}, 내일 ${place.tomorrow.label}`}
      onPress={() => router.push({ pathname: '/place/[id]', params: { id: place.id } })}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.card, hovered && styles.hover, pressed && styles.pressed]}
    >
      <View style={styles.info}>
        <Text variant="bodyBold" numberOfLines={1}>
          {place.name}
        </Text>
        <Text variant="bodySmall" color={color.textMuted} numberOfLines={1}>
          {sub}
          {alias}
        </Text>
      </View>
      <CrowdStamp crowd={place.tomorrow.crowd} />
      <Icon name="chevron" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 82,
    padding: 16,
    backgroundColor: color.white,
    borderRadius: 8,
    borderWidth: paper.borderWidth,
    borderColor: paper.border,
  },
  hover: { backgroundColor: color.gray50, borderColor: color.gray400 },
  pressed: { backgroundColor: color.sky50 },
  info: { flex: 1, minWidth: 0, gap: 4 },
});
