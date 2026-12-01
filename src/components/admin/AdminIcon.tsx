import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { color } from '@/theme/tokens';

export type AdminIconName = 'dashboard' | 'replay' | 'alias' | 'notice' | 'place' | 'bell' | 'status' | 'logout' | 'chevronLeft' | 'chevronRight' | 'star';

// 관리자 메뉴 아이콘 (24px 선 아이콘, 사이드바 접힘 상태에서도 쓴다)
export function AdminIcon({ name, size = 18, tint = color.navy900, filled = false }: { name: AdminIconName; size?: number; tint?: string; filled?: boolean }) {
  const p = { stroke: tint, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'dashboard' ? (
        <>
          <Rect x={3} y={3} width={7} height={7} rx={1} {...p} />
          <Rect x={14} y={3} width={7} height={7} rx={1} {...p} />
          <Rect x={14} y={14} width={7} height={7} rx={1} {...p} />
          <Rect x={3} y={14} width={7} height={7} rx={1} {...p} />
        </>
      ) : null}
      {name === 'replay' ? (
        <>
          <Path d="M3 12a9 9 0 1 0 3-6.7L3 8" {...p} />
          <Path d="M3 3v5h5" {...p} />
          <Path d="M12 7v5l4 2" {...p} />
        </>
      ) : null}
      {name === 'alias' ? (
        <>
          <Path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" {...p} />
          <Circle cx={7.5} cy={7.5} r={0.5} {...p} />
        </>
      ) : null}
      {name === 'notice' ? (
        <>
          <Path d="m3 11 18-5v12L3 14v-3z" {...p} />
          <Path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" {...p} />
        </>
      ) : null}
      {name === 'place' ? (
        <>
          <Path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" {...p} />
          <Circle cx={12} cy={10} r={3} {...p} />
        </>
      ) : null}
      {name === 'bell' ? (
        <>
          <Path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" {...p} />
          <Path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" {...p} />
        </>
      ) : null}
      {name === 'status' ? (
        <Path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" {...p} />
      ) : null}
      {name === 'star' ? (
        <Path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z" {...p} fill={filled ? tint : 'none'} />
      ) : null}
      {name === 'chevronRight' ? <Path d="m9 18 6-6-6-6" {...p} /> : null}
      {name === 'chevronLeft' ? <Path d="m15 18-6-6 6-6" {...p} /> : null}
      {name === 'logout' ? (
        <>
          <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" {...p} />
          <Path d="m16 17 5-5-5-5" {...p} />
          <Path d="M21 12H9" {...p} />
        </>
      ) : null}
    </Svg>
  );
}
