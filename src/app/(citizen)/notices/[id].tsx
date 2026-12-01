import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { BackBar } from '@/components/BackBar';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { Text } from '@/components/Text';
import { useAsync } from '@/hooks/useAsync';
import { getNotices } from '@/lib/api';
import { monthDay } from '@/lib/format/date';
import { color, paper, radius } from '@/theme/tokens';

// C4 공지 상세: 제목, 게시일, 본문, 관련 장소(→ C2). 공지 한 건을 따로 주는 API가 없어 목록에서 찾는다
export default function NoticeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useAsync(() => getNotices(), 'notices');
  const n = q.state.status === 'ready' ? q.state.data.find((x) => String(x.id) === id) : undefined;

  return (
    <Screen header={<BackBar />}>
      {q.state.status === 'loading' ? <StateView title="불러오는 중이에요" /> : null}
      {q.state.status === 'error' ? <StateView title="공지를 불러오지 못했어요" action={{ label: '다시 시도', onPress: q.reload }} /> : null}
      {q.state.status === 'ready' && !n ? <StateView title="볼 수 없는 공지예요" body="기간이 끝났거나 없어진 공지일 수 있어요" action={{ label: '공지 목록 보기', onPress: () => router.replace('/notices') }} /> : null}
      {n ? (
        <>
          <Text variant="handTitle">{n.title}</Text>
          <Text variant="caption" color={color.textMuted} style={styles.date}>{monthDay(n.created_at.slice(0, 10))}</Text>
          <Text>{n.body}</Text>
          {n.place_id ? (
            <Pressable onPress={() => router.push({ pathname: '/place/[id]', params: { id: n.place_id as string } })} accessibilityRole="button" style={styles.cta}>
              <Text variant="handLabel">관련 장소 혼잡 보기</Text>
            </Pressable>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  date: { marginVertical: 8 },
  cta: { marginTop: 24, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: paper.borderWidth, borderColor: paper.border, backgroundColor: color.sky300 },
});
