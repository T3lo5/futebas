import { useMemo, useState } from "react";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/page-state";
import { PLAYER_POSITIONS, PLAYER_POSITION_LABELS, type Player } from "@/domain/players/types";
import { cn } from "@/lib/utils/cn";
import type { PlayerInputSchema } from "@/domain/players/validation";
import { PlayerForm } from "./player-form";
import { useCreatePlayer, usePlayers, useSetPlayerActive, useUpdatePlayer } from "./use-players";

type StatusFilter = "all" | "active" | "inactive";

export function PlayersPage() {
  const { data: players, isLoading, isError, error, refetch } = usePlayers();
  const createPlayer = useCreatePlayer();
  const updatePlayer = useUpdatePlayer();
  const setPlayerActive = useSetPlayerActive();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("active");
  const [positionFilter, setPositionFilter] = useState<string>("all");
  const [goalkeeperOnly, setGoalkeeperOnly] = useState(false);
  const [editing, setEditing] = useState<Player | null | "new">(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (players ?? []).filter((p) => {
      if (statusFilter === "active" && !p.isActive) return false;
      if (statusFilter === "inactive" && p.isActive) return false;
      if (
        positionFilter !== "all" &&
        p.primaryPosition !== positionFilter &&
        !p.secondaryPositions.includes(positionFilter as Player["primaryPosition"])
      )
        return false;
      if (goalkeeperOnly && !p.isGoalkeeper) return false;
      if (q) {
        const hay = `${p.name} ${p.nickname ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [players, search, statusFilter, positionFilter, goalkeeperOnly]);

  const handleCreate = async (values: PlayerInputSchema) => {
    setSubmitError(null);
    try {
      await createPlayer.mutateAsync(values);
      setEditing(null);
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Erro ao cadastrar jogador.");
    }
  };

  const handleUpdate = async (values: PlayerInputSchema) => {
    if (!editing || editing === "new") return;
    setSubmitError(null);
    try {
      await updatePlayer.mutateAsync({ id: editing.id, input: values });
      setEditing(null);
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Erro ao salvar jogador.");
    }
  };

  const handleToggleActive = async (player: Player) => {
    const next = !player.isActive;
    const ok = window.confirm(
      next
        ? `Reativar ${player.name}?`
        : `Inativar ${player.name}? Jogadores inativos não entram em novas rodadas.`,
    );
    if (!ok) return;
    try {
      await setPlayerActive.mutateAsync({ id: player.id, isActive: next });
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Erro ao atualizar status.");
    }
  };

  return (
    <section className="space-y-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Jogadores</h1>
          <p className="text-sm text-muted">Cadastro, posições, nível e status.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSubmitError(null);
            setEditing("new");
          }}
          className="rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-strong"
        >
          Novo jogador
        </button>
      </header>

      {editing ? (
        <div className="rounded-xl border bg-surface p-4 sm:p-6">
          <h2 className="mb-4 text-lg font-semibold">
            {editing === "new" ? "Cadastrar jogador" : `Editar ${editing.name}`}
          </h2>
          <PlayerForm
            initialPlayer={editing === "new" ? null : editing}
            onSubmit={editing === "new" ? handleCreate : handleUpdate}
            onCancel={() => {
              setEditing(null);
              setSubmitError(null);
            }}
            isSubmitting={createPlayer.isPending || updatePlayer.isPending}
            submitError={submitError}
          />
        </div>
      ) : null}

      <div className="grid gap-3 rounded-xl border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5 lg:col-span-2">
          <label className="text-sm font-medium" htmlFor="search">
            Buscar
          </label>
          <input
            id="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nome ou apelido"
            className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="status">
            Status
          </label>
          <select
            id="status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
          >
            <option value="active">Ativos</option>
            <option value="inactive">Inativos</option>
            <option value="all">Todos</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="position">
            Posição
          </label>
          <select
            id="position"
            value={positionFilter}
            onChange={(e) => setPositionFilter(e.target.value)}
            className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
          >
            <option value="all">Todas</option>
            {PLAYER_POSITIONS.map((pos) => (
              <option key={pos} value={pos}>
                {PLAYER_POSITION_LABELS[pos]}
              </option>
            ))}
          </select>
        </div>
        <label className="inline-flex min-h-11 items-center gap-2 text-sm sm:col-span-2 lg:col-span-4">
          <input
            type="checkbox"
            checked={goalkeeperOnly}
            onChange={(e) => setGoalkeeperOnly(e.target.checked)}
          />
          Somente goleiros
        </label>
      </div>

      {isLoading ? <LoadingState description="Carregando jogadores." /> : null}
      {isError ? (
        <ErrorState
          title="Não foi possível carregar jogadores"
          description={
            error instanceof Error ? error.message : "Verifique sua conexão e tente novamente."
          }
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

      {!isLoading && !isError && filtered.length === 0 ? (
        <EmptyState
          title="Nenhum jogador encontrado"
          description={
            players?.length
              ? "Ajuste os filtros ou busca."
              : "Cadastre o primeiro jogador para começar."
          }
        />
      ) : null}

      {!isLoading && !isError && filtered.length > 0 ? (
        <div className="grid gap-3">
          {filtered.map((player) => (
            <article key={player.id} className="rounded-xl border bg-surface p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold">{player.name}</h2>
                    {player.nickname ? (
                      <span className="text-sm text-muted">({player.nickname})</span>
                    ) : null}
                    {!player.isActive ? (
                      <span className="rounded-full bg-muted/15 px-2 py-0.5 text-xs text-muted">
                        Inativo
                      </span>
                    ) : null}
                    {player.isGoalkeeper ? (
                      <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs text-brand">
                        Goleiro
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm text-muted">
                    {PLAYER_POSITION_LABELS[player.primaryPosition]}
                    {player.secondaryPositions.length > 0
                      ? ` · Sec: ${player.secondaryPositions.map((p) => PLAYER_POSITION_LABELS[p]).join(", ")}`
                      : ""}
                  </p>
                  <p className="text-sm">
                    Nota: <span className="font-medium">{player.skillRating}/5</span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitError(null);
                      setEditing(player);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="rounded-lg border px-3 py-2 text-sm font-medium hover:bg-background"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleActive(player)}
                    className={cn(
                      "rounded-lg border px-3 py-2 text-sm font-medium",
                      player.isActive
                        ? "text-warning hover:bg-warning/5"
                        : "text-success hover:bg-success/5",
                    )}
                  >
                    {player.isActive ? "Inativar" : "Reativar"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}
