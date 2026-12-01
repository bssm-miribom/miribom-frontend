import { useState } from 'react';
import { Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/Text';
import { putBottleneck, type PlaceDetail } from '@/lib/api';
import { color, font, adminRadius } from '@/theme/tokens';

// 병목 구간 수정 창 (부산시만). 다각형 대신 면적을 직접 입력한다. 다음 판정부터 반영된다
export function BottleneckModal({ detail, onClose }: { detail: PlaceDetail; onClose: (saved: boolean) => void }) {
  const b = detail.bottleneck;
  const [name, setName] = useState(b?.name ?? '');
  const [area, setArea] = useState(b ? String(b.area_m2) : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (busy) return;
    const a = Number(area);
    if (!name.trim()) return setError('병목 구간 이름을 입력해 주십시오.');
    if (!area || Number.isNaN(a) || a <= 0) return setError('면적(㎡)을 0보다 큰 숫자로 입력해 주십시오.');
    setBusy(true);
    setError(null);
    try {
      await putBottleneck(detail.place.id, { name: name.trim(), area_m2: a });
      onClose(true);
    } catch {
      setError('저장하지 못했습니다. 잠시 후 다시 시도해 주십시오.');
      setBusy(false);
    }
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => onClose(false)}>
      <Pressable style={styles.dim} onPress={() => onClose(false)} accessibilityLabel="닫기" />
      <View style={styles.center} pointerEvents="box-none">
        <View style={styles.box} accessibilityViewIsModal>
          <Text variant="heading" accessibilityRole="header">병목 구간 수정</Text>
          <Text variant="bodySmall" color={color.textMuted}>{detail.place.name}</Text>
          <Text variant="caption" color={color.textMuted} style={styles.gap}>구간 이름</Text>
          <TextInput value={name} onChangeText={setName} placeholder="예: 해상육교 진입로" placeholderTextColor={color.gray400} accessibilityLabel="구간 이름" style={styles.input} />
          <Text variant="caption" color={color.textMuted} style={styles.gap}>면적 (㎡)</Text>
          <TextInput value={area} onChangeText={setArea} keyboardType="numeric" placeholder="600" placeholderTextColor={color.gray400} accessibilityLabel="면적" style={styles.input} />
          <View style={styles.info}><Text variant="caption" color={color.sky700}>저장하면 다음 06시 판정부터 반영됩니다. 면적은 추정치입니다.</Text></View>
          {error ? <Text variant="caption" color="#A93320" accessibilityRole="alert">{error}</Text> : null}
          <View style={styles.actions}>
            <Pressable onPress={() => onClose(false)} accessibilityRole="button" style={[styles.btn, styles.secondary]}><Text variant="name">취소</Text></Pressable>
            <Pressable onPress={save} disabled={busy} accessibilityRole="button" style={[styles.btn, styles.primary]}><Text variant="name">{busy ? '저장하는 중입니다' : '저장'}</Text></Pressable>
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
  gap: { marginTop: 8 },
  input: { minHeight: 44, paddingHorizontal: 12, borderRadius: adminRadius.md, borderWidth: 1, borderColor: color.gray200, fontFamily: font.regular, fontSize: 15, color: color.navy900 },
  info: { marginTop: 8, padding: 12, borderRadius: adminRadius.md, backgroundColor: color.sky50 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 12 },
  btn: { minHeight: 44, minWidth: 96, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, borderRadius: adminRadius.md },
  primary: { backgroundColor: color.sky300 },
  secondary: { borderWidth: 1, borderColor: color.navy900, backgroundColor: color.white },
});
