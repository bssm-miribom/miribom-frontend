import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Logo } from '@/components/Logo';
import { PlaceCard } from '@/components/PlaceCard';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { Text } from '@/components/Text';
import { useAsync } from '@/hooks/useAsync';
import { searchPlaces } from '@/lib/api';
import { color, font, paper, radius } from '@/theme/tokens';

// C1 검색: 이름·별칭 검색. 입력이 멈추면(300ms) 요청한다
export default function Search() {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setQuery(text.trim()), 300);
    return () => clearTimeout(t);
  }, [text]);

  const result = useAsync(() => searchPlaces(query), query);

  return (
    <Screen header={<Logo />}>
      <View style={styles.field}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="장소 이름이나 별칭을 검색해요"
          placeholderTextColor={color.gray400}
          accessibilityLabel="장소 검색"
          returnKeyType="search"
          style={styles.input}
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
        <StateView
          title="검색하지 못했어요"
          body="잠시 후 다시 시도해 주세요."
          action={{ label: '다시 시도', onPress: result.reload }}
        />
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

const styles = StyleSheet.create({
  field: {
    marginTop: 8,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    backgroundColor: color.white,
    borderRadius: radius.lg,
    borderWidth: paper.borderWidth,
    borderColor: paper.border,
  },
  input: { flex: 1, minHeight: 48, fontFamily: font.regular, fontSize: 15, color: color.navy900 },
  clear: { minWidth: 32, minHeight: 32, alignItems: 'center', justifyContent: 'center' },
  results: { marginTop: 16, gap: 12 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
