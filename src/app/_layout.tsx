import { Gaegu_700Bold } from '@expo-google-fonts/gaegu';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { useFonts } from 'expo-font';

import { restoreSession } from '@/lib/session';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Pretendard_400Regular: require('@/../assets/fonts/Pretendard-Regular.otf'),
    Pretendard_700Bold: require('@/../assets/fonts/Pretendard-Bold.otf'),
    Paperlogy_700Bold: require('@/../assets/fonts/Paperlogy-7Bold.ttf'),
    Gaegu_700Bold,
  });
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    // 관리자 화면이 로그인 여부를 보기 전에 저장된 세션부터 복원 (안 하면 새로고침 때 로그인 화면으로 튕기고 보던 주소를 잃음)
    restoreSession().finally(() => setSessionReady(true));
  }, []);

  const ready = (fontsLoaded || !!fontError) && sessionReady;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;
  return <Stack screenOptions={{ headerShown: false }} />;
}
