import { useEffect } from 'react';
import { Platform } from 'react-native';

// 관리자 화면에 있는 동안 body에 admin-ui 클래스를 붙인다 (public/index.html의 관리자 공통 hover 규칙이 이 클래스를 쓴다)
export function useAdminUi() {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.body.classList.add('admin-ui');
    return () => document.body.classList.remove('admin-ui');
  }, []);
}
