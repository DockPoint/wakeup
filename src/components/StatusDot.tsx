
export type Status = 'idle' | 'online' | 'offline' | 'waking';

export default function StatusDot({ status }: { status: Status }) {
  return <span className={`status-dot ${status}`} title={status} />;
}
