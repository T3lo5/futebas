import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { Link } from "react-router";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/page-state";
import { ROUND_STATUS_LABELS, type Round } from "@/domain/rounds/types";
import { roundInputSchema, type RoundInputSchema } from "@/domain/rounds/validation";
import { useCreateRound, useRounds, useUpdateRound } from "./use-rounds";

const defaultValues: RoundInputSchema = {
  roundDate: new Date().toISOString().slice(0, 10),
  status: "draft",
  teamCount: 2,
  playersPerTeam: 7,
  notes: "",
};

function toForm(r: Round): RoundInputSchema {
  return {
    roundDate: r.roundDate,
    status: r.status,
    teamCount: r.teamCount,
    playersPerTeam: r.playersPerTeam,
    notes: r.notes ?? "",
  };
}

export function RoundsPage() {
  const { data: rounds, isLoading, isError, error, refetch } = useRounds();
  const createRound = useCreateRound();
  const updateRound = useUpdateRound();
  const [editing, setEditing] = useState<Round | "new" | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<RoundInputSchema>({
    resolver: zodResolver(roundInputSchema) as Resolver<RoundInputSchema>,
    defaultValues,
  });

  const openNew = () => {
    setSubmitError(null);
    form.reset(defaultValues);
    setEditing("new");
  };

  const openEdit = (r: Round) => {
    setSubmitError(null);
    form.reset(toForm(r));
    setEditing(r);
  };

  const onSubmit = async (values: RoundInputSchema) => {
    setSubmitError(null);
    try {
      if (editing === "new") {
        await createRound.mutateAsync(values);
      } else if (editing) {
        await updateRound.mutateAsync({ id: editing.id, input: values });
      }
      setEditing(null);
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Erro ao salvar rodada.");
    }
  };

  return (
    <section className="space-y-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Rodadas</h1>
          <p className="text-sm text-muted">Crie rodadas e controle presença.</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-strong"
        >
          Nova rodada
        </button>
      </header>

      {editing ? (
        <div className="rounded-xl border bg-surface p-4 sm:p-6">
          <h2 className="mb-4 text-lg font-semibold">
            {editing === "new" ? "Nova rodada" : "Editar rodada"}
          </h2>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-sm font-medium" htmlFor="roundDate">
                  Data *
                </label>
                <input
                  id="roundDate"
                  type="date"
                  className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
                  {...form.register("roundDate")}
                />
                {form.formState.errors.roundDate ? (
                  <p className="text-sm text-danger">{form.formState.errors.roundDate.message}</p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium" htmlFor="status">
                  Status
                </label>
                <select
                  id="status"
                  className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
                  {...form.register("status")}
                >
                  {Object.entries(ROUND_STATUS_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium" htmlFor="teamCount">
                  Nº de equipes
                </label>
                <input
                  id="teamCount"
                  type="number"
                  min={2}
                  max={8}
                  className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
                  {...form.register("teamCount")}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium" htmlFor="playersPerTeam">
                  Jogadores por equipe
                </label>
                <input
                  id="playersPerTeam"
                  type="number"
                  min={1}
                  max={11}
                  className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
                  {...form.register("playersPerTeam")}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium" htmlFor="notes">
                Observações
              </label>
              <textarea
                id="notes"
                rows={2}
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm"
                {...form.register("notes")}
              />
            </div>
            {submitError ? (
              <div
                className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger"
                role="alert"
              >
                {submitError}
              </div>
            ) : null}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border px-4 py-2.5 text-sm font-medium"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={createRound.isPending || updateRound.isPending}
                className="rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-strong disabled:opacity-60"
              >
                {createRound.isPending || updateRound.isPending ? "Salvando..." : "Salvar"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {isLoading ? <LoadingState description="Carregando rodadas." /> : null}
      {isError ? (
        <ErrorState
          title="Erro ao carregar rodadas"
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
      {!isLoading && !isError && (rounds?.length ?? 0) === 0 ? (
        <EmptyState
          title="Nenhuma rodada"
          description="Crie a primeira rodada para controlar presença."
        />
      ) : null}

      {!isLoading && !isError && (rounds?.length ?? 0) > 0 ? (
        <div className="grid gap-3">
          {rounds?.map((r) => (
            <article key={r.id} className="rounded-xl border bg-surface p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold">
                      {new Date(r.roundDate + "T00:00:00").toLocaleDateString("pt-BR")}
                    </h2>
                    <span className="rounded-full bg-muted/15 px-2 py-0.5 text-xs text-muted">
                      {ROUND_STATUS_LABELS[r.status]}
                    </span>
                  </div>
                  <p className="text-sm text-muted">
                    {r.teamCount} equipes · {r.playersPerTeam} por equipe
                  </p>
                  {r.notes ? <p className="text-sm text-muted">{r.notes}</p> : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to={`/rodada/${r.id}`}
                    className="rounded-lg border px-3 py-2 text-sm font-medium hover:bg-background"
                  >
                    Abrir
                  </Link>
                  <button
                    type="button"
                    onClick={() => openEdit(r)}
                    className="rounded-lg border px-3 py-2 text-sm font-medium hover:bg-background"
                  >
                    Editar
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
