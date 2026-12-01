import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { AlertGuideCard } from '@/components/admin/AlertGuideCard';
import { AdminIcon } from '@/components/admin/AdminIcon';
import { BottleneckModal } from '@/components/admin/BottleneckModal';
import { ResponseModal } from '@/components/admin/ResponseModal';
import { StageBadge } from '@/components/admin/StageBadge';
import { TrendChart } from '@/components/admin/TrendChart';
import { VisitorModal } from '@/components/admin/VisitorModal';
import { Text } from '@/components/Text';
import { useAsync } from '@/hooks/useAsync';
import { getChecklists, getPlaceDetail, setChecklistItem, type PlaceDetail } from '@/lib/api';
import { toggleFavorite, useFavorites } from '@/lib/favorites';
import { judgeTime } from '@/lib/format/date';
import { useSession } from '@/lib/session';
import { stageColor } from '@/theme/status';
import { color, adminRadius } from '@/theme/tokens';

const man = (n: number) => (n >= 10000 ? `${+(n / 10000).toFixed(1)}만` : n.toLocaleString('ko-KR'));
const dayLabel = (i: number, date: string) => `${['내일', '모레', '글피'][i] ?? ''} ${date.slice(5).replace('-', '.')}`;

function Metric({ label, value, unit, sub, alert }: { label: string; value: string; unit?: string; sub: string; alert?: boolean }) {
  return (
    <View style={[styles.metric, alert && { backgroundColor: stageColor.stage3.bg, borderColor: stageColor.stage3.bg }]}>
      <Text variant="bodySmall" color={color.textMuted}>{label}</Text>
      <Text variant="display" color={alert ? stageColor.stage3.text : color.navy900}>
        {value}
        {unit ? <Text variant="bodySmall" color={color.textMuted}> {unit}</Text> : null}
      </Text>
      <Text variant="caption" color={color.textMuted}>{sub}</Text>
    </View>
  );
}

function Card({ title, right, children }: { title: string; right?: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <Text variant="name">{title}</Text>
        {right ? <Text variant="caption" color={color.textMuted} style={styles.chip}>{right}</Text> : null}
      </View>
      {children}
    </View>
  );
}

// 오른쪽 한 박스 안의 구역: 구역 사이는 가는 선으로만 나눈다
function Section({ title, right, children }: { title: string; right?: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.cardHead}>
        <Text variant="name">{title}</Text>
        {right ? <Text variant="caption" color={color.textMuted} style={styles.chip}>{right}</Text> : null}
      </View>
      {children}
    </View>
  );
}

const STAGE_TITLE: Record<string, string> = { stage1: '1단계', stage2: '2단계', stage3: '3단계' };

// 예상 밀집도 막대: 경계 기준 위치를 세로선으로 보여 준다
function Gauge({ density, limit, over }: { density: number | null; limit: number; over: boolean }) {
  const max = Math.max(8, Math.ceil(limit * 1.6));
  const pct = density === null ? 0 : Math.min(density / max, 1) * 100;
  const tick = (limit / max) * 100;
  return (
    <View style={styles.gauge}>
      <View style={styles.gaugeTrack}>
        <View style={[styles.gaugeFill, { width: `${pct}%`, backgroundColor: over ? stageColor.stage3.fill : stageColor.stage1.fill }]} />
        <View style={[styles.gaugeTick, { left: `${tick}%` }]} />
      </View>
      <View style={styles.gaugeScale}>
        <Text variant="caption" color={color.textMuted}>0</Text>
        <Text variant="caption" style={[styles.bold, styles.gaugeLimit, { left: `${tick}%` }]}>기준 {limit}</Text>
        <Text variant="caption" color={color.textMuted}>{max}</Text>
      </View>
    </View>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <View style={styles.kv}>
      <Text variant="bodySmall" color={color.textMuted}>{k}</Text>
      <Text variant="bodySmall" style={styles.bold}>{v}</Text>
    </View>
  );
}

function ChecklistCard({ d }: { d: PlaceDetail }) {
  const q = useAsync(() => getChecklists(d.place.id, d.meta.judge_day), `${d.place.id}-${d.meta.judge_day}`);
  const [error, setError] = useState<string | null>(null);
  const lists = q.state.status === 'ready' ? q.state.data : [];
  const done = lists.reduce((n, l) => n + l.items.filter((i) => i.done).length, 0);
  const total = lists.reduce((n, l) => n + l.items.length, 0);
  return (
    <Section title="대응 점검표" right={total ? `${done}/${total} 완료` : undefined}>
      {q.state.status === 'loading' ? <Text variant="bodySmall" color={color.textMuted}>불러오는 중입니다.</Text> : null}
      {q.state.status === 'error' ? <Text variant="bodySmall" color={color.textMuted}>점검표를 불러오지 못했습니다.</Text> : null}
      {q.state.status === 'ready' && total === 0 ? <Text variant="bodySmall" color={color.textMuted}>아직 점검표가 없습니다. 조치 요청을 보내면 만들어집니다.</Text> : null}
      {lists.flatMap((l) => l.items.map((i) => (
        <Pressable
          key={`${l.id}-${i.id}`}
          onPress={async () => {
            setError(null);
            try {
              await setChecklistItem(l.id, i.id, !i.done);
              q.reload();
            } catch {
              setError('체크하지 못했습니다. 관할 기관 계정만 체크할 수 있습니다.');
            }
          }}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: i.done }}
          style={styles.checkRow}
        >
          <View style={[styles.check, i.done && styles.checkOn]}>{i.done ? <Text variant="caption" color={color.white}>✓</Text> : null}</View>
          <Text variant="bodySmall" style={styles.flex1}>{i.label}</Text>
          {i.done && i.by ? <Text variant="caption" color={color.textMuted}>{i.by}{i.at ? `, ${i.at.slice(5, 10).replace('-', '.')}` : ''}</Text> : null}
        </Pressable>
      )))}
      {error ? <Text variant="caption" color="#A93320" accessibilityRole="alert">{error}</Text> : null}
    </Section>
  );
}

function Detail({ d, canEdit, canReport, onEditBottleneck, onReport }: { d: PlaceDetail; canEdit: boolean; canReport: boolean; onEditBottleneck: () => void; onReport: () => void }) {
  const { width } = useWindowDimensions();
  const wide = width >= 1200;
  const pending = d.stage === 'pending' || d.stage === 'failed';
  const f0 = d.forecasts[0];
  const limit = d.bottleneck?.limit_per_m2 ?? 5;
  const density = f0?.density_mid ?? null;
  const over = density !== null && density >= limit;

  const left = (
    <View style={[styles.col, wide && styles.leftCol]}>
      <Card title="최근 7일 추이">
        {d.trend.length ? <TrendChart trend={d.trend} height={wide ? 340 : 220} /> : <Text color={color.textMuted}>추이 자료가 없습니다.</Text>}
      </Card>
      <Card title="3일 예보">
        <View style={styles.trow}>
          {['날짜', '단계', '예상 밀집도', '예상 방문객'].map((h) => (
            <Text key={h} variant="caption" color={color.textMuted} style={styles.tcell}>{h}</Text>
          ))}
        </View>
        {d.forecasts.length === 0 ? <Text color={color.textMuted}>예보가 없습니다.</Text> : null}
        {d.forecasts.map((f, i) => {
          const hit = f.density_mid !== null && f.density_mid >= limit;
          return (
            <View key={f.date} style={[styles.trow, styles.tbody]}>
              <Text variant="name" style={styles.tcell}>{dayLabel(i, f.date)}</Text>
              <View style={styles.tcell}>
                {/* 날짜별 단계는 API가 주지 않는다. 판정 단계는 내일 기준이라 첫 줄에만 보인다 */}
                {f.stage ? <StageBadge stage={f.stage} /> : i === 0 ? <StageBadge stage={d.stage} /> : <Text color={color.textMuted}>–</Text>}
              </View>
              <Text variant="metric" color={hit ? stageColor.stage3.text : color.navy900} style={[styles.tcell, hit && styles.bold]}>
                {f.density_mid === null ? '–' : `${f.density_mid.toFixed(1)} 명/㎡`}
              </Text>
              <Text variant="metric" style={styles.tcell}>{man(f.low)}~{man(f.high)}</Text>
            </View>
          );
        })}
      </Card>
      <AlertGuideCard current={d.stage} />
    </View>
  );

  const reasonText = pending && d.missing.length ? `판정에 필요한 값이 빠져 있습니다: ${d.missing.join(', ')}` : d.reason || d.surge.reason;
  const whyTitle = STAGE_TITLE[d.stage] ? `왜 ${STAGE_TITLE[d.stage]}인가요?` : '판정 근거 설명';

  // 오른쪽은 한 박스: 판정 근거, 왜 이 단계인가, 병목 구간, 실측 회신, 대응 점검표를 가는 선으로만 나눈다
  const right = (
    <View style={[styles.panel, wide && styles.rightCol]}>
      <View style={[styles.section, styles.sectionFirst]}>
        <Text variant="name">판정 근거</Text>
        <Text variant="caption" color={color.textMuted}>{f0 ? `내일(${f0.date.slice(5).replace('-', '/')}) ` : ''}진입로 예상 밀집도</Text>
        <View style={styles.bigRow}>
          <Text style={[styles.big, { color: over ? stageColor.stage3.text : color.navy900 }]}>{density === null ? '–' : density.toFixed(1)}</Text>
          {density === null ? null : <Text variant="bodySmall" color={color.textMuted}>명/㎡</Text>}
          <Text variant="caption" color={over ? stageColor.stage3.text : color.textMuted} style={styles.bigNote}>
            {density === null ? '값이 빠져 계산하지 못했습니다' : over ? '위험 기준 초과' : '위험 기준 이하'}
          </Text>
        </View>
        {density === null ? null : <Gauge density={density} limit={limit} over={over} />}
      </View>
      <Section title={whyTitle}>
        <Text style={styles.reason}>{reasonText}</Text>
      </Section>
      <Section title="병목 구간" right={d.bottleneck?.estimated ? '추정치' : undefined}>
        {d.bottleneck ? (
          <>
            <Text variant="name">{d.bottleneck.name}</Text>
            <KV k="면적" v={`${d.bottleneck.area_m2.toLocaleString('ko-KR')}㎡`} />
            <KV k="허용 밀집도" v={`${d.bottleneck.limit_per_m2.toFixed(1)}명/㎡`} />
            <KV k="수용 한도" v={d.bottleneck.limit_visitors === null ? '–' : `${d.bottleneck.limit_visitors.toLocaleString('ko-KR')}명`} />
          </>
        ) : (
          <Text variant="bodySmall" color={color.textMuted}>병목 구간이 지정되지 않았습니다.</Text>
        )}
        {canEdit ? (
          <Pressable onPress={onEditBottleneck} accessibilityRole="button" style={styles.edit}><Text variant="name">병목 구간 수정</Text></Pressable>
        ) : null}
      </Section>
      <Section title="실측 방문객 회신">
        {d.actual_visitors.length === 0 ? (
          <Text variant="bodySmall" color={color.textMuted}>아직 회신이 없습니다. 관할 기관이 입력하면 이곳에 표시됩니다.</Text>
        ) : (
          d.actual_visitors.map((a) => <KV key={a.date} k={`${a.date.slice(5).replace('-', '.')}${a.source ? ` · ${a.source}` : ''}`} v={`${a.visitors.toLocaleString('ko-KR')}명`} />)
        )}
        {canReport ? (
          <Pressable onPress={onReport} accessibilityRole="button" style={styles.edit}><Text variant="name">회신 입력</Text></Pressable>
        ) : null}
      </Section>
      <ChecklistCard d={d} />
    </View>
  );

  return (
    <>
      <View style={[styles.metrics, wide && styles.metricsWide]}>
        <View style={[styles.metricGroup, wide && styles.leftCol]}>
          <Metric label="검색 급증" value={`×${d.surge.ratio.toFixed(1)}`} sub={`상위 1% 기준은 ×${d.surge.top1pct.toFixed(2)}입니다`} />
          <Metric label="방문 의도 글" value={d.intent?.posts != null ? String(d.intent.posts) : '–'} unit={d.intent?.posts != null ? '건' : undefined} sub={d.intent?.posts != null && d.intent.ratio != null ? `평소보다 ×${d.intent.ratio.toFixed(1)}배 많습니다` : '분류 전이라 집계하지 않았습니다'} />
        </View>
        <View style={[styles.metricGroup, wide && styles.rightCol]}>
          <Metric label="내일 예상 방문객" value={f0 ? `${man(f0.low)}~${man(f0.high)}` : '–'} unit={f0 ? '명' : undefined} sub="평소 방문객을 기준으로 한 추정치입니다" />
        </View>
      </View>
      <View style={[styles.cols, wide && styles.colsWide]}>
        {left}
        {right}
      </View>
    </>
  );
}

// A3 장소 상세: 판정 근거 한 문장, 지표 4칸, 7일 추이·3일 예보, 병목 구간·회신·점검표
export default function PlaceDetailScreen() {
  const { id, judge_day, replay, scenario } = useLocalSearchParams<{ id: string; judge_day?: string; replay?: string; scenario?: string }>();
  // 대시보드에서 넘어온 시연용 보기(과거 날짜 재현·가상 시나리오)를 이어 받는다
  const query = { judge_day, replay: replay === '1' ? true : undefined, scenario };
  const q = useAsync(() => getPlaceDetail(id, query), `${id}|${judge_day ?? ''}|${replay ?? ''}|${scenario ?? ''}`);
  const d = q.state.status === 'ready' ? q.state.data : null;
  const session = useSession();
  const [asking, setAsking] = useState(false);
  const [editing, setEditing] = useState(false);
  const [reporting, setReporting] = useState(false);
  const favorites = useFavorites();

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/admin'))} accessibilityRole="link" style={styles.back}>
        <View style={styles.backRow}>
          <AdminIcon name="chevronLeft" size={16} tint={color.textMuted} />
          <Text variant="bodySmall" color={color.textMuted}>경보 대시보드</Text>
        </View>
      </Pressable>

      {q.state.status === 'loading' ? <Text color={color.textMuted}>장소 정보를 불러오는 중입니다.</Text> : null}
      {q.state.status === 'error' ? (
        <View style={styles.stateBox}>
          <Text variant="name">장소 정보를 불러오지 못했습니다.</Text>
          <Text color={color.textMuted}>{q.state.message}</Text>
          <Pressable onPress={q.reload} accessibilityRole="button" style={styles.retry}><Text variant="name">다시 시도</Text></Pressable>
        </View>
      ) : null}

      {d ? (
        <>
          <View style={styles.titleRow}>
            <View style={styles.titleGroup}>
              <Text variant="display" accessibilityRole="header">{d.place.name}</Text>
              <Text variant="body" color={color.textMuted}>{d.place.district}</Text>
              {d.place.aliases.map((a) => <Text key={a} variant="caption" color={color.sky700} style={styles.alias}>{a}</Text>)}
              <StageBadge stage={d.stage} style={styles.badgeCenter} />
            </View>
            <View style={styles.titleGroup}>
              <Text variant="caption" color={color.textMuted} style={styles.chip}>{judgeTime(d.meta.generated_at)} 판정</Text>
              <Pressable onPress={() => toggleFavorite({ id: d.place.id, name: d.place.name })} accessibilityRole="button" accessibilityState={{ selected: favorites.some((f) => f.id === d.place.id) }} style={styles.fav}>
                <View style={styles.favRow}>
                  <AdminIcon name="star" size={18} tint={color.sky500} filled={favorites.some((f) => f.id === d.place.id)} />
                  <Text variant="name">즐겨찾기</Text>
                </View>
              </Pressable>
              {session?.account.org_type === 'city' && !d.meta.replay && !d.meta.scenario ? (
                <Pressable onPress={() => setAsking(true)} accessibilityRole="button" style={styles.ask}>
                  <Text variant="name">조치 요청</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
          {d.meta.scenario ? <View style={[styles.banner, { backgroundColor: '#FBE4DF' }]}><Text variant="bodySmall" color="#A93320">가상 시나리오 · 실제 데이터 아님. {d.meta.scenario.label}. 가정: {d.meta.scenario.assumption}</Text></View> : null}
          {d.meta.replay && !d.meta.scenario ? <View style={styles.banner}><Text variant="bodySmall" color={color.sky700}>과거 사례를 다시 계산한 결과입니다. 실제 판정이 아닙니다.</Text></View> : null}
          <Detail d={d} canEdit={session?.account.org_type === 'city' && !d.meta.replay && !d.meta.scenario} canReport={!d.meta.replay && !d.meta.scenario} onEditBottleneck={() => setEditing(true)} onReport={() => setReporting(true)} />
          {editing ? <BottleneckModal detail={d} onClose={(saved) => { setEditing(false); if (saved) q.reload(); }} /> : null}
          {reporting ? <VisitorModal placeId={d.place.id} placeName={d.place.name} onClose={(saved) => { setReporting(false); if (saved) q.reload(); }} /> : null}
          {asking ? <ResponseModal detail={d} onClose={(sent) => { setAsking(false); if (sent) q.reload(); }} /> : null}
        </>
      ) : null}
    </ScrollView>
  );
}


const styles = StyleSheet.create({
  page: { padding: 24, gap: 16 },
  back: { minHeight: 32, justifyContent: 'center', alignSelf: 'flex-start' },
  favRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  badgeCenter: { alignSelf: 'center' },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  titleGroup: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  alias: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: adminRadius.sm, borderWidth: 1, borderColor: color.sky300 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: adminRadius.sm, backgroundColor: color.gray100, overflow: 'hidden' },
  reason: { fontSize: 15, lineHeight: 24 },
  banner: { padding: 12, borderRadius: adminRadius.md, backgroundColor: color.sky50 },
  metrics: { gap: 16 },
  metricsWide: { flexDirection: 'row', alignItems: 'stretch' },
  metricGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  metric: { flexGrow: 1, flexBasis: 200, padding: 16, gap: 4, borderRadius: adminRadius.lg, borderWidth: 1, borderColor: color.gray200, backgroundColor: color.white },
  cols: { gap: 16 },
  colsWide: { flexDirection: 'row', alignItems: 'flex-start' },
  col: { gap: 16 },
  leftCol: { flex: 1, minWidth: 0 },
  rightCol: { width: 400 },
  panel: { borderRadius: 10, borderWidth: 1, borderColor: color.gray200, backgroundColor: color.white, overflow: 'hidden' },
  section: { padding: 20, gap: 10, borderTopWidth: 1, borderTopColor: color.gray200 },
  sectionFirst: { borderTopWidth: 0 },
  bigRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  big: { fontFamily: 'NotoSansKR_700Bold', fontSize: 40, lineHeight: 48 },
  bigNote: { marginLeft: 'auto' },
  gauge: { gap: 6, marginTop: 4 },
  gaugeTrack: { height: 10, borderRadius: 5, backgroundColor: color.gray100, justifyContent: 'center' },
  gaugeFill: { height: 10, borderRadius: 5 },
  gaugeTick: { position: 'absolute', top: -4, width: 2, height: 18, backgroundColor: color.navy900 },
  gaugeScale: { flexDirection: 'row', justifyContent: 'space-between' },
  gaugeLimit: { position: 'absolute', transform: [{ translateX: -22 }] },
  card: { padding: 20, gap: 12, borderRadius: 10, borderWidth: 1, borderColor: color.gray200, backgroundColor: color.white },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kv: { flexDirection: 'row', justifyContent: 'space-between' },
  bold: { fontWeight: '700' },
  trow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tbody: { minHeight: 44, borderTopWidth: 1, borderTopColor: color.gray200 },
  tcell: { flex: 1 },
  stateBox: { padding: 32, gap: 8, alignItems: 'center', borderRadius: adminRadius.lg, borderWidth: 1, borderColor: color.gray200 },
  fav: { minHeight: 39, justifyContent: 'center', paddingHorizontal: 16, borderRadius: adminRadius.md, borderWidth: 1, borderColor: '#C9D0D8', backgroundColor: color.white },
  edit: { minHeight: 39, alignItems: 'center', justifyContent: 'center', borderRadius: adminRadius.md, borderWidth: 1, borderColor: color.navy900 },
  flex1: { flex: 1 },
  checkRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 },
  check: { width: 20, height: 20, borderRadius: 3, borderWidth: 1, borderColor: color.gray400, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: color.navy900, borderColor: color.navy900 },
  ask: { minHeight: 39, justifyContent: 'center', paddingHorizontal: 20, borderRadius: adminRadius.md, backgroundColor: color.sky300 },
  retry: { minHeight: 39, justifyContent: 'center', paddingHorizontal: 20, borderRadius: adminRadius.md, backgroundColor: color.sky300 },
});
