import type { ReactNode } from "react";

type PageStateProps = {
  title?: string;
  description?: string;
  /** compat aliases */
  label?: string;
  message?: string;
  action?: ReactNode;
  onRetry?: () => void;
};

export function LoadingState({ title, label, description, message }: PageStateProps) {
  const t = title ?? label ?? "Carregando...";
  const d = description ?? message;
  return (
    <div className="rounded-xl border bg-surface p-6 text-center" role="status" aria-live="polite">
      <p className="text-base font-medium">{t}</p>
      {d ? <p className="mt-2 text-sm text-muted">{d}</p> : null}
    </div>
  );
}

export function EmptyState({ title, label, description, message, action }: PageStateProps) {
  const t = title ?? label ?? "";
  const d = description ?? message ?? "";
  return (
    <div className="rounded-xl border bg-surface p-6 text-center">
      <p className="text-base font-medium">{t}</p>
      {d ? <p className="mt-2 text-sm text-muted">{d}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ title, label, description, message, action, onRetry }: PageStateProps) {
  const t = title ?? label ?? "Algo deu errado";
  const d = description ?? message;
  return (
    <div className="rounded-xl border border-danger/30 bg-surface p-6 text-center" role="alert">
      <p className="text-base font-medium text-danger">{t}</p>
      {d ? <p className="mt-2 text-sm text-muted">{d}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
      {!action && onRetry ? (
        <div className="mt-4">
          <button type="button" onClick={onRetry} className="rounded-md border px-3 py-1.5 text-sm hover:bg-background">
            Tentar novamente
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function SuccessState({ title, label, description, message, action }: PageStateProps) {
  const t = title ?? label ?? "";
  const d = description ?? message ?? "";
  return (
    <div className="rounded-xl border border-success/30 bg-surface p-6 text-center" role="status">
      <p className="text-base font-medium text-success">{t}</p>
      {d ? <p className="mt-2 text-sm text-muted">{d}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
