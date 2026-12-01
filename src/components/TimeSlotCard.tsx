import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';
import type { TimeSlotDay } from '@/lib/api';
import { crowdColor, crowdLevel, crowdName } from '@/theme/status';
import { color, paper, radius } from '@/theme/tokens';

const BAR_MAX = 92;

// 내일 시간대별: 4칸(오전·점심·오후·저녁). 막대 높이 = 도착 비중(share), 색 = 혼잡 4단계. 방문객 수는 보여 주지 않는다
export function TimeSlotCard({ day }: { day: TimeSlotDay }) {
  const maxShare = Math.max(...day.slots.map((s) => s.share), 0.01);
  // 가장 붐비는 시간대: 혼잡 단계가 높은 쪽, 같으면 도착 비중이 큰 쪽
  const peak = day.slots.reduce(
    (a, s) => (crowdLevel[s.crowd] > crowdLevel[a.crowd] || (crowdLevel[s.crowd] === crowdLevel[a.crowd] && s.share > a.share) ? s : a),
    day.slots[0],
  );
  const quiet = day.slots.find((s) => s.slot === day.least_crowded_slot);

  return (
    <View style={styles.card}>
      <Text variant="handTitle">내일 시간대별</Text>
      <Text variant="name" style={styles.line}>
        {peak.label}({peak.start.slice(0, 2)}–{peak.end.slice(0, 2)}시)이 가장 붐빌 것 같아요
      </Text>
      {quiet ? (
        <Text variant="bodySmall" color={color.textMuted}>
          가장 한적한 때는 {quiet.label}이에요. 막대는 하루 중 도착이 몰리는 정도예요.
        </Text>
      ) : (
        <Text variant="bodySmall" color={color.textMuted}>막대는 하루 중 도착이 몰리는 정도예요.</Text>
      )}

      <View style={styles.chartWrap}>
      <View style={styles.chart}>
        {day.slots.map((s) => {
          const c = crowdColor[s.crowd];
          return (
            <View key={s.slot} style={styles.col} accessibilityLabel={`${s.label} ${crowdName[s.crowd]}`}>
              <Text variant="caption" color={c.text} style={styles.level}>{crowdName[s.crowd]}</Text>
              <View style={[styles.bar, { height: Math.max(12, (s.share / maxShare) * BAR_MAX), backgroundColor: c.bar }]} />
            </View>
          );
        })}
      </View>
      <View style={styles.baseline} />
      </View>
      <View style={styles.labels}>
        {day.slots.map((s) => (
          <View key={s.slot} style={styles.labelCol}>
            <Text variant="bodySmall" style={styles.name}>{s.label}</Text>
            <Text variant="caption" color={color.textMuted}>{s.start.slice(0, 2)}–{s.end.slice(0, 2)}</Text>
          </View>
        ))}
      </View>

      <View style={styles.legend}>
        {(['free', 'normal', 'busy', 'very_busy'] as const).map((k) => (
          <View key={k} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: crowdColor[k].bar }]} />
            <Text variant="caption" color={color.textMuted}>{crowdName[k]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 12, padding: 16, gap: 4, backgroundColor: color.white, borderRadius: radius.lg, borderWidth: paper.borderWidth, borderColor: paper.border },
  line: { marginTop: 4 },
  chartWrap: { marginTop: 16 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  level: { fontWeight: '700', marginBottom: 4 },
  bar: { width: 40, borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  baseline: { height: 1, backgroundColor: color.gray200 },
  labels: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  labelCol: { flex: 1, alignItems: 'center' },
  name: { marginTop: 8, fontWeight: '700' },
  legend: { marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 12, height: 12, borderRadius: 6 },
});
