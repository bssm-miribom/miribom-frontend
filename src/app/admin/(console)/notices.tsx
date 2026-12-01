import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AdminPage, Empty, Panel } from '@/components/admin/AdminPage';
import { Text } from '@/components/Text';
import { useAsync } from '@/hooks/useAsync';
import { createNotice, deleteNotice, getNotices } from '@/lib/api';
import { color, font, adminRadius } from '@/theme/tokens';

// 공지 관리 (부산시만): 시민 화면에 보이는 공지를 올리고 내린다
export default function NoticesAdmin() {
  const list = useAsync(() => getNotices(), 'notices');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (busy) return;
    if (!title.trim() || !body.trim()) return setError('제목과 내용을 모두 입력해 주십시오.');
    setBusy(true);
    setError(null);
    try {
      await createNotice({ title: title.trim(), body: body.trim() });
      setTitle('');
      setBody('');
      list.reload();
    } catch {
      setError('공지를 올리지 못했습니다. 잠시 후 다시 시도해 주십시오.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminPage title="공지 관리" lead="올린 공지는 시민 화면 홈과 공지 목록에 바로 보입니다." onlyCity>
      <Panel title="새 공지">
        <TextInput value={title} onChangeText={setTitle} placeholder="제목" placeholderTextColor={color.gray400} accessibilityLabel="공지 제목" style={styles.input} />
        <TextInput value={body} onChangeText={setBody} placeholder="내용" placeholderTextColor={color.gray400} accessibilityLabel="공지 내용" multiline style={[styles.input, styles.multi]} />
        {error ? <Text variant="caption" color="#A93320" accessibilityRole="alert">{error}</Text> : null}
        <Pressable onPress={submit} disabled={busy} accessibilityRole="button" style={styles.primary}><Text variant="name">{busy ? '올리는 중입니다' : '공지 올리기'}</Text></Pressable>
      </Panel>
      <Panel title="지금 보이는 공지">
        {list.state.status === 'loading' ? <Empty>불러오는 중입니다.</Empty> : null}
        {list.state.status === 'ready' && list.state.data.length === 0 ? <Empty>지금 보이는 공지가 없습니다.</Empty> : null}
        {list.state.status === 'ready'
          ? list.state.data.map((n) => (
              <View key={n.id} style={styles.row}>
                <View style={styles.flex}>
                  <Text variant="name">{n.title}</Text>
                  <Text variant="caption" color={color.textMuted} numberOfLines={2}>{n.body}</Text>
                </View>
                <Pressable onPress={() => void deleteNotice(n.id).then(list.reload)} accessibilityRole="button" accessibilityLabel={`${n.title} 내리기`} hitSlop={8}>
                  <Text variant="bodySmall" color="#A93320">내리기</Text>
                </Pressable>
              </View>
            ))
          : null}
      </Panel>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  input: { minHeight: 44, paddingHorizontal: 12, borderRadius: adminRadius.md, borderWidth: 1, borderColor: color.gray200, fontFamily: font.regular, fontSize: 15, color: color.navy900 },
  multi: { minHeight: 96, paddingTop: 10, textAlignVertical: 'top' },
  primary: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: adminRadius.md, backgroundColor: color.sky300 },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: color.gray200, paddingTop: 8 },
});
