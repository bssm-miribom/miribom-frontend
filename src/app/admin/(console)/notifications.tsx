import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { StageBadge } from '@/components/admin/StageBadge';
import { AdminPage, Empty, Panel } from '@/components/admin/AdminPage';
import { Text } from '@/components/Text';
import { useAsync } from '@/hooks/useAsync';
import { ApiError, getAdminPlaces, getContacts, getNotifications, setContact, type ContactChannel } from '@/lib/api';
import { judgeTime } from '@/lib/format/date';
import { color, font, adminRadius } from '@/theme/tokens';

const STATUS: Record<string, string> = { sent: '발송됨', dry_run: '기록만 함', no_contact: '받는 곳 없음', failed: '실패' };
const CHANNELS: { key: ContactChannel; label: string; ph: string }[] = [
  { key: 'sms', label: '문자', ph: '010-0000-0000' },
  { key: 'kakao', label: '카카오', ph: '카카오 채널 아이디' },
  { key: 'email', label: '이메일', ph: 'name@example.go.kr' },
];

// 기관별 받는 곳: 알림이 어디로 가는지 정한다. 비어 있으면 알림 기록에 "받는 곳 없음"으로 남는다
function ContactsPanel() {
  const list = useAsync(() => getContacts(), 'contacts');
  const [org, setOrg] = useState('');
  const [channel, setChannel] = useState<ContactChannel>('sms');
  const [to, setTo] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (busy) return;
    if (!org.trim()) return setError('기관 계정 아이디를 입력해 주십시오. 예: donggu');
    if (to.trim().length < 3) return setError('받는 곳을 입력해 주십시오.');
    setBusy(true);
    setError(null);
    try {
      await setContact(org.trim(), { channel, to: to.trim() });
      setOrg('');
      setTo('');
      list.reload();
    } catch (e) {
      setError(e instanceof ApiError && e.status === 404 ? '없는 기관 계정입니다. 아이디를 확인해 주십시오.' : e instanceof ApiError && e.status === 403 ? '받는 곳 설정은 부산시 계정만 할 수 있습니다.' : '저장하지 못했습니다. 잠시 후 다시 시도해 주십시오.');
    } finally {
      setBusy(false);
    }
  }

  const label = (c: ContactChannel) => CHANNELS.find((x) => x.key === c)?.label ?? c;
  return (
    <Panel title="기관별 받는 곳">
      {list.state.status === 'loading' ? <Empty>불러오는 중입니다.</Empty> : null}
      {list.state.status === 'error' ? <Empty>{`받는 곳을 불러오지 못했습니다. ${list.state.message}`}</Empty> : null}
      {list.state.status === 'ready' && list.state.data.length === 0 ? <Empty>아직 정한 받는 곳이 없습니다. 아래에서 추가해 주십시오.</Empty> : null}
      {list.state.status === 'ready'
        ? list.state.data.map((c) => (
            <Pressable key={c.org} {...({ dataSet: { hoverfx: 'none' } } as object)} onPress={() => { setOrg(c.org); setChannel(c.channel); setTo(c.to); setError(null); }} accessibilityRole="button" accessibilityLabel={`${c.org} 받는 곳 고치기`} style={({ hovered }: { hovered?: boolean }) => [styles.contactRow, hovered && styles.contactHover]}>
              <Text variant="name" style={styles.flex}>{c.org}</Text>
              <Text variant="caption" color={color.textMuted}>{label(c.channel)} · {c.to}</Text>
              <Text variant="caption" color={color.sky700}>고치기</Text>
            </Pressable>
          ))
        : null}
      <View style={styles.form}>
        <TextInput value={org} onChangeText={(v) => { setOrg(v); setError(null); }} placeholder="기관 계정 (예: donggu)" placeholderTextColor={color.gray400} accessibilityLabel="기관 계정 아이디" autoCapitalize="none" style={[styles.input, styles.orgInput]} />
        <View style={styles.seg} accessibilityRole="radiogroup">
          {CHANNELS.map((c) => (
            <Pressable key={c.key} onPress={() => setChannel(c.key)} accessibilityRole="radio" accessibilityState={{ selected: channel === c.key }} style={[styles.segItem, channel === c.key && styles.segOn]}>
              <Text variant="bodySmall" style={channel === c.key ? styles.bold : undefined}>{c.label}</Text>
            </Pressable>
          ))}
        </View>
        <TextInput value={to} onChangeText={(v) => { setTo(v); setError(null); }} placeholder={CHANNELS.find((c) => c.key === channel)?.ph} placeholderTextColor={color.gray400} accessibilityLabel="받는 곳" autoCapitalize="none" style={[styles.input, styles.toInput]} />
        <Pressable onPress={save} disabled={busy} accessibilityRole="button" style={styles.save}>
          <Text variant="name">{busy ? '저장하는 중입니다' : '저장'}</Text>
        </Pressable>
      </View>
      {error ? <Text variant="caption" color="#A93320" accessibilityRole="alert">{error}</Text> : null}
    </Panel>
  );
}

// 알림 관리: 보낸 알림 기록. 'dry_run'은 실제 발송 없이 기록만 한 것이다
export default function Notifications() {
  const list = useAsync(() => getNotifications(), 'notifications');
  const places = useAsync(() => getAdminPlaces(), 'admin-places');
  const nameOf = (id: string) => (places.state.status === 'ready' ? places.state.data.find((p) => p.id === id)?.name : undefined) ?? id;

  return (
    <AdminPage title="알림 관리" lead="경보와 조치 요청으로 기관에 보낸 알림 기록과, 기관별로 알림을 받을 곳입니다.">
      <ContactsPanel />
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
  bold: { fontWeight: '700' },
  contactHover: { backgroundColor: color.sky50 },
  contactRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: color.gray200 },
  form: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 4 },
  input: { minHeight: 39, paddingHorizontal: 12, borderRadius: adminRadius.md, borderWidth: 1, borderColor: color.gray200, fontFamily: font.regular, fontSize: 14, color: color.navy900 },
  orgInput: { width: 200 },
  toInput: { flexGrow: 1, flexBasis: 200 },
  seg: { flexDirection: 'row', borderRadius: adminRadius.md, borderWidth: 1, borderColor: color.gray200, overflow: 'hidden' },
  segItem: { minHeight: 39, minWidth: 64, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  segOn: { backgroundColor: color.sky50 },
  save: { minHeight: 39, justifyContent: 'center', paddingHorizontal: 20, borderRadius: adminRadius.md, backgroundColor: color.sky300 },
  status: { width: 90, textAlign: 'right' },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: color.gray200, paddingTop: 8 },
});
