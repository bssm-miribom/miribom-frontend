import { Image } from 'expo-image';

// Figma 시안에서 내려받은 SVG 아이콘 (assets/citizen). 크기는 원본 그대로
const SOURCES = {
  search: { src: require('@/../assets/citizen/icon-search.svg'), size: 20 },
  chevron: { src: require('@/../assets/citizen/icon-chevron.svg'), size: 16 },
  chevronDown: { src: require('@/../assets/citizen/icon-chevron-down.svg'), size: 14 },
  home: { src: require('@/../assets/citizen/icon-home.svg'), size: 22 },
  searchTab: { src: require('@/../assets/citizen/icon-search-tab.svg'), size: 22 },
  map: { src: require('@/../assets/citizen/icon-map.svg'), size: 22 },
} as const;

export type IconName = keyof typeof SOURCES;

export function Icon({ name }: { name: IconName }) {
  const { src, size } = SOURCES[name];
  return <Image source={src} style={{ width: size, height: size }} contentFit="contain" accessibilityLabel="" />;
}
