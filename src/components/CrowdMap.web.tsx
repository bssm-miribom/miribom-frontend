import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { crowdColor, crowdName, crowdPending } from '@/theme/status';
import { color, font } from '@/theme/tokens';

import type { CrowdMapProps } from './CrowdMap.types';
import { CrowdMapLibre } from './CrowdMapLibre.web';

// 웹 지도: 네이버 지도(NCP Maps, Web Dynamic Map JS v3).
// Client ID는 공개 키이고, NCP 콘솔의 Web 서비스 URL에 등록한 주소에서만 동작한다.
// 키가 없거나 인증·로드에 실패하면 기존 MapLibre 지도로 대신 보여 준다 (화면이 비지 않게).
const CLIENT_ID = process.env.EXPO_PUBLIC_NAVER_MAP_CLIENT_ID ?? '';
const SCRIPT_URL = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(CLIENT_ID)}`;
const BUSAN = { lat: 35.15, lon: 129.07 };
const MAX_FIT_ZOOM = 14;

type Naver = any;
declare global {
  interface Window {
    naver?: Naver;
    navermap_authFailure?: () => void;
  }
}

let loader: Promise<Naver> | null = null;
let authFailed = false;
const failListeners = new Set<() => void>();

function loadNaver(): Promise<Naver> {
  if (window.naver?.maps) return Promise.resolve(window.naver);
  if (loader) return loader;
  loader = new Promise((resolve, reject) => {
    // 네이버 지도가 인증 실패(등록 안 된 URL·잘못된 키) 때 부르는 전역 콜백
    window.navermap_authFailure = () => {
      authFailed = true;
      failListeners.forEach((f) => f());
    };
    const s = document.createElement('script');
    s.src = SCRIPT_URL;
    s.async = true;
    s.onload = () => (window.naver?.maps ? resolve(window.naver) : reject(new Error('naver maps missing')));
    s.onerror = () => reject(new Error('naver maps load failed'));
    document.head.appendChild(s);
  });
  loader.catch(() => {
    loader = null;
  });
  return loader;
}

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
    transform: 'translateY(-50%)',
  });
  const dot = document.createElement('span');
  Object.assign(dot.style, { width: '12px', height: '12px', borderRadius: '50%', background: c.bar, border: `1px solid ${c.text}` });
  const label = document.createElement('span');
  label.textContent = p.tag && !p.quiet ? `${p.name} ${p.tag}` : p.name;
  el.append(dot, label);
  return el;
}

// 마커는 색 점 + 이름 알약이고, 숫자·순위·크기로 강조하지 않는다. props는 MapLibre 판과 같다.
export function CrowdMap(props: CrowdMapProps) {
  const [fallback, setFallback] = useState(!CLIENT_ID || authFailed);

  useEffect(() => {
    if (fallback) return;
    const f = () => setFallback(true);
    failListeners.add(f);
    return () => {
      failListeners.delete(f);
    };
  }, [fallback]);

  if (fallback) return <CrowdMapLibre {...props} />;
  return <NaverCrowdMap {...props} onFail={() => setFallback(true)} />;
}

function NaverCrowdMap({
  points,
  selectedId,
  onSelect,
  bottomInset = 0,
  fitPadding = { top: 60, left: 40, right: 140, bottom: 40 },
  onFail,
}: CrowdMapProps & { onFail: () => void }) {
  const host = useRef<HTMLElement | null>(null);
  const map = useRef<Naver>(null);
  const markers = useRef<Naver[]>([]);
  const fittedKey = useRef('');
  const lastInset = useRef(0);
  const onSelectRef = useRef(onSelect);
  const onFailRef = useRef(onFail);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onSelectRef.current = onSelect;
    onFailRef.current = onFail;
  });

  useEffect(() => {
    let alive = true;
    loadNaver()
      .then((naver) => {
        const el = host.current;
        if (!alive || !el) return;
        map.current = new naver.maps.Map(el, {
          center: new naver.maps.LatLng(BUSAN.lat, BUSAN.lon),
          zoom: 11,
          zoomControl: true,
          zoomControlOptions: { position: naver.maps.Position.TOP_RIGHT, style: naver.maps.ZoomControlStyle.SMALL },
          scaleControl: false,
          mapDataControl: false,
          logoControlOptions: { position: naver.maps.Position.BOTTOM_LEFT },
        });
        setReady(true);
      })
      .catch(() => alive && onFailRef.current());
    return () => {
      alive = false;
      markers.current.forEach((k) => k.setMap(null));
      markers.current = [];
      map.current?.destroy?.();
      map.current = null;
      fittedKey.current = '';
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    const naver = window.naver;
    if (!ready || !m || !naver) return;
    markers.current.forEach((k) => k.setMap(null));
    markers.current = points.map((p) => {
      const on = p.id === selectedId;
      const marker = new naver.maps.Marker({
        position: new naver.maps.LatLng(p.lat, p.lon),
        map: m,
        // 알약의 왼쪽 가운데가 좌표에 오게 둔다 (MapLibre 판의 anchor: 'left'와 같음)
        icon: { content: pill(p, on), anchor: new naver.maps.Point(0, 0) },
        zIndex: on ? 200 : 100,
      });
      naver.maps.Event.addListener(marker, 'click', () => onSelectRef.current(p.id));
      return marker;
    });
    // 처음과, 보이는 장소 목록이 바뀔 때만 화면을 맞춘다
    const key = points.map((p) => p.id).join('|');
    if (points.length && fittedKey.current !== key) {
      if (points.length === 1) {
        m.setCenter(new naver.maps.LatLng(points[0].lat, points[0].lon));
        m.setZoom(MAX_FIT_ZOOM, false);
      } else {
        const b = new naver.maps.LatLngBounds(
          new naver.maps.LatLng(points[0].lat, points[0].lon),
          new naver.maps.LatLng(points[0].lat, points[0].lon),
        );
        points.forEach((p) => b.extend(new naver.maps.LatLng(p.lat, p.lon)));
        m.fitBounds(b, fitPadding);
        if (m.getZoom() > MAX_FIT_ZOOM) m.setZoom(MAX_FIT_ZOOM, false);
      }
      fittedKey.current = key;
    }
  }, [ready, points, selectedId, fitPadding]);

  // 하단 시트가 올라오면 그 높이의 절반만큼 지도를 내려 가운데가 가려지지 않게 한다
  useEffect(() => {
    const m = map.current;
    if (!ready || !m || !window.naver) return;
    const d = bottomInset - lastInset.current;
    lastInset.current = bottomInset;
    if (d) m.panBy(new window.naver.maps.Point(0, d / 2));
  }, [ready, bottomInset]);

  return <View ref={(n) => { host.current = n as unknown as HTMLElement | null; }} style={{ flex: 1 }} accessibilityLabel="장소 위치 지도" />;
}
