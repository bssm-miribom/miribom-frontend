import type { Crowd } from '@/lib/api';

export type MapPoint = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  crowd: Crowd;
  /** 혼잡도 대신 다른 색·이름을 쓸 때 (관리자 지도의 경보 단계) */
  tone?: { bg: string; text: string; bar: string };
  tag?: string;
  /** true면 화면에는 이름만 보이고 상태 글자는 접근성 이름에만 넣는다 (겹침을 줄이려는 조용한 핀) */
  quiet?: boolean;
};

export type CrowdMapProps = {
  points: MapPoint[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** 하단 시트에 가려지지 않게 지도 아래쪽을 비울 높이(px) */
  bottomInset?: number;
  /** 처음 화면을 맞출 때 가장자리 여백(px). 이름표가 긴 핀이 오른쪽에서 잘리지 않게 넓힐 때 쓴다 */
  fitPadding?: { top: number; left: number; right: number; bottom: number };
};
