import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { paper, screenPadding } from '@/theme/tokens';

type Props = { children: ReactNode; header?: ReactNode; bar?: ReactNode; scroll?: boolean };

// 시민 화면 공통 틀: 종이 바탕, 상단 안전영역, 좌우 여백(360 이하 16)
export function Screen({ children, header, bar, scroll = true }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const pad = screenPadding(width);
  const content = <View style={{ paddingHorizontal: pad, paddingBottom: 24 }}>{children}</View>;

  return (
    <View style={[styles.root, { paddingTop: bar ? 0 : insets.top }]}>
      {bar}
      {header ? <View style={{ paddingHorizontal: pad }}>{header}</View> : null}
      {scroll ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: paper.bg },
  scroll: { flexGrow: 1 },
});
