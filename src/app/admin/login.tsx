import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';

import { Logo } from '@/components/Logo';
import { useAdminUi } from '@/hooks/useAdminUi';
import { Text } from '@/components/Text';
import { ApiError, login } from '@/lib/api';
import { getLastLogoutReason, useSession } from '@/lib/session';
import { admin, color, font, adminRadius } from '@/theme/tokens';

// 왼쪽 패널 사진 위에 깔리는 남색 그라데이션 (Figma photo overlay): 글자가 잘 읽히게 위쪽을 짙게, 아래쪽을 옅게
const PHOTO_OVERLAY =
  'linear-gradient(to bottom, rgba(27,47,74,0.82) 0%, rgba(27,47,74,0.8) 42%, rgba(27,47,74,0.7) 68%, rgba(27,47,74,0.38) 86%, rgba(27,47,74,0.55) 100%)';
const overlayStyle = (Platform.OS === 'web' ? { backgroundImage: PHOTO_OVERLAY } : { experimental_backgroundImage: PHOTO_OVERLAY }) as object;

function errorMessage(e: unknown) {
  if (e instanceof ApiError) {
    if (e.status === 0) return '서버에 연결할 수 없습니다. 네트워크를 확인한 뒤 다시 시도해 주세요.';
    if (e.status === 400 || e.status === 401 || e.status === 422) return '아이디 또는 비밀번호가 맞지 않습니다.';
    return '로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.';
  }
  return '로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.';
}

// A1 로그인: 아이디·비밀번호만 받는다 (소속 기관 선택 없음, 권한은 서버가 계정 기준으로 정함)
export default function Login() {
  useAdminUi();
  const { width } = useWindowDimensions();
  const narrow = width < admin.breakpoint;
  const session = useSession();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [expired] = useState(() => {
    const r = getLastLogoutReason();
    return r === 'expired' || r === 'unauthorized';
  });

  if (session) return <Redirect href="/admin" />;

  async function submit() {
    if (busy) return;
    if (!username.trim() || !password) {
      setError('아이디와 비밀번호를 입력해 주세요.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await login({ username: username.trim(), password });
      router.replace('/admin');
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  const brand = (
    <View style={[styles.panel, narrow ? styles.panelNarrow : styles.panelWide]}>
      {narrow ? null : (
        <>
          <Image source={require('@/../assets/admin/login-photo.png')} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel="" />
          <View style={[StyleSheet.absoluteFill, overlayStyle]} pointerEvents="none" />
        </>
      )}
      <Logo onDark />
      {narrow ? null : (
        <View style={styles.copy}>
          <Text variant="caption" color="#A6D8F4">BEYOND ONLINE MONITORING</Text>
          <Text variant="display" color={color.white} style={styles.headline}>
            {'사람이 몰리기 전,\n온라인 관심을\n먼저 봅니다.'}
          </Text>
          <Text variant="bodySmall" color="#DDE3E9">
            부산에서 갑자기 관심이 몰리는 장소를 사람이 몰리기 전에 알려 드립니다. 판정은 매일 07:00에 나옵니다.
          </Text>
        </View>
      )}
      {narrow ? null : (
        <Text variant="caption" color="#A6B4C4">부산시 재난안전과, 구·군청, 시설 관리기관이 사용합니다.</Text>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView style={[styles.root, narrow && styles.rootNarrow]}>
      {brand}
      <ScrollView style={styles.formSide} contentContainerStyle={styles.formScroll} keyboardShouldPersistTaps="handled">
        <View style={styles.form}>
          <Text variant="heading" accessibilityRole="header">로그인</Text>
          <Text variant="bodySmall" color={color.textMuted}>기관 계정으로 접속합니다.</Text>

          {expired && !error ? (
            <View style={styles.notice} accessibilityRole="alert">
              <Text variant="bodySmall" color={color.sky700}>
                로그인한 지 오래되어 자동으로 로그아웃되었습니다. 다시 로그인해 주십시오.
              </Text>
            </View>
          ) : null}

          <Text variant="caption" color={color.textMuted} style={styles.label}>아이디</Text>
          <TextInput
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            placeholder="busan.safety01"
            placeholderTextColor={color.gray400}
            accessibilityLabel="아이디"
            returnKeyType="next"
            style={styles.input}
          />

          <Text variant="caption" color={color.textMuted} style={styles.label}>비밀번호</Text>
          <View style={[styles.input, styles.pwRow, error ? styles.inputError : null]}>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!show}
              autoCapitalize="none"
              autoComplete="current-password"
              placeholder="비밀번호 입력"
              placeholderTextColor={color.gray400}
              accessibilityLabel="비밀번호"
              returnKeyType="go"
              onSubmitEditing={submit}
              style={styles.pwInput}
            />
            <Pressable
              onPress={() => setShow((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel={show ? '비밀번호 숨기기' : '비밀번호 보기'}
              hitSlop={8}
            >
              <Text variant="caption" color={color.sky700}>{show ? '숨기기' : '보기'}</Text>
            </Pressable>
          </View>
          {error ? (
            <Text variant="caption" color="#A93320" style={styles.error} accessibilityRole="alert">{error}</Text>
          ) : null}

          <Pressable
            onPress={submit}
            disabled={busy}
            accessibilityRole="button"
            accessibilityState={{ busy, disabled: busy }}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          >
            <Text variant="name">{busy ? '로그인하는 중입니다' : '로그인'}</Text>
          </Pressable>

          <Pressable onPress={() => setError('비밀번호 찾기는 소속 기관 관리자에게 문의해 주십시오.')} accessibilityRole="link">
            <Text variant="bodySmall" color={color.sky700}>비밀번호 찾기</Text>
          </Pressable>

          <View style={styles.divider} />
          <Text variant="bodySmall" style={styles.bold}>기관 계정이 없으신가요?</Text>
          <Text variant="bodySmall" color={color.textMuted}>계정은 기관 단위로 발급됩니다. 부산시 담당 부서에 발급을 요청해 주십시오.</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row', backgroundColor: color.white },
  rootNarrow: { flexDirection: 'column' },
  panel: { backgroundColor: color.navy900, padding: 48, overflow: 'hidden' },
  panelWide: { width: admin.loginPanelWidth, maxWidth: '45%', justifyContent: 'space-between' },
  panelNarrow: { paddingVertical: 8, paddingHorizontal: 24 },
  copy: { gap: 16 },
  headline: { fontSize: 36, lineHeight: 48 },
  formSide: { flex: 1, backgroundColor: color.sky50 },
  formScroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  form: { width: '100%', maxWidth: admin.formWidth, gap: 4 },
  notice: { marginTop: 12, padding: 12, borderRadius: adminRadius.md, backgroundColor: color.sky50, borderWidth: 1, borderColor: color.sky300 },
  label: { marginTop: 16 },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: adminRadius.md,
    borderWidth: 1,
    borderColor: color.gray200,
    backgroundColor: color.white,
    fontFamily: font.regular,
    fontSize: 15,
    color: color.navy900,
  },
  inputError: { borderColor: '#E0533D' },
  pwRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pwInput: { flex: 1, minHeight: 46, fontFamily: font.regular, fontSize: 15, color: color.navy900 },
  error: { marginTop: 4 },
  button: {
    marginTop: 20,
    marginBottom: 12,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: adminRadius.md,
    backgroundColor: color.sky300,
  },
  pressed: { opacity: 0.8 },
  divider: { height: 1, backgroundColor: color.gray200, marginVertical: 16 },
  bold: { fontFamily: font.bold },
});
