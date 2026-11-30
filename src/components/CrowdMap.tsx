import { useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { Text } from '@/components/Text';
import { crowdColor, crowdName, crowdPending } from '@/theme/status';
import { color, paper, radius } from '@/theme/tokens';
import type { Crowd } from '@/lib/api';

export type MapPoint = { id: string; name: string; lat: number; lon: number; crowd: Crowd };

// 지도 타일 라이브러리가 정해지기 전까지 좌표를 그대로 늘어놓는 간이 지도. 지형·타일이 없다.
// 라이브러리가 정해지면 이 컴포넌트만 바꾼다 (props는 그대로).
// 마커는 색 점 + 이름 알약. 숫자·순위·크기로 '더 붐빔'을 강조하지 않는다.
export function CrowdMap({ points, selectedId, onSelect }: { points: MapPoint[]; selectedId: string | null; onSelect: (id: string) => void }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const lats = points.map((p) => p.lat);
  const lons = points.map((p) => p.lon);
  const [minLat, maxLat, minLon, maxLon] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
  // 알약이 가로로 길어서 오른쪽을 넉넉히 비운다
  const x = (v: number) => (maxLon === minLon ? 0.3 : 0.04 + ((v - minLon) / (maxLon - minLon)) * 0.5) * size.w;
  const y = (v: number) => (maxLat === minLat ? 0.5 : 0.6 - ((v - minLat) / (maxLat - minLat)) * 0.5) * size.h;

  return (
    <View style={styles.map} onLayout={onLayout} accessibilityLabel="장소 위치 지도">
      {size.w > 0
        ? points.map((p) => {
            const c = p.crowd ? crowdColor[p.crowd] : crowdPending;
            const on = p.id === selectedId;
            return (
              <Pressable
                key={p.id}
                onPress={() => onSelect(p.id)}
                accessibilityRole="button"
                accessibilityLabel={`${p.name}, ${p.crowd ? crowdName[p.crowd] : '준비 중'}`}
                accessibilityState={{ selected: on }}
                style={[styles.pin, { left: x(p.lon), top: y(p.lat), backgroundColor: c.bg }, on && styles.pinOn]}
              >
                <View style={[styles.dot, { backgroundColor: c.bar, borderColor: c.text }]} />
                <Text variant="handStamp" color={color.navy900} numberOfLines={1}>{p.name}</Text>
              </Pressable>
            );
          })
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1, backgroundColor: color.sky50, overflow: 'hidden' },
  pin: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 10, borderRadius: radius.full, borderWidth: 1, borderColor: color.gray200 },
  pinOn: { borderColor: paper.border, borderWidth: 2 },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1 },
});
