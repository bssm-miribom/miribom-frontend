import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AdminIcon } from '@/components/admin/AdminIcon';
import { AdminPage, Empty, Panel } from '@/components/admin/AdminPage';
import { PlaceEditModal } from '@/components/admin/PlaceEditModal';
import { Text } from '@/components/Text';
import { useAsync } from '@/hooks/useAsync';
import { ApiError, createPlace, getAdminPlaces, type PlaceWithAliases } from '@/lib/api';
import { color, font, adminRadius } from '@/theme/tokens';

// 장소 관리 (부산시만): 장소 목록, 새 장소 추가. 평소 방문객·병목이 없으면 급증 시 판정 보류로 나온다
export default function Places() {
  const list = useAsync(() => getAdminPlaces(), 'admin-places');
  const [f, setF] = useState({ id: '', name: '', district: '', lat: '', lon: '', keywords: '' });
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<PlaceWithAliases | null>(null);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  async function submit() {
    if (busy) return;
    const keywords = f.keywords.split(',').map((s) => s.trim()).filter(Boolean);
    if (!/^[a-z0-9_]{2,40}$/.test(f.id)) return setError('아이디는 영문 소문자·숫자·밑줄 2~40자로 입력해 주십시오.');
    if (!f.name.trim()) return setError('장소 이름을 입력해 주십시오.');
    if (keywords.length === 0) return setError('검색어를 한 개 이상 입력해 주십시오. 쉼표로 나눕니다.');
    const lat = f.lat ? Number(f.lat) : null;
    const lon = f.lon ? Number(f.lon) : null;
    if ((lat !== null && Number.isNaN(lat)) || (lon !== null && Number.isNaN(lon))) return setError('위도·경도는 숫자로 입력해 주십시오.');
    setBusy(true);
    setError(null);
    try {
      await createPlace({ id: f.id, name: f.name.trim(), district: f.district.trim() || null, lat, lon, keywords });
      setF({ id: '', name: '', district: '', lat: '', lon: '', keywords: '' });
      list.reload();
    } catch (e) {
      setError(e instanceof ApiError && e.status === 409 ? '이미 있는 아이디 또는 이름입니다.' : '장소를 추가하지 못했습니다. 잠시 후 다시 시도해 주십시오.');
    } finally {
      setBusy(false);
    }
  }

  const field = (k: keyof typeof f, label: string, ph: string) => (
    <View style={styles.field}>
      <Text variant="caption" color={color.textMuted}>{label}</Text>
      <TextInput value={f[k]} onChangeText={set(k)} placeholder={ph} placeholderTextColor={color.gray400} accessibilityLabel={label} autoCapitalize="none" style={styles.input} />
    </View>
  );

  return (
    <AdminPage title="장소 관리" lead="감시할 장소를 추가합니다. 평소 방문객과 병목 구간은 장소 상세에서 지정합니다." onlyCity>
      <Panel title="새 장소 추가">
        <View style={styles.grid}>
          {field('id', '아이디', 'bukhang2')}
          {field('name', '이름', '북항친수공원')}
          {field('district', '구', '동구')}
          {field('lat', '위도', '35.115')}
          {field('lon', '경도', '129.045')}
          {field('keywords', '검색어 (쉼표로 구분)', '북항, 북항친수공원')}
        </View>
        {error ? <Text variant="caption" color="#A93320" accessibilityRole="alert">{error}</Text> : null}
        <Pressable onPress={submit} disabled={busy} accessibilityRole="button" style={styles.primary}><Text variant="name">{busy ? '추가하는 중입니다' : '장소 추가'}</Text></Pressable>
      </Panel>
      <Panel title="전체 장소">
        {list.state.status === 'loading' ? <Empty>불러오는 중입니다.</Empty> : null}
        {list.state.status === 'error' ? <Empty>{`장소를 불러오지 못했습니다. ${list.state.message}`}</Empty> : null}
        {list.state.status === 'ready' ? (
          <View>
            {list.state.data.map((p, idx) => (
              <View key={p.id}>
              {idx > 0 ? <View style={styles.divider} /> : null}
              <Pressable
                {...({ dataSet: { hoverfx: 'none' } } as object)}
                onPress={() => setEditing(p)}
                accessibilityRole="button"
                accessibilityLabel={`${p.name} 수정`}
                style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.row, (pressed || hovered) && styles.rowOn]}
              >
                <Text variant="name" style={styles.flex}>{p.name}</Text>
                <Text variant="caption" color={color.textMuted}>{p.district}{p.aliases.length ? ` · ${p.aliases.join(', ')}` : ''}</Text>
                <AdminIcon name="chevronRight" size={16} tint={color.gray400} />
              </Pressable>
              </View>
            ))}
          </View>
        ) : null}
      </Panel>
      {editing ? <PlaceEditModal place={editing} onClose={(saved) => { setEditing(null); if (saved) list.reload(); }} /> : null}
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  field: { flexGrow: 1, flexBasis: 220, gap: 4 },
  input: { minHeight: 44, paddingHorizontal: 12, borderRadius: adminRadius.md, borderWidth: 1, borderColor: color.gray200, fontFamily: font.regular, fontSize: 15, color: color.navy900 },
  primary: { minHeight: 39, alignItems: 'center', justifyContent: 'center', borderRadius: adminRadius.md, backgroundColor: color.sky300 },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 8, marginHorizontal: -8 },
  divider: { height: 1, marginHorizontal: -8, backgroundColor: color.gray200 },
  rowOn: { backgroundColor: color.sky50 },
});
