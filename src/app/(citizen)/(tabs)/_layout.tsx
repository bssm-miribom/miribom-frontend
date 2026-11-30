import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/components/TabBar';

// 하단 탭 3개: 홈 · 검색 · 지도
export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: '홈' }} />
      <Tabs.Screen name="search" options={{ title: '검색' }} />
      <Tabs.Screen name="map" options={{ title: '지도' }} />
    </Tabs>
  );
}
