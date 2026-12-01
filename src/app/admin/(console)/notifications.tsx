import { StyleSheet, View } from 'react-native';

import { StageBadge } from '@/components/admin/StageBadge';
import { AdminPage, Empty, Panel } from '@/components/admin/AdminPage';
import { Text } from '@/components/Text';
import { useAsync } from '@/hooks/useAsync';
import { getAdminPlaces, getNotifications } from '@/lib/api';
import { judgeTime } from '@/lib/format/date';
import { color } from '@/theme/tokens';

const STATUS: Record<string, string> = { sent: '발송됨', dry_run: '기록만 함', no_contact: '받는 곳 없음', failed: '실패' };

// 알림 관리: 보낸 알림 기록. 'dry_run'은 실제 발송 없이 기록만 한 것이다
export default function Notifications() {
  const list = useAsync(() => getNotifications(), 'notifications');
  const places = useAsync(() => getAdminPlaces(), 'admin-places');
  const nameOf = (id: string) => (places.state.status === 'ready' ? places.state.data.find((p) => p.id === id)?.name : undefined) ?? id;

  return (
    <AdminPage title="알림 관리" lead="경보와 조치 요청으로 기관에 보낸 알림 기록입니다.">
      <Panel title="보낸 알림">
        {list.state.status === 'loading' ? <Empty>불러오는 중입니다.</Empty> : null}
        {list.state.status === 'error' ? <Empty>{`알림 기록을 불러오지 못했습니다. ${list.state.message}`}</Empty> : null}
        {list.state.status === 'ready' && list.state.data.length === 0 ? <Empty>보낸 알림이 없습니다.</Empty> : null}
        {list.state.status === 'ready'
          ? list.state.data.map((n, i) => (
              <View key={`${n.place_id}-${n.org}-${i}`} style={styles.row}>
                <View style={styles.flex}>
                  <Text variant="name">{nameOf(n.place_id)}</Text>
                  <Text variant="caption" color={color.textMuted}>{n.org} · {judgeTime(n.sent_at)}{n.reason === 'request' ? ' · 조치 요청' : ''}</Text>
                </View>
                <StageBadge stage={n.stage} />
                <Text variant="caption" color={color.textMuted} style={styles.status}>{STATUS[n.status] ?? n.status}</Text>
              </View>
            ))
          : null}
      </Panel>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  status: { width: 90, textAlign: 'right' },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: color.gray200, paddingTop: 8 },
});
