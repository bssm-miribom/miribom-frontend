import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Chip } from '@/components/Chip';
import { Logo } from '@/components/Logo';
import { PlaceCard } from '@/components/PlaceCard';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { Text } from '@/components/Text';
import { useAsync } from '@/hooks/useAsync';
import { getNotices, searchPlaces, type PlaceSearchResult } from '@/lib/api';
import { crowdLevel } from '@/theme/status';
import { color, paper, radius } from '@/theme/tokens';

type Sort = 'name' | 'quiet';
const SORTS: { key: Sort; short: string; label: string }[] = [
  { key: 'name', short: '가나다순', label: '가나다순' },
  { key: 'quiet', short: '한적한 순', label: '한적한 순 (내일 기준)' },
];

// '혼잡도 높은 순'은 시민을 더 몰리게 하므로 두지 않는다
function sortPlaces(list: PlaceSearchResult[], sort: Sort) {
  const byName = (a: PlaceSearchResult, b: PlaceSearchResult) => a.name.localeCompare(b.name, 'ko');
  if (sort === 'name') return [...list].sort(byName);
  const level = (p: PlaceSearchResult) => (p.tomorrow.crowd ? crowdLevel[p.tomorrow.crowd] : 99);
  return [...list].sort((a, b) => level(a) - level(b) || byName(a, b));
}

// C0 홈: 공지 한 줄, 장소 둘러보기(구 필터 · 정렬 · 총 N곳), 검색창(누르면 검색 탭)
export default function Home() {
  const places = useAsync(() => searchPlaces(''), 'places');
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
      <Text variant="handDisplay" style={styles.headline}>
        내일 가려는 곳, 붐빌까요?
      </Text>

      <Pressable
        accessibilityRole="search"
        accessibilityLabel="장소 이름이나 별칭을 검색해요"
        onPress={() => router.navigate('/search')}
        style={styles.search}
      >
        <Text color={color.textMuted}>장소 이름이나 별칭을 검색해요</Text>
      </Pressable>

      {notice ? (
        <View style={styles.notice}>
          <Text variant="handLabel" color={color.sprout800}>
            공지
          </Text>
          <Text variant="handLabel" numberOfLines={1} style={styles.noticeText}>
            {notice.title}
          </Text>
        </View>
      ) : null}

      <View style={styles.listHead}>
        <Text variant="handTitle">장소 둘러보기</Text>
        <Pressable onPress={() => setSortOpen(true)} accessibilityRole="button" style={styles.sort}>
          <Text variant="handLabel">{SORTS.find((s) => s.key === sort)?.short} ▾</Text>
        </Pressable>
      </View>
      <Text variant="bodySmall" color={color.textMuted}>
        총 {shown.length}곳, 내일 기준 온라인 관심도로 예측한 추정치예요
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
        <StateView
          title="장소를 불러오지 못했어요"
          body="잠시 후 다시 시도해 주세요. 계속 안 되면 나중에 다시 확인해 주세요."
          action={{ label: '다시 시도', onPress: places.reload }}
        />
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
                setSort(s.key);
                setSortOpen(false);
              }}
              style={styles.option}
            >
              <Text variant="handLabel">{s.label}</Text>
              {sort === s.key ? <Text variant="handLabel">✓</Text> : null}
            </Pressable>
          ))}
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headline: { marginTop: 8, maxWidth: 260 },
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
    backgroundColor: paper.bg,
    padding: 24,
    paddingBottom: 40,
    gap: 4,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  option: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
