import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color } from '@/theme/tokens';

// 시민 화면 맨 위 남색 바: 심볼 + 로고 (Figma 시안 top bar 56px)
export function TopBar() {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingTop: insets.top, height: 56 + insets.top }]} accessibilityRole="header" accessibilityLabel="미리봄">
      <Image source={require('@/../assets/citizen/symbol.svg')} style={styles.symbol} contentFit="contain" accessibilityLabel="" />
      <Image source={require('@/../assets/citizen/logo.svg')} style={styles.logo} contentFit="contain" accessibilityLabel="" />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 24, backgroundColor: color.navy900 },
  symbol: { width: 29.5, height: 28 },
  logo: { width: 66, height: 22.4 },
});
