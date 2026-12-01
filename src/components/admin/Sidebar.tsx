import { router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Logo } from '@/components/Logo';
import { Text } from '@/components/Text';
import { logout } from '@/lib/api';
import { useFavorites } from '@/lib/favorites';
import type { Account } from '@/lib/api';
import { color, radius } from '@/theme/tokens';

type Href = '/admin' | '/admin/replay' | '/admin/aliases' | '/admin/notices' | '/admin/places' | '/admin/notifications' | '/admin/status';
type Item = { label: string; href: Href; badge?: string; cityOnly?: boolean };

// 만들어진 메뉴만 보인다. 권한에 따른 숨김은 보기 편하게 하려는 것이고, 실제 권한은 서버가 정한다
const ITEMS: Item[] = [
  { label: '경보 대시보드', href: '/admin' },
  { label: '과거 사례 재현', href: '/admin/replay', badge: '부산시', cityOnly: true },
  { label: '별칭 관리', href: '/admin/aliases', badge: '부산시', cityOnly: true },
  { label: '공지 관리', href: '/admin/notices', badge: '부산시', cityOnly: true },
  { label: '장소 관리', href: '/admin/places', badge: '부산시', cityOnly: true },
  { label: '알림 관리', href: '/admin/notifications' },
  { label: '운영 현황', href: '/admin/status', badge: '부산시', cityOnly: true },
];

export function Sidebar({ account, compact }: { account: Account; compact?: boolean }) {
  const path = usePathname();
  const favorites = useFavorites();
  const items = ITEMS.filter((i) => !i.cityOnly || account.org_type === 'city');

  return (
    <View style={[styles.side, compact && styles.sideCompact]}>
      <View style={styles.logoBand}>
        <Logo onDark />
      </View>
      <View style={[styles.menu, compact && styles.menuCompact]}>
        {compact ? null : (
          <Text variant="caption" color={color.textMuted} style={styles.menuTitle}>
            메뉴
          </Text>
        )}
        {items.map((i) => {
          const active = path === i.href;
          return (
            <Pressable
              key={i.href}
              onPress={() => router.navigate(i.href)}
              accessibilityRole="link"
              accessibilityState={{ selected: active }}
              style={[styles.item, active && styles.itemActive]}
            >
              <Text variant="bodySmall" style={active ? styles.bold : undefined}>
                {i.label}
              </Text>
              {i.badge && !compact ? (
                <Text variant="caption" color={color.textMuted}>
                  {i.badge}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      {!compact && favorites.length ? (
        <View style={styles.menu}>
          <Text variant="caption" color={color.textMuted} style={styles.menuTitle}>즐겨찾기 장소</Text>
          {favorites.map((f) => (
            <Pressable key={f.id} onPress={() => router.navigate({ pathname: '/admin/place/[id]', params: { id: f.id } })} accessibilityRole="link" style={styles.item}>
              <Text variant="bodySmall">★ {f.name}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {compact ? null : <View style={styles.spacer} />}
      <View style={[styles.account, compact && styles.accountCompact]}>
        <View>
          <Text variant="bodySmall" style={styles.bold}>
            {account.username}
          </Text>
          <Text variant="caption" color={color.textMuted}>
            {account.org_name}
          </Text>
        </View>
        <Pressable onPress={() => void logout().then(() => router.replace('/admin/login'))} accessibilityRole="button" hitSlop={8}>
          <Text variant="caption" color={color.sky700}>
            로그아웃
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  side: { width: 240, backgroundColor: color.gray50, borderRightWidth: 1, borderRightColor: color.gray200 },
  sideCompact: { width: '100%', borderRightWidth: 0, borderBottomWidth: 1, borderBottomColor: color.gray200 },
  logoBand: { height: 56, justifyContent: 'center', paddingHorizontal: 20, backgroundColor: color.navy900 },
  menu: { padding: 12, gap: 4 },
  menuCompact: { flexDirection: 'row', flexWrap: 'wrap' },
  menuTitle: { paddingHorizontal: 8, paddingVertical: 4 },
  item: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, borderRadius: radius.md },
  itemActive: { backgroundColor: color.sky50 },
  bold: { fontWeight: '700' },
  spacer: { flex: 1 },
  account: { margin: 12, padding: 12, gap: 8, borderRadius: radius.lg, backgroundColor: color.white, borderWidth: 1, borderColor: color.gray200 },
  accountCompact: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', margin: 12, marginTop: 0 },
});
