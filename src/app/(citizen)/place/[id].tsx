import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { ErrorState } from '@/components/ErrorState';
import { StateView } from '@/components/StateView';
import { Toast } from '@/components/Toast';
import { Text } from '@/components/Text';
import { TimeSlotCard } from '@/components/TimeSlotCard';
import { ViewBanner } from '@/components/ViewBanner';
import { useAsync } from '@/hooks/useAsync';
import { useView, viewKey } from '@/lib/replayDay';
import { getPlaceForecast, getPlaceTimeSlots, type CrowdDay } from '@/lib/api';
import { dayName, judgeTime, monthDay } from '@/lib/format/date';
import { crowdColor, crowdLevel, crowdName, crowdPending } from '@/theme/status';
import { color, paper, radius } from '@/theme/tokens';

function DayRow({ day, index }: { day: CrowdDay; index: number }) {
  const c = day.crowd ? crowdColor[day.crowd] : crowdPending;
  const filled = day.crowd ? crowdLevel[day.crowd] : 0;
  return (
    <View style={styles.dayRow} accessibilityLabel={`${dayName(index)} ${day.crowd ? crowdName[day.crowd] : '준비 중'}`}>
      <View style={styles.dayName}>
        <Text variant="handLabel">{dayName(index)}</Text>
        <Text variant="caption" color={color.textMuted}>{monthDay(day.date)}</Text>
      </View>
      <View style={styles.cells}>
        {[1, 2, 3].map((n) => (
          <View key={n} style={[styles.cell, n < 3 && styles.cellLine, { backgroundColor: n <= filled ? c.bar : color.gray100 }]} />
        ))}
      </View>
      <Text variant="bodySmall" color={c.text} style={styles.dayLabel}>
        {day.crowd ? crowdName[day.crowd] : '준비 중'}
      </Text>
    </View>
  );
}

// C2 장소 혼잡 안내: 3일 혼잡, 방문 추천, 내일 시간대별, 추정치 안내. 데이터 화면이라 봄 장식은 넣지 않는다
export default function PlaceCrowd() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const view = useView();
  const forecast = useAsync(() => getPlaceForecast(id, view), `${id}|${viewKey(view)}`);
  const slots = useAsync(() => getPlaceTimeSlots(id, view), `${id}|${viewKey(view)}`);
  const [toast, setToast] = useState<string | null>(null);

  const back = (
    <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} accessibilityRole="button" accessibilityLabel="뒤로" style={styles.back}>
      <Text variant="handLabel">‹ 뒤로</Text>
    </Pressable>
  );

  if (forecast.state.status === 'loading') return <Screen header={back}><StateView title="불러오는 중이에요" /></Screen>;
  if (forecast.state.status === 'error') {
    const notFound = forecast.state.message && /404|없/.test(forecast.state.message);
    return (
      <Screen header={back}>
        {notFound ? (
          <StateView title="볼 수 없는 장소예요" body="주소가 바뀌었거나 없어진 장소일 수 있어요" action={{ label: '전체 장소 둘러보기', onPress: () => router.replace('/') }} />
        ) : (
          <ErrorState message={forecast.state.message} what="혼잡 안내" onRetry={forecast.reload} />
        )}
      </Screen>
    );
  }

  const f = forecast.state.data;
  const worst = f.days.reduce<CrowdDay | null>((a, d) => (d.crowd && (!a || !a.crowd || crowdLevel[d.crowd] > crowdLevel[a.crowd]) ? d : a), null);
  const worstIdx = worst ? f.days.indexOf(worst) : -1;
  const least = f.least_crowded ? f.days.findIndex((d) => d.date === f.least_crowded) : -1;
  const ready = f.days.every((d) => d.crowd);
  const same = ready && f.days.every((d) => d.crowd === f.days[0].crowd);

  return (
    <Screen header={back}>
      <ViewBanner scenario={f.meta.scenario} />
      <View style={styles.titleRow}>
        <Text variant="heading" style={styles.title}>{f.place.name}</Text>
        <Pressable
          onPress={async () => {
            await Clipboard.setStringAsync(typeof window !== 'undefined' ? window.location.href : `miribom://place/${f.place.id}`);
            setToast('링크를 복사했어요');
          }}
          accessibilityRole="button"
          accessibilityLabel="링크 공유"
          style={styles.share}
        >
          <Text variant="handLabel">공유</Text>
        </Pressable>
      </View>
      <Text color={color.textMuted}>부산 {f.place.district}</Text>

      <Text variant="name" style={styles.summary}>
        {!ready
          ? '예보를 준비하고 있어요'
          : same && worst?.crowd
            ? `앞으로 3일 모두 ${crowdName[worst.crowd]} 수준이에요`
            : worst && worst.crowd
            ? `${dayName(worstIdx)}(${monthDay(worst.date)})이 가장 ${crowdName[worst.crowd]} 것 같아요`
            : ''}
      </Text>

      <View style={styles.card}>
        {f.days.map((d, i) => (
          <DayRow key={d.date} day={d} index={i} />
        ))}
      </View>

      {same ? (
        <View style={styles.recommend}>
          <Text>3일 혼잡이 같아서 추천하는 날은 따로 없어요. 편한 날에 다녀오세요.</Text>
        </View>
      ) : null}

      {least >= 0 ? (
        <View style={styles.recommend}>
          <Text variant="handLabel" color={color.sky700}>방문 추천</Text>
          <Text>{dayName(least)}({monthDay(f.days[least].date)})이 상대적으로 한적해요</Text>
        </View>
      ) : null}

      {slots.state.status === 'ready' && slots.state.data.available && slots.state.data.days[0] ? (
        <TimeSlotCard day={slots.state.data.days[0]} />
      ) : null}

      <Text variant="caption" color={color.textMuted} style={styles.note}>
        {judgeTime(f.meta.generated_at)} 판정 · {f.disclaimer}
      </Text>
      <Toast message={toast} onDone={() => setToast(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 4 },
  title: { flex: 1 },
  share: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: radius.md, borderWidth: paper.borderWidth, borderColor: paper.border, backgroundColor: color.white },
  summary: { marginTop: 16 },
  card: { marginTop: 12, padding: 16, gap: 12, backgroundColor: color.white, borderRadius: radius.lg, borderWidth: paper.borderWidth, borderColor: paper.border },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dayName: { width: 64 },
  // 칸을 떼어 두지 않고 얇은 흰 선으로만 나눈 게이지
  cells: { flex: 1, flexDirection: 'row', height: 16, borderRadius: 8, overflow: 'hidden' },
  cell: { flex: 1 },
  cellLine: { borderRightWidth: 1.5, borderRightColor: color.white },
  dayLabel: { width: 52, textAlign: 'right' },
  recommend: { marginTop: 12, padding: 16, gap: 4, backgroundColor: color.sky50, borderRadius: radius.lg },
  note: { marginTop: 16 },
});
