import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { color } from '@/theme/tokens';

// 로고는 이미지로만 쓴다 (글자로 흉내 내지 않는다). 심볼 + 워드마크
export function Logo({ onDark }: { onDark?: boolean }) {
  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel="미리봄">
      <Image source={require('@/../assets/images/logo.png')} style={styles.logo} contentFit="contain" tintColor={onDark ? undefined : color.navy900} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: 56, justifyContent: 'center' },
  logo: { width: 96, height: 28 },
});
