import { EmptyState } from "@/components/shared/page-state";

type PlaceholderPageProps = {
  title: string;
  description: string;
};

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <section className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted">Módulo planejado — implementação incremental por fase.</p>
      </header>
      <EmptyState title="Em construção" description={description} />
    </section>
  );
}
