// 디자인 가이드(doc/md/design.md 4~6장) 토큰. 색을 직접 쓰지 말고 여기서 가져온다

export const color = {
  navy900: '#1B2F4A',
  sky50: '#EAF5FC',
  sky300: '#A6D8F4',
  sky500: '#5BAEE0',
  sky700: '#1F6FA3',
  sprout200: '#E2F4BF',
  sprout400: '#B2DC60',
  sprout800: '#3F6212',

  white: '#FFFFFF',
  gray50: '#F6F8FA',
  gray100: '#EEF1F4',
  gray200: '#DDE3E9',
  gray400: '#8A96A3',
  gray500: '#5A6B80',
  textMuted: '#4B5867',
  barGray: '#C5CCD4',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, huge: 48 } as const;

export const radius = { sm: 8, md: 12, lg: 16, full: 999 } as const;

/** 시민 모바일 좌우 여백. 360px 이하는 16 */
export const screenPadding = (width: number) => (width <= 360 ? 16 : 24);

export const tabBarHeight = 64;

// 폰트: 내용은 Noto Sans KR, 손글씨는 Ownglyph PDH. Ownglyph 파일이 아직 없어 임시로 Gaegu를 쓴다 (교체 지점은 여기 한 곳)
export const font = {
  regular: 'NotoSansKR_400Regular',
  bold: 'NotoSansKR_700Bold',
  hand: 'Gaegu_700Bold',
} as const;

export const type = {
  display: { fontFamily: font.bold, fontSize: 28, lineHeight: 36 },
  heading: { fontFamily: font.bold, fontSize: 20, lineHeight: 28 },
  name: { fontFamily: font.bold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 24 },
  bodySmall: { fontFamily: font.regular, fontSize: 13, lineHeight: 20 },
  caption: { fontFamily: font.regular, fontSize: 12, lineHeight: 16 },
  metric: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, fontVariant: ['tabular-nums'] as const },
  // 손글씨 (큰 제목·라벨·배지·탭 이름만. 숫자·긴 문장 금지)
  handDisplay: { fontFamily: font.hand, fontSize: 42, lineHeight: 48 },
  handTitle: { fontFamily: font.hand, fontSize: 28, lineHeight: 34 },
  handLabel: { fontFamily: font.hand, fontSize: 17, lineHeight: 24 },
  handStamp: { fontFamily: font.hand, fontSize: 16, lineHeight: 20 },
  handNote: { fontFamily: font.hand, fontSize: 15, lineHeight: 20 },
} as const;

export type TypeVariant = keyof typeof type;

// 시민 화면(손맛) 바탕·테두리. 종이 질감은 쓰지 않는다. 바탕색은 시안에서 눈으로 맞춘 값이라 Figma 값 확인 후 조정
export const paper = {
  bg: '#F8F7F2',
  border: color.navy900,
  borderWidth: 2,
} as const;

// 관리자 화면 형태: 손맛 없이 깔끔하게. 테두리 1px gray-200, 그림자 없음
export const admin = { loginPanelWidth: 640, formWidth: 400, breakpoint: 1024 } as const;
