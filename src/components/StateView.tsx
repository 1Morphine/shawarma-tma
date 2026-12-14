export function LoadingState({ label = 'Загрузка…' }: { label?: string }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <div className="skeleton-grid" aria-hidden="true">
        <div className="skeleton-card" />
        <div className="skeleton-card" />
        <div className="skeleton-card" />
        <div className="skeleton-card" />
      </div>
      <p className="state-hint">{label}</p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="state-box" role="alert">
      <p className="state-error">{message}</p>
      <button type="button" className="btn-secondary" onClick={onRetry}>
        Повторить
      </button>
    </div>
  );
}
