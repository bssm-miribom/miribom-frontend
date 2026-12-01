import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { Text } from '@/components/Text';
import { color, tabBarHeight } from '@/theme/tokens';

const ICONS: Record<string, IconName> = { index: 'home', search: 'searchTab', map: 'map' };

export function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View style={[styles.bar, { height: tabBarHeight + insets.bottom, paddingBottom: insets.bottom }]}>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const label = descriptors[route.key].options.title ?? route.name;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            onPress={() => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            }}
            style={styles.item}
          >
            <View style={[styles.pill, focused && styles.pillActive]}>
              <Icon name={ICONS[route.name] ?? 'home'} />
            </View>
            <Text variant={focused ? 'captionBold' : 'caption'} color={focused ? color.navy900 : color.gray500}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: color.white, borderTopWidth: 1, borderTopColor: color.gray200 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 44, paddingVertical: 6 },
  pill: { width: 56, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  pillActive: { backgroundColor: color.sky50 },
});
