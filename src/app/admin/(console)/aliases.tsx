import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AdminPage, Empty, Panel } from '@/components/admin/AdminPage';
import { AliasModal } from '@/components/admin/AliasModal';
import { Text } from '@/components/Text';
import { useAsync } from '@/hooks/useAsync';
import { deleteAlias, getAdminPlaces, getAliases } from '@/lib/api';
import { color, adminRadius } from '@/theme/tokens';

// 별칭 관리 (부산시만): 등록된 별칭 목록, 등록, 삭제
export default function Aliases() {
  const aliases = useAsync(() => getAliases(), 'aliases');
  const places = useAsync(() => getAdminPlaces(), 'admin-places');
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameOf = (id: string) => (places.state.status === 'ready' ? places.state.data.find((p) => p.id === id)?.name : undefined) ?? id;

  return (
    <AdminPage title="별칭 관리" lead="시민이 부르는 이름으로도 장소를 찾을 수 있게 별칭을 등록합니다." onlyCity>
      <Panel
        title="등록된 별칭"
        right={<Pressable onPress={() => setOpen(true)} accessibilityRole="button" style={styles.btn}><Text variant="bodySmall" style={styles.bold}>별칭 등록</Text></Pressable>}
      >
        {error ? <Text variant="caption" color="#A93320" accessibilityRole="alert">{error}</Text> : null}
        {aliases.state.status === 'loading' ? <Empty>불러오는 중입니다.</Empty> : null}
        {aliases.state.status === 'error' ? <Empty>{`별칭을 불러오지 못했습니다. ${aliases.state.message}`}</Empty> : null}
        {aliases.state.status === 'ready' && aliases.state.data.length === 0 ? <Empty>등록된 별칭이 없습니다.</Empty> : null}
        {aliases.state.status === 'ready'
          ? aliases.state.data.map((a) => (
              <View key={a.id} style={styles.row}>
                <View style={styles.flex}>
                  <Text variant="name">{a.alias}</Text>
                  <Text variant="caption" color={color.textMuted}>{nameOf(a.place_id)} · {a.applies_from}부터 검색어에 반영</Text>
                </View>
                <Pressable
                  onPress={async () => {
                    setError(null);
                    try {
                      await deleteAlias(a.id);
                      aliases.reload();
                    } catch {
                      setError('삭제하지 못했습니다. 잠시 후 다시 시도해 주십시오.');
                    }
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`${a.alias} 삭제`}
                  hitSlop={8}
                >
                  <Text variant="bodySmall" color="#A93320">삭제</Text>
                </Pressable>
              </View>
            ))
          : null}
      </Panel>
      {open ? <AliasModal onClose={(created) => { setOpen(false); if (created) aliases.reload(); }} /> : null}
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
  btn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: adminRadius.md, borderWidth: 1, borderColor: color.navy900 },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: color.gray200, paddingTop: 8 },
});
