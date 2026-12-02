import 'maplibre-gl/dist/maplibre-gl.css';

import { LngLatBounds, Map as GLMap, Marker, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';

import { crowdColor, crowdName, crowdPending } from '@/theme/status';
import { color, font } from '@/theme/tokens';

import type { CrowdMapProps } from './CrowdMap.types';

// OpenFreeMap bright 스타일. 도로·녹지 색이 많아 마커가 묻히지 않게 알약에 흰 테두리를 둔다. 출처 표기는 지도가 자동으로 붙인다.
// 타일 공급처는 정해지면 이 URL만 바꾼다 (OpenFreeMap은 개발용으로 먼저 사용)
const STYLE_URL = 'https://tiles.openfreemap.org/styles/bright';
// Metro가 MapLibre의 워커 파일을 번들하지 못해서 public/에 복사해 둔 것을 쓴다.
// maplibre-gl 버전을 올리면 node_modules/maplibre-gl/dist의 maplibre-gl-worker.mjs, maplibre-gl-shared.mjs를 다시 복사한다.
setWorkerUrl('/maplibre-gl-worker.mjs');
const BUSAN: [number, number] = [129.07, 35.15];

function pill(p: CrowdMapProps['points'][number], selected: boolean) {
  const c = p.tone ?? (p.crowd ? crowdColor[p.crowd] : crowdPending);
  const el = document.createElement('button');
  el.type = 'button';
  el.setAttribute('aria-label', `${p.name}, ${p.tag ?? (p.crowd ? crowdName[p.crowd] : '준비 중')}`);
  el.setAttribute('aria-pressed', String(selected));
  Object.assign(el.style, {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    minHeight: p.quiet ? '30px' : '36px',
    padding: '0 10px',
    borderRadius: '999px',
    border: selected ? `2px solid ${color.navy900}` : `2px solid ${color.white}`,
    boxShadow: '0 1px 4px rgba(27,47,74,0.25)',
    background: c.bg,
    color: color.navy900,
    fontFamily: font.bold,
    fontSize: p.quiet ? '12px' : '13px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    zIndex: selected ? '2' : '1',
  });
  const dot = document.createElement('span');
  Object.assign(dot.style, { width: '12px', height: '12px', borderRadius: '50%', background: c.bar, border: `1px solid ${c.text}` });
  const label = document.createElement('span');
  label.textContent = p.tag && !p.quiet ? `${p.name} ${p.tag}` : p.name;
  el.append(dot, label);
  return el;
}

// 네이버 지도를 못 쓸 때(키 없음·인증 실패)의 대체 웹 지도: MapLibre GL. 마커는 색 점 + 이름 알약이고, 숫자·순위·크기로 강조하지 않는다.
export function CrowdMapLibre({ points, selectedId, onSelect, bottomInset = 0, fitPadding = { top: 60, left: 40, right: 140, bottom: 40 } }: CrowdMapProps) {
  const host = useRef<HTMLElement | null>(null);
  const map = useRef<GLMap | null>(null);
  const markers = useRef<Marker[]>([]);
  const fittedKey = useRef('');
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const m = new GLMap({ container: el, style: STYLE_URL, center: BUSAN, zoom: 10, attributionControl: { compact: true } });
    m.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    map.current = m;
    return () => {
      markers.current.forEach((k) => k.remove());
      markers.current = [];
      m.remove();
      map.current = null;
      fittedKey.current = '';
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    markers.current.forEach((k) => k.remove());
    markers.current = points.map((p) => {
      const el = pill(p, p.id === selectedId);
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectRef.current(p.id);
      });
      return new Marker({ element: el, anchor: 'left' }).setLngLat([p.lon, p.lat]).addTo(m);
    });
    // 처음과, 보이는 장소 목록이 바뀔 때(관리자 지도가 나머지 장소를 뒤늦게 불러올 때)만 화면을 맞춘다
    const key = points.map((p) => p.id).join('|');
    if (points.length && fittedKey.current !== key) {
      const b = new LngLatBounds();
      points.forEach((p) => b.extend([p.lon, p.lat]));
      m.fitBounds(b, { padding: fitPadding, maxZoom: 13, duration: 0 });
      fittedKey.current = key;
    }
  }, [points, selectedId, fitPadding]);

  useEffect(() => {
    map.current?.easeTo({ padding: { bottom: bottomInset, top: 0, left: 0, right: 0 }, duration: 200 });
  }, [bottomInset]);

  return <View ref={(n) => { host.current = n as unknown as HTMLElement | null; }} style={{ flex: 1 }} accessibilityLabel="장소 위치 지도" />;
}
