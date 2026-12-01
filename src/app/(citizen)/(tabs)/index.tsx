import { Image } from 'expo-image';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Chip } from '@/components/Chip';
import { Logo } from '@/components/Logo';
import { PlaceCard } from '@/components/PlaceCard';
import { Screen } from '@/components/Screen';
import { ErrorState } from '@/components/ErrorState';
import { StateView } from '@/components/StateView';
import { Text } from '@/components/Text';
import { ViewBanner } from '@/components/ViewBanner';
import { useAsync } from '@/hooks/useAsync';
import { useView, viewKey } from '@/lib/replayDay';
import { getNotices, searchPlaces, type PlaceSearchResult } from '@/lib/api';
import { crowdLevel } from '@/theme/status';
import { color, paper, radius } from '@/theme/tokens';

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
  const places = useAsync(() => searchPlaces('', coords ?? undefined, view), `${coords ? `places@${coords.lat.toFixed(3)},${coords.lon.toFixed(3)}` : 'places'}|${viewKey(view)}`);
  const notices = useAsync(() => getNotices(), 'notices');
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
    <Screen header={<Logo />}>
      <View style={styles.hero}>
        <Text variant="handDisplay" style={styles.headline}>
          내일 가려는 곳, 붐빌까요?
        </Text>
        <Image source={require('@/../assets/images/shark.png')} style={styles.shark} contentFit="contain" accessibilityLabel="" />
      </View>

      <ViewBanner showEntry />

      <Pressable
        accessibilityRole="search"
        accessibilityLabel="장소 이름이나 별칭을 검색해요"
        onPress={() => router.navigate('/search')}
        style={styles.search}
      >
        <Text color={color.textMuted}>장소 이름이나 별칭을 검색해요</Text>
      </Pressable>

      {notice ? (
        <Pressable onPress={() => router.push('/notices')} accessibilityRole="link" accessibilityLabel={`공지: ${notice.title}`} style={styles.notice}>
          <Text variant="handLabel" color={color.sprout800}>
            공지
          </Text>
          <Text variant="handLabel" numberOfLines={1} style={styles.noticeText}>
            {notice.title}
          </Text>
          <Text variant="handLabel">›</Text>
        </Pressable>
      ) : null}

      <View style={styles.listHead}>
        <Text variant="handTitle">장소 둘러보기</Text>
        <Pressable onPress={() => setSortOpen(true)} accessibilityRole="button" style={styles.sort}>
          <Text variant="handLabel">{SORTS.find((s) => s.key === sort)?.short} ▾</Text>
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

      <Modal visible={sortOpen} transparent animationType="slide" onRequestClose={() => setSortOpen(false)}>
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
      </Modal>

      <Modal visible={askLocation} transparent animationType="slide" onRequestClose={() => setAskLocation(false)}>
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
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headline: { marginTop: 8, flexShrink: 1, maxWidth: 230 },
  shark: { width: 104, height: 104, marginTop: -8, marginRight: -8 },
  search: {
    marginTop: 24,
    minHeight: 52,
    justifyContent: 'center',
    paddingHorizontal: 18,
    backgroundColor: color.white,
    borderRadius: radius.lg,
    borderWidth: paper.borderWidth,
    borderColor: paper.border,
  },
  notice: {
    marginTop: 16,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    backgroundColor: color.sprout200,
    borderRadius: radius.lg,
  },
  noticeText: { flex: 1 },
  listHead: { marginTop: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sort: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    backgroundColor: color.white,
    borderRadius: radius.md,
    borderWidth: paper.borderWidth,
    borderColor: paper.border,
  },
  filters: { gap: 8, paddingVertical: 12 },
  list: { gap: 12 },
  dim: { flex: 1, backgroundColor: 'rgba(27,47,74,0.4)' },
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
