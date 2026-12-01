import { Image } from 'expo-image';
import { router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AdminIcon, type AdminIconName } from '@/components/admin/AdminIcon';
import { Logo } from '@/components/Logo';
import { Text } from '@/components/Text';
import { logout } from '@/lib/api';
import { useFavorites } from '@/lib/favorites';
import type { Account } from '@/lib/api';
import { color, adminRadius } from '@/theme/tokens';

type Href = '/admin' | '/admin/replay' | '/admin/aliases' | '/admin/notices' | '/admin/places' | '/admin/notifications' | '/admin/status';
type Item = { label: string; href: Href; icon: AdminIconName; badge?: string; cityOnly?: boolean };

// 만들어진 메뉴만 보인다. 권한에 따른 숨김은 보기 편하게 하려는 것이고, 실제 권한은 서버가 정한다
const ITEMS: Item[] = [
  { label: '경보 대시보드', href: '/admin', icon: 'dashboard' },
  { label: '과거 사례 재현', href: '/admin/replay', icon: 'replay', badge: '부산시', cityOnly: true },
  { label: '별칭 관리', href: '/admin/aliases', icon: 'alias', badge: '부산시', cityOnly: true },
  { label: '공지 관리', href: '/admin/notices', icon: 'notice', badge: '부산시', cityOnly: true },
  { label: '장소 관리', href: '/admin/places', icon: 'place', badge: '부산시', cityOnly: true },
  { label: '알림 관리', href: '/admin/notifications', icon: 'bell' },
  { label: '운영 현황', href: '/admin/status', icon: 'status', badge: '부산시', cityOnly: true },
];

export const SIDEBAR_WIDTH = 240;
export const SIDEBAR_RAIL_WIDTH = 72;

// compact: 좁은 화면(위쪽 가로 메뉴). rail: 넓은 화면에서 접은 상태(아이콘만 72px)
export function Sidebar({ account, compact, rail, fill }: { account: Account; compact?: boolean; rail?: boolean; fill?: boolean }) {
  const path = usePathname();
  const favorites = useFavorites();
  const items = ITEMS.filter((i) => !i.cityOnly || account.org_type === 'city');
  const narrow = rail && !compact;
  const doLogout = () => void logout().then(() => router.replace('/admin/login'));

  return (
    <View style={[styles.side, compact && styles.sideCompact, narrow && styles.sideRail, fill && styles.fill]}>
      <View style={[styles.logoBand, narrow && styles.logoBandRail]}>
        {narrow ? (
          <Image source={require('@/../assets/citizen/symbol.svg')} style={styles.symbol} contentFit="contain" accessibilityLabel="미리봄" />
        ) : (
          <Logo onDark />
        )}
      </View>
      <View style={[styles.menu, compact && styles.menuCompact, narrow && styles.menuRail]}>
        {compact || narrow ? null : (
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
              accessibilityLabel={i.label}
              accessibilityState={{ selected: active }}
              {...({ dataSet: { hoverfx: 'none' } } as object)}
              style={({ hovered }: { hovered?: boolean }) => [styles.item, narrow && styles.itemRail, hovered && !active && styles.itemHover, active && styles.itemActive]}
            >
              {({ hovered }: { hovered?: boolean }) => (
                <>
                  <View style={styles.itemMain}>
                    <AdminIcon name={i.icon} tint={active ? color.navy900 : color.gray500} play={!!hovered} />
                    {narrow ? null : (
                      <Text variant="bodySmall" style={active ? styles.bold : undefined}>
                        {i.label}
                      </Text>
                    )}
                  </View>
                  {i.badge && !compact && !narrow ? (
                    <Text variant="caption" color={color.textMuted}>
                      {i.badge}
                    </Text>
                  ) : null}
                </>
              )}
            </Pressable>
          );
        })}
      </View>
      {!compact && !narrow && favorites.length ? (
        <View style={styles.menu}>
          <Text variant="caption" color={color.textMuted} style={styles.menuTitle}>즐겨찾기 장소</Text>
          {favorites.map((f) => (
            <Pressable key={f.id} onPress={() => router.navigate({ pathname: '/admin/place/[id]', params: { id: f.id } })} accessibilityRole="link" style={styles.item}>
              <View style={styles.itemMain}>
                <AdminIcon name="star" size={16} tint={color.sky500} filled />
                <Text variant="bodySmall">{f.name}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}
      {compact ? null : <View style={styles.spacer} />}
      {narrow ? (
        <View style={styles.accountRail}>
          <Pressable onPress={doLogout} accessibilityRole="button" accessibilityLabel={`${account.username} 로그아웃`} style={styles.avatar}>
            <Text variant="caption" color={color.white} style={styles.bold}>
              {account.username.slice(0, 1).toUpperCase()}
            </Text>
          </Pressable>
          <Pressable onPress={doLogout} accessibilityRole="button" accessibilityLabel="로그아웃" hitSlop={8}>
            <AdminIcon name="logout" size={16} tint={color.gray500} />
          </Pressable>
        </View>
      ) : (
        <View style={[styles.account, compact && styles.accountCompact]}>
          <View>
            <Text variant="bodySmall" style={styles.bold}>
              {account.username}
            </Text>
            <Text variant="caption" color={color.textMuted}>
              {account.org_name}
            </Text>
          </View>
          <Pressable onPress={doLogout} accessibilityRole="button" hitSlop={8}>
            <Text variant="caption" color={color.sky700}>
              로그아웃
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  side: { width: SIDEBAR_WIDTH, backgroundColor: color.gray50, borderRightWidth: 1, borderRightColor: color.gray200 },
  sideCompact: { width: '100%', borderRightWidth: 0, borderBottomWidth: 1, borderBottomColor: color.gray200 },
  sideRail: { width: SIDEBAR_RAIL_WIDTH },
  fill: { flex: 1 },
  logoBand: { height: 56, justifyContent: 'center', paddingHorizontal: 20, backgroundColor: color.navy900 },
  logoBandRail: { alignItems: 'center', paddingHorizontal: 0 },
  symbol: { width: 29.5, height: 28 },
  menu: { padding: 12, gap: 4 },
  menuCompact: { flexDirection: 'row', flexWrap: 'wrap' },
  menuRail: { alignItems: 'center', paddingTop: 16 },
  menuTitle: { paddingHorizontal: 8, paddingVertical: 4 },
  item: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, borderRadius: adminRadius.md },
  itemRail: { width: 48, justifyContent: 'center', paddingHorizontal: 0 },
  itemMain: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  itemActive: { backgroundColor: color.sky50 },
  itemHover: { backgroundColor: color.gray100 },
  bold: { fontWeight: '700' },
  spacer: { flex: 1 },
  account: { margin: 12, padding: 12, gap: 8, borderRadius: adminRadius.lg, backgroundColor: color.white, borderWidth: 1, borderColor: color.gray200 },
  accountCompact: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', margin: 12, marginTop: 0 },
  accountRail: { alignItems: 'center', gap: 12, paddingBottom: 20 },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: color.navy900 },
});
