import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useFieldArray, useForm, type Resolver } from "react-hook-form";
import { Link } from "react-router";
import { Dialog } from "@/components/shared/dialog";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/page-state";
import { GOALKEEPER_MODE_LABELS, ROUND_STATUS_LABELS, type GoalkeeperMode, type Round } from "@/domain/rounds/types";
import { roundInputSchema, type RoundInputSchema } from "@/domain/rounds/validation";
import { useCreateRound, useRounds, useUpdateRound } from "./use-rounds";

const INPUT_CLASS =
  "w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm focus-ring";

const DEFAULT_TEAM_CONFIGS = [
  { name: "Time A", targetSize: 5 },
  { name: "Time B", targetSize: 5 },
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(
    new Date(`${value}T00:00:00`),
  );
}

export function RoundsPage() {
  const { data: rounds, isLoading, isError, error, refetch } = useRounds();
  const createRound = useCreateRound();
  const updateRound = useUpdateRound();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Round | null>(null);

  const form = useForm<RoundInputSchema>({
    resolver: zodResolver(roundInputSchema) as Resolver<RoundInputSchema>,
    defaultValues: {
      roundDate: "",
      status: "draft",
      teamConfigs: DEFAULT_TEAM_CONFIGS,
      goalkeeperMode: "line" as GoalkeeperMode,
      notes: "",
    },
  });

  const teams = useFieldArray({ control: form.control, name: "teamConfigs" });

  const openCreate = () => {
    setEditing(null);
    form.reset({
      roundDate: "",
      status: "draft",
      teamConfigs: DEFAULT_TEAM_CONFIGS,
      goalkeeperMode: "line" as GoalkeeperMode,
      notes: "",
    });
    setDialogOpen(true);
  };

  const openEdit = (r: Round) => {
    setEditing(r);
    form.reset({
      roundDate: r.roundDate,
      status: r.status,
      teamConfigs: r.teamConfigs.map((c) => ({ ...c })),
      goalkeeperMode: r.goalkeeperMode,
      notes: r.notes ?? "",
    });
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditing(null);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const payload = {
      roundDate: values.roundDate,
      status: values.status,
      teamConfigs: values.teamConfigs,
      goalkeeperMode: values.goalkeeperMode,
      notes: values.notes || undefined,
    };
    if (editing) await updateRound.mutateAsync({ id: editing.id, input: payload });
    else await createRound.mutateAsync(payload);
    closeDialog();
  });

  const activeMutation = editing ? updateRound : createRound;

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">Rodadas</h1>
          <p className="text-sm text-muted">Crie rodadas, monte times e acompanhe a presença.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 focus-ring"
        >
          Nova rodada
        </button>
      </header>

      {isLoading ? <LoadingState title="Carregando rodadas…" /> : null}
      {isError ? (
        <ErrorState
          title="Erro ao carregar rodadas"
          description={error instanceof Error ? error.message : "Tente novamente."}
          action={
            <button type="button" onClick={() => refetch()} className="rounded-lg border px-3 py-1.5 text-sm hover:bg-background focus-ring">
              Tentar novamente
            </button>
          }
        />
      ) : null}

      {!isLoading && !isError ? (
        rounds && rounds.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {rounds.map((r) => (
              <article key={r.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{formatDate(r.roundDate)}</p>
                    <p className="mt-1 text-xs text-muted">
                      <span className="inline-flex rounded-full bg-background px-2 py-0.5 font-medium text-foreground">
                        {ROUND_STATUS_LABELS[r.status]}
                      </span>
                    </p>
                  </div>
                  <p className="shrink-0 text-xs text-muted">{r.teamConfigs.length} time{r.teamConfigs.length > 1 ? "s" : ""}</p>
                </div>
                <p className="text-sm text-muted">
                  {r.teamConfigs.map((c) => `${c.name} (${c.targetSize})`).join(" · ")}
                </p>
                {r.notes ? <p className="line-clamp-2 text-sm text-muted">{r.notes}</p> : null}
                <div className="mt-auto flex gap-2 pt-1">
                  <Link
                    to={`/rodada/${r.id}`}
                    className="flex-1 rounded-lg bg-brand px-3 py-2 text-center text-sm font-medium text-white hover:opacity-90 focus-ring"
                  >
                    Abrir
                  </Link>
                  <button
                    type="button"
                    onClick={() => openEdit(r)}
                    className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-background focus-ring"
                  >
                    Editar
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title="Nenhuma rodada cadastrada"
            description="Crie a primeira rodada para começar a controlar presença e sorteio."
            action={
              <button type="button" onClick={openCreate} className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:opacity-90 focus-ring">
                Criar rodada
              </button>
            }
          />
        )
      ) : null}

      <Dialog
        open={dialogOpen}
        onClose={closeDialog}
        title={editing ? "Editar rodada" : "Nova rodada"}
        description="Defina data, status e configuração dos times."
        maxWidth="lg"
      >
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-sm font-medium">Data *</span>
              <input type="date" className={INPUT_CLASS} {...form.register("roundDate")} />
              {form.formState.errors.roundDate ? (
                <span className="text-xs text-danger">{form.formState.errors.roundDate.message}</span>
              ) : null}
            </label>

            <label className="block space-y-1">
              <span className="text-sm font-medium">Status</span>
              <select className={INPUT_CLASS} {...form.register("status")}>
                {Object.entries(ROUND_STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-2 rounded-xl border border-border bg-background p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium">Times</p>
                <p className="text-xs text-muted">Nome e quantidade de jogadores por time.</p>
              </div>
              <button
                type="button"
                onClick={() => teams.append({ name: `Time ${String.fromCharCode(65 + teams.fields.length)}`, targetSize: 5 })}
                className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-surface focus-ring"
              >
                + Time
              </button>
            </div>

            <div className="space-y-2">
              {teams.fields.map((field, idx) => (
                <div key={field.id} className="grid grid-cols-[1fr_96px_auto] items-end gap-2">
                  <label className="block space-y-1">
                    <span className="text-xs text-muted">Nome</span>
                    <input className={INPUT_CLASS} {...form.register(`teamConfigs.${idx}.name`)} />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-muted">Qtd.</span>
                    <input type="number" min={1} max={11} className={INPUT_CLASS} {...form.register(`teamConfigs.${idx}.targetSize`)} />
                  </label>
                  <button
                    type="button"
                    onClick={() => teams.remove(idx)}
                    disabled={teams.fields.length <= 2}
                    className="mb-[1px] rounded-lg border border-danger/40 px-3 py-2 text-xs text-danger hover:bg-danger/10 disabled:opacity-40 focus-ring"
                  >
                    Remover
                  </button>
                  {form.formState.errors.teamConfigs?.[idx]?.name ? (
                    <p className="col-span-full text-xs text-danger">{form.formState.errors.teamConfigs[idx]?.name?.message}</p>
                  ) : null}
                </div>
              ))}
            </div>
            {form.formState.errors.teamConfigs?.message ? (
              <p className="text-xs text-danger">{form.formState.errors.teamConfigs.message}</p>
            ) : null}
          </div>

          <label className="block space-y-1">
            <span className="text-sm font-medium">Quando faltam goleiros</span>
            <select className={INPUT_CLASS} {...form.register("goalkeeperMode")}>
              {Object.entries(GOALKEEPER_MODE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <span className="text-xs text-muted">
              {form.watch("goalkeeperMode") === "rotate"
                ? "Goleiros revezam entre os times (rotação)."
                : "Alguém da linha assume o gol nos times sem goleiro."}
            </span>
          </label>

          <label className="block space-y-1">
            <span className="text-sm font-medium">Observações</span>
            <textarea rows={3} className={INPUT_CLASS} {...form.register("notes")} />
          </label>

          {activeMutation.isError ? (
            <p className="text-sm text-danger" role="alert">
              {activeMutation.error instanceof Error ? activeMutation.error.message : "Erro ao salvar rodada."}
            </p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button type="button" onClick={closeDialog} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-background focus-ring">
              Cancelar
            </button>
            <button
              type="submit"
              disabled={activeMutation.isPending}
              className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60 focus-ring"
            >
              {activeMutation.isPending ? "Salvando…" : editing ? "Salvar alterações" : "Criar rodada"}
            </button>
          </div>
        </form>
      </Dialog>
    </section>
  );
}
