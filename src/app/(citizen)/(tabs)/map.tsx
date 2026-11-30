import { Logo } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';

// C3 지도: 지도 라이브러리가 아직 정해지지 않아 자리만 둔다 (design.md 'C3 지도 화면 구성')
export default function MapTab() {
  return (
    <Screen header={<Logo />}>
      <StateView title="지도를 준비하고 있어요" body="곧 지도에서 장소를 골라 볼 수 있어요" />
    </Screen>
  );
}
