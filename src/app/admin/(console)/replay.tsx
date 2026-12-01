import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';

import { StageBadge } from '@/components/admin/StageBadge';
import { Text } from '@/components/Text';
import { useAsync } from '@/hooks/useAsync';
import { ApiError, getRuns, runReplay, type Dashboard, type Run } from '@/lib/api';
import { useSession } from '@/lib/session';
import { stageColor } from '@/theme/status';
import { color, font, adminRadius } from '@/theme/tokens';

const LIMIT = 5;
const man = (n: number) => (n >= 10000 ? `${+(n / 10000).toFixed(1)}만` : n.toLocaleString('ko-KR'));

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function replayError(e: unknown) {
  if (e instanceof ApiError) {
    if (e.status === 400) return '오늘 이후 날짜는 재현할 수 없습니다. 판정일을 다시 선택해 주십시오.';
    if (e.status === 403) return '과거 사례 재현은 부산시 계정만 사용할 수 있습니다.';
    if (e.status === 409) return '판정 작업이 이미 실행 중입니다. 잠시 후 다시 시도해 주십시오.';
    if (e.status === 404) return '그날의 재현 결과가 없습니다.';
    if (e.status === 0) return '서버에 연결할 수 없습니다. 네트워크를 확인해 주십시오.';
  }
  return '재현하지 못했습니다. 잠시 후 다시 시도해 주십시오.';
}

function RunChip({ r }: { r: Run }) {
  const map = { ok: ['완료', color.sky50, color.sky700], running: ['실행 중', color.gray100, color.textMuted], failed: ['실패', stageColor.stage3.bg, stageColor.stage3.text] } as const;
  const [label, bg, fg] = map[r.status];
  return <Text variant="caption" color={fg} style={[styles.runChip, { backgroundColor: bg }]}>{label}</Text>;
}

// A4 과거 사례 재현 (부산시만): 그날 아침까지의 자료로 판정을 다시 계산한다. 실제 판정이 아니고 경보 대시보드에 반영되지 않는다
export default function Replay() {
  const { width } = useWindowDimensions();
  const wide = width >= 1200;
  const session = useSession();
  const isCity = session?.account.org_type === 'city';
  const runs = useAsync(() => (isCity ? getRuns(20) : Promise.resolve([] as Run[])), isCity ? 'runs' : 'none');
  const [day, setDay] = useState('');
  const [force, setForce] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ day: string; data: Dashboard } | null>(null);
  const [all, setAll] = useState(false);

  async function run() {
    if (busy) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return setError('판정일을 2025-10-04 형식으로 입력해 주십시오.');
    if (day > today()) return setError('오늘 이후 날짜는 재현할 수 없습니다. 판정일을 다시 선택해 주십시오.');
    setBusy(true);
    setError(null);
    try {
      setResult({ day, data: await runReplay({ judge_day: day, force }) });
      runs.reload();
    } catch (e) {
      setError(replayError(e));
    } finally {
      setBusy(false);
    }
  }

  const recent = runs.state.status === 'ready' ? runs.state.data.filter((r) => r.trigger === 'replay').slice(0, 5) : [];

  if (session && !isCity) {
    return (
      <View style={styles.page}>
        <Text variant="display">과거 사례 재현</Text>
        <Text color={color.textMuted}>과거 사례 재현은 부산시 계정만 사용할 수 있습니다.</Text>
      </View>
    );
  }

  const places = result?.data.places ?? [];
  const shown = all ? places : places.slice(0, LIMIT);

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text variant="display" accessibilityRole="header">과거 사례 재현</Text>
      <Text>지난 날짜를 골라 그날 아침의 판정을 다시 계산합니다. 실제 판정이 아니며 경보 대시보드에는 반영되지 않습니다.</Text>

      <View style={[styles.cols, wide && styles.colsWide]}>
        <View style={[styles.card, wide && styles.side]}>
          <Text variant="name">재현 조건</Text>
          <Text variant="caption" color={color.textMuted}>판정일</Text>
          <TextInput value={day} onChangeText={setDay} placeholder="2025-10-04" placeholderTextColor={color.gray400} accessibilityLabel="판정일" style={styles.input} />
          <Text variant="caption" color={color.textMuted}>오늘 이후 날짜는 선택할 수 없습니다.</Text>
          <Pressable onPress={() => setForce((v) => !v)} accessibilityRole="checkbox" accessibilityState={{ checked: force }} style={styles.checkRow}>
            <View style={[styles.check, force && styles.checkOn]}>{force ? <Text variant="caption" color={color.white}>✓</Text> : null}</View>
            <Text variant="bodySmall">이미 결과가 있어도 다시 계산</Text>
          </Pressable>
          {error ? <Text variant="caption" color="#A93320" accessibilityRole="alert">{error}</Text> : null}
          <Pressable onPress={run} disabled={busy} accessibilityRole="button" accessibilityState={{ busy }} style={styles.primary}>
            <Text variant="name">{busy ? '재현하는 중입니다' : '재현 실행'}</Text>
          </Pressable>
          {busy ? <Text variant="caption" color={color.textMuted}>몇십 초 걸릴 수 있습니다.</Text> : null}

          <Text variant="name" style={styles.gap}>최근 재현 기록</Text>
          {runs.state.status === 'error' ? <Text variant="caption" color={color.textMuted}>기록을 불러오지 못했습니다.</Text> : null}
          {runs.state.status === 'ready' && recent.length === 0 ? <Text variant="caption" color={color.textMuted}>아직 재현 기록이 없습니다.</Text> : null}
          {recent.map((r) => (
            <View key={r.id} style={styles.runRow}>
              <Text variant="metric">{r.judge_day}{r.places != null ? <Text variant="caption" color={color.textMuted}> {r.places}곳</Text> : null}</Text>
              <RunChip r={r} />
            </View>
          ))}
        </View>

        <View style={[styles.col, wide && styles.main]}>
          {result ? (
            <>
              <View style={styles.banner}>
                <Text variant="bodySmall" color={color.sky700}>{result.day} 07:00 판정을 다시 계산한 결과입니다. 실제 판정이 아닙니다.</Text>
              </View>
              <View style={styles.card}>
                <View style={styles.head}>
                  <Text variant="name">장소별 재현 결과</Text>
                  {places.length > LIMIT ? (
                    <Pressable onPress={() => setAll((v) => !v)} accessibilityRole="button"><Text variant="caption" color={color.sky700}>{all ? '접기' : `모두 보기 (${places.length})`}</Text></Pressable>
                  ) : null}
                </View>
                {places.length === 0 ? <Text color={color.textMuted}>그날 급상승 장소가 없었습니다.</Text> : (
                  <>
                    <View style={styles.trow}>
                      {['단계', '장소', '예상 밀집도', '예상 방문객', '실제 방문객', '예측 대비'].map((h) => (
                        <Text key={h} variant="caption" color={color.textMuted} style={h === '장소' ? styles.cPlace : styles.cell}>{h}</Text>
                      ))}
                    </View>
                    {shown.map((p) => (
                      <View key={p.id} style={[styles.trow, styles.tbody]}>
                        <View style={styles.cell}><StageBadge stage={p.stage} /></View>
                        <Text variant="name" style={styles.cPlace} numberOfLines={1}>{p.name}</Text>
                        <Text variant="metric" style={styles.cell}>{p.d1?.density_mid != null ? `${p.d1.density_mid.toFixed(1)} 명/㎡` : '–'}</Text>
                        <Text variant="metric" style={styles.cell}>{p.d1 ? `${man(p.d1.low)}~${man(p.d1.high)}` : '–'}</Text>
                        {/* 관할 기관 회신은 재현 응답에 없어 장소 상세 연동 전까지 비워 둔다 */}
                        <Text variant="metric" color={color.textMuted} style={styles.cell}>–</Text>
                        <Text variant="caption" color={color.textMuted} style={styles.cell}>회신 없음</Text>
                      </View>
                    ))}
                  </>
                )}
              </View>
            </>
          ) : (
            <View style={styles.empty}>
              <Text variant="name">아직 재현한 결과가 없습니다</Text>
              <Text variant="bodySmall" color={color.textMuted}>판정일을 입력하고 재현 실행을 누르면 그날 장소별 판정이 여기에 나타납니다.</Text>
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 24, gap: 12, flexGrow: 1 },
  cols: { gap: 16, marginTop: 4, flexGrow: 1 },
  colsWide: { flexDirection: 'row', alignItems: 'stretch' },
  col: { gap: 16 },
  main: { flex: 1, minWidth: 0 },
  side: { width: 360, alignSelf: 'flex-start' },
  card: { padding: 20, gap: 8, borderRadius: adminRadius.lg, borderWidth: 1, borderColor: color.gray200, backgroundColor: color.white },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  input: { minHeight: 44, paddingHorizontal: 12, borderRadius: adminRadius.md, borderWidth: 1, borderColor: color.gray200, fontFamily: font.regular, fontSize: 15, color: color.navy900 },
  checkRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 },
  check: { width: 20, height: 20, borderRadius: 3, borderWidth: 1, borderColor: color.gray400, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: color.navy900, borderColor: color.navy900 },
  primary: { minHeight: 39, alignItems: 'center', justifyContent: 'center', borderRadius: adminRadius.md, backgroundColor: color.sky300 },
  gap: { marginTop: 16 },
  runRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 36 },
  runChip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: adminRadius.sm, overflow: 'hidden' },
  banner: { padding: 12, borderRadius: adminRadius.md, backgroundColor: color.sky50, borderWidth: 1, borderColor: color.sky300 },
  trow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tbody: { minHeight: 48, borderTopWidth: 1, borderTopColor: color.gray200 },
  cell: { flex: 1 },
  cPlace: { flex: 1.3 },
  empty: { flex: 1, justifyContent: 'center', padding: 48, gap: 8, alignItems: 'center', borderRadius: adminRadius.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: color.gray400, backgroundColor: color.gray50 },
});
