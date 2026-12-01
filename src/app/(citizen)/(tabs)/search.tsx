import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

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
import { searchPlaces } from '@/lib/api';
import { color, font } from '@/theme/tokens';

// C1 검색: 이름·별칭 검색. 입력이 멈추면(300ms) 요청한다
export default function Search() {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setQuery(text.trim()), 300);
    return () => clearTimeout(t);
  }, [text]);

  const view = useView();
  const result = useAsync(() => searchPlaces(query, undefined, view), `${query}|${viewKey(view)}`);

  return (
    <Screen bar={<TopBar />}>
      <ViewBanner />
      <View style={[styles.field, focused && styles.fieldFocus]}>
        <Icon name="search" />
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="장소 이름이나 별칭을 검색해요"
          placeholderTextColor={color.gray400}
          accessibilityLabel="장소 검색"
          returnKeyType="search"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, noOutline]}
        />
        {text ? (
          <Pressable onPress={() => setText('')} accessibilityLabel="입력 지우기" style={styles.clear} hitSlop={8}>
            <Text variant="handLabel">✕</Text>
          </Pressable>
        ) : null}
      </View>

      {result.state.status === 'loading' ? (
        <StateView title="찾는 중이에요" />
      ) : result.state.status === 'error' ? (
        <ErrorState message={result.state.message} what="검색 결과" onRetry={result.reload} />
      ) : result.state.data.length === 0 ? (
        <StateView
          title="찾는 장소가 없어요"
          body="이름을 다르게 입력하거나 별칭으로 검색해 보세요"
          action={{ label: '전체 장소 둘러보기', onPress: () => setText('') }}
        />
      ) : (
        <View style={styles.results}>
          <View style={styles.head}>
            <Text variant="bodySmall">{query ? `검색 결과 ${result.state.data.length}곳` : `전체 ${result.state.data.length}곳`}</Text>
            <Text variant="caption" color={color.textMuted}>
              내일 기준 (추정치)
            </Text>
          </View>
          {result.state.data.map((p) => (
            <PlaceCard key={p.id} place={p} />
          ))}
        </View>
      )}
    </Screen>
  );
}

// 브라우저 기본 파란 테두리는 끄고, 입력칸 바깥 테두리 색으로 포커스를 보여 준다
const noOutline = { outlineStyle: 'none' } as object;

const styles = StyleSheet.create({
  field: {
    marginTop: 20,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    backgroundColor: color.white,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: color.gray200,
  },
  fieldFocus: { borderColor: color.sky500 },
  input: { flex: 1, minHeight: 48, fontFamily: font.regular, fontSize: 15, color: color.navy900 },
  clear: { minWidth: 32, minHeight: 32, alignItems: 'center', justifyContent: 'center' },
  results: { marginTop: 16, gap: 12 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
