import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';
import { useSession } from '@/lib/session';
import { color, adminRadius } from '@/theme/tokens';

// 관리자 메뉴 화면 공통 틀: 제목, 설명, 본문. onlyCity면 부산시 계정만 본다 (실제 권한은 서버가 정함)
export function AdminPage({ title, lead, onlyCity, children }: { title: string; lead?: string; onlyCity?: boolean; children: ReactNode }) {
  const session = useSession();
  const denied = onlyCity && session && session.account.org_type !== 'city';
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text variant="display" accessibilityRole="header">{title}</Text>
      {lead ? <Text color={color.textMuted}>{lead}</Text> : null}
      {denied ? <Text color={color.textMuted}>이 메뉴는 부산시 계정만 사용할 수 있습니다.</Text> : children}
    </ScrollView>
  );
}

export function Panel({ title, children, right }: { title?: string; children: ReactNode; right?: ReactNode }) {
  return (
    <View style={styles.panel}>
      {title || right ? (
        <View style={styles.head}>
          {title ? <Text variant="name">{title}</Text> : <View />}
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function Empty({ children }: { children: string }) {
  return <Text variant="bodySmall" color={color.textMuted}>{children}</Text>;
}

const styles = StyleSheet.create({
  page: { padding: 24, gap: 16 },
  panel: { padding: 20, gap: 12, borderRadius: adminRadius.lg, borderWidth: 1, borderColor: color.gray200, backgroundColor: color.white },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
