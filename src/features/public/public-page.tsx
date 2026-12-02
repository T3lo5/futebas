import { useMemo } from "react";
import { ErrorState, LoadingState } from "@/components/shared/page-state";

const POSITION_LABELS: Record<string, string> = {
  goleiro: "Goleiro",
  zagueiro: "Zagueiro",
  lateral: "Lateral",
  meia: "Meia",
  atacante: "Atacante",
};
import {
  usePublicAssignments,
  usePublicAttendance,
  usePublicNextRound,
  usePublicPlayers,
  usePublicScorers,
  usePublicTeams,
} from "./use-public";

const STATUS_LABELS: Record<string, string> = {
  draft: "Em preparação",
  attendance_closed: "Presença fechada",
  draw_confirmed: "Times confirmados",
  completed: "Concluída",
};

function formatDate(dateStr: string) {
  const d = new Date(dateStr + "T12:00:00");
  return d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" });
}

function formatTime(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export function PublicPage() {
  const nextRound = usePublicNextRound();
  const roundId = nextRound.data?.id;
  const teams = usePublicTeams(roundId);
  const attendance = usePublicAttendance(roundId);
  const assignments = usePublicAssignments(roundId);
  const players = usePublicPlayers();
  const scorers = usePublicScorers();

  const playerById = useMemo(() => new Map(players.data?.map((p) => [p.id, p]) ?? []), [players.data]);

  const teamRosters = useMemo(() => {
    if (!teams.data?.length || !assignments.data?.length) return [];
    return teams.data.map((t, idx) => {
      const roster = assignments.data!
        .filter((a) => a.team_index === idx)
        .map((a) => ({ ...a, player: playerById.get(a.player_id) }))
        .filter((a) => a.player);
      return { team: t, roster };
    });
  }, [teams.data, assignments.data, playerById]);

  const isLoading = nextRound.isLoading;
  const error = nextRound.error;

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <header className="border-b bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">Futebas</p>
            <h1 className="text-xl font-semibold tracking-tight">Consulta pública</h1>
          </div>
          <a href="/login" className="text-sm text-muted underline-offset-4 hover:underline">Área interna</a>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        {isLoading ? <LoadingState title="Carregando..." description="Buscando informações públicas." /> : null}
        {error ? <ErrorState title="Erro ao carregar" description="Não foi possível buscar dados públicos." /> : null}

        {!isLoading && !error ? (
          <>
            <section className="rounded-2xl border bg-surface p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted">Próxima rodada</p>
              {nextRound.data ? (
                <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-2xl font-semibold">{formatDate(nextRound.data.round_date)}</p>
                    <p className="text-sm text-muted">{formatTime(nextRound.data.round_date)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">
                      {STATUS_LABELS[nextRound.data.status] ?? nextRound.data.status}
                    </span>
                    <span className="text-sm text-muted">{attendance.data ?? 0} confirmados</span>
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-sm text-muted">Nenhuma rodada programada no momento.</p>
              )}
            </section>

            {teamRosters.length > 0 ? (
              <section className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-muted">Times confirmados</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {teamRosters.map(({ team, roster }) => (
                    <div key={team.id} className="rounded-xl border bg-surface p-4">
                      <div className="flex items-center gap-2">
                        <span className="inline-block size-3 rounded-full" style={{ backgroundColor: team.color ?? "#6b7280" }} />
                        <p className="font-medium">{team.name}</p>
                        <span className="ml-auto text-xs text-muted">{roster.filter((r) => !r.is_reserve).length}</span>
                      </div>
                      <ul className="mt-3 space-y-1 text-sm">
                        {roster.map((r) => (
                          <li key={r.player_id} className={r.is_reserve ? "text-muted" : ""}>
                            {r.player!.display_name}
                            {r.is_reserve ? <span className="ml-1 text-xs">(reserva)</span> : null}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            <section className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border bg-surface p-4">
                <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-muted">Artilharia</h2>
                {scorers.isLoading ? <p className="mt-3 text-sm text-muted">Carregando...</p> : null}
                {!scorers.isLoading && (scorers.data?.length ?? 0) === 0 ? (
                  <p className="mt-3 text-sm text-muted">Nenhum gol registrado ainda.</p>
                ) : null}
                {scorers.data?.length ? (
                  <ol className="mt-3 space-y-2">
                    {scorers.data.map((s, i) => (
                      <li key={s.player_id} className="flex items-center justify-between text-sm">
                        <span>
                          <span className="mr-2 inline-block w-5 text-muted">{i + 1}.</span>
                          {s.display_name}
                        </span>
                        <span className="font-medium">{s.goals}</span>
                      </li>
                    ))}
                  </ol>
                ) : null}
              </div>

              <div className="rounded-xl border bg-surface p-4">
                <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-muted">Jogadores ativos</h2>
                {players.isLoading ? <p className="mt-3 text-sm text-muted">Carregando...</p> : null}
                {players.data?.length ? (
                  <ul className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
                    {players.data.map((p) => (
                      <li key={p.id} className="flex justify-between gap-2">
                        <span className="truncate">{p.display_name}</span>
                        <span className="shrink-0 text-xs text-muted">
                          {POSITION_LABELS[p.primary_position] ?? p.primary_position}
                          {p.is_goalkeeper ? " · GOL" : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </section>

            <footer className="border-t pt-4 text-center text-xs text-muted">
              Dados esportivos públicos. Informações financeiras e pessoais não são exibidas.
            </footer>
          </>
        ) : null}
      </div>
    </main>
  );
}
