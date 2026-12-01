import { StyleSheet, View } from 'react-native';

import { AdminPage, Empty, Panel } from '@/components/admin/AdminPage';
import { Text } from '@/components/Text';
import { useAsync } from '@/hooks/useAsync';
import { getRuns } from '@/lib/api';
import { judgeTime } from '@/lib/format/date';
import { color, adminRadius } from '@/theme/tokens';

const TRIGGER: Record<string, string> = { schedule: '자동(06시)', manual: '수동 실행', replay: '과거 사례 재현' };
const STATUS: Record<string, [string, string, string]> = {
  ok: ['완료', color.sky50, color.sky700],
  running: ['실행 중', color.gray100, color.textMuted],
  failed: ['실패', '#FBE4DF', '#A93320'],
};

// 운영 현황 (부산시만): 판정 실행 기록. 실패하면 이유를 보여 준다
export default function Status() {
  const runs = useAsync(() => getRuns(20), 'runs');
  return (
    <AdminPage title="운영 현황" lead="판정 작업이 언제, 어떻게 실행됐는지 보여 줍니다." onlyCity>
      <Panel title="최근 실행 기록">
        {runs.state.status === 'loading' ? <Empty>불러오는 중입니다.</Empty> : null}
        {runs.state.status === 'error' ? <Empty>{`기록을 불러오지 못했습니다. ${runs.state.message}`}</Empty> : null}
        {runs.state.status === 'ready' && runs.state.data.length === 0 ? <Empty>실행 기록이 없습니다.</Empty> : null}
        {runs.state.status === 'ready'
          ? runs.state.data.map((r) => {
              const [label, bg, fg] = STATUS[r.status] ?? [r.status, color.gray100, color.textMuted];
              return (
                <View key={r.id} style={styles.row}>
                  <View style={styles.flex}>
                    <Text variant="name">판정일 {r.judge_day} · {TRIGGER[r.trigger] ?? r.trigger}</Text>
                    <Text variant="caption" color={color.textMuted}>
                      {r.started_at ? judgeTime(r.started_at) : ''} · {r.places ?? 0}곳{r.failed ? ` · 실패 ${r.failed}곳` : ''}
                    </Text>
                    {r.error ? <Text variant="caption" color="#A93320">{r.error}</Text> : null}
                  </View>
                  <Text variant="caption" color={fg} style={[styles.chip, { backgroundColor: bg }]}>{label}</Text>
                </View>
              );
            })
          : null}
      </Panel>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: adminRadius.sm, overflow: 'hidden' },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: color.gray200, paddingTop: 8 },
});
