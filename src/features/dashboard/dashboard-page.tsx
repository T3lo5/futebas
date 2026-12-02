import { Link } from "react-router";
import { ErrorState, LoadingState } from "@/components/shared/page-state";
import { usePlayers } from "@/features/players/use-players";

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border bg-surface p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight">{value}</p>
    </div>
  );
}

export function DashboardPage() {
  const { data: players, isLoading, isError, error, refetch } = usePlayers();

  const active = players?.filter((p) => p.isActive).length ?? 0;
  const inactive = players?.filter((p) => !p.isActive).length ?? 0;
  const goalkeepers = players?.filter((p) => p.isActive && p.isGoalkeeper).length ?? 0;

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Início</h1>
        <p className="text-sm text-muted">Resumo administrativo e atalhos.</p>
      </header>

      {isLoading ? <LoadingState description="Carregando resumo." /> : null}
      {isError ? (
        <ErrorState
          title="Não foi possível carregar o resumo"
          description={error instanceof Error ? error.message : "Tente novamente."}
          action={
            <button
              type="button"
              className="rounded-lg border px-4 py-2 text-sm"
              onClick={() => void refetch()}
            >
              Tentar novamente
            </button>
          }
        />
      ) : null}

      {!isLoading && !isError ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard label="Jogadores ativos" value={active} />
            <StatCard label="Inativos" value={inactive} />
            <StatCard label="Goleiros ativos" value={goalkeepers} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              to="/jogadores"
              className="rounded-xl border bg-surface p-4 hover:border-brand/40"
            >
              <p className="font-medium">Gerenciar jogadores</p>
              <p className="mt-1 text-sm text-muted">Cadastrar, editar, inativar e filtrar.</p>
            </Link>
            <Link to="/rodada" className="rounded-xl border bg-surface p-4 hover:border-brand/40">
              <p className="font-medium">Rodada</p>
              <p className="mt-1 text-sm text-muted">
                Presença e sorteio serão implementados na Fase 2.
              </p>
            </Link>
          </div>
        </>
      ) : null}
    </section>
  );
}
