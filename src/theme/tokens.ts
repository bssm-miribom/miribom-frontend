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
// 관리자 화면 모서리: 위 값의 절반 (시민 화면은 그대로)
export const adminRadius = { sm: 4, md: 6, lg: 8, full: 999 } as const;

/** 시민 모바일 좌우 여백. 360px 이하는 16 */
export const screenPadding = (width: number) => (width <= 360 ? 16 : 24);

export const tabBarHeight = 64;

// 폰트: 본문·라벨은 Pretendard, 큰 제목·강조 숫자는 Paperlogy (hand는 더 이상 쓰지 않지만 옛 코드 호환용으로 남김)
export const font = {
  regular: 'Pretendard_400Regular',
  bold: 'Pretendard_700Bold',
  title: 'Paperlogy_700Bold',
  hand: 'Gaegu_700Bold',
} as const;

export const type = {
  display: { fontFamily: font.title, fontSize: 28, lineHeight: 36 },
  heading: { fontFamily: font.title, fontSize: 20, lineHeight: 28 },
  name: { fontFamily: font.bold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 24 },
  bodySmall: { fontFamily: font.regular, fontSize: 13, lineHeight: 20 },
  caption: { fontFamily: font.regular, fontSize: 12, lineHeight: 16 },
  metric: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, fontVariant: ['tabular-nums'] as const },
  bodyBold: { fontFamily: font.bold, fontSize: 15, lineHeight: 24 },
  bodySmallBold: { fontFamily: font.bold, fontSize: 13, lineHeight: 20 },
  captionBold: { fontFamily: font.bold, fontSize: 12, lineHeight: 16 },
  // 예전 '손맛' 이름을 그대로 쓰는 화면이 많아서 이름은 두고 모양만 깔끔한 기본 글꼴로 바꿨다 (시안: 지금 시안 비교용)
  handDisplay: { fontFamily: font.title, fontSize: 32, lineHeight: 42 },
  handTitle: { fontFamily: font.title, fontSize: 16, lineHeight: 22 },
  handLabel: { fontFamily: font.bold, fontSize: 14, lineHeight: 20 },
  handStamp: { fontFamily: font.regular, fontSize: 12, lineHeight: 16 },
  handNote: { fontFamily: font.regular, fontSize: 13, lineHeight: 20 },
} as const;

export type TypeVariant = keyof typeof type;

// 시민 화면 바탕·테두리: 흰 바탕, 1px 연회색 테두리 (관리자와 같은 결)
export const paper = {
  bg: '#FFFFFF',
  border: color.gray200,
  borderWidth: 1,
} as const;

// 관리자 화면 형태: 손맛 없이 깔끔하게. 테두리 1px gray-200, 그림자 없음
export const admin = { loginPanelWidth: 640, formWidth: 400, breakpoint: 1024 } as const;
