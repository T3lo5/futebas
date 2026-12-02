import type { ReactNode } from "react";

type PageStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

export function LoadingState({ title = "Carregando...", description }: Partial<PageStateProps>) {
  return (
    <div className="rounded-xl border bg-surface p-6 text-center" role="status" aria-live="polite">
      <p className="text-base font-medium">{title}</p>
      {description ? <p className="mt-2 text-sm text-muted">{description}</p> : null}
    </div>
  );
}

export function EmptyState({ title, description, action }: PageStateProps) {
  return (
    <div className="rounded-xl border bg-surface p-6 text-center">
      <p className="text-base font-medium">{title}</p>
      <p className="mt-2 text-sm text-muted">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ title, description, action }: PageStateProps) {
  return (
    <div className="rounded-xl border border-danger/30 bg-surface p-6 text-center" role="alert">
      <p className="text-base font-medium text-danger">{title}</p>
      <p className="mt-2 text-sm text-muted">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function SuccessState({ title, description, action }: PageStateProps) {
  return (
    <div className="rounded-xl border border-success/30 bg-surface p-6 text-center" role="status">
      <p className="text-base font-medium text-success">{title}</p>
      <p className="mt-2 text-sm text-muted">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
