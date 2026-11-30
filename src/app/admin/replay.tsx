import { Text } from 'react-native';

import { SkeletonScreen as Screen } from '@/components/SkeletonScreen';

// A4 과거 사례 재현 (선택 날짜 07시까지 자료만 사용)
export default function Replay() {
  return (
    <Screen id="A4" title="과거 사례 재현">
      <Text>바로가기: 부캉이 9.19 / 9.20 / 9.21 / 9.22</Text>
    </Screen>
  );
}
