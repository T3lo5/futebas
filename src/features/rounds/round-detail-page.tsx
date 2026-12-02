import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/page-state";
import { ATTENDANCE_STATUS_LABELS, type AttendanceStatus } from "@/domain/rounds/types";
import { PLAYER_POSITION_LABELS } from "@/domain/players/types";
import { usePlayers } from "@/features/players/use-players";
import { DrawPanel } from "@/features/draw/draw-panel";
import { MatchesPanel } from "@/features/matches/matches-panel";
import {
  useAttendance,
  useBulkUpsertAttendance,
  useRounds,
  useUpdateRound,
  useUpsertAttendance,
} from "./use-rounds";

const STATUS_CYCLE: AttendanceStatus[] = ["pending", "confirmed", "absent"];

export function RoundDetailPage() {
  const { roundId } = useParams<{ roundId: string }>();
  const { data: rounds, isLoading: roundsLoading } = useRounds();
  const { data: players, isLoading: playersLoading } = usePlayers();
  const {
    data: attendance,
    isLoading: attendanceLoading,
    isError,
    error,
    refetch,
  } = useAttendance(roundId ?? null);
  const upsert = useUpsertAttendance(roundId ?? "");
  const bulkUpsert = useBulkUpsertAttendance(roundId ?? "");
  const updateRound = useUpdateRound();
  const [savingPlayerId, setSavingPlayerId] = useState<string | null>(null);

  const round = useMemo(() => rounds?.find((r) => r.id === roundId) ?? null, [rounds, roundId]);

  const attendanceByPlayer = useMemo(() => {
    const map = new Map<string, AttendanceStatus>();
    for (const a of attendance ?? []) map.set(a.playerId, a.status);
    return map;
  }, [attendance]);

  const activePlayers = useMemo(() => (players ?? []).filter((p) => p.isActive), [players]);

  const counts = useMemo(() => {
    let confirmed = 0;
    let absent = 0;
    let pending = 0;
    for (const p of activePlayers) {
      const s = attendanceByPlayer.get(p.id) ?? "pending";
      if (s === "confirmed") confirmed++;
      else if (s === "absent") absent++;
      else pending++;
    }
    return { confirmed, absent, pending, total: activePlayers.length };
  }, [activePlayers, attendanceByPlayer]);

  if (!roundId)
    return <ErrorState title="Rodada inválida" description="ID da rodada não informado." />;

  const isLoading = roundsLoading || playersLoading || attendanceLoading;
  if (isLoading) return <LoadingState description="Carregando rodada e presença." />;
  if (isError)
    return (
      <ErrorState
        title="Erro ao carregar presença"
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
    );
  if (!round)
    return (
      <ErrorState
        title="Rodada não encontrada"
        description="A rodada pode ter sido removida."
        action={
          <Link to="/rodada" className="rounded-lg border px-4 py-2 text-sm">
            Voltar
          </Link>
        }
      />
    );

  const drawNeedsReview = round.status === "draw_confirmed";

  const confirmAttendanceChange = () => {
    if (!drawNeedsReview) return true;
    return window.confirm(
      "Esta rodada já tem sorteio confirmado. Alterar a presença exige revisão do sorteio. Deseja continuar?",
    );
  };

  const reopenForReviewIfNeeded = async () => {
    if (!drawNeedsReview) return;
    await updateRound.mutateAsync({
      id: round.id,
      input: {
        roundDate: round.roundDate,
        status: "attendance_closed",
        teamCount: round.teamCount,
        playersPerTeam: round.playersPerTeam,
        notes: round.notes,
      },
    });
  };

  const setStatus = async (playerId: string, status: AttendanceStatus) => {
    if (!confirmAttendanceChange()) return;
    setSavingPlayerId(playerId);
    try {
      await upsert.mutateAsync({ playerId, status });
      await reopenForReviewIfNeeded();
    } finally {
      setSavingPlayerId(null);
    }
  };

  const markAll = async (status: AttendanceStatus) => {
    if (!confirmAttendanceChange()) return;
    await bulkUpsert.mutateAsync(activePlayers.map((p) => ({ playerId: p.id, status })));
    await reopenForReviewIfNeeded();
  };

  const closeAttendance = async () => {
    const ok = window.confirm(
      "Fechar lista de presença? Você ainda poderá ajustar antes de confirmar o sorteio.",
    );
    if (!ok) return;
    await updateRound.mutateAsync({
      id: round.id,
      input: {
        roundDate: round.roundDate,
        status: "attendance_closed",
        teamCount: round.teamCount,
        playersPerTeam: round.playersPerTeam,
        notes: round.notes,
      },
    });
  };

  return (
    <section className="space-y-4">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-sm text-muted">
          <Link to="/rodada" className="hover:text-foreground">
            Rodadas
          </Link>
          <span>/</span>
          <span>{new Date(round.roundDate + "T00:00:00").toLocaleDateString("pt-BR")}</span>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Presença da rodada</h1>
            <p className="text-sm text-muted">
              {round.teamCount} equipes · {round.playersPerTeam} por equipe · status: {round.status}
            </p>
          </div>
          {round.status === "draft" ? (
            <button
              type="button"
              onClick={() => void closeAttendance()}
              disabled={updateRound.isPending}
              className="rounded-lg border px-4 py-2.5 text-sm font-medium hover:bg-background disabled:opacity-60"
            >
              Fechar presença
            </button>
          ) : null}
        </div>
      </header>

      {drawNeedsReview ? (
        <div className="rounded-xl border border-warning/30 bg-warning/5 px-4 py-3 text-sm text-warning">
          Sorteio confirmado para esta rodada. Se você alterar a presença, o sorteio precisará ser
          revisado antes de confirmar uma nova formação oficial.
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border bg-surface p-4">
          <p className="text-sm text-muted">Confirmados</p>
          <p className="text-2xl font-semibold">{counts.confirmed}</p>
        </div>
        <div className="rounded-xl border bg-surface p-4">
          <p className="text-sm text-muted">Ausentes</p>
          <p className="text-2xl font-semibold">{counts.absent}</p>
        </div>
        <div className="rounded-xl border bg-surface p-4">
          <p className="text-sm text-muted">Pendentes</p>
          <p className="text-2xl font-semibold">{counts.pending}</p>
        </div>
        <div className="rounded-xl border bg-surface p-4">
          <p className="text-sm text-muted">Ativos</p>
          <p className="text-2xl font-semibold">{counts.total}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void markAll("confirmed")}
          className="rounded-lg border px-3 py-2 text-sm hover:bg-background"
          disabled={bulkUpsert.isPending}
        >
          Marcar todos confirmados
        </button>
        <button
          type="button"
          onClick={() => void markAll("absent")}
          className="rounded-lg border px-3 py-2 text-sm hover:bg-background"
          disabled={bulkUpsert.isPending}
        >
          Marcar todos ausentes
        </button>
        <button
          type="button"
          onClick={() => void markAll("pending")}
          className="rounded-lg border px-3 py-2 text-sm hover:bg-background"
          disabled={bulkUpsert.isPending}
        >
          Limpar para pendente
        </button>
      </div>

      {activePlayers.length === 0 ? (
        <EmptyState
          title="Sem jogadores ativos"
          description="Cadastre jogadores ativos antes de controlar presença."
        />
      ) : (
        <div className="grid gap-2">
          {activePlayers.map((p) => {
            const status = attendanceByPlayer.get(p.id) ?? "pending";
            const isSaving = savingPlayerId === p.id;
            return (
              <div
                key={p.id}
                className="flex flex-col gap-3 rounded-xl border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium">
                    {p.name}
                    {p.nickname ? <span className="text-muted"> ({p.nickname})</span> : null}
                  </p>
                  <p className="text-sm text-muted">
                    {PLAYER_POSITION_LABELS[p.primaryPosition]}
                    {p.isGoalkeeper ? " · Goleiro" : ""} · Nota {p.skillRating}/5
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {STATUS_CYCLE.map((s) => (
                    <button
                      key={s}
                      type="button"
                      disabled={isSaving}
                      onClick={() => void setStatus(p.id, s)}
                      className={[
                        "rounded-lg border px-3 py-2 text-sm font-medium disabled:opacity-60",
                        status === s
                          ? s === "confirmed"
                            ? "border-success bg-success/10 text-success"
                            : s === "absent"
                              ? "border-danger bg-danger/10 text-danger"
                              : "border-brand bg-brand/10 text-brand"
                          : "hover:bg-background",
                      ].join(" ")}
                    >
                      {ATTENDANCE_STATUS_LABELS[s]}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <DrawPanel round={round} players={players ?? []} attendance={attendance ?? []} />
      <MatchesPanel roundId={round.id} players={players ?? []} />
    </section>
  );
}
