import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color } from '@/theme/tokens';

// 시민 화면 맨 위 남색 바: 심볼 + 로고 (Figma 시안 top bar 56px). 로고를 누르면 관리자 화면(로그인 안 했으면 로그인)으로
export function TopBar() {
  const insets = useSafeAreaInsets();
  return (
    <Pressable
      onPress={() => router.push('/admin')}
      style={[styles.bar, { paddingTop: insets.top, height: 56 + insets.top }]}
      accessibilityRole="link"
      accessibilityLabel="미리봄 관리자 화면으로 이동"
    >
      <Image source={require('@/../assets/citizen/symbol.svg')} style={styles.symbol} contentFit="contain" accessibilityLabel="" />
      <Image source={require('@/../assets/citizen/logo.svg')} style={styles.logo} contentFit="contain" accessibilityLabel="" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 24, backgroundColor: color.navy900 },
  symbol: { width: 29.5, height: 28 },
  logo: { width: 66, height: 22.4 },
});
