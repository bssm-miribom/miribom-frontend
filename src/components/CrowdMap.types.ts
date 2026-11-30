import type { Crowd } from '@/lib/api';

export type MapPoint = { id: string; name: string; lat: number; lon: number; crowd: Crowd };

export type CrowdMapProps = {
  points: MapPoint[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** 하단 시트에 가려지지 않게 지도 아래쪽을 비울 높이(px) */
  bottomInset?: number;
};
