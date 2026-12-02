import { useMemo, useState } from "react";
import { Dialog } from "@/components/shared/dialog";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/page-state";
import { computeFeeBalance, computePaidCents } from "@/domain/finance/balance";
import { brlToCents, formatBrl } from "@/domain/finance/money";
import {
  FEE_LEDGER_KIND_LABELS,
  PAYMENT_METHOD_LABELS,
  type FeeLedgerKind,
  type PaymentMethod,
} from "@/domain/finance/types";
import { usePlayers } from "@/features/players/use-players";
import {
  useAppSettings,
  useCreateLedgerEntry,
  useFeeEntries,
  useFeesByCompetence,
  useGenerateFees,
  usePlayerFeeEntries,
  usePlayerFees,
  useUpdateDefaultFee,
  useUpdateMonthlyFeeAmount,
} from "./use-finance";

function currentCompetence(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

const KIND_OPTIONS: FeeLedgerKind[] = [
  "payment",
  "waiver",
  "refund",
  "adjustment_credit",
  "adjustment_debit",
];
const METHOD_OPTIONS: PaymentMethod[] = ["pix", "cash", "transfer", "card", "other"];

export function FinancePage() {
  const [competence, setCompetence] = useState(currentCompetence());
  const { data: settings, isLoading: settingsLoading } = useAppSettings();
  const updateDefaultFee = useUpdateDefaultFee();
  const { data: players } = usePlayers();
  const {
    data: fees,
    isLoading: feesLoading,
    isError,
    error,
    refetch,
  } = useFeesByCompetence(competence);
  const feeIds = useMemo(() => (fees ?? []).map((f) => f.id), [fees]);
  const { data: entries } = useFeeEntries(competence, feeIds);
  const generateFees = useGenerateFees(competence);
  const createEntry = useCreateLedgerEntry(competence);
  const updateFeeAmount = useUpdateMonthlyFeeAmount(competence);

  const [defaultFeeInput, setDefaultFeeInput] = useState("");
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [entryError, setEntryError] = useState<string | null>(null);
  const [feeAmountEdit, setFeeAmountEdit] = useState<Record<string, string>>({});
  const [openFeeId, setOpenFeeId] = useState<string | null>(null);
  const [historyPlayerId, setHistoryPlayerId] = useState<string>("");
  const [entryDraft, setEntryDraft] = useState(() => ({
    kind: "payment" as FeeLedgerKind,
    amount: "",
    paidAt: new Date().toISOString().slice(0, 10),
    method: "pix" as PaymentMethod,
    notes: "",
  }));

  const activePlayers = useMemo(() => (players ?? []).filter((p) => p.isActive), [players]);
  const playersById = useMemo(() => new Map((players ?? []).map((p) => [p.id, p])), [players]);

  const entriesByFee = useMemo(() => {
    const map = new Map<string, NonNullable<typeof entries>>();
    for (const e of entries ?? []) {
      const arr = map.get(e.monthlyFeeId) ?? [];
      arr.push(e);
      map.set(e.monthlyFeeId, arr);
    }
    return map;
  }, [entries]);

  const rows = useMemo(() => {
    return (fees ?? []).map((f) => {
      const feeEntries = entriesByFee.get(f.id) ?? [];
      const balanceCents = computeFeeBalance(f.amountCents, feeEntries);
      const paidCents = computePaidCents(feeEntries);
      return { fee: f, entries: feeEntries, balanceCents, paidCents };
    });
  }, [fees, entriesByFee]);

  const summary = useMemo(() => {
    let charged = 0;
    let received = 0;
    let pending = 0;
    for (const r of rows) {
      charged += r.fee.amountCents;
      received += r.paidCents;
      pending += Math.max(0, r.balanceCents);
    }
    return { charged, received, pending };
  }, [rows]);

  const onSaveDefault = async () => {
    try {
      const cents = brlToCents(defaultFeeInput || "0");
      await updateDefaultFee.mutateAsync(cents);
      setDefaultFeeInput("");
    } catch {
      // keep simple
    }
  };

  const onGenerate = async () => {
    setGenerateError(null);
    try {
      const defaultCents = settings?.defaultMonthlyFeeCents ?? 0;
      await generateFees.mutateAsync({
        playerIds: activePlayers.map((p) => p.id),
        amountCentsByPlayer: {},
        defaultCents,
      });
    } catch (e) {
      setGenerateError(e instanceof Error ? e.message : "Erro ao gerar cobranças.");
    }
  };

  const onCreateEntry = async (feeId: string, playerId: string) => {
    setEntryError(null);
    try {
      const amountCents = brlToCents(entryDraft.amount);
      if (amountCents <= 0) throw new Error("Informe um valor maior que zero.");
      await createEntry.mutateAsync({
        monthlyFeeId: feeId,
        playerId,
        kind: entryDraft.kind,
        amountCents,
        paidAt: entryDraft.paidAt || null,
        method: entryDraft.kind === "payment" ? entryDraft.method : null,
        notes: entryDraft.notes.trim() || null,
      });
      setEntryDraft((d) => ({ ...d, amount: "", notes: "" }));
    } catch (e) {
      setEntryError(e instanceof Error ? e.message : "Erro ao registrar lançamento.");
    }
  };

  const onUpdateFeeAmount = async (feeId: string) => {
    setEntryError(null);
    try {
      const raw = feeAmountEdit[feeId] ?? "";
      const amountCents = brlToCents(raw);
      if (amountCents < 0) throw new Error("Valor inválido.");
      await updateFeeAmount.mutateAsync({ feeId, amountCents });
      setFeeAmountEdit((prev) => ({ ...prev, [feeId]: "" }));
    } catch (e) {
      setEntryError(e instanceof Error ? e.message : "Erro ao atualizar valor.");
    }
  };

  const playerFees = usePlayerFees(historyPlayerId || null);
  const playerFeeIds = useMemo(() => (playerFees.data ?? []).map((f) => f.id), [playerFees.data]);
  const playerEntries = usePlayerFeeEntries(historyPlayerId || null, playerFeeIds);
  const playerHistory = useMemo(() => {
    const entriesByFee = new Map<string, NonNullable<typeof playerEntries.data>>();
    for (const e of playerEntries.data ?? []) {
      const arr = entriesByFee.get(e.monthlyFeeId) ?? [];
      arr.push(e);
      entriesByFee.set(e.monthlyFeeId, arr);
    }
    return (playerFees.data ?? []).map((f) => {
      const es = entriesByFee.get(f.id) ?? [];
      return { fee: f, balanceCents: computeFeeBalance(f.amountCents, es) };
    });
  }, [playerFees.data, playerEntries.data]);

  const isLoading = settingsLoading || feesLoading;

  return (
    <section className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Financeiro</h1>
        <p className="text-sm text-muted">
          Mensalidades e pagamentos. Área administrativa privada.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-surface p-4">
          <p className="text-sm text-muted">Cobrado</p>
          <p className="text-xl font-semibold">{formatBrl(summary.charged)}</p>
        </div>
        <div className="rounded-xl border bg-surface p-4">
          <p className="text-sm text-muted">Recebido</p>
          <p className="text-xl font-semibold">{formatBrl(summary.received)}</p>
        </div>
        <div className="rounded-xl border bg-surface p-4">
          <p className="text-sm text-muted">Pendente</p>
          <p className="text-xl font-semibold">{formatBrl(summary.pending)}</p>
        </div>
      </div>

      <div className="rounded-xl border bg-surface p-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="competence">
              Competência
            </label>
            <input
              id="competence"
              type="month"
              className="rounded-lg border bg-background px-3 py-2.5 text-sm"
              value={competence}
              onChange={(e) => setCompetence(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="defaultFee">
              Valor padrão ({settings ? formatBrl(settings.defaultMonthlyFeeCents) : "..."})
            </label>
            <div className="flex gap-2">
              <input
                id="defaultFee"
                className="rounded-lg border bg-background px-3 py-2.5 text-sm"
                placeholder="0,00"
                value={defaultFeeInput}
                onChange={(e) => setDefaultFeeInput(e.target.value)}
              />
              <button
                type="button"
                className="rounded-lg border px-3 py-2.5 text-sm"
                onClick={() => void onSaveDefault()}
                disabled={updateDefaultFee.isPending}
              >
                Salvar
              </button>
            </div>
          </div>
          <button
            type="button"
            className="rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-strong disabled:opacity-60"
            onClick={() => void onGenerate()}
            disabled={generateFees.isPending || activePlayers.length === 0}
          >
            {generateFees.isPending ? "Gerando..." : "Gerar cobranças"}
          </button>
        </div>
        {generateError ? <p className="text-sm text-danger">{generateError}</p> : null}
      </div>

      {isLoading ? <LoadingState description="Carregando financeiro..." /> : null}
      {isError ? (
        <ErrorState
          title="Erro ao carregar financeiro"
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

      {!isLoading && !isError && rows.length === 0 ? (
        <EmptyState
          title="Sem cobranças na competência"
          description="Gere cobranças para os jogadores ativos."
        />
      ) : null}

      <div className="space-y-3">
        {rows.map(({ fee, entries: feeEntries, balanceCents }) => {
          const player = players?.find((p) => p.id === fee.playerId);
          const paidCents = computePaidCents(feeEntries);
          const settled = balanceCents <= 0;
          const isOpen = openFeeId === fee.id;
          return (
            <article key={fee.id} className="rounded-xl border bg-surface p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium">{player?.name ?? "Jogador"}</p>
                  <p className="text-sm text-muted">
                    Cobrado {formatBrl(fee.amountCents)} · Pago {formatBrl(paidCents)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-1 text-xs ${
                      settled ? "bg-success/15 text-success" : "bg-warning/15 text-warning"
                    }`}
                  >
                    {settled ? "Quitado" : `Saldo ${formatBrl(balanceCents)}`}
                  </span>
                  <button
                    type="button"
                    className="rounded-lg border px-3 py-2 text-sm"
                    onClick={() => { setOpenFeeId(fee.id); setEntryError(null); setEntryDraft({ kind: "payment" as FeeLedgerKind, amount: "", paidAt: new Date().toISOString().slice(0, 10), method: "pix" as PaymentMethod, notes: "" }); }}
                  >
                    Ver detalhes
                  </button>
                </div>
              </div>

              <Dialog open={isOpen} onClose={() => setOpenFeeId(null)} title={`Mensalidade — ${player?.name ?? "Jogador"}`} description={`${fee.competence} · Cobrado ${formatBrl(fee.amountCents)} · Pago ${formatBrl(paidCents)} · ${settled ? "Quitado" : `Saldo ${formatBrl(balanceCents)}`}`} maxWidth="lg">
                <div className="space-y-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <div className="space-y-1">
                      <label className="text-xs text-muted" htmlFor={`fee-amount-${fee.id}`}>
                        Valor da cobrança (exceção individual)
                      </label>
                      <input
                        id={`fee-amount-${fee.id}`}
                        className="w-40 rounded-lg border bg-background px-3 py-2 text-sm"
                        value={feeAmountEdit[fee.id] ?? (fee.amountCents / 100).toFixed(2)}
                        onChange={(e) =>
                          setFeeAmountEdit((prev) => ({ ...prev, [fee.id]: e.target.value }))
                        }
                      />
                    </div>
                    <button
                      type="button"
                      className="rounded-lg border px-3 py-2 text-sm"
                      disabled={updateFeeAmount.isPending}
                      onClick={() => void onUpdateFeeAmount(fee.id)}
                    >
                      Atualizar valor
                    </button>
                  </div>

                  {feeEntries.length === 0 ? (
                    <p className="text-sm text-muted">Nenhum lançamento ainda.</p>
                  ) : (
                    <ul className="space-y-1">
                      {feeEntries.map((e) => (
                        <li
                          key={e.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
                        >
                          <span>
                            <span className="font-medium">{FEE_LEDGER_KIND_LABELS[e.kind]}</span>
                            <span className="text-muted">
                              {" "}
                              · {formatBrl(e.amountCents)}
                              {e.method ? ` · ${PAYMENT_METHOD_LABELS[e.method]}` : ""}
                              {e.notes ? ` · ${e.notes}` : ""}
                            </span>
                          </span>
                          <span className="text-xs text-muted">{(e.paidAt ?? "").slice(0, 10)}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="space-y-2 border-t pt-3">
                    <p className="text-sm font-medium">Novo lançamento</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <select
                        className="rounded-lg border bg-background px-3 py-2 text-sm"
                        value={entryDraft.kind}
                        onChange={(e) =>
                          setEntryDraft((d) => ({ ...d, kind: e.target.value as FeeLedgerKind }))
                        }
                      >
                        {KIND_OPTIONS.map((k) => (
                          <option key={k} value={k}>
                            {FEE_LEDGER_KIND_LABELS[k]}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        className="rounded-lg border bg-background px-3 py-2 text-sm"
                        placeholder="Valor (R$)"
                        value={entryDraft.amount}
                        onChange={(e) => setEntryDraft((d) => ({ ...d, amount: e.target.value }))}
                      />
                      <select
                        className="rounded-lg border bg-background px-3 py-2 text-sm"
                        value={entryDraft.method}
                        onChange={(e) =>
                          setEntryDraft((d) => ({ ...d, method: e.target.value as PaymentMethod }))
                        }
                        disabled={entryDraft.kind !== "payment"}
                      >
                        {METHOD_OPTIONS.map((m) => (
                          <option key={m} value={m}>
                            {PAYMENT_METHOD_LABELS[m]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
                        disabled={createEntry.isPending}
                        onClick={() => void onCreateEntry(fee.id, fee.playerId)}
                      >
                        Lançar
                      </button>
                    </div>
                    <input
                      className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                      placeholder="Observação (opcional)"
                      value={entryDraft.notes}
                      onChange={(e) => setEntryDraft((d) => ({ ...d, notes: e.target.value }))}
                    />
                    {entryError ? <p className="text-sm text-danger">{entryError}</p> : null}
                  </div>
                </div>
              </Dialog>
            </article>
          );
        })}
      </div>

      <div className="rounded-xl border bg-surface p-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="competence">
              Competência
            </label>
            <input
              id="competence"
              type="month"
              className="rounded-lg border bg-background px-3 py-2.5 text-sm"
              value={competence}
              onChange={(e) => setCompetence(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="defaultFee">
              Valor padrão ({settings ? formatBrl(settings.defaultMonthlyFeeCents) : "..."})
            </label>
            <div className="flex gap-2">
              <input
                id="defaultFee"
                className="rounded-lg border bg-background px-3 py-2.5 text-sm"
                placeholder="0,00"
                value={defaultFeeInput}
                onChange={(e) => setDefaultFeeInput(e.target.value)}
              />
              <button
                type="button"
                className="rounded-lg border px-3 py-2.5 text-sm"
                onClick={() => void onSaveDefault()}
                disabled={updateDefaultFee.isPending}
              >
                Salvar
              </button>
            </div>
          </div>
          <button
            type="button"
            className="rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-strong disabled:opacity-60"
            onClick={() => void onGenerate()}
            disabled={generateFees.isPending || activePlayers.length === 0}
          >
            {generateFees.isPending ? "Gerando..." : "Gerar cobranças"}
          </button>
        </div>
        {generateError ? <p className="text-sm text-danger">{generateError}</p> : null}
      </div>

      {isLoading ? <LoadingState description="Carregando financeiro..." /> : null}
      {isError ? (
        <ErrorState
          title="Erro ao carregar financeiro"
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

      {!isLoading && !isError && rows.length === 0 ? (
        <EmptyState
          title="Sem cobranças na competência"
          description="Gere cobranças para os jogadores ativos."
        />
      ) : null}

      <div className="space-y-3">
        {rows.map(({ fee, entries: feeEntries, balanceCents }) => {
          const player = playersById.get(fee.playerId);
          const isOpen = openFeeId === fee.id;
          const settled = balanceCents <= 0;
          return (
            <article key={fee.id} className="rounded-xl border bg-surface p-4 space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="font-medium">{player?.name ?? "Jogador"}</p>
                  <p className="text-sm text-muted">
                    Cobrado {formatBrl(fee.amountCents)} · Saldo{" "}
                    <span className={settled ? "text-success" : "text-warning"}>
                      {formatBrl(balanceCents)}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  className="rounded-lg border px-3 py-2 text-sm"
                  onClick={() => setOpenFeeId(isOpen ? null : fee.id)}
                >
                  {isOpen ? "Fechar" : "Lançamentos"}
                </button>
              </div>

              {isOpen ? (
                <div className="space-y-3 border-t pt-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <div className="space-y-1">
                      <label className="text-xs text-muted" htmlFor={`fee-amount-${fee.id}`}>
                        Valor da cobrança (exceção individual)
                      </label>
                      <input
                        id={`fee-amount-${fee.id}`}
                        className="rounded-lg border bg-background px-3 py-2 text-sm"
                        placeholder={formatBrl(fee.amountCents)}
                        value={feeAmountEdit[fee.id] ?? ""}
                        onChange={(e) =>
                          setFeeAmountEdit((prev) => ({ ...prev, [fee.id]: e.target.value }))
                        }
                      />
                    </div>
                    <button
                      type="button"
                      className="rounded-lg border px-3 py-2 text-sm"
                      disabled={updateFeeAmount.isPending}
                      onClick={() => void onUpdateFeeAmount(fee.id)}
                    >
                      Atualizar valor
                    </button>
                  </div>

                  {feeEntries.length === 0 ? (
                    <p className="text-sm text-muted">Nenhum lançamento.</p>
                  ) : (
                    <div className="space-y-2">
                      {feeEntries.map((e) => (
                        <div
                          key={e.id}
                          className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
                        >
                          <span>
                            <span className="font-medium">{FEE_LEDGER_KIND_LABELS[e.kind]}</span>
                            <span className="text-muted">
                              {" "}
                              · {formatBrl(e.amountCents)}
                              {(e.paidAt ?? "")
                                ? ` · ${new Date((e.paidAt ?? "") + "T00:00:00").toLocaleDateString("pt-BR")}`
                                : ""}
                              {e.method ? ` · ${PAYMENT_METHOD_LABELS[e.method]}` : ""}
                              {e.notes ? ` · ${e.notes}` : ""}
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid gap-2 sm:grid-cols-5">
                    <select
                      className="rounded-lg border bg-background px-3 py-2 text-sm"
                      value={entryDraft.kind}
                      onChange={(e) =>
                        setEntryDraft((d) => ({ ...d, kind: e.target.value as FeeLedgerKind }))
                      }
                    >
                      {KIND_OPTIONS.map((k) => (
                        <option key={k} value={k}>
                          {FEE_LEDGER_KIND_LABELS[k]}
                        </option>
                      ))}
                    </select>
                    <input
                      className="rounded-lg border bg-background px-3 py-2 text-sm"
                      placeholder="Valor (0,00)"
                      value={entryDraft.amount}
                      onChange={(e) => setEntryDraft((d) => ({ ...d, amount: e.target.value }))}
                    />
                    <input
                      type="date"
                      className="rounded-lg border bg-background px-3 py-2 text-sm"
                      value={entryDraft.paidAt}
                      onChange={(e) => setEntryDraft((d) => ({ ...d, paidAt: e.target.value }))}
                    />
                    <select
                      className="rounded-lg border bg-background px-3 py-2 text-sm"
                      value={entryDraft.method}
                      onChange={(e) =>
                        setEntryDraft((d) => ({ ...d, method: e.target.value as PaymentMethod }))
                      }
                      disabled={entryDraft.kind !== "payment"}
                    >
                      {METHOD_OPTIONS.map((m) => (
                        <option key={m} value={m}>
                          {PAYMENT_METHOD_LABELS[m]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
                      disabled={createEntry.isPending}
                      onClick={() => void onCreateEntry(fee.id, fee.playerId)}
                    >
                      Lançar
                    </button>
                  </div>
                  <input
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                    placeholder="Observação (opcional)"
                    value={entryDraft.notes}
                    onChange={(e) => setEntryDraft((d) => ({ ...d, notes: e.target.value }))}
                  />
                  {entryError ? <p className="text-sm text-danger">{entryError}</p> : null}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      <div className="rounded-xl border bg-surface p-4 space-y-3">
        <h2 className="text-lg font-semibold">Histórico por jogador</h2>
        <select
          className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm sm:max-w-xs"
          value={historyPlayerId}
          onChange={(e) => setHistoryPlayerId(e.target.value)}
        >
          <option value="">Selecione um jogador</option>
          {(players ?? []).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {p.isActive ? "" : " (inativo)"}
            </option>
          ))}
        </select>
        {historyPlayerId ? (
          playerFees.isLoading ? (
            <LoadingState description="Carregando histórico..." />
          ) : playerHistory.length === 0 ? (
            <p className="text-sm text-muted">Nenhuma cobrança para este jogador.</p>
          ) : (
            <div className="space-y-2">
              {playerHistory.map(({ fee, balanceCents }) => (
                <div
                  key={fee.id}
                  className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
                >
                  <span>
                    {fee.competence} · {formatBrl(fee.amountCents)}
                  </span>
                  <span
                    className={
                      balanceCents <= 0 ? "text-success font-medium" : "text-warning font-medium"
                    }
                  >
                    {balanceCents <= 0 ? "Quitado" : `Saldo ${formatBrl(balanceCents)}`}
                  </span>
                </div>
              ))}
            </div>
          )
        ) : null}
      </div>
    </section>
  );
}
