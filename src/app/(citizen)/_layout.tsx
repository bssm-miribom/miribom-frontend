import { Stack } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';

import { paper } from '@/theme/tokens';

// 웹에서는 넓은 화면에서도 폰 폭(최대 480)의 웹앱 틀로 가운데에 보여 준다. 앱(네이티브)은 그대로.
export const CITIZEN_MAX_WIDTH = 480;

export default function CitizenLayout() {
  return (
    <View style={styles.outer}>
      <View style={styles.frame}>
        <Stack screenOptions={{ headerShown: false }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, alignItems: 'center', backgroundColor: Platform.OS === 'web' ? '#E8E9E3' : paper.bg },
  frame: {
    flex: 1,
    width: '100%',
    maxWidth: CITIZEN_MAX_WIDTH,
    backgroundColor: paper.bg,
    ...(Platform.OS === 'web' ? { borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#D5D6CE' } : null),
  },
});
