import { useState } from 'react';
import { Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { StageBadge } from '@/components/admin/StageBadge';
import { Text } from '@/components/Text';
import { useAsync } from '@/hooks/useAsync';
import { getResponseTargets, putResponse, type PlaceDetail, type ResponseLevel, type ResponseResult } from '@/lib/api';
import { judgeTime } from '@/lib/format/date';
import { color, font, adminRadius } from '@/theme/tokens';

const LEVELS: { key: ResponseLevel; label: string }[] = [
  { key: 'none', label: '없음' },
  { key: 'stage1', label: '1단계' },
  { key: 'stage2', label: '2단계' },
  { key: 'stage3', label: '3단계' },
];

// 알림 상태. dry_run은 실제 발송 없이 기록만 한 것이라 '발송됨'으로 보이지 않게 한다
const SENT_LABEL: Record<string, string> = { sent: '발송됨', dry_run: '기록만 함', no_contact: '받는 곳 없음', failed: '실패' };

const LEVEL_LABEL: Record<ResponseLevel, string> = { none: '없음', stage1: '1단계', stage2: '2단계', stage3: '3단계' };

// A3+ 조치 요청 창(부산시만): 대응 수준 + 요청할 기관 + 메모 → 알림 발송과 점검표 생성
type OrgOption = { code: string; label: string };

// 기관 목록을 서버에서 받아 온 뒤 양식을 연다
export function ResponseModal({ detail, onClose }: { detail: PlaceDetail; onClose: (sent: boolean) => void }) {
  const targets = useAsync(() => getResponseTargets(detail.place.id), `targets|${detail.place.id}`);
  if (targets.state.status === 'loading') {
    return (
      <Modal visible transparent animationType="fade" onRequestClose={() => onClose(false)}>
        <View style={styles.dim}><Text color={color.white}>기관 목록을 불러오는 중입니다</Text></View>
      </Modal>
    );
  }
  const orgs: OrgOption[] = targets.state.status === 'ready' ? targets.state.data.map((t) => ({ code: t.org, label: t.name })) : [];
  return <ResponseForm detail={detail} orgs={orgs} onClose={onClose} />;
}

function ResponseForm({ detail, orgs, onClose }: { detail: PlaceDetail; orgs: OrgOption[]; onClose: (sent: boolean) => void }) {
  const initial: ResponseLevel = detail.stage === 'stage1' || detail.stage === 'stage2' || detail.stage === 'stage3' ? detail.stage : 'none';
  const [level, setLevel] = useState<ResponseLevel>(initial);
  const [picked, setPicked] = useState<string[]>(orgs.map((o) => o.code));
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ResponseResult | null>(null);

  const toggle = (code: string) => setPicked((p) => (p.includes(code) ? p.filter((c) => c !== code) : [...p, code]));

  async function send() {
    if (busy) return;
    if (picked.length === 0) return setError('요청할 기관을 한 곳 이상 선택해 주십시오.');
    setBusy(true);
    setError(null);
    try {
      setResult(await putResponse(detail.place.id, { judge_day: detail.meta.judge_day, level, note: note.trim() || undefined, request_to: picked }));
    } catch (e) {
      setError(e instanceof Error ? e.message : '요청을 보내지 못했습니다. 다시 시도해 주십시오.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => onClose(!!result)}>
      <Pressable style={styles.dim} onPress={() => onClose(!!result)} accessibilityLabel="닫기" />
      <View style={styles.center} pointerEvents="box-none">
        <View style={styles.box} accessibilityViewIsModal>
          {result ? (
            <>
              <Text variant="heading">요청을 보냈습니다</Text>
              <View style={styles.orgs}>
                {result.requests.map((r) => (
                  <View key={r.org} style={styles.sentRow}>
                    <Text>{orgs.find((o) => o.code === r.org)?.label ?? r.org}</Text>
                    <Text variant="caption" color={color.sky700} style={styles.chip}>{SENT_LABEL[r.status] ?? r.status}</Text>
                  </View>
                ))}
              </View>
              <Text variant="bodySmall" color={color.textMuted}>
                대응 수준 {LEVEL_LABEL[result.level]}{note.trim() ? ` · 메모: ${note.trim()}` : ''} · {judgeTime(result.decided_at)}
              </Text>
              <View style={styles.actions}>
                <Pressable onPress={() => onClose(!!result)} accessibilityRole="button" style={[styles.btn, styles.primary]}><Text variant="name">닫기</Text></Pressable>
              </View>
            </>
          ) : (
            <>
              <View style={styles.head}>
                <Text variant="heading" accessibilityRole="header">조치 요청</Text>
                <Pressable onPress={() => onClose(!!result)} accessibilityRole="button" accessibilityLabel="닫기" hitSlop={8}><Text color={color.textMuted}>✕</Text></Pressable>
              </View>
              <View style={styles.meta}>
                <Text variant="name">{detail.place.name}</Text>
                <StageBadge stage={detail.stage} />
                <Text variant="caption" color={color.textMuted}>{judgeTime(detail.meta.generated_at)} 판정</Text>
              </View>

              <Text variant="bodySmall" style={styles.bold}>대응 수준</Text>
              <View style={styles.levels}>
                {LEVELS.map((l) => (
                  <Pressable key={l.key} onPress={() => setLevel(l.key)} accessibilityRole="radio" accessibilityState={{ selected: level === l.key }} style={[styles.level, level === l.key && styles.levelOn]}>
                    <Text variant="bodySmall" style={level === l.key ? styles.bold : undefined}>{l.label}</Text>
                  </Pressable>
                ))}
              </View>
              <Text variant="caption" color={color.textMuted}>대응 수준은 경보 단계와 별개로 사람이 정하는 값입니다.</Text>

              <Text variant="bodySmall" style={[styles.bold, styles.gap]}>요청할 기관</Text>
              {orgs.length === 0 ? <Text variant="caption" color={color.textMuted}>관할 기관 목록을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주십시오.</Text> : null}
              {orgs.map((o) => (
                <Pressable key={o.code} onPress={() => toggle(o.code)} accessibilityRole="checkbox" accessibilityState={{ checked: picked.includes(o.code) }} style={styles.orgRow}>
                  <View style={[styles.check, picked.includes(o.code) && styles.checkOn]}>{picked.includes(o.code) ? <Text variant="caption" color={color.white}>✓</Text> : null}</View>
                  <Text>{o.label}</Text>
                </Pressable>
              ))}

              <Text variant="bodySmall" style={[styles.bold, styles.gap]}>메모</Text>
              <TextInput value={note} onChangeText={setNote} multiline placeholder="예: 해상육교 인력 배치" placeholderTextColor={color.gray400} accessibilityLabel="메모" style={styles.note} />

              <View style={styles.info}>
                <Text variant="caption" color={color.sky700}>요청하면 선택한 기관에 알림을 보내고 대응 점검표를 만듭니다. 같은 항목의 체크는 이어받습니다.</Text>
              </View>
              {error ? <Text variant="caption" color="#A93320" accessibilityRole="alert">{error}</Text> : null}

              <View style={styles.actions}>
                <Pressable onPress={() => onClose(!!result)} accessibilityRole="button" style={[styles.btn, styles.secondary]}><Text variant="name">취소</Text></Pressable>
                <Pressable onPress={send} disabled={busy} accessibilityRole="button" accessibilityState={{ busy }} style={[styles.btn, styles.primary]}>
                  <Text variant="name">{busy ? '보내는 중입니다' : '요청 보내기'}</Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(27,47,74,0.4)' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  box: { width: '100%', maxWidth: 600, padding: 24, gap: 8, borderRadius: adminRadius.lg, backgroundColor: color.white },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 },
  bold: { fontWeight: '700' },
  gap: { marginTop: 12 },
  levels: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  level: { minHeight: 39, minWidth: 72, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, borderRadius: adminRadius.md, borderWidth: 1, borderColor: color.gray200 },
  levelOn: { borderColor: color.navy900, backgroundColor: color.sky50 },
  orgRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 },
  check: { width: 20, height: 20, borderRadius: 3, borderWidth: 1, borderColor: color.gray400, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: color.navy900, borderColor: color.navy900 },
  note: { minHeight: 72, padding: 12, borderRadius: adminRadius.md, borderWidth: 1, borderColor: color.gray200, fontFamily: font.regular, fontSize: 15, color: color.navy900, textAlignVertical: 'top' },
  info: { marginTop: 8, padding: 12, borderRadius: adminRadius.md, backgroundColor: color.sky50 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 12 },
  btn: { minHeight: 39, minWidth: 96, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, borderRadius: adminRadius.md },
  primary: { backgroundColor: color.sky300 },
  secondary: { borderWidth: 1, borderColor: color.navy900, backgroundColor: color.white },
  orgs: { gap: 8, marginVertical: 8 },
  sentRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: adminRadius.sm, backgroundColor: color.sky50, overflow: 'hidden' },
});
