import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { Dialog } from "@/components/shared/dialog";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/page-state";
import { ATTENDANCE_STATUS_LABELS, GOALKEEPER_MODE_LABELS, type AttendanceStatus, type GoalkeeperMode, type RoundStatus } from "@/domain/rounds/types";
import { PLAYER_POSITION_LABELS } from "@/domain/players/types";
import { usePlayers } from "@/features/players/use-players";
import { DrawPanel } from "@/features/draw/draw-panel";
import { MatchesPanel } from "@/features/matches/matches-panel";
import { useAttendance, useBulkUpsertAttendance, useRounds, useUpdateRound, useUpsertAttendance } from "./use-rounds";

const STATUS_CYCLE: AttendanceStatus[] = ["pending", "confirmed", "absent"];
const COUNTS: { key: AttendanceStatus | "total"; label: string }[] = [
  { key: "confirmed", label: "Confirmados" },
  { key: "absent", label: "Ausentes" },
  { key: "pending", label: "Pendentes" },
  { key: "total", label: "Ativos" },
];

function statusClass(status: AttendanceStatus) {
  if (status === "confirmed") return "bg-success/15 text-success border-success/30";
  if (status === "absent") return "bg-danger/15 text-danger border-danger/30";
  return "bg-muted/15 text-muted border-border";
}

export function RoundDetailPage() {
  const { roundId } = useParams<{ roundId: string }>();
  const { data: rounds, isLoading: roundsLoading } = useRounds();
  const { data: players, isLoading: playersLoading } = usePlayers();
  const { data: attendance, isLoading: attendanceLoading, isError, error, refetch } = useAttendance(roundId ?? null);
  const upsert = useUpsertAttendance(roundId ?? "");
  const bulkUpsert = useBulkUpsertAttendance(roundId ?? "");
  const updateRound = useUpdateRound();

  const [attendanceOpen, setAttendanceOpen] = useState(false);
  const [teamsOpen, setTeamsOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<null | { title: string; description: string; onConfirm: () => void }>(null);
  const [teamDraft, setTeamDraft] = useState<Array<{ name: string; targetSize: number }>>([]);
  const [gkModeDraft, setGkModeDraft] = useState<GoalkeeperMode>("line");

  const round = useMemo(() => rounds?.find((r) => r.id === roundId) ?? null, [rounds, roundId]);

  const attendanceByPlayer = useMemo(() => {
    const map = new Map<string, AttendanceStatus>();
    for (const a of attendance ?? []) map.set(a.playerId, a.status);
    return map;
  }, [attendance]);

  const activePlayers = useMemo(() => (players ?? []).filter((p) => p.isActive), [players]);

  const counts = useMemo(() => {
    let confirmed = 0, absent = 0, pending = 0;
    for (const p of activePlayers) {
      const s = attendanceByPlayer.get(p.id) ?? "pending";
      if (s === "confirmed") confirmed++;
      else if (s === "absent") absent++;
      else pending++;
    }
    return { confirmed, absent, pending, total: activePlayers.length };
  }, [activePlayers, attendanceByPlayer]);

  if (roundsLoading || playersLoading || attendanceLoading) return <LoadingState title="Carregando rodada…" />;
  if (isError) return <ErrorState title="Erro ao carregar presença" description={(error as Error).message} action={<button type="button" onClick={() => refetch()} className="rounded-lg border px-3 py-1.5 text-sm">Tentar novamente</button>} />;
  if (!round) return <EmptyState title="Rodada não encontrada" description="A rodada pode ter sido removida." action={<Link to="/rodada" className="rounded-lg border px-4 py-2 text-sm">Voltar</Link>} />;

  const drawNeedsReview = round.status === "draw_confirmed";

  const requestAttendanceChange = (action: () => void) => {
    if (!drawNeedsReview) { action(); return; }
    setConfirmAction({
      title: "Revisar sorteio confirmado?",
      description: "Esta rodada já tem sorteio confirmado. Alterar a presença ou times reabre a rodada para revisão antes de confirmar nova formação oficial.",
      onConfirm: () => { setConfirmAction(null); action(); },
    });
  };

  const setStatus = async (playerId: string, status: AttendanceStatus) => {
    await upsert.mutateAsync({ playerId, status });
  };

  const markAll = (status: AttendanceStatus) => {
    requestAttendanceChange(() => {
      void bulkUpsert.mutateAsync(activePlayers.map((p) => ({ playerId: p.id, status })));
    });
  };

  const cycleStatus = (playerId: string, current: AttendanceStatus | undefined) => {
    const idx = current ? STATUS_CYCLE.indexOf(current) : -1;
    const next = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length] ?? "pending";
    requestAttendanceChange(() => { void setStatus(playerId, next); });
  };

  const closeAttendance = async () => {
    await updateRound.mutateAsync({ id: round.id, input: { roundDate: round.roundDate, status: "attendance_closed", teamConfigs: round.teamConfigs, goalkeeperMode: round.goalkeeperMode, notes: round.notes } });
  };

  const startEditTeams = () => {
    setTeamDraft(round.teamConfigs.map((t) => ({ ...t })));
    setGkModeDraft(round.goalkeeperMode);
    setTeamsOpen(true);
  };

  const saveTeams = async () => {
    const cleaned = teamDraft.map((t, i) => ({ name: t.name.trim() || `Time ${String.fromCharCode(65 + i)}`, targetSize: Math.max(1, Math.min(11, Number(t.targetSize) || 1)) }));
    const gkChanged = gkModeDraft !== round.goalkeeperMode;
    const teamsChanged = JSON.stringify(cleaned) !== JSON.stringify(round.teamConfigs);
    let nextStatus: RoundStatus = round.status;
    if ((teamsChanged || gkChanged) && round.status === "draw_confirmed") nextStatus = "attendance_closed";
    await updateRound.mutateAsync({ id: round.id, input: { roundDate: round.roundDate, status: nextStatus, teamConfigs: cleaned, goalkeeperMode: gkModeDraft, notes: round.notes } });
    setTeamsOpen(false);
  };

  const attendanceActionLabel = round.status === "draft" ? "Marcar presença" : "Revisar presença";

  return (
    <section className="space-y-5">
      <header className="space-y-3">
        <div className="flex items-center gap-2 text-sm text-muted">
          <Link to="/rodada" className="hover:text-foreground">Rodadas</Link>
          <span>/</span>
          <span>{new Date(round.roundDate + "T00:00:00").toLocaleDateString("pt-BR")}</span>
        </div>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">Rodada {new Date(round.roundDate + "T00:00:00").toLocaleDateString("pt-BR")}</h1>
            <p className="text-sm text-muted">
              {round.teamConfigs.length} equipes · {round.teamConfigs.map((t) => `${t.name} (${t.targetSize})`).join(", ")}
            </p>
            <p className="text-xs text-muted">Goleiros: {GOALKEEPER_MODE_LABELS[round.goalkeeperMode]}</p>
            <span className="inline-flex rounded-full border px-2.5 py-1 text-xs text-muted">Status: {round.status}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setAttendanceOpen(true)} className="rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-95 focus-ring">{attendanceActionLabel}</button>
            <button type="button" onClick={startEditTeams} className="rounded-lg border px-4 py-2.5 text-sm hover:bg-background focus-ring">Editar times</button>
            {round.status === "draft" ? (
              <button type="button" onClick={() => void closeAttendance()} disabled={updateRound.isPending} className="rounded-lg border px-4 py-2.5 text-sm hover:bg-background disabled:opacity-60 focus-ring">Fechar presença</button>
            ) : null}
          </div>
        </div>
      </header>

      {drawNeedsReview ? (
        <div className="rounded-xl border border-warning/30 bg-warning/5 px-4 py-3 text-sm text-warning">
          Sorteio confirmado. Alterações em presença ou times reabrem a rodada para revisão antes de um novo sorteio oficial.
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-4">
        {COUNTS.map((c) => (
          <div key={c.key} className="rounded-xl border bg-surface p-4">
            <p className="text-sm text-muted">{c.label}</p>
            <p className="text-2xl font-semibold">{counts[c.key]}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border bg-surface p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold">Presença</h2>
            <p className="text-sm text-muted">Marcação rápida em modal, sem empurrar o restante da rodada para baixo.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setAttendanceOpen(true)} className="rounded-lg border px-3 py-2 text-sm hover:bg-background focus-ring">Abrir presença</button>
            <button type="button" onClick={() => markAll("confirmed")} className="rounded-lg border px-3 py-2 text-sm hover:bg-background focus-ring">Todos confirmados</button>
            <button type="button" onClick={() => markAll("pending")} className="rounded-lg border px-3 py-2 text-sm hover:bg-background focus-ring">Limpar</button>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {activePlayers.slice(0, 12).map((p) => {
            const s = attendanceByPlayer.get(p.id) ?? "pending";
            return <span key={p.id} className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs ${statusClass(s)}`}>{p.name}</span>;
          })}
          {activePlayers.length > 12 ? <span className="text-xs text-muted self-center">+{activePlayers.length - 12} jogadores</span> : null}
        </div>
      </div>

      <Dialog open={attendanceOpen} onClose={() => setAttendanceOpen(false)} title="Presença da rodada" description="Clique no status para ciclar: pendente → confirmado → ausente. Sorteio confirmado pede confirmação." maxWidth="lg">
        <div className="flex flex-wrap gap-2 mb-3">
          <button type="button" onClick={() => markAll("confirmed")} className="rounded-lg border px-3 py-1.5 text-sm hover:bg-background focus-ring">Todos confirmados</button>
          <button type="button" onClick={() => markAll("absent")} className="rounded-lg border px-3 py-1.5 text-sm hover:bg-background focus-ring">Todos ausentes</button>
          <button type="button" onClick={() => markAll("pending")} className="rounded-lg border px-3 py-1.5 text-sm hover:bg-background focus-ring">Limpar</button>
        </div>
        <div className="overflow-auto max-h-[60vh] rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-background text-muted sticky top-0">
              <tr>
                <th className="text-left font-medium px-3 py-2">Jogador</th>
                <th className="text-left font-medium px-3 py-2">Posição</th>
                <th className="text-left font-medium px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {activePlayers.map((p) => {
                const status = attendanceByPlayer.get(p.id) ?? "pending";
                return (
                  <tr key={p.id} className="border-t">
                    <td className="px-3 py-2 font-medium">{p.name}</td>
                    <td className="px-3 py-2 text-muted">{PLAYER_POSITION_LABELS[p.primaryPosition]}</td>
                    <td className="px-3 py-2">
                      <button type="button" onClick={() => cycleStatus(p.id, status)} className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium focus-ring ${statusClass(status)}`}>
                        {ATTENDANCE_STATUS_LABELS[status]}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Dialog>

      <Dialog open={teamsOpen} onClose={() => setTeamsOpen(false)} title="Times da rodada" description="Edite nomes e quantidades. Mínimo 2, máximo 11 por time." maxWidth="lg"
        footer={<>
          <button type="button" onClick={() => setTeamsOpen(false)} className="rounded-lg border px-4 py-2 text-sm hover:bg-background focus-ring">Cancelar</button>
          <button type="button" onClick={() => void saveTeams()} disabled={updateRound.isPending} className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-foreground disabled:opacity-60 focus-ring">Salvar times</button>
        </>}>
        <div className="space-y-2">
          {teamDraft.map((t, idx) => (
            <div key={idx} className="flex flex-col gap-2 sm:flex-row sm:items-end rounded-lg border p-3">
              <label className="flex-1 space-y-1 text-sm">
                <span className="text-muted">Nome</span>
                <input value={t.name} onChange={(e) => setTeamDraft((cur) => cur.map((c, i) => i === idx ? { ...c, name: e.target.value } : c))} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus-ring" maxLength={40} />
              </label>
              <label className="w-full sm:w-28 space-y-1 text-sm">
                <span className="text-muted">Jogadores</span>
                <input type="number" min={1} max={11} value={t.targetSize} onChange={(e) => setTeamDraft((cur) => cur.map((c, i) => i === idx ? { ...c, targetSize: Number(e.target.value) || 1 } : c))} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus-ring" />
              </label>
              <button type="button" onClick={() => setTeamDraft((cur) => cur.length <= 2 ? cur : cur.filter((_, i) => i !== idx))} disabled={teamDraft.length <= 2} className="rounded-lg border px-3 py-2 text-sm text-muted hover:bg-background disabled:opacity-40 focus-ring">Remover</button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setTeamDraft((cur) => [...cur, { name: `Time ${String.fromCharCode(65 + cur.length)}`, targetSize: 5 }])} className="mt-3 rounded-lg border px-3 py-2 text-sm hover:bg-background focus-ring">+ Adicionar time</button>

        <div className="mt-4 border-t pt-4 space-y-2">
          <p className="text-sm font-medium">Quando faltam goleiros</p>
          <p className="text-xs text-muted">Se houver menos goleiros confirmados que times, escolha como resolver.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {(["line", "rotate"] as const).map((mode) => (
              <label key={mode} className={`flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm ${gkModeDraft === mode ? "border-brand bg-brand/5" : "hover:bg-background"}`}>
                <input type="radio" name="gkMode" checked={gkModeDraft === mode} onChange={() => setGkModeDraft(mode)} className="mt-0.5" />
                <span>
                  <span className="font-medium block">{GOALKEEPER_MODE_LABELS[mode]}</span>
                  <span className="text-xs text-muted">{mode === "line" ? "Times sem goleiro recebem alguém da linha no gol." : "Goleiros são distribuídos e times sem goleiro ficam marcados para revezar."}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
      </Dialog>

      <Dialog open={!!confirmAction} onClose={() => setConfirmAction(null)} title={confirmAction?.title ?? ""} description={confirmAction?.description} maxWidth="sm"
        footer={<>
          <button type="button" onClick={() => setConfirmAction(null)} className="rounded-lg border px-4 py-2 text-sm hover:bg-background focus-ring">Cancelar</button>
          <button type="button" onClick={() => confirmAction?.onConfirm()} className="rounded-lg bg-warning px-4 py-2 text-sm font-medium text-white focus-ring">Continuar</button>
        </>}>
        <p className="text-sm text-muted">O status da rodada volta para revisão quando necessário.</p>
      </Dialog>

      <DrawPanel round={round} players={players ?? []} attendance={attendance ?? []} />
      <MatchesPanel roundId={round.id} players={players ?? []} roundStatus={round.status} canEdit={round.status !== "completed"} />
    </section>
  );
}
