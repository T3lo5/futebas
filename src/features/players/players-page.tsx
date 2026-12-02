import { useMemo, useState } from "react";
import { Dialog } from "@/components/shared/dialog";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/page-state";
import { PLAYER_POSITION_LABELS, type Player } from "@/domain/players/types";
import { cn } from "@/lib/utils/cn";
import type { PlayerInputSchema } from "@/domain/players/validation";
import { PlayerForm } from "./player-form";
import { useCreatePlayer, usePlayers, useSetPlayerActive, useUpdatePlayer } from "./use-players";

const FILTERS = ["all", "active", "inactive"] as const;
type Filter = (typeof FILTERS)[number];

const FILTER_LABELS: Record<Filter, string> = {
  all: "Todos",
  active: "Ativos",
  inactive: "Inativos",
};

export function PlayersPage() {
  const { data: players, isLoading, isError, error, refetch } = usePlayers();
  const createPlayer = useCreatePlayer();
  const updatePlayer = useUpdatePlayer();
  const setPlayerActive = useSetPlayerActive();

  const [filter, setFilter] = useState<Filter>("active");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Player | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (players ?? []).filter((p) => {
      if (filter === "active" && !p.isActive) return false;
      if (filter === "inactive" && p.isActive) return false;
      if (!q) return true;
      const hay = `${p.name} ${p.nickname ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [players, filter, search]);

  const openCreate = () => {
    setEditing(null);
    setSubmitError(null);
    setFormOpen(true);
  };

  const openEdit = (player: Player) => {
    setEditing(player);
    setSubmitError(null);
    setFormOpen(true);
  };

  const handleCreate = async (values: PlayerInputSchema) => {
    setSubmitError(null);
    try {
      await createPlayer.mutateAsync(values);
      setFormOpen(false);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Erro ao cadastrar jogador.");
    }
  };

  const handleUpdate = async (values: PlayerInputSchema) => {
    if (!editing) return;
    setSubmitError(null);
    try {
      await updatePlayer.mutateAsync({ id: editing.id, input: values });
      setEditing(null);
      setFormOpen(false);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Erro ao atualizar jogador.");
    }
  };

  const handleToggleActive = async (player: Player) => {
    setSubmitError(null);
    try {
      await setPlayerActive.mutateAsync({ id: player.id, isActive: !player.isActive });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Erro ao alterar status.");
    }
  };

  const activeMutation = editing ? updatePlayer : createPlayer;

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Cadastro</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Jogadores</h1>
          <p className="text-sm text-muted">Cadastro e gestão do elenco. Notas ficam visíveis só para admin.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 focus-ring"
        >
          + Novo jogador
        </button>
      </header>

      {submitError ? (
        <div className="rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
          {submitError}
        </div>
      ) : null}

      <Dialog
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null); setSubmitError(null); }}
        title={editing ? `Editar ${editing.name}` : "Novo jogador"}
        description={editing ? "Atualize os dados do jogador." : "Preencha os dados do novo jogador."}
        maxWidth="lg"
      >
        <PlayerForm
          key={editing?.id ?? "new"}
          initialPlayer={editing ?? null}
          onSubmit={editing ? handleUpdate : handleCreate}
          onCancel={() => { setFormOpen(false); setEditing(null); setSubmitError(null); }}
          submitLabel={editing ? "Salvar alterações" : "Cadastrar jogador"}
          isSubmitting={activeMutation.isPending}
        />
      </Dialog>

      <div className="flex flex-col gap-3 rounded-2xl border bg-surface p-4 sm:flex-row sm:items-end sm:justify-between">
        <label className="block flex-1 space-y-1">
          <span className="text-sm font-medium">Buscar</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nome ou apelido…"
            className="block w-full rounded-lg border bg-background px-3 py-2 text-sm focus-ring"
          />
        </label>
        <div className="flex gap-1 rounded-xl border bg-background p-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-ring",
                filter === f ? "bg-brand text-white" : "text-muted hover:text-foreground",
              )}
            >
              {FILTER_LABELS[f]}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? <LoadingState title="Carregando jogadores…" /> : null}

      {isError ? (
        <ErrorState
          title="Não foi possível carregar jogadores"
          description={error instanceof Error ? error.message : "Verifique sua conexão e tente novamente."}
          action={
            <button type="button" className="rounded-lg border px-4 py-2 text-sm" onClick={() => void refetch()}>
              Tentar novamente
            </button>
          }
        />
      ) : null}

      {!isLoading && !isError && filtered.length === 0 ? (
        <EmptyState
          title="Nenhum jogador encontrado"
          description={players?.length ? "Ajuste os filtros ou busca." : "Cadastre o primeiro jogador para começar."}
          action={!players?.length ? <button type="button" onClick={openCreate} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">Cadastrar jogador</button> : undefined}
        />
      ) : null}

      {!isLoading && !isError && filtered.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((player) => (
            <article key={player.id} className="flex flex-col rounded-2xl border bg-surface p-4 shadow-sm">
              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold">{player.name}</h2>
                  {player.nickname ? <span className="text-sm text-muted">({player.nickname})</span> : null}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {!player.isActive ? <span className="rounded-full bg-muted/15 px-2 py-0.5 text-xs text-muted">Inativo</span> : null}
                  {player.isGoalkeeper ? <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand">Goleiro</span> : null}
                  <span className="rounded-full bg-background px-2 py-0.5 text-xs text-muted">{PLAYER_POSITION_LABELS[player.primaryPosition]}</span>
                </div>
                <p className="text-sm text-muted">
                  {player.secondaryPositions.length > 0 ? `Sec: ${player.secondaryPositions.map((p) => PLAYER_POSITION_LABELS[p]).join(", ")}` : "Sem posição secundária"}
                </p>
                <p className="text-sm">Nota: <span className="font-semibold text-brand">{player.skillRating}/5</span></p>
              </div>
              <div className="mt-4 flex gap-2 border-t pt-3">
                <button type="button" onClick={() => openEdit(player)} className="flex-1 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-background focus-ring">
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleActive(player)}
                  className={cn(
                    "flex-1 rounded-lg border px-3 py-2 text-sm font-medium focus-ring",
                    player.isActive ? "text-warning hover:bg-warning/5" : "text-success hover:bg-success/5",
                  )}
                >
                  {player.isActive ? "Inativar" : "Reativar"}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}
