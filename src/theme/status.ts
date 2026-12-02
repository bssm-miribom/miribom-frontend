import type { Crowd, Stage } from '@/lib/api';

import { color } from './tokens';

// 단계 이름은 제출 포스터와 같게 관심 급증·혼잡 예상·위험 밀집. API가 주는 stage_label은 쓰지 않고 stage 값으로 바꿔 보여 준다
export const stageName: Record<Stage, string> = {
  normal: '평상',
  stage1: '관심 급증',
  stage2: '혼잡 예상',
  stage3: '위험 밀집',
  pending: '판정 보류',
  failed: '수집 실패',
};

export const stageOrder: Record<Stage, number> = {
  stage3: 0, stage2: 1, stage1: 2, pending: 3, failed: 4, normal: 5,
};

export const stageColor: Record<Stage, { fill: string; text: string; bg: string }> = {
  normal: { fill: '#8A96A3', text: '#4B5867', bg: '#EEF1F4' },
  stage1: { fill: '#4FBFAE', text: '#1F7F72', bg: '#E3F5F2' },
  stage2: { fill: '#F2B33D', text: '#8A5A00', bg: '#FCEFD2' },
  stage3: { fill: '#E0533D', text: '#A93320', bg: '#FBE4DF' },
  pending: { fill: '#8A96A3', text: '#4B5867', bg: '#EEF1F4' },
  failed: { fill: '#8A96A3', text: '#4B5867', bg: '#EEF1F4' },
};

type NonNullCrowd = NonNullable<Crowd>;

// 혼잡 4단계(시민). 글자 라벨을 항상 같이 쓴다
export const crowdName: Record<NonNullCrowd, string> = {
  free: '여유',
  normal: '보통',
  busy: '붐빔',
  very_busy: '매우 붐빔',
};

export const crowdColor: Record<NonNullCrowd, { bg: string; text: string; bar: string }> = {
  free: { bg: color.sky50, text: color.sky700, bar: color.sky300 },
  // 여유 하늘 · 보통 노랑 · 붐빔 주황 · 매우 붐빔 빨강
  normal: { bg: '#FFF4C2', text: '#7A5F00', bar: '#F5D547' },
  busy: { bg: '#FFE5CF', text: '#A04A00', bar: '#F28C38' },
  very_busy: { bg: '#FBE4DF', text: '#A93320', bar: '#E0533D' },
};

/** 3일 막대 칸 수: 여유 1 · 보통 2 · 붐빔 3 · 매우 붐빔 3 */
export const crowdLevel: Record<NonNullCrowd, number> = { free: 1, normal: 2, busy: 3, very_busy: 3 };

export const crowdPending = { bg: color.gray100, text: color.textMuted, bar: color.barGray };
