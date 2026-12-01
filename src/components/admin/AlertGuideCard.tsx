import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';
import { useAsync } from '@/hooks/useAsync';
import { getAlertCriteria, type AlertGuide, type Stage } from '@/lib/api';
import { stageColor } from '@/theme/status';
import { color, adminRadius } from '@/theme/tokens';

function GuideRow({ g, on, detail }: { g: AlertGuide; on: boolean; detail: boolean }) {
  const c = stageColor[g.stage];
  return (
    <View style={[styles.row, on && { backgroundColor: c.bg, borderColor: c.fill }]}>
      <View style={styles.head}>
        <View style={[styles.dot, { backgroundColor: c.fill }]} />
        <Text variant="name" color={on ? c.text : color.navy900} style={styles.flex1}>
          {g.number ? `${g.number}단계 ` : ''}{g.name}
        </Text>
        <Text variant="bodySmall" color={c.text} style={styles.bold}>{g.action}</Text>
      </View>
      {detail || on ? <Text variant="caption" color={color.textMuted}>{g.criterion}</Text> : null}
      {on && g.items.length ? (
        <View style={styles.items}>
          {g.items.map((i) => <Text key={i} variant="caption" color={c.text}>· {i}</Text>)}
        </View>
      ) : null}
    </View>
  );
}

// 경보 기준(가장 좁은 길목 1㎡당 5명)과 단계별 대책. current를 주면 그 단계를 강조하고 세부 대책을 펼친다
export function AlertGuideCard({ current }: { current?: Stage }) {
  const q = useAsync(getAlertCriteria, 'alert-criteria');
  const [open, setOpen] = useState(false);
  if (q.state.status !== 'ready') return null;   // 기준을 못 불러오면 카드를 숨긴다 (판정 화면은 그대로)
  const c = q.state.data;
  const extra = c.other.find((g) => g.stage === current);
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text variant="name" style={styles.flex1}>경보 기준과 대책</Text>
        <Pressable onPress={() => setOpen((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
          <Text variant="caption" color={color.sky700}>{open ? '기준 접기' : '판정 기준 보기'}</Text>
        </Pressable>
      </View>
      <Text variant="bodySmall">{c.rule}</Text>
      {open ? <Text variant="caption" color={color.textMuted}>{c.density}</Text> : null}
      {c.stages.map((g) => <GuideRow key={g.stage} g={g} on={g.stage === current} detail={open} />)}
      {extra ? <GuideRow g={extra} on detail={open} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 20, gap: 10, borderRadius: adminRadius.lg, borderWidth: 1, borderColor: color.gray200, backgroundColor: color.white },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  row: { padding: 12, gap: 6, borderRadius: adminRadius.md, borderWidth: 1, borderColor: color.gray200 },
  dot: { width: 10, height: 10, borderRadius: 2 },
  items: { gap: 2, paddingLeft: 18 },
  flex1: { flex: 1 },
  bold: { fontWeight: '700' },
});
