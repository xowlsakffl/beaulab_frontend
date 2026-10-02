type Connection = {
  bind: (event: string, callback: (event: { current: string }) => void) => void;
  unbind: (event: string, callback: (event: { current: string }) => void) => void;
};
type Channel = {
  subscribed: (callback: () => void) => unknown;
  error: (callback: () => void) => unknown;
};

/** 소켓 연결뿐 아니라 채널 인가·구독까지 성공해야 폴링을 멈춘다. */
export function watchSubscription(connection: Connection, channel: Channel, onReady: (ready: boolean) => void) {
  let disposed = false;
  const publish = (ready: boolean) => {
    if (!disposed) onReady(ready);
  };
  const changed = ({ current }: { current: string }) => {
    if (current !== "connected") publish(false);
  };
  channel.subscribed(() => publish(true));
  channel.error(() => publish(false));
  connection.bind("state_change", changed);
  return () => {
    disposed = true;
    connection.unbind("state_change", changed);
  };
}
