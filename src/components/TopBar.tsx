import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/Text';
import { useSession } from '@/lib/session';
import { color, radius } from '@/theme/tokens';

const DESKTOP = 1024;   // 관리자 화면은 데스크톱 폭에서만 지원

// 시민 화면 맨 위 남색 바: 심볼 + 로고 (Figma 시안 top bar 56px)
// 로고를 누르면 데스크톱에서는 관리자 화면(로그인돼 있으면 /admin, 아니면 /admin/login), 모바일에서는 안내만 3초
export function TopBar() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const session = useSession();
  const [notice, setNotice] = useState(false);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(false), 3000);
    return () => clearTimeout(t);
  }, [notice]);

  const onPress = () => {
    if (width < DESKTOP) {
      setNotice(true);
      return;
    }
    router.push(session ? '/admin' : '/admin/login');
  };

  return (
    <View style={[styles.bar, { paddingTop: insets.top, height: 56 + insets.top }]} accessibilityRole="header" accessibilityLabel="미리봄">
      <Pressable onPress={onPress} accessibilityRole="link" accessibilityLabel="미리봄 관리자 화면" style={styles.brand}>
        <Image source={require('@/../assets/citizen/symbol.svg')} style={styles.symbol} contentFit="contain" accessibilityLabel="" />
        <Image source={require('@/../assets/citizen/logo.svg')} style={styles.logo} contentFit="contain" accessibilityLabel="" />
      </Pressable>
      {notice ? (
        <View style={[styles.notice, { top: 56 + insets.top + 8 }]} pointerEvents="none" accessibilityRole="alert" accessibilityLiveRegion="polite">
          <Text variant="caption" color={color.white}>지원하지 않는 페이지 입니다</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, backgroundColor: color.navy900, zIndex: 10 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  symbol: { width: 29.5, height: 28 },
  logo: { width: 66, height: 22.4 },
  notice: { position: 'absolute', left: 24, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.md, backgroundColor: color.navy900 },
});
