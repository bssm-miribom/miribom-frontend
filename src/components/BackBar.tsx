import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';

// 뒤로 가기. 기록이 없으면(주소로 바로 들어온 경우) 홈으로
export function BackBar() {
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      accessibilityRole="button"
      accessibilityLabel="뒤로"
      style={({ hovered }: { hovered?: boolean }) => [styles.back, hovered && styles.hover]}
    >
      {/* 글자 꺾쇠는 줄 높이가 달라 어긋나므로 아이콘을 뒤집어 가운데에 맞춘다 */}
      <View style={styles.chev}>
        <Icon name="chevron" />
      </View>
      <Text variant="handLabel">뒤로</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  back: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' },
  hover: { opacity: 0.7 },
  chev: { transform: [{ rotate: '180deg' }] },
});
