import { Text as RNText, type TextProps } from 'react-native';

import { color, type, type TypeVariant } from '@/theme/tokens';

type Props = TextProps & { variant?: TypeVariant; color?: string };

// 글자는 항상 이걸로. 크기·폰트는 토큰에서만 정한다
export function Text({ variant = 'body', color: textColor = color.navy900, style, ...rest }: Props) {
  return <RNText {...rest} style={[type[variant], { color: textColor }, style]} />;
}
