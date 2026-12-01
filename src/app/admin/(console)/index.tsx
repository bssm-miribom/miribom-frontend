import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { AlertGuideCard } from '@/components/admin/AlertGuideCard';
import { AliasModal } from '@/components/admin/AliasModal';
import { StageBadge } from '@/components/admin/StageBadge';
import { Text } from '@/components/Text';
import { useAsync } from '@/hooks/useAsync';
import { getDashboard, runScenario, type Dashboard, type DashboardPlace, type JudgeQuery, type Stage } from '@/lib/api';
import { DEMO_CASE } from '@/lib/replayDay';
import { judgeTime } from '@/lib/format/date';
import { useSession } from '@/lib/session';
import { stageColor, stageName } from '@/theme/status';
import { color, radius } from '@/theme/tokens';

const VISIBLE_ROWS = 7;
// 병목 기준: 1㎡당 5명 (design.md 차트 색 · 병목 기준선)
const LIMIT_PER_M2 = 5;
const BAR_MAX = 6;

/** "2026-09-20" → 다음 날 "09.21" (다음 판정일 표기용) */
function nextDay(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return `${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}`;
}

function summarySentence(s: Dashboard['summary']) {
  const parts: string[] = [];
  if (s.stage3) parts.push(`위험 밀집 ${s.stage3}곳`);
  if (s.stage2) parts.push(`혼잡 예상 ${s.stage2}곳`);
  if (!parts.length) return s.stage1 ? `내일 관심 급증 ${s.stage1}곳이 있습니다. 혼잡 예상·위험 밀집 장소는 없습니다.` : '내일 급상승이 예상되는 장소는 없습니다.';
  return `내일 ${parts.join(', ')}이 예상됩니다.${s.stage3 ? ' 위험 밀집 장소의 대응 수준을 정해 주십시오.' : ''}`;
}

function SummaryCard({ stage, label, count }: { stage: Stage; label: string; count: number }) {
  const c = stageColor[stage];
  const strong = stage === 'stage3' && count > 0;
  return (
    <View style={[styles.sumCard, strong && { backgroundColor: c.bg }]}>
      <View style={styles.sumHead}>
        <View style={[styles.sumDot, { backgroundColor: c.fill }]} />
        <Text variant="caption" color={c.text} style={styles.bold}>{label}</Text>
      </View>
      <View style={styles.sumValue}>
        <Text variant="display">{count}</Text>
        <Text variant="bodySmall" color={color.textMuted}> 곳</Text>
      </View>
    </View>
  );
}

function Row({ place, view }: { place: DashboardPlace; view: Record<string, string> }) {
  const c = stageColor[place.stage];
  const density = place.d1?.density_mid ?? null;
  const over = density !== null && density >= LIMIT_PER_M2;
  const pending = place.stage === 'pending';
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/admin/place/[id]', params: { id: place.id, ...view } })}
      accessibilityRole="link"
      accessibilityLabel={`${place.name}, ${stageName[place.stage]}`}
      style={[styles.row, place.stage === 'stage3' && { backgroundColor: stageColor.stage3.bg }]}
    >
      <View style={styles.colStage}><StageBadge stage={place.stage} /></View>
      <View style={styles.colPlace}>
        <View style={styles.nameLine}>
          <Text variant="name" numberOfLines={1} style={styles.shrink}>{place.name}</Text>
          <Text variant="caption" color={color.textMuted}>{place.district}</Text>
        </View>
        {place.is_new || place.new_alias ? (
          <View style={styles.tags}>
            {place.is_new ? <Text variant="caption" color={color.sprout800} style={styles.tagNew}>신규</Text> : null}
            {place.new_alias ? <Text variant="caption" style={styles.tagAlias}>{place.new_alias}</Text> : null}
          </View>
        ) : null}
      </View>
      <View style={styles.colBar}>
        {!pending && density !== null ? (
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.min(density / BAR_MAX, 1) * 100}%`, backgroundColor: c.fill }]} />
            <View style={styles.limit} />
          </View>
        ) : null}
      </View>
      <View style={styles.colDensity}>
        {pending || density === null ? (
          <Text variant="caption" color={color.textMuted} style={styles.right} numberOfLines={2}>{place.reason}</Text>
        ) : (
          <Text variant="metric" color={over ? stageColor.stage3.text : color.navy900} style={[styles.right, over && styles.bold]}>
            {density.toFixed(1)}
            <Text variant="caption" color={color.textMuted}> 명/㎡</Text>
          </Text>
        )}
      </View>
      <View style={styles.colOver}>
        <Text variant="metric" color={color.textMuted} style={styles.center}>{over && place.d1 ? place.d1.date.slice(5).replace('-', '.') : '–'}</Text>
      </View>
      <Text variant="body" color={color.textMuted}>›</Text>
    </Pressable>
  );
}

// 지도 라이브러리가 정해지기 전까지 좌표를 그대로 늘어놓는 간이 지도. 지형·타일은 없다
function MiniMap({ places, view }: { places: DashboardPlace[]; view: Record<string, string> }) {
  const lats = places.map((p) => p.lat);
  const lons = places.map((p) => p.lon);
  const [minLat, maxLat, minLon, maxLon] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
  // 이름표가 가로로 길어서 오른쪽은 넉넉히 비운다
  const pos = (v: number, lo: number, hi: number, span: number) => (hi === lo ? 30 : 4 + ((v - lo) / (hi - lo)) * span);
  return (
    <View style={styles.map} accessibilityLabel="급상승 장소 위치">
      {places.map((p) => {
        const c = stageColor[p.stage];
        return (
          <Pressable
            key={p.id}
            onPress={() => router.push({ pathname: '/admin/place/[id]', params: { id: p.id, ...view } })}
            style={[styles.pin, { left: `${pos(p.lon, minLon, maxLon, 44)}%`, top: `${88 - pos(p.lat, minLat, maxLat, 76)}%` }, p.stage === 'stage3' && styles.pinStrong]}
          >
            <View style={[styles.pinDot, { backgroundColor: c.fill }]} />
            <Text variant="caption" style={styles.bold}>{p.name}</Text>
            <Text variant="caption" color={c.text} style={styles.bold}>{stageName[p.stage]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// A2 경보 대시보드: 요약 문장, 단계별 개수, 우선 대응 목록, 급상승 장소 지도
export default function AlertDashboard() {
  const { width } = useWindowDimensions();
  const wide = width >= 1200;
  const params = useLocalSearchParams<{ judge_day?: string; replay?: string; scenario?: string }>();
  // 시연용 보기: 과거 날짜 재현(judge_day+replay) 또는 가상 시나리오(scenario). 둘 다 없으면 오늘 판정
  const query: JudgeQuery = { judge_day: params.judge_day, replay: params.replay === '1' ? true : undefined, scenario: params.scenario };
  const special = !!(query.replay || query.scenario);
  const [scenarioBusy, setScenarioBusy] = useState(false);
  const dash = useAsync(() => getDashboard(query), `dashboard|${params.judge_day ?? ''}|${params.replay ?? ''}|${params.scenario ?? ''}`);
  const [all, setAll] = useState(false);
  const session = useSession();
  const [aliasOpen, setAliasOpen] = useState(false);

  let body;
  if (dash.state.status === 'loading') {
    body = <Text color={color.textMuted}>경보 현황을 불러오는 중입니다.</Text>;
  } else if (dash.state.status === 'error') {
    body = (
      <View style={styles.stateBox}>
        <Text variant="name">경보 현황을 불러오지 못했습니다.</Text>
        <Text color={color.textMuted}>{dash.state.message}</Text>
        <Pressable onPress={dash.reload} accessibilityRole="button" style={styles.retry}>
          <Text variant="name">다시 시도</Text>
        </Pressable>
      </View>
    );
  } else {
    const { meta, summary, places } = dash.state.data;
    const shown = all ? places : places.slice(0, VISIBLE_ROWS);
    const viewParams: Record<string, string> = { ...(params.judge_day ? { judge_day: params.judge_day } : {}), ...(params.replay ? { replay: params.replay } : {}), ...(params.scenario ? { scenario: params.scenario } : {}) };
    body = (
      <>
        {meta.scenario ? (
          <View style={[styles.banner, { backgroundColor: '#FBE4DF' }]} accessibilityRole="alert">
            <Text variant="bodySmall" color="#A93320" style={styles.bold}>가상 시나리오 · 실제 데이터 아님</Text>
            <Text variant="caption" color="#A93320">{meta.scenario.label}. 가정: {meta.scenario.assumption}</Text>
          </View>
        ) : null}
        {meta.replay && !meta.scenario ? (
          <View style={[styles.banner, styles.bannerSky]}><Text variant="bodySmall" color={color.sky700}>과거 사례를 다시 계산한 결과입니다. 실제 판정이 아닙니다.</Text></View>
        ) : null}
        {meta.stale ? (
          <View style={[styles.banner, styles.bannerYellow]}><Text variant="bodySmall" color="#8A5A00">자료 수집이 지연되어 최신 판정이 아닐 수 있습니다.</Text></View>
        ) : null}
        <Text style={styles.summary}>{summarySentence(summary)}</Text>

        <View style={styles.sumRow}>
          <SummaryCard stage="stage3" label="3단계 위험 밀집" count={summary.stage3} />
          <SummaryCard stage="stage2" label="2단계 혼잡 예상" count={summary.stage2} />
          <SummaryCard stage="stage1" label="1단계 관심 급증" count={summary.stage1} />
          <SummaryCard stage="pending" label="판정 보류" count={summary.pending} />
        </View>

        {places.length === 0 ? (
          <View style={styles.stateBox}>
            <Text variant="name">오늘 급상승 장소가 없습니다.</Text>
            <Text color={color.textMuted}>다음 판정은 {nextDay(meta.judge_day)} 07:00에 나옵니다.</Text>
          </View>
        ) : (
          <View style={[styles.panels, wide && styles.panelsWide]}>
            <View style={[styles.card, wide && styles.listCard]}>
              <View style={styles.cardHead}>
                <Text variant="name">우선 대응 목록 <Text variant="caption" color={color.textMuted}>내일 예상 기준 (추정치)</Text></Text>
                {places.length > VISIBLE_ROWS ? (
                  <Pressable onPress={() => setAll((v) => !v)} accessibilityRole="button">
                    <Text variant="caption" color={color.sky700}>{all ? '접기' : `모두 보기 (${places.length})`}</Text>
                  </Pressable>
                ) : null}
              </View>
              <View style={styles.thead}>
                <Text variant="caption" color={color.textMuted} style={styles.colStage}>단계</Text>
                <Text variant="caption" color={color.textMuted} style={styles.colPlace}>장소</Text>
                <View style={styles.colBar} />
                <Text variant="caption" color={color.textMuted} style={[styles.colDensity, styles.right]}>예상 밀집도</Text>
                <Text variant="caption" color={color.textMuted} style={[styles.colOver, styles.center]}>기준 초과일</Text>
                <View style={{ width: 8 }} />
              </View>
              {shown.map((p) => <Row key={p.id} place={p} view={viewParams} />)}
            </View>
            <View style={[styles.card, wide && styles.mapCard]}>
              <Text variant="name" style={styles.mapTitle}>급상승 장소 위치</Text>
              <MiniMap places={places} view={viewParams} />
              <Text variant="caption" color={color.textMuted} style={styles.mapNote}>지도 타일은 준비 중이라 좌표 위치만 표시합니다.</Text>
            </View>
          </View>
        )}
        <AlertGuideCard />
      </>
    );
  }

  const meta = dash.state.status === 'ready' ? dash.state.data.meta : null;
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.titleRow}>
        <Text variant="display" accessibilityRole="header">경보 대시보드</Text>
        {meta ? (
          <View style={styles.chip}>
            <Text variant="caption" color={color.textMuted}>
              {judgeTime(meta.generated_at)} 판정, 다음 판정 {nextDay(meta.judge_day)} 07:00
            </Text>
          </View>
        ) : null}
        {session?.account.org_type === 'city' ? (
          <Pressable
            onPress={() => router.setParams(special ? { judge_day: undefined, replay: undefined, scenario: undefined } : { judge_day: DEMO_CASE.day, replay: '1' })}
            accessibilityRole="button"
            accessibilityState={{ selected: special }}
            style={[styles.aliasBtn, special && { backgroundColor: '#FCEFD2' }]}
          >
            <Text variant="bodySmall" style={styles.bold}>{special ? '오늘 판정으로' : `시연: ${DEMO_CASE.label} 보기`}</Text>
          </Pressable>
        ) : null}
        {session?.account.org_type === 'city' && !special ? (
          <Pressable
            disabled={scenarioBusy}
            onPress={async () => {
              setScenarioBusy(true);
              try {
                const d = await runScenario();
                router.setParams({ scenario: d.meta.scenario?.key, judge_day: undefined, replay: undefined });
              } finally {
                setScenarioBusy(false);
              }
            }}
            accessibilityRole="button"
            style={styles.aliasBtn}
          >
            <Text variant="bodySmall" style={styles.bold}>{scenarioBusy ? '가상 시나리오 만드는 중입니다' : '가상 시나리오 (실제 데이터 아님)'}</Text>
          </Pressable>
        ) : null}
        {session?.account.org_type === 'city' && !special ? (
          <Pressable onPress={() => setAliasOpen(true)} accessibilityRole="button" style={styles.aliasBtn}>
            <Text variant="bodySmall" style={styles.bold}>별칭 등록</Text>
          </Pressable>
        ) : null}
      </View>
      {body}
      {aliasOpen ? <AliasModal onClose={(created) => { setAliasOpen(false); if (created) dash.reload(); }} /> : null}
      <Text variant="caption" color={color.textMuted} style={styles.foot}>
        경보는 판단을 돕는 자료이며, 대응 여부와 수준은 부산시가 결정합니다.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 24, gap: 16 },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  aliasBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: radius.md, borderWidth: 1, borderColor: color.navy900 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.sm, backgroundColor: color.gray100 },
  summary: { fontSize: 15, lineHeight: 24 },
  sumRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  sumCard: { flexGrow: 1, flexBasis: 160, padding: 16, gap: 8, borderRadius: radius.lg },
  sumHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sumDot: { width: 8, height: 8, borderRadius: 2 },
  sumValue: { flexDirection: 'row', alignItems: 'baseline' },
  panels: { gap: 16 },
  panelsWide: { flexDirection: 'row', alignItems: 'flex-start' },
  card: { borderRadius: radius.lg, borderWidth: 1, borderColor: color.gray200, backgroundColor: color.white, overflow: 'hidden' },
  listCard: { flex: 1, minWidth: 0 },
  mapCard: { width: 380 },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  thead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 24, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: color.navy900 },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 24, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: color.gray200 },
  colStage: { width: 124 },
  colPlace: { flex: 1, minWidth: 120, gap: 4 },
  colBar: { width: 80 },
  colDensity: { width: 100 },
  colOver: { width: 72 },
  nameLine: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  shrink: { flexShrink: 1 },
  tags: { flexDirection: 'row', gap: 4 },
  tagNew: { paddingHorizontal: 6, borderRadius: radius.sm, backgroundColor: color.sprout200, overflow: 'hidden' },
  tagAlias: { paddingHorizontal: 6, borderRadius: radius.sm, borderWidth: 1, borderColor: color.sky300 },
  track: { height: 8, borderRadius: 4, backgroundColor: color.gray100, justifyContent: 'center' },
  fill: { height: 8, borderRadius: 4 },
  limit: { position: 'absolute', left: `${(LIMIT_PER_M2 / BAR_MAX) * 100}%`, top: -2, width: 1, height: 12, backgroundColor: color.navy900 },
  right: { textAlign: 'right' },
  center: { textAlign: 'center' },
  bold: { fontWeight: '700' },
  map: { height: 300, marginHorizontal: 16, borderRadius: radius.md, backgroundColor: color.sky50, overflow: 'hidden' },
  pin: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.full, backgroundColor: color.white, borderWidth: 1, borderColor: color.gray200 },
  pinStrong: { borderColor: color.navy900, borderWidth: 2 },
  pinDot: { width: 8, height: 8, borderRadius: 2 },
  mapTitle: { padding: 16, paddingBottom: 8 },
  mapNote: { padding: 16 },
  banner: { padding: 12, borderRadius: radius.md },
  bannerSky: { backgroundColor: color.sky50 },
  bannerYellow: { backgroundColor: '#FCEFD2' },
  stateBox: { padding: 32, gap: 8, alignItems: 'center', borderRadius: radius.lg, borderWidth: 1, borderColor: color.gray200 },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 20, borderRadius: radius.md, backgroundColor: color.sky300 },
  foot: { marginTop: 8 },
});

