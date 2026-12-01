import { useEffect, useState } from 'react';
import { Easing, Platform } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { color } from '@/theme/tokens';

export type AdminIconName = 'dashboard' | 'replay' | 'alias' | 'notice' | 'place' | 'bell' | 'status' | 'logout' | 'chevronLeft' | 'chevronRight' | 'star';

type Shape =
  | { t: 'path'; d: string }
  | { t: 'rect'; x: number; y: number; w: number; h: number; rx?: number }
  | { t: 'circle'; cx: number; cy: number; r: number };

const P = (d: string): Shape => ({ t: 'path', d });
const R = (x: number, y: number): Shape => ({ t: 'rect', x, y, w: 7, h: 7, rx: 1 });

const SHAPES: Record<AdminIconName, Shape[]> = {
  dashboard: [R(3, 3), R(14, 3), R(14, 14), R(3, 14)],
  replay: [P('M3 12a9 9 0 1 0 3-6.7L3 8'), P('M3 3v5h5'), P('M12 7v5l4 2')],
  alias: [
    P('M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z'),
    { t: 'circle', cx: 7.5, cy: 7.5, r: 0.5 },
  ],
  notice: [P('m3 11 18-5v12L3 14v-3z'), P('M11.6 16.8a3 3 0 1 1-5.8-1.6')],
  place: [P('M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0'), { t: 'circle', cx: 12, cy: 10, r: 3 }],
  bell: [P('M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9'), P('M10.3 21a1.94 1.94 0 0 0 3.4 0')],
  status: [P('M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2')],
  star: [P('M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z')],
  chevronRight: [P('m9 18 6-6-6-6')],
  chevronLeft: [P('m15 18-6-6 6-6')],
  logout: [P('M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4'), P('m16 17 5-5-5-5'), P('M21 12H9')],
};

// 선마다 시간차(0.09초)를 두고 0.45초 동안 그려진다. 피그마 모션과 같은 값
const STAGGER = 90;
const DURATION = 450;
const EASE = Easing.bezier(0.5, 0, 0.5, 1);

// 관리자 메뉴 아이콘 (24px 선 아이콘). play가 true가 되는 순간 선이 그려지는 모션을 한 번 재생한다 (웹)
export function AdminIcon({ name, size = 18, tint = color.navy900, filled = false, play = false }: { name: AdminIconName; size?: number; tint?: string; filled?: boolean; play?: boolean }) {
  const p = { stroke: tint, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const shapes = SHAPES[name];
  // 모양마다 그려진 비율(0~1). 1이면 전부 보인다
  const [progress, setProgress] = useState<number[]>(() => shapes.map(() => 1));

  useEffect(() => {
    if (!play || Platform.OS !== 'web' || filled) return;
    const total = (shapes.length - 1) * STAGGER + DURATION;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = now - start;
      setProgress(shapes.map((_, i) => EASE(Math.min(1, Math.max(0, (t - i * STAGGER) / DURATION)))));
      if (t < total) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      // hover를 중간에 빼면 멈춘 채로 남지 않고 원래 모양(전부 보임)으로 돌아간다
      cancelAnimationFrame(raf);
      setProgress(shapes.map(() => 1));
    };
  }, [play, filled, shapes]);

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {shapes.map((s, i) => {
        // 길이를 1로 맞춰(pathLength) 모든 선을 같은 방식으로 그린다. 쉬는 상태(1)에서는 선 전체가 보인다
        const dash = Platform.OS === 'web' && !filled
          ? ({ pathLength: 1, strokeDasharray: '1 1', strokeDashoffset: 1 - progress[i] } as object)
          : null;
        const fill = filled && name === 'star' ? tint : 'none';
        if (s.t === 'rect') return <Rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} {...p} {...dash} />;
        if (s.t === 'circle') return <Circle key={i} cx={s.cx} cy={s.cy} r={s.r} {...p} {...dash} />;
        return <Path key={i} d={s.d} {...p} fill={fill} {...dash} />;
      })}
    </Svg>
  );
}
