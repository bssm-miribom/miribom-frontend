import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';

import { Text } from '@/components/Text';
import type { PlaceDetail } from '@/lib/api';
import { font, color } from '@/theme/tokens';

const DEFAULT_H = 200;
const PAD = { top: 24, bottom: 28, side: 16 };

// 최근 7일 추이: 막대 = 방문 의도 글 건수, 선 = 검색 급증 배수. 마지막 날 값만 라벨
export function TrendChart({ trend, height = DEFAULT_H }: { trend: PlaceDetail['trend']; height?: number }) {
  const H = height;
  const [w, setW] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);
  const n = trend.length;
  const innerW = w - PAD.side * 2;
  const innerH = H - PAD.top - PAD.bottom;
  const slot = n ? innerW / n : 0;
  const maxPosts = Math.max(1, ...trend.map((t) => t.intent_posts ?? 0));
  const maxRatio = Math.max(1, ...trend.map((t) => t.surge_ratio));
  const x = (i: number) => PAD.side + slot * i + slot / 2;
  const yRatio = (v: number) => PAD.top + innerH - (v / maxRatio) * innerH;
  const last = trend[n - 1];

  return (
    <View onLayout={onLayout} style={styles.wrap}>
      <View style={styles.legend}>
        <View style={[styles.sw, { backgroundColor: color.sky300 }]} />
        <Text variant="caption" color={color.textMuted}>방문 의도 글(건)</Text>
        <View style={[styles.line, { backgroundColor: color.sky700 }]} />
        <Text variant="caption" color={color.textMuted}>검색 급증(배)</Text>
      </View>
      {w > 0 && n > 0 ? (
        <Svg width={w} height={H} accessibilityLabel="최근 7일 검색 급증과 방문 의도 글 추이">
          {[0, 0.5, 1].map((f) => (
            <Line key={f} x1={PAD.side} x2={w - PAD.side} y1={PAD.top + innerH * f} y2={PAD.top + innerH * f} stroke={color.gray200} strokeWidth={1} />
          ))}
          {trend.map((t, i) => {
            const h = ((t.intent_posts ?? 0) / maxPosts) * innerH;
            return <Rect key={t.date} x={x(i) - 14} y={PAD.top + innerH - h} width={28} height={h} rx={4} fill={color.sky300} />;
          })}
          <Polyline points={trend.map((t, i) => `${x(i)},${yRatio(t.surge_ratio)}`).join(' ')} fill="none" stroke={color.sky700} strokeWidth={2} />
          {trend.map((t, i) => (
            <Circle key={t.date} cx={x(i)} cy={yRatio(t.surge_ratio)} r={3.5} fill={color.white} stroke={color.sky700} strokeWidth={2} />
          ))}
          {trend.map((t, i) => (
            <SvgText key={t.date} x={x(i)} y={H - 8} fontSize={12} fontFamily={font.regular} fill={color.textMuted} textAnchor="middle">
              {t.date.slice(5).replace('-', '.')}
            </SvgText>
          ))}
          <SvgText x={x(n - 1) - 10} y={yRatio(last.surge_ratio) + 4} fontSize={12} fontFamily={font.bold} fill={color.sky700} textAnchor="end">
            {`×${last.surge_ratio.toFixed(1)}`}
          </SvgText>
          {last.intent_posts != null ? (
            <SvgText x={x(n - 1)} y={PAD.top - 8} fontSize={12} fontFamily={font.bold} fill={color.navy900} textAnchor="middle">
              {`${last.intent_posts}건`}
            </SvgText>
          ) : null}
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'flex-end', marginBottom: 4 },
  sw: { width: 10, height: 10, borderRadius: 2 },
  line: { width: 14, height: 2, marginLeft: 8 },
});
