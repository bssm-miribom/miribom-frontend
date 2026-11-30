import { Redirect, Slot } from 'expo-router';
import { View, useWindowDimensions } from 'react-native';

import { Sidebar } from '@/components/admin/Sidebar';
import { useSession } from '@/lib/session';
import { admin, color } from '@/theme/tokens';

// 관리자 본 화면 틀: 왼쪽 사이드바 + 본문. 로그인하지 않았으면 로그인 화면으로 보낸다
export default function ConsoleLayout() {
  const session = useSession();
  const { width } = useWindowDimensions();
  const compact = width < admin.breakpoint;
  if (!session) return <Redirect href="/admin/login" />;

  return (
    <View style={{ flex: 1, flexDirection: compact ? 'column' : 'row', backgroundColor: color.white }}>
      <Sidebar account={session.account} compact={compact} />
      <View style={{ flex: 1 }}>
        <Slot />
      </View>
    </View>
  );
}
