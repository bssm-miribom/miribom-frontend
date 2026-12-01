import { useState } from 'react';
import { Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/Text';
import { ApiError, addVisitors } from '@/lib/api';
import { color, font, adminRadius } from '@/theme/tokens';

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function yesterday() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return ymd(d);
}

function errorText(e: unknown) {
  if (e instanceof ApiError) {
    if (e.status === 400) return '미래 날짜는 입력할 수 없습니다.';
    if (e.status === 403) return '이 장소에 회신을 입력할 권한이 없습니다.';
    if (e.status === 404) return '없는 장소입니다.';
    if (e.status === 422) return '입력한 값을 확인해 주십시오. 날짜는 2026-09-20 형식, 방문객은 0 이상의 숫자입니다.';
    if (e.status === 0) return '서버에 연결할 수 없습니다. 네트워크를 확인해 주십시오.';
  }
  return '저장하지 못했습니다. 잠시 후 다시 시도해 주십시오.';
}

// 실측 방문객 회신 입력 창: 날짜별 실제 방문객 수. 같은 날짜를 다시 입력하면 덮어쓴다
export function VisitorModal({ placeId, placeName, onClose }: { placeId: string; placeName: string; onClose: (saved: boolean) => void }) {
  const [date, setDate] = useState(yesterday());
  const [visitors, setVisitors] = useState('');
  const [source, setSource] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (busy) return;
    const n = Number(visitors.replace(/,/g, ''));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setError('날짜를 2026-09-20 형식으로 입력해 주십시오.');
    if (!visitors.trim() || !Number.isInteger(n) || n < 0) return setError('방문객 수를 0 이상의 정수로 입력해 주십시오.');
    setBusy(true);
    setError(null);
    try {
      await addVisitors(placeId, { date, visitors: n, source: source.trim() || null, note: note.trim() || null });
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
          <Text variant="heading" accessibilityRole="header">실측 방문객 회신</Text>
          <Text variant="bodySmall" color={color.textMuted}>{placeName}</Text>

          <Text variant="bodySmall" style={[styles.bold, styles.gap]}>날짜</Text>
          <TextInput value={date} onChangeText={(v) => { setDate(v); setError(null); }} placeholder="2026-09-20" placeholderTextColor={color.gray400} accessibilityLabel="날짜" autoCapitalize="none" style={styles.input} />

          <Text variant="bodySmall" style={[styles.bold, styles.gap]}>그날 실제 방문객 (명)</Text>
          <TextInput value={visitors} onChangeText={(v) => { setVisitors(v); setError(null); }} placeholder="예: 52000" placeholderTextColor={color.gray400} accessibilityLabel="방문객 수" keyboardType="number-pad" style={styles.input} />

          <Text variant="bodySmall" style={[styles.bold, styles.gap]}>출처 (선택)</Text>
          <TextInput value={source} onChangeText={setSource} placeholder="예: 동구청 집계" placeholderTextColor={color.gray400} accessibilityLabel="출처" style={styles.input} />

          <Text variant="bodySmall" style={[styles.bold, styles.gap]}>메모 (선택)</Text>
          <TextInput value={note} onChangeText={setNote} placeholder="예: 행사로 평소보다 많음" placeholderTextColor={color.gray400} accessibilityLabel="메모" style={styles.input} />

          <View style={styles.info}>
            <Text variant="caption" color={color.sky700}>같은 날짜를 다시 입력하면 덮어씁니다. 입력한 값은 다음 학습에만 쓰이고 그날 판정에는 반영되지 않습니다. 장소 상세에는 판정일 전날까지의 회신만 보입니다.</Text>
          </View>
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
  box: { width: '100%', maxWidth: 480, padding: 24, gap: 6, borderRadius: adminRadius.lg, backgroundColor: color.white },
  bold: { fontWeight: '700' },
  gap: { marginTop: 6 },
  input: { minHeight: 48, paddingHorizontal: 14, borderRadius: adminRadius.md, borderWidth: 1, borderColor: color.gray200, fontFamily: font.regular, fontSize: 15, color: color.navy900 },
  info: { marginTop: 8, padding: 12, borderRadius: adminRadius.md, backgroundColor: color.sky50 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 12 },
  btn: { minHeight: 39, minWidth: 96, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, borderRadius: adminRadius.md },
  primary: { backgroundColor: color.sky300 },
  secondary: { borderWidth: 1, borderColor: color.navy900, backgroundColor: color.white },
});
