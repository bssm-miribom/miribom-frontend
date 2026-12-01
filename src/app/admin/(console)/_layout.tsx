import { Redirect, Slot } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Sidebar, SIDEBAR_RAIL_WIDTH, SIDEBAR_WIDTH } from '@/components/admin/Sidebar';
import { useAdminUi } from '@/hooks/useAdminUi';
import { useSession } from '@/lib/session';
import { admin, color } from '@/theme/tokens';

const STORAGE_KEY = 'miribom.admin.sidebarRail';

function readRail() {
  try {
    return Platform.OS === 'web' && window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

// 사이드바 가장자리 핸들: 누르면 접고 펴며, 왼쪽으로 끌면 접고 오른쪽으로 끌면 편다
function ResizeHandle({ rail, width, onChange }: { rail: boolean; width: Animated.Value; onChange: (rail: boolean) => void }) {
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dx) < 6) onChange(!rail);
          else if (g.dx < -24) onChange(true);
          else if (g.dx > 24) onChange(false);
        },
      }),
    [rail, onChange],
  );

  const [hover, setHover] = useState(false);
  const hoverProps = Platform.OS === 'web' ? ({ onMouseEnter: () => setHover(true), onMouseLeave: () => setHover(false), dataSet: { hoverfx: 'none' } } as object) : null;

  return (
    <Animated.View
      {...pan.panHandlers}
      {...hoverProps}
      accessibilityRole="button"
      accessibilityLabel={rail ? '사이드바 펼치기' : '사이드바 접기'}
      style={[styles.handle, { left: Animated.subtract(width, 10) as unknown as number }, Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : null]}
    >
      <View style={[styles.handleLine, hover && styles.handleOn]} />
      <View style={[styles.grip, hover && styles.gripOn]}>
        <View style={styles.dot} />
        <View style={styles.dot} />
        <View style={styles.dot} />
      </View>
    </Animated.View>
  );
}

// 관리자 본 화면 틀: 왼쪽 사이드바 + 본문. 로그인하지 않았으면 로그인 화면으로 보낸다
export default function ConsoleLayout() {
  useAdminUi();
  const session = useSession();
  const { width } = useWindowDimensions();
  const compact = width < admin.breakpoint;
  const [rail, setRail] = useState(readRail);
  // 접고 펼 때 너비를 부드럽게 바꾼다. 접을 때는 끝난 뒤에 아이콘만 보이는 모양으로 바꾸고, 펼 때는 바로 펼친 모양으로 두어 너비가 늘며 드러난다
  const [sideW] = useState(() => new Animated.Value(rail ? SIDEBAR_RAIL_WIDTH : SIDEBAR_WIDTH));
  const [railLook, setRailLook] = useState(rail);
  const changeRail = useCallback(
    (next: boolean) => {
      setRail(next);
      if (!next) setRailLook(false);
      Animated.timing(sideW, { toValue: next ? SIDEBAR_RAIL_WIDTH : SIDEBAR_WIDTH, duration: 240, easing: Easing.bezier(0.4, 0, 0.2, 1), useNativeDriver: false }).start(({ finished }) => {
        if (finished && next) setRailLook(true);
      });
    },
    [sideW],
  );

  useEffect(() => {
    try {
      if (Platform.OS === 'web') window.localStorage.setItem(STORAGE_KEY, rail ? '1' : '0');
    } catch {
      // 저장하지 못해도 화면은 그대로 쓴다
    }
  }, [rail]);

  if (!session) return <Redirect href="/admin/login" />;

  return (
    <View style={{ flex: 1, flexDirection: compact ? 'column' : 'row', backgroundColor: color.white }}>
      {compact ? (
        <Sidebar account={session.account} compact />
      ) : (
        <Animated.View style={{ width: sideW, overflow: 'hidden', flexDirection: 'column' }}>
          <Sidebar account={session.account} rail={railLook} fill />
        </Animated.View>
      )}
      <View style={{ flex: 1 }}>
        <Slot />
      </View>
      {compact ? null : <ResizeHandle rail={rail} width={sideW} onChange={changeRail} />}
    </View>
  );
}

const styles = StyleSheet.create({
  handle: { position: 'absolute', top: '50%', marginTop: -70, width: 20, height: 140, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  handleLine: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: '#C9D0D8' },
  grip: { width: 14, height: 90, borderRadius: 7, alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: color.white, borderWidth: 1.5, borderColor: '#C9D0D8' },
  handleOn: { backgroundColor: color.gray400 },
  gripOn: { borderColor: color.gray400, backgroundColor: color.gray50 },
  dot: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: color.gray400 },
});
