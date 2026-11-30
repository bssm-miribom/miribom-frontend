import { StateView } from '@/components/StateView';

// 오류 안내. 인터넷이 끊긴 경우(서버에 연결할 수 없음)는 따로 안내한다
export function ErrorState({ message, what, onRetry }: { message: string; what: string; onRetry: () => void }) {
  const offline = message.includes('연결할 수 없');
  return (
    <StateView
      title={offline ? '인터넷에 연결되어 있지 않아요' : `${what}를 불러오지 못했어요`}
      body={offline ? '연결을 확인한 뒤 다시 시도해 주세요.' : '잠시 후 다시 시도해 주세요. 계속 안 되면 나중에 다시 확인해 주세요.'}
      action={{ label: '다시 시도', onPress: onRetry }}
    />
  );
}
