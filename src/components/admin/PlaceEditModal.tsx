import { useState } from 'react';
import { Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/Text';
import { ApiError, patchPlace, type PlacePatchRequest, type PlaceWithAliases } from '@/lib/api';
import { color, font, adminRadius } from '@/theme/tokens';

function errorText(e: unknown) {
  if (e instanceof ApiError) {
    if (e.status === 409) return '이미 쓰는 이름입니다. 다른 이름을 입력해 주십시오.';
    if (e.status === 403) return '장소 수정은 부산시 계정만 할 수 있습니다.';
    if (e.status === 404) return '없는 장소입니다.';
    if (e.status === 422) return '입력한 값을 확인해 주십시오.';
    if (e.status === 0) return '서버에 연결할 수 없습니다. 네트워크를 확인해 주십시오.';
  }
  return '저장하지 못했습니다. 잠시 후 다시 시도해 주십시오.';
}

// 장소 수정 창(부산시만). 서버가 위치·검색어를 목록에 주지 않아서, 비워 둔 칸은 바꾸지 않고 채운 칸만 보낸다
export function PlaceEditModal({ place, onClose }: { place: PlaceWithAliases; onClose: (saved: boolean) => void }) {
  const [name, setName] = useState(place.name);
  const [district, setDistrict] = useState(place.district ?? '');
  const [lat, setLat] = useState('');
  const [lon, setLon] = useState('');
  const [keywords, setKeywords] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (busy) return;
    const body: PlacePatchRequest = {};
    if (!name.trim()) return setError('장소 이름을 입력해 주십시오.');
    if (name.trim() !== place.name) body.name = name.trim();
    if (district.trim() !== (place.district ?? '')) body.district = district.trim() || null;
    if (lat.trim() || lon.trim()) {
      const la = Number(lat);
      const lo = Number(lon);
      if (!lat.trim() || !lon.trim() || Number.isNaN(la) || Number.isNaN(lo)) return setError('위도와 경도는 둘 다 숫자로 입력해 주십시오.');
      body.lat = la;
      body.lon = lo;
    }
    const words = keywords.split(',').map((s) => s.trim()).filter(Boolean);
    if (keywords.trim() && words.length === 0) return setError('검색어를 쉼표로 나눠 입력해 주십시오.');
    if (words.length) body.keywords = words;
    if (Object.keys(body).length === 0) return setError('바꾼 내용이 없습니다.');
    setBusy(true);
    setError(null);
    try {
      await patchPlace(place.id, body);
      onClose(true);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  const field = (label: string, value: string, set: (v: string) => void, ph: string, hint?: string) => (
    <View style={styles.field}>
      <Text variant="bodySmall" style={styles.bold}>{label}</Text>
      <TextInput value={value} onChangeText={(v) => { set(v); setError(null); }} placeholder={ph} placeholderTextColor={color.gray400} accessibilityLabel={label} autoCapitalize="none" style={styles.input} />
      {hint ? <Text variant="caption" color={color.textMuted}>{hint}</Text> : null}
    </View>
  );

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => onClose(false)}>
      <Pressable style={styles.dim} onPress={() => onClose(false)} accessibilityLabel="닫기" />
      <View style={styles.center} pointerEvents="box-none">
        <View style={styles.box} accessibilityViewIsModal>
          <Text variant="heading" accessibilityRole="header">장소 수정</Text>
          <Text variant="bodySmall" color={color.textMuted}>아이디 {place.id}</Text>
          {field('이름', name, setName, '북항친수공원')}
          {field('구', district, setDistrict, '동구')}
          <View style={styles.pair}>
            <View style={styles.half}>{field('위도', lat, setLat, '35.115', '비워 두면 그대로')}</View>
            <View style={styles.half}>{field('경도', lon, setLon, '129.045', '비워 두면 그대로')}</View>
          </View>
          {field('검색어 (쉼표로 구분)', keywords, setKeywords, '북항, 북항친수공원', '비워 두면 그대로. 채우면 이 목록으로 바뀝니다.')}
          {error ? <Text variant="caption" color="#A93320" accessibilityRole="alert">{error}</Text> : null}
          <View style={styles.actions}>
            <Pressable onPress={() => onClose(false)} accessibilityRole="button" style={[styles.btn, styles.secondary]}><Text variant="name">취소</Text></Pressable>
            <Pressable onPress={submit} disabled={busy} accessibilityRole="button" accessibilityState={{ busy }} style={[styles.btn, styles.primary]}>
              <Text variant="name">{busy ? '저장하는 중입니다' : '저장'}</Text>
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
  box: { width: '100%', maxWidth: 520, padding: 24, gap: 10, borderRadius: adminRadius.lg, backgroundColor: color.white },
  bold: { fontWeight: '700' },
  field: { gap: 4 },
  pair: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  input: { minHeight: 48, paddingHorizontal: 14, borderRadius: adminRadius.md, borderWidth: 1, borderColor: color.gray200, fontFamily: font.regular, fontSize: 15, color: color.navy900 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 8 },
  btn: { minHeight: 44, minWidth: 96, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, borderRadius: adminRadius.md },
  primary: { backgroundColor: color.sky300 },
  secondary: { borderWidth: 1, borderColor: color.navy900, backgroundColor: color.white },
});
