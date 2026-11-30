import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/Text';

// 뒤로 가기. 기록이 없으면(주소로 바로 들어온 경우) 홈으로
export function BackBar() {
  return (
    <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} accessibilityRole="button" accessibilityLabel="뒤로" style={styles.back}>
      <Text variant="handLabel">‹ 뒤로</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({ back: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' } });
