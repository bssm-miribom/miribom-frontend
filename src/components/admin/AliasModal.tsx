import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/Text';
import { useAsync } from '@/hooks/useAsync';
import { ApiError, createAlias, getAdminPlaces } from '@/lib/api';
import { color, font, adminRadius } from '@/theme/tokens';

function errorText(e: unknown) {
  if (e instanceof ApiError) {
    if (e.status === 409) return { dup: true, text: '이미 등록된 별칭입니다. 다른 이름을 입력해 주세요.' };
    if (e.status === 403) return { dup: false, text: '별칭 등록은 부산시 계정만 할 수 있습니다.' };
    if (e.status === 0) return { dup: false, text: '서버에 연결할 수 없습니다. 네트워크를 확인해 주십시오.' };
  }
  return { dup: false, text: '등록하지 못했습니다. 잠시 후 다시 시도해 주십시오.' };
}

// 별칭 등록 창(부산시만): 별칭 + 관할 안의 장소. 등록하면 대시보드에 1단계로 바로 표시된다
export function AliasModal({ onClose }: { onClose: (created: boolean) => void }) {
  const places = useAsync(() => getAdminPlaces(), 'admin-places');
  const [alias, setAlias] = useState('');
  const [placeId, setPlaceId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ dup: boolean; text: string } | null>(null);

  async function submit() {
    if (busy) return;
    if (!alias.trim()) return setError({ dup: false, text: '별칭을 입력해 주십시오.' });
    if (!placeId) return setError({ dup: false, text: '별칭을 붙일 장소를 선택해 주십시오.' });
    setBusy(true);
    setError(null);
    try {
      await createAlias({ alias: alias.trim(), place_id: placeId });
      onClose(true);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => onClose(false)}>
      <Pressable style={styles.dim} onPress={() => onClose(false)} accessibilityLabel="닫기" />
      <View style={styles.center} pointerEvents="box-none">
        <View style={styles.box} accessibilityViewIsModal>
          <Text variant="heading" accessibilityRole="header">별칭 등록</Text>

          <Text variant="bodySmall" style={styles.bold}>별칭</Text>
          <TextInput
            value={alias}
            onChangeText={(v) => { setAlias(v); setError(null); }}
            placeholder="예: 부캉이"
            placeholderTextColor={color.gray400}
            accessibilityLabel="별칭"
            style={[styles.input, error?.dup && styles.inputError]}
          />
          {error?.dup ? <Text variant="caption" color="#A93320" accessibilityRole="alert">{error.text}</Text> : null}

          <Text variant="bodySmall" style={[styles.bold, styles.gap]}>장소</Text>
          {places.state.status === 'loading' ? <Text variant="caption" color={color.textMuted}>장소 목록을 불러오는 중입니다.</Text> : null}
          {places.state.status === 'error' ? (
            <Pressable onPress={places.reload} accessibilityRole="button"><Text variant="caption" color={color.sky700}>장소 목록을 불러오지 못했습니다. 다시 시도</Text></Pressable>
          ) : null}
          {places.state.status === 'ready' ? (
            <ScrollView style={styles.list} accessibilityRole="radiogroup">
              {places.state.data.map((p) => (
                <Pressable key={p.id} onPress={() => { setPlaceId(p.id); setError(null); }} accessibilityRole="radio" accessibilityState={{ selected: placeId === p.id }} style={[styles.option, placeId === p.id && styles.optionOn]}>
                  <Text variant="bodySmall" style={placeId === p.id ? styles.bold : undefined}>{p.name}</Text>
                  <Text variant="caption" color={color.textMuted}>{p.district}{p.aliases.length ? ` · ${p.aliases.join(', ')}` : ''}</Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}

          <View style={styles.info}>
            <Text variant="caption" color={color.sky700}>등록하면 경보 대시보드에 1단계로 바로 표시됩니다. 검색어에는 다음 06시 판정부터 반영됩니다.</Text>
          </View>
          {error && !error.dup ? <Text variant="caption" color="#A93320" accessibilityRole="alert">{error.text}</Text> : null}

          <View style={styles.actions}>
            <Pressable onPress={() => onClose(false)} accessibilityRole="button" style={[styles.btn, styles.secondary]}><Text variant="name">취소</Text></Pressable>
            <Pressable onPress={submit} disabled={busy} accessibilityRole="button" accessibilityState={{ busy }} style={[styles.btn, styles.primary]}>
              <Text variant="name">{busy ? '등록하는 중입니다' : '등록'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(27,47,74,0.4)' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  box: { width: '100%', maxWidth: 520, padding: 24, gap: 8, borderRadius: adminRadius.lg, backgroundColor: color.white },
  bold: { fontWeight: '700' },
  gap: { marginTop: 8 },
  input: { minHeight: 48, paddingHorizontal: 14, borderRadius: adminRadius.md, borderWidth: 1, borderColor: color.gray200, fontFamily: font.regular, fontSize: 15, color: color.navy900 },
  inputError: { borderColor: '#E0533D' },
  list: { maxHeight: 200, borderRadius: adminRadius.md, borderWidth: 1, borderColor: color.gray200 },
  option: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: color.gray100 },
  optionOn: { backgroundColor: color.sky50 },
  info: { marginTop: 8, padding: 12, borderRadius: adminRadius.md, backgroundColor: color.sky50 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 12 },
  btn: { minHeight: 39, minWidth: 96, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, borderRadius: adminRadius.md },
  primary: { backgroundColor: color.sky300 },
  secondary: { borderWidth: 1, borderColor: color.navy900, backgroundColor: color.white },
});
