import { Image } from 'expo-image';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Chip } from '@/components/Chip';
import { Icon } from '@/components/Icon';
import { TopBar } from '@/components/TopBar';
import { PlaceCard } from '@/components/PlaceCard';
import { Screen } from '@/components/Screen';
import { ErrorState } from '@/components/ErrorState';
import { StateView } from '@/components/StateView';
import { Text } from '@/components/Text';
import { ViewBanner } from '@/components/ViewBanner';
import { useAsync } from '@/hooks/useAsync';
import { useView, viewKey } from '@/lib/replayDay';
import { getCitizenMeta, getNotices, searchPlaces, type PlaceSearchResult } from '@/lib/api';
import { crowdLevel } from '@/theme/status';
import { judgeTime } from '@/lib/format/date';
import { color, paper, radius, screenPadding } from '@/theme/tokens';

type Sort = 'name' | 'quiet' | 'near';
const SORTS: { key: Sort; short: string; label: string }[] = [
  { key: 'name', short: '가나다순', label: '가나다순' },
  { key: 'quiet', short: '한적한 순', label: '한적한 순 (내일 기준)' },
  { key: 'near', short: '가까운 순', label: '가까운 순' },
];

// '혼잡도 높은 순'은 시민을 더 몰리게 하므로 두지 않는다
function sortPlaces(list: PlaceSearchResult[], sort: Sort) {
  const byName = (a: PlaceSearchResult, b: PlaceSearchResult) => a.name.localeCompare(b.name, 'ko');
  if (sort === 'name') return [...list].sort(byName);
  // 가까운 순은 서버가 거리순으로 준 순서 그대로 (좌표 없는 장소는 맨 뒤)
  if (sort === 'near') return [...list];
  const level = (p: PlaceSearchResult) => (p.tomorrow.crowd ? crowdLevel[p.tomorrow.crowd] : 99);
  return [...list].sort((a, b) => level(a) - level(b) || byName(a, b));
}

// C0 홈: 공지 한 줄, 장소 둘러보기(구 필터 · 정렬 · 총 N곳), 검색창(누르면 검색 탭)
export default function Home() {
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [askLocation, setAskLocation] = useState(false);
  const view = useView();
  const pad = screenPadding(useWindowDimensions().width);
  const places = useAsync(() => searchPlaces('', coords ?? undefined, view), `${coords ? `places@${coords.lat.toFixed(3)},${coords.lon.toFixed(3)}` : 'places'}|${viewKey(view)}`);
  const notices = useAsync(() => getNotices(), 'notices');
  const meta = useAsync(() => getCitizenMeta(view).catch(() => ({ meta: null })), `meta|${viewKey(view)}`);
  const judged = meta.state.status === 'ready' && meta.state.data.meta ? judgeTime(meta.state.data.meta.generated_at) : '';
  const [district, setDistrict] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>('name');
  const [sortOpen, setSortOpen] = useState(false);

  const list = useMemo(() => (places.state.status === 'ready' ? places.state.data : []), [places.state]);
  const districts = useMemo(
    () => [...new Set(list.map((p) => p.district))].sort((a, b) => a.localeCompare(b, 'ko')),
    [list],
  );
  const shown = useMemo(
    () => sortPlaces(district ? list.filter((p) => p.district === district) : list, sort),
    [list, district, sort],
  );
  const notice = notices.state.status === 'ready' ? notices.state.data[0] : undefined;

  return (
    <Screen bar={<TopBar />}>
      <View style={[styles.hero, { marginHorizontal: -pad, paddingHorizontal: pad }]}>
        {/* 위는 하늘색, 아래로 갈수록 옅어져 흰 바탕에 녹아든다 (피그마 C0 홈과 같은 값) */}
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none" pointerEvents="none">
          <Defs>
            <LinearGradient id="heroFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#DAF1FF" stopOpacity="1" />
              <Stop offset="1" stopColor="#DAF1FF" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#heroFade)" />
        </Svg>
        <Image source={require('@/../assets/images/shark.png')} style={[styles.shark, { right: pad }]} contentFit="contain" accessibilityLabel="" />
        {judged ? (
          <Text variant="caption" color={color.sky700}>
            {judged} 판정 (추정치)
          </Text>
        ) : null}
        <Text variant="handDisplay" style={styles.headline}>
          내일 가려는 곳,{'\n'}붐빌까요?
        </Text>
      </View>

      <ViewBanner showEntry />

      <Pressable
        accessibilityRole="search"
        accessibilityLabel="장소 이름이나 별칭을 검색해요"
        onPress={() => router.navigate('/search')}
        style={({ hovered }: { hovered?: boolean }) => [styles.search, hovered && styles.searchHover]}
      >
        <Icon name="search" />
        <Text variant="bodySmall" color={color.gray500} style={styles.searchText}>
          장소 이름이나 별칭을 검색해요
        </Text>
      </Pressable>

      {notice ? (
        <Pressable onPress={() => router.push('/notices')} accessibilityRole="link" accessibilityLabel={`공지: ${notice.title}`} style={({ hovered }: { hovered?: boolean }) => [styles.notice, hovered && styles.noticeHover]}>
          <Text variant="captionBold" color={color.sky700}>
            공지
          </Text>
          <Text variant="bodySmall" numberOfLines={1} style={styles.noticeText}>
            {notice.title}
          </Text>
          <Icon name="chevron" />
        </Pressable>
      ) : null}

      <View style={styles.listHead}>
        <Text variant="handTitle">장소 둘러보기</Text>
        <Pressable onPress={() => setSortOpen(true)} accessibilityRole="button" style={({ hovered }: { hovered?: boolean }) => [styles.sort, hovered && styles.sortHover]}>
          <Text variant="caption" color={color.navy900}>{SORTS.find((s) => s.key === sort)?.short}</Text>
          <Icon name="chevronDown" />
        </Pressable>
      </View>
      <Text variant="bodySmall" color={color.textMuted}>
        {places.state.status === 'ready' ? `총 ${shown.length}곳, ` : ''}내일 기준 온라인 관심도로 예측한 추정치예요
      </Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        <Chip label="전체" selected={district === null} onPress={() => setDistrict(null)} />
        {districts.map((d) => (
          <Chip key={d} label={d} selected={district === d} onPress={() => setDistrict(d)} />
        ))}
      </ScrollView>

      {places.state.status === 'loading' ? (
        <StateView title="불러오는 중이에요" />
      ) : places.state.status === 'error' ? (
        <ErrorState message={places.state.message} what="장소" onRetry={places.reload} />
      ) : (
        <View style={styles.list}>
          {shown.map((p) => (
            <PlaceCard key={p.id} place={p} />
          ))}
        </View>
      )}

      <Modal visible={sortOpen} transparent animationType="fade" onRequestClose={() => setSortOpen(false)}>
        <View style={styles.overlay}>
        <Pressable style={styles.dim} onPress={() => setSortOpen(false)} accessibilityLabel="닫기" />
        <View style={styles.sheet}>
          <Text variant="handTitle">정렬</Text>
          {SORTS.map((s) => (
            <Pressable
              key={s.key}
              accessibilityRole="radio"
              accessibilityState={{ selected: sort === s.key }}
              onPress={() => {
                setSortOpen(false);
                if (s.key === 'near' && !coords) return setAskLocation(true);
                setSort(s.key);
              }}
              style={styles.option}
            >
              <Text variant="handLabel">{s.label}</Text>
              {sort === s.key ? <Text variant="handLabel">✓</Text> : null}
            </Pressable>
          ))}
        </View>
        </View>
      </Modal>

      <Modal visible={askLocation} transparent animationType="fade" onRequestClose={() => setAskLocation(false)}>
        <View style={styles.overlay}>
        <Pressable style={styles.dim} onPress={() => setAskLocation(false)} accessibilityLabel="닫기" />
        <View style={styles.sheet}>
          <Text variant="handTitle">내 위치를 알려 주실래요?</Text>
          <Text color={color.textMuted}>가까운 장소부터 보여 드리려고 해요. 위치는 저장하지 않아요.</Text>
          <View style={styles.sheetActions}>
            <Pressable onPress={() => setAskLocation(false)} accessibilityRole="button" style={[styles.sheetBtn, { backgroundColor: color.white }]}>
              <Text variant="handLabel">나중에</Text>
            </Pressable>
            <Pressable
              onPress={async () => {
                setAskLocation(false);
                try {
                  const perm = await Location.requestForegroundPermissionsAsync();
                  if (perm.status !== 'granted') return;
                  const pos = await Location.getCurrentPositionAsync({});
                  setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
                  setSort('near');
                } catch {
                  // 위치를 못 얻으면 가나다순 그대로 둔다
                }
              }}
              accessibilityRole="button"
              style={[styles.sheetBtn, { backgroundColor: color.sky300 }]}
            >
              <Text variant="handLabel">허용</Text>
            </Pressable>
          </View>
        </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: 16, paddingTop: 28, paddingBottom: 24 },
  shark: { position: 'absolute', bottom: 14, width: 96, height: 96 },
  headline: { flexShrink: 1 },
  search: {
    marginTop: 20,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    backgroundColor: color.white,
    borderRadius: 9,
    borderWidth: paper.borderWidth,
    borderColor: paper.border,
  },
  searchHover: { borderColor: color.gray400, backgroundColor: color.gray50 },
  searchText: { flex: 1 },
  notice: {
    marginTop: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: color.sprout200,
    borderRadius: 8,
  },
  noticeHover: { backgroundColor: '#D3EBA6' },
  noticeText: { flex: 1 },
  listHead: { marginTop: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sort: {
    minHeight: 39,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    backgroundColor: color.white,
    borderRadius: radius.sm,
    borderWidth: paper.borderWidth,
    borderColor: paper.border,
  },
  sortHover: { backgroundColor: color.gray50, borderColor: color.gray400 },
  filters: { gap: 8, paddingVertical: 12 },
  list: { gap: 12 },
  // 어두운 배경이 화면 전체를 덮고, 시트는 그 위 아래쪽에 앉는다 (넓은 창에서 양옆·아래가 안 어두워지던 문제)
  overlay: { flex: 1, justifyContent: 'flex-end' },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(27,47,74,0.4)' },
  sheet: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: paper.bg,
    padding: 24,
    paddingBottom: 40,
    gap: 4,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  sheetActions: { flexDirection: 'row', gap: 12, marginTop: 12 },
  sheetBtn: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: paper.borderWidth, borderColor: paper.border },
  option: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
