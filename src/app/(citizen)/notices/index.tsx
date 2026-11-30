import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { BackBar } from '@/components/BackBar';
import { ErrorState } from '@/components/ErrorState';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { Text } from '@/components/Text';
import { useAsync } from '@/hooks/useAsync';
import { getNotices } from '@/lib/api';
import { monthDay } from '@/lib/format/date';
import { color, paper, radius } from '@/theme/tokens';

// C4 공지 목록
export default function Notices() {
  const q = useAsync(() => getNotices(), 'notices');
  return (
    <Screen header={<BackBar />}>
      <Text variant="handTitle" style={styles.title}>공지</Text>
      {q.state.status === 'loading' ? <StateView title="불러오는 중이에요" /> : null}
      {q.state.status === 'error' ? <ErrorState message={q.state.message} what="공지" onRetry={q.reload} /> : null}
      {q.state.status === 'ready' && q.state.data.length === 0 ? <StateView title="지금 보이는 공지가 없어요" body="새 공지가 올라오면 여기에서 볼 수 있어요" /> : null}
      {q.state.status === 'ready' ? (
        <View style={styles.list}>
          {q.state.data.map((n) => (
            <Pressable key={n.id} onPress={() => router.push({ pathname: '/notices/[id]', params: { id: String(n.id) } })} accessibilityRole="link" style={({ pressed }) => [styles.card, pressed && { backgroundColor: color.sky50 }]}>
              <Text variant="name" numberOfLines={2}>{n.title}</Text>
              <Text variant="caption" color={color.textMuted}>{monthDay(n.created_at.slice(0, 10))}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 12 },
  list: { gap: 12 },
  card: { padding: 17, gap: 4, borderRadius: radius.lg, borderWidth: paper.borderWidth, borderColor: paper.border, backgroundColor: color.white },
});
