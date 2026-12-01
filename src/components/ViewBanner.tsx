import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';
import type { ScenarioInfo } from '@/lib/api';
import { DEMO_CASE, DEMO_SCENARIO, setReplayDay, setScenarioKey, useReplayDay, useScenarioKey } from '@/lib/replayDay';
import { color, radius } from '@/theme/tokens';

const mmdd = (d: string) => d.slice(5).replace('-', '/');

// 시연용 보기(과거 날짜 재현·가상 시나리오) 중이면 눈에 띄는 안내 + 오늘로 돌아가기.
// 아니면 showEntry일 때 시연 버튼을 보여 준다.
export function ViewBanner({ showEntry = false, scenario }: { showEntry?: boolean; scenario?: ScenarioInfo | null }) {
  const day = useReplayDay();
  const key = useScenarioKey();

  if (key) {
    const body = scenario
      ? `${scenario.place} 검색량 ${scenario.multiplier}배(${mmdd(scenario.start)}부터). 가정: ${scenario.assumption}`
      : '위험 단계를 보여 주려고 만든 가정 상황이에요. 실제 예보가 아니에요.';
    return <Banner bg="#FBE4DF" fg="#A93320" title="가상 시나리오 · 실제 데이터 아님" body={body} />;
  }
  if (day) {
    return <Banner bg="#FCEFD2" fg="#8A5A00" title={`과거 날짜 재현 · ${day.replace(/-/g, '.')} 07:00`} body="그날 07:00까지 있던 실제 자료로 다시 돌린 결과예요. 오늘 예보가 아니에요." />;
  }
  if (!showEntry) return null;
  return (
    <View style={styles.entries}>
      <Pressable onPress={() => setReplayDay(DEMO_CASE.day)} accessibilityRole="button" style={styles.entry}>
        <Text variant="bodySmall" color={color.textMuted}>시연: {DEMO_CASE.label}({mmdd(DEMO_CASE.day)}) 그날 예보 다시 보기</Text>
      </Pressable>
      <Pressable onPress={() => setScenarioKey(DEMO_SCENARIO.key)} accessibilityRole="button" style={styles.entry}>
        <Text variant="bodySmall" color={color.textMuted}>시연: {DEMO_SCENARIO.label} (실제 데이터 아님)</Text>
      </Pressable>
    </View>
  );
}

function Banner({ bg, fg, title, body }: { bg: string; fg: string; title: string; body: string }) {
  return (
    <View style={[styles.banner, { backgroundColor: bg }]} accessibilityRole="alert">
      <View style={styles.flex}>
        <Text variant="name" color={fg}>{title}</Text>
        <Text variant="caption" color={fg}>{body}</Text>
      </View>
      <Pressable onPress={() => setReplayDay(null)} accessibilityRole="button" style={[styles.back, { borderColor: fg }]}>
        <Text variant="caption" color={fg}>오늘 예보로</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  banner: { marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: radius.md },
  back: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 10, borderWidth: 1, borderRadius: radius.full },
  entries: { marginTop: 16, gap: 8 },
  entry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1, borderColor: color.gray200, backgroundColor: color.white },
});
