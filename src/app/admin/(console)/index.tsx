import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { AlertGuideCard } from '@/components/admin/AlertGuideCard';
import { AdminIcon } from '@/components/admin/AdminIcon';
import { AliasModal } from '@/components/admin/AliasModal';
import { StageBadge } from '@/components/admin/StageBadge';
import { CrowdMap } from '@/components/CrowdMap';
import { Text } from '@/components/Text';
import { useAsync } from '@/hooks/useAsync';
import { getDashboard, getHealth, runScenario, searchPlaces, type Dashboard, type DashboardPlace, type JudgeQuery, type NormalPlace, type Stage } from '@/lib/api';
import { DEMO_CASE } from '@/lib/replayDay';
import { judgeTime } from '@/lib/format/date';
import { useSession } from '@/lib/session';
import { stageColor, stageName } from '@/theme/status';
import { color, adminRadius } from '@/theme/tokens';

const VISIBLE_ROWS = 7;
// 지도 첫 화면 여백: 장소 이름표가 길어서 오른쪽을 넉넉히 둔다
const FIT_PADDING = { top: 80, left: 60, right: 260, bottom: 60 };
// 병목 기준: 1㎡당 5명 (design.md 차트 색 · 병목 기준선)
const LIMIT_PER_M2 = 5;

function summarySentence(s: Dashboard['summary']) {
  const parts: string[] = [];
  if (s.stage3) parts.push(`위험 밀집 ${s.stage3}곳`);
  if (s.stage2) parts.push(`혼잡 예상 ${s.stage2}곳`);
  if (!parts.length) return s.stage1 ? `내일 관심 급증 ${s.stage1}곳이 있습니다. 혼잡 예상·위험 밀집 장소는 없습니다.` : '내일 급상승이 예상되는 장소는 없습니다.';
  return `내일 ${parts.join(', ')}이 예상됩니다.${s.stage3 ? ' 위험 밀집 장소의 대응 수준을 정해 주십시오.' : ''}`;
}

function Row({ place, view }: { place: DashboardPlace; view: Record<string, string> }) {
  const density = place.d1?.density_mid ?? null;
  const over = density !== null && density >= LIMIT_PER_M2;
  const pending = place.stage === 'pending';
  return (
    <Pressable
      {...({ dataSet: { hoverfx: 'none' } } as object)}
      onPress={() => router.push({ pathname: '/admin/place/[id]', params: { id: place.id, ...view } })}
      accessibilityRole="link"
      accessibilityLabel={`${place.name}, ${stageName[place.stage]}`}
      style={({ hovered }: { hovered?: boolean }) => [styles.row, place.stage === 'stage3' && { backgroundColor: stageColor.stage3.bg }, hovered && styles.rowHover]}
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
      <AdminIcon name="chevronRight" size={16} tint={color.gray400} />
    </Pressable>
  );
}

const man = (n: number) => (n >= 10000 ? `${+(n / 10000).toFixed(1)}만` : n.toLocaleString('ko-KR'));

// 평상 장소 한 줄: 경보는 아니지만 실제 판정 결과(어제 검색 관심 배수, 내일 예상 방문객 참고값)를 보여 줌
function NormalRow({ place, view }: { place: NormalPlace; view: Record<string, string> }) {
  return (
    <Pressable
      {...({ dataSet: { hoverfx: 'none' } } as object)}
      onPress={() => router.push({ pathname: '/admin/place/[id]', params: { id: place.id, ...view } })}
      accessibilityRole="link"
      accessibilityLabel={`${place.name}, 평상`}
      style={({ hovered }: { hovered?: boolean }) => [styles.row, hovered && styles.rowHover]}
    >
      <View style={styles.colPlace}>
        <View style={styles.nameLine}>
          <Text variant="name" numberOfLines={1} style={styles.shrink}>{place.name}</Text>
          <Text variant="caption" color={color.textMuted}>{place.district}</Text>
        </View>
      </View>
      <Text variant="metric" style={[styles.colRatio, styles.right]}>
        {place.surge_ratio != null ? `×${place.surge_ratio.toFixed(2)}` : '–'}
      </Text>
      <Text variant="metric" style={[styles.colVisit, styles.right]} numberOfLines={1}>
        {place.d1 ? `${man(place.d1.low)}~${man(place.d1.high)}` : '–'}
      </Text>
      <AdminIcon name="chevronRight" size={16} tint={color.gray400} />
    </Pressable>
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
  // 다음 판정 시각은 서버가 알려 주는 값 (재현·시나리오 보기에서는 의미가 없어 숨김)
  const health = useAsync(() => getHealth(), 'health');
  const nextIso = health.state.status === 'ready' ? health.state.data.next_daily_run : undefined;
  const nextRun = !special && typeof nextIso === 'string' ? judgeTime(nextIso) : '';
  const dash = useAsync(() => getDashboard(query), `dashboard|${params.judge_day ?? ''}|${params.replay ?? ''}|${params.scenario ?? ''}`);
  const [all, setAll] = useState(false);
  const [listOpen, setListOpen] = useState(true);
  // 대시보드 응답은 급상승 장소만 주므로, 부산시 계정은 나머지 장소를 회색 핀(평상)으로 같이 보여 준다
  const allPlaces = useAsync(() => searchPlaces(''), 'map-all-places');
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
    // 평상 장소: 서버가 normal_places를 주면 그 값(실제 판정 결과)을 표·지도에 씀
    const normal = dash.state.data.normal_places ?? [];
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
        <View style={styles.summaryRow}>
          <Text style={styles.summary}>{summarySentence(summary)}</Text>
          <View style={styles.counts}>
            {(['stage3', 'stage2', 'stage1', 'pending'] as const).map((st) => (
              <View key={st} style={styles.countItem}>
                <StageBadge stage={st} />
                <Text variant="bodySmall" style={styles.bold}>{summary[st]}곳</Text>
              </View>
            ))}
          </View>
        </View>

        {places.length === 0 && normal.length === 0 ? (
          <View style={styles.stateBox}>
            <Text variant="name">오늘 급상승 장소가 없습니다.</Text>
            <Text color={color.textMuted}>{nextRun ? `다음 판정은 ${nextRun}에 나옵니다.` : '다음 판정을 기다리는 중입니다.'}</Text>
          </View>
        ) : (
          <View style={[styles.panels, wide && styles.panelsWide]}>
            <View style={[styles.mapCard, wide ? styles.mapCardWide : styles.mapCardNarrow]}>
              <CrowdMap
                points={[
                  ...places.map((p) => ({ id: p.id, name: p.name, lat: p.lat, lon: p.lon, crowd: null, tag: stageName[p.stage], tone: { bg: stageColor[p.stage].bg, text: stageColor[p.stage].text, bar: stageColor[p.stage].fill } })),
                  ...normal.filter((a) => a.lat != null && a.lon != null)
                    .map((a) => ({ id: a.id, name: a.name, lat: a.lat, lon: a.lon, crowd: null, tag: stageName.normal, quiet: true, tone: { bg: stageColor.normal.bg, text: stageColor.normal.text, bar: stageColor.normal.fill } })),
                  ...(!normal.length && session?.account.org_type === 'city' && allPlaces.state.status === 'ready'
                    ? allPlaces.state.data
                        .filter((a) => !places.some((p) => p.id === a.id) && a.lat != null && a.lon != null)
                        .map((a) => ({ id: a.id, name: a.name, lat: a.lat as number, lon: a.lon as number, crowd: null, tag: stageName.normal, quiet: true, tone: { bg: stageColor.normal.bg, text: stageColor.normal.text, bar: stageColor.normal.fill } }))
                    : []),
                ]}
                selectedId={null}
                fitPadding={FIT_PADDING}
                onSelect={(id) => router.push({ pathname: '/admin/place/[id]', params: { id, ...viewParams } })}
              />
              <View style={styles.mapInfo} pointerEvents="none">
                <Text variant="name">급상승 장소 지도</Text>
                <Text variant="caption" color={color.textMuted}>핀을 누르면 장소 상세로 가요</Text>
              </View>
              <View style={styles.legend} pointerEvents="none">
                <Text variant="caption" style={styles.bold}>위험 단계</Text>
                {(['stage1', 'stage2', 'stage3', 'normal'] as Stage[]).map((st) => (
                  <View key={st} style={styles.legendRow}>
                    <View style={[styles.legendDot, { backgroundColor: stageColor[st].fill }]} />
                    <Text variant="caption">{st === 'stage1' ? '1단계 ' : st === 'stage2' ? '2단계 ' : st === 'stage3' ? '3단계 ' : ''}{stageName[st]}</Text>
                  </View>
                ))}
              </View>
              {wide && !listOpen ? (
                <Pressable onPress={() => setListOpen(true)} accessibilityRole="button" accessibilityLabel="급상승 장소 펼치기" style={styles.listChip}>
                  <Text variant="bodySmall" color={color.white} style={styles.bold}>급상승 장소</Text>
                  <Text variant="caption" color={stageColor.stage3.text} style={styles.chipCount}>{places.length}곳</Text>
                  <AdminIcon name="chevronLeft" size={16} tint={color.white} />
                </Pressable>
              ) : null}
            </View>
            {!wide || listOpen ? (
              <View style={[styles.card, wide && styles.listCard]}>
                <View style={styles.cardHead}>
                  <Text variant="name">급상승 장소 <Text variant="caption" color={color.textMuted}>내일 예상 기준 (추정치)</Text></Text>
                  <View style={styles.headRight}>
                    {places.length > VISIBLE_ROWS ? (
                      <Pressable onPress={() => setAll((v) => !v)} accessibilityRole="button">
                        <Text variant="caption" color={color.sky700}>{all ? '접기' : `모두 보기 (${places.length})`}</Text>
                      </Pressable>
                    ) : null}
                    {wide ? (
                      <Pressable onPress={() => setListOpen(false)} accessibilityRole="button" accessibilityLabel="급상승 장소 접기" style={styles.collapseBtn}>
                        <AdminIcon name="chevronRight" size={16} tint={color.gray500} />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
                {places.length ? <View style={styles.thead}>
                  <Text variant="caption" color={color.textMuted} style={styles.colStage}>단계</Text>
                  <Text variant="caption" color={color.textMuted} style={styles.colPlace}>장소</Text>
                  <Text variant="caption" color={color.textMuted} style={[styles.colDensity, styles.right]}>예상 밀집도</Text>
                  <Text variant="caption" color={color.textMuted} style={[styles.colOver, styles.center]}>초과일</Text>
                  <View style={{ width: 16, flexShrink: 0 }} />
                </View> : null}
                {places.length ? shown.map((p) => <Row key={p.id} place={p} view={viewParams} />) : (
                  <View style={styles.emptyLine}>
                    <Text variant="bodySmall" style={styles.bold}>오늘 급상승 장소가 없습니다.</Text>
                    <Text variant="caption" color={color.textMuted}>{nextRun ? `다음 판정은 ${nextRun}에 나옵니다.` : '다음 판정을 기다리는 중입니다.'}</Text>
                  </View>
                )}
                {normal.length ? (
                  <>
                    <View style={styles.cardHead}>
                      <Text variant="name">평상 장소 {normal.length}곳 <Text variant="caption" color={color.textMuted}>실제 검색 관심 · 방문객은 참고 추정치 (경보 아님)</Text></Text>
                    </View>
                    <View style={styles.thead}>
                      <Text variant="caption" color={color.textMuted} style={styles.colPlace}>장소</Text>
                      <Text variant="caption" color={color.textMuted} style={[styles.colRatio, styles.right]}>검색 (평소 대비)</Text>
                      <Text variant="caption" color={color.textMuted} style={[styles.colVisit, styles.right]}>내일 방문객</Text>
                      <View style={{ width: 16, flexShrink: 0 }} />
                    </View>
                    {[...normal].sort((a, b) => (b.surge_ratio ?? 0) - (a.surge_ratio ?? 0)).map((p) => <NormalRow key={p.id} place={p} view={viewParams} />)}
                  </>
                ) : null}
              </View>
            ) : null}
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
        <View style={styles.titleLeft}>
          <Text variant="display" accessibilityRole="header">경보 대시보드</Text>
          {meta ? (
            <View style={styles.chip}>
              <Text variant="caption" color={color.textMuted}>
                {judgeTime(meta.generated_at)} 판정{nextRun ? `, 다음 판정 ${nextRun}` : ''}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={styles.actions}>
          {session?.account.org_type === 'city' ? (
            <Pressable
              onPress={() => router.setParams(special ? { judge_day: undefined, replay: undefined, scenario: undefined } : { judge_day: DEMO_CASE.day, replay: '1' })}
              accessibilityRole="button"
              accessibilityState={{ selected: special }}
              style={[styles.btn, styles.btnSoft, special && styles.btnAmber]}
            >
              <Text variant="bodySmall" color={special ? '#8A5A00' : color.sky700} style={styles.bold}>{special ? '오늘 판정으로' : `시연: ${DEMO_CASE.label} 보기`}</Text>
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
              style={[styles.btn, styles.btnLine]}
            >
              <Text variant="bodySmall" style={styles.bold}>{scenarioBusy ? '가상 시나리오 만드는 중입니다' : '가상 시나리오'}</Text>
            </Pressable>
          ) : null}
          {session?.account.org_type === 'city' && !special ? (
            <Pressable onPress={() => setAliasOpen(true)} accessibilityRole="button" style={[styles.btn, styles.btnMain]}>
              <Text variant="bodySmall" color={color.white} style={styles.bold}>별칭 등록</Text>
            </Pressable>
          ) : null}
        </View>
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
  titleLeft: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  btn: { minHeight: 39, justifyContent: 'center', paddingHorizontal: 16, borderRadius: adminRadius.md, borderWidth: 1 },
  btnMain: { backgroundColor: color.navy900, borderColor: color.navy900 },
  btnLine: { backgroundColor: color.white, borderColor: '#C9D0D8' },
  btnSoft: { backgroundColor: color.sky50, borderColor: color.sky50 },
  btnAmber: { backgroundColor: '#FCEFD2', borderColor: '#FCEFD2' },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: adminRadius.sm, backgroundColor: color.gray100 },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  summary: { fontSize: 15, lineHeight: 24 },
  counts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16 },
  countItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  panels: { gap: 16 },
  panelsWide: { flexDirection: 'row', alignItems: 'stretch' },
  card: { borderRadius: 10, borderWidth: 1, borderColor: color.gray200, backgroundColor: color.white, overflow: 'hidden' },
  listCard: { width: 440 },
  mapCard: { borderRadius: 10, borderWidth: 1, borderColor: color.gray200, backgroundColor: color.sky50, overflow: 'hidden' },
  mapCardWide: { flex: 1, minWidth: 0, height: 680 },
  mapCardNarrow: { height: 420 },
  mapInfo: { position: 'absolute', top: 16, left: 16, gap: 2, paddingHorizontal: 14, paddingVertical: 10, borderRadius: adminRadius.lg, backgroundColor: color.white, borderWidth: 1, borderColor: color.gray200 },
  legend: { position: 'absolute', left: 16, bottom: 28, gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: adminRadius.lg, backgroundColor: color.white, borderWidth: 1, borderColor: color.gray200 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  listChip: { position: 'absolute', top: 16, right: 64, minHeight: 39, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderRadius: adminRadius.lg, backgroundColor: color.navy900 },
  chipCount: { paddingHorizontal: 6, borderRadius: adminRadius.sm, backgroundColor: stageColor.stage3.bg, overflow: 'hidden', fontWeight: '700' },
  headRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  collapseBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 5, borderWidth: 1, borderColor: color.gray200 },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  thead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: color.gray50, borderTopWidth: 1, borderTopColor: color.gray200, borderBottomWidth: 1, borderBottomColor: color.gray200 },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: color.gray200 },
  rowHover: { backgroundColor: color.sky50 },
  colStage: { width: 116, flexShrink: 0 },
  colPlace: { flex: 1, minWidth: 0, gap: 4 },
  colDensity: { width: 72, flexShrink: 0 },
  colOver: { width: 44, flexShrink: 0 },
  colRatio: { width: 100, flexShrink: 0 },
  colVisit: { width: 110, flexShrink: 0 },
  emptyLine: { padding: 16, gap: 4, borderBottomWidth: 1, borderBottomColor: color.gray200 },
  nameLine: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  shrink: { flexShrink: 1 },
  tags: { flexDirection: 'row', gap: 4 },
  tagNew: { paddingHorizontal: 6, borderRadius: adminRadius.sm, backgroundColor: color.sprout200, overflow: 'hidden' },
  tagAlias: { paddingHorizontal: 6, borderRadius: adminRadius.sm, borderWidth: 1, borderColor: color.sky300 },
  right: { textAlign: 'right' },
  center: { textAlign: 'center' },
  bold: { fontWeight: '700' },
  pin: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: adminRadius.full, backgroundColor: color.white, borderWidth: 1, borderColor: color.gray200 },
  pinStrong: { borderColor: color.navy900, borderWidth: 2 },
  pinDot: { width: 8, height: 8, borderRadius: 2 },
  banner: { padding: 12, borderRadius: adminRadius.md },
  bannerSky: { backgroundColor: color.sky50 },
  bannerYellow: { backgroundColor: '#FCEFD2' },
  stateBox: { padding: 32, gap: 8, alignItems: 'center', borderRadius: adminRadius.lg, borderWidth: 1, borderColor: color.gray200 },
  retry: { minHeight: 39, justifyContent: 'center', paddingHorizontal: 20, borderRadius: adminRadius.md, backgroundColor: color.sky300 },
  foot: { marginTop: 8 },
});

