import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { color } from '@/theme/tokens';

type Props = { title: string; body?: string; action?: { label: string; onPress: () => void } };

// 비어 있음·오류·불러오는 중 안내. 이유와 다음 행동을 같이 적는다
export function StateView({ title, body, action }: Props) {
  return (
    <View style={styles.box} accessibilityRole="alert">
      <Image source={require('@/../assets/images/shark.png')} style={styles.shark} contentFit="contain" accessibilityLabel="" />
      <Text variant="handTitle" style={styles.center}>
        {title}
      </Text>
      {body ? (
        <Text color={color.textMuted} style={styles.center}>
          {body}
        </Text>
      ) : null}
      {action ? <Button label={action.label} onPress={action.onPress} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: 12, paddingVertical: 64, paddingHorizontal: 8 },
  center: { textAlign: 'center' },
  shark: { width: 104, height: 104 },
});
