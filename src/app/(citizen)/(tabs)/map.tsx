import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { CrowdMap } from '@/components/CrowdMap';
import type { MapPoint } from '@/components/CrowdMap.types';
import { TopBar } from '@/components/TopBar';
import { ErrorState } from '@/components/ErrorState';
import { StateView } from '@/components/StateView';
import { Text } from '@/components/Text';
import { ViewBanner } from '@/components/ViewBanner';
import { useAsync } from '@/hooks/useAsync';
import { useView, viewKey } from '@/lib/replayDay';
import { getPlaceForecast, searchPlaces, type Crowd } from '@/lib/api';
import { dayName, judgeTime } from '@/lib/format/date';
import { crowdColor, crowdName, crowdPending } from '@/theme/status';
import { color, paper, radius, screenPadding } from '@/theme/tokens';


const DAYS = [0, 1, 2];

// "2026-09-27" → "09.27 토"
function shortDate(date: string) {
  const [, m, d] = date.split('-');
  const w = '일월화수목금토'[new Date(`${date}T00:00:00+09:00`).getDay()];
  return `${m}.${d} ${w}`;
}

// C3 지도: 날짜 칩(내일·모레·글피)으로 마커 색이 그 날 혼잡으로 바뀐다. 장소를 누르면 하단 시트 → C2
export default function MapTab() {
  const { width } = useWindowDimensions();
  const pad = screenPadding(width);
  // 지도 위에 얹히는 것들(날짜 선택, 범례, 안내)은 양옆을 더 좁게 붙인다
  const edge = 16;
  const [day, setDay] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [noteOpen, setNoteOpen] = useState(true);

  const view = useView();
  const data = useAsync(async () => {
    const places = await searchPlaces('', undefined, view);
    // 모레·글피 혼잡은 장소별 예보에서 가져온다 (검색 응답은 내일만 줌)
    const forecasts = await Promise.all(places.map((p) => getPlaceForecast(p.id, view).catch(() => null)));
    return places.map((p, i) => ({ place: p, forecast: forecasts[i] }));
  }, `map|${viewKey(view)}`);

  const rows = useMemo(() => (data.state.status === 'ready' ? data.state.data : []), [data.state]);
  const points: MapPoint[] = useMemo(
    () =>
      rows
        .filter((r) => r.place.lat != null && r.place.lon != null)
        .map((r) => {
          const d = r.forecast?.days[day] ?? (day === 0 ? r.place.tomorrow : null);
          return { id: r.place.id, name: r.place.name, lat: r.place.lat as number, lon: r.place.lon as number, crowd: (d?.crowd ?? null) as Crowd };
        }),
    [rows, day],
  );
  const sel = points.find((p) => p.id === selected);
  const selRow = rows.find((r) => r.place.id === selected);
  const meta = rows.find((r) => r.forecast)?.forecast?.meta;

  return (
    <View style={styles.root}>
      <TopBar />
      <View style={{ paddingTop: 8, paddingHorizontal: edge, backgroundColor: paper.bg }}>
        <ViewBanner />
        <View style={styles.seg} accessibilityRole="tablist">
          {DAYS.map((i) => {
            const date = rows.find((r) => r.forecast)?.forecast?.days[i]?.date;
            const on = day === i;
            return (
              <Pressable
                key={i}
                onPress={() => setDay(i)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={({ hovered }: { hovered?: boolean }) => [styles.segItem, on && styles.segOn, !on && hovered && styles.segHover]}
              >
                <Text variant={on ? 'bodySmallBold' : 'bodySmall'} color={on ? color.navy900 : color.textMuted}>{dayName(i)}</Text>
                {date ? <Text variant="caption" color={on ? color.sky700 : color.gray400}>{shortDate(date)}</Text> : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      {data.state.status === 'loading' ? (
        <StateView title="지도를 불러오는 중이에요" />
      ) : data.state.status === 'error' ? (
        <ErrorState message={data.state.message} what="지도" onRetry={data.reload} />
      ) : points.length === 0 ? (
        <StateView title="지도에 표시할 장소가 없어요" body="위치가 등록된 장소가 아직 없어요" />
      ) : (
        <View style={styles.mapWrap}>
          <CrowdMap points={points} selectedId={selected} onSelect={setSelected} bottomInset={selected ? 200 : 0} />
          <View style={[styles.legend, { left: edge }]} accessibilityLabel="범례">
            {(['free', 'normal', 'busy', 'very_busy'] as const).map((k) => (
              <View key={k} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: crowdColor[k].bar }]} />
                <Text variant="caption">{crowdName[k]}</Text>
              </View>
            ))}
          </View>
          {sel && selRow ? (
            <View style={[styles.sheet, { paddingHorizontal: pad }]}>
              <View style={styles.sheetHead}>
                <View style={styles.flex}>
                  <Text variant="name">{sel.name}</Text>
                  <Text variant="bodySmall" color={color.textMuted}>부산 {selRow.place.district}</Text>
                </View>
                <View style={[styles.badge, { backgroundColor: (sel.crowd ? crowdColor[sel.crowd] : crowdPending).bg }]}>
                  <Text variant="handStamp" color={(sel.crowd ? crowdColor[sel.crowd] : crowdPending).text}>
                    {dayName(day)} {sel.crowd ? crowdName[sel.crowd] : '준비 중'}
                  </Text>
                </View>
              </View>
              <Text variant="caption" color={color.textMuted}>
                {meta ? `${judgeTime(meta.generated_at)} 판정 · ` : ''}추정치
              </Text>
              <Pressable onPress={() => router.push({ pathname: '/place/[id]', params: { id: sel.id } })} accessibilityRole="button" style={styles.cta}>
                <Text variant="handLabel">혼잡 안내 보기</Text>
              </Pressable>
            </View>
          ) : noteOpen ? (
            <Pressable
              onPress={() => setNoteOpen(false)}
              accessibilityRole="button"
              accessibilityLabel="안내 닫기"
              style={({ hovered }: { hovered?: boolean }) => [styles.note, { left: edge, right: edge }, hovered && styles.noteHover]}
            >
              <Text variant="caption" color={color.textMuted} style={styles.flex}>예측에 기반한 추정치이며 실제와 다를 수 있어요.</Text>
              <Text variant="caption" color={color.gray400}>✕</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: paper.bg },
  seg: { flexDirection: 'row', gap: 4, padding: 3, marginBottom: 8, borderRadius: 10, backgroundColor: color.gray100 },
  segItem: { flex: 1, minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 7, borderWidth: 1, borderColor: 'transparent' },
  segOn: { backgroundColor: color.white, borderColor: color.gray200 },
  segHover: { backgroundColor: color.gray50 },
  mapWrap: { flex: 1 },
  flex: { flex: 1 },
  legend: { position: 'absolute', top: 12, flexDirection: 'row', gap: 12, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.md, backgroundColor: color.white, borderWidth: 1, borderColor: color.gray200 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: 8, paddingTop: 16, paddingBottom: 16, backgroundColor: paper.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, borderColor: color.gray200 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.sm },
  cta: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: paper.borderWidth, borderColor: paper.border, backgroundColor: color.sky300 },
  note: { position: 'absolute', bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: radius.md, backgroundColor: color.white, borderWidth: 1, borderColor: color.gray200 },
  noteHover: { backgroundColor: color.gray50, borderColor: color.gray400 },
});
