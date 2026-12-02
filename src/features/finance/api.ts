import { getSupabaseClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import { centsToDbNumber, numericToCents } from "@/domain/finance/money";
import type {
  FeeLedgerEntry,
  FeeLedgerKind,
  MonthlyFee,
  PaymentMethod,
} from "@/domain/finance/types";

type FeeRow = Database["public"]["Tables"]["monthly_fees"]["Row"];
type EntryRow = Database["public"]["Tables"]["fee_ledger_entries"]["Row"];

function mapFee(r: FeeRow): MonthlyFee {
  return {
    id: r.id,
    playerId: r.player_id,
    competence: r.competence,
    amountCents: numericToCents(r.amount),
    notes: r.notes,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapEntry(r: EntryRow): FeeLedgerEntry {
  return {
    id: r.id,
    monthlyFeeId: r.monthly_fee_id,
    playerId: r.player_id,
    kind: r.kind as FeeLedgerKind,
    amountCents: numericToCents(r.amount),
    paidAt: r.paid_at,
    method: (r.method as PaymentMethod | null) ?? null,
    notes: r.notes,
    createdAt: r.created_at,
  };
}

export async function getAppSettings(): Promise<{ defaultMonthlyFeeCents: number }> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from("app_settings").select("*").eq("id", 1).single();
  if (error) throw new Error(error.message);
  return { defaultMonthlyFeeCents: numericToCents(data.default_monthly_fee) };
}

export async function updateDefaultMonthlyFee(cents: number): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from("app_settings")
    .update({ default_monthly_fee: centsToDbNumber(cents) })
    .eq("id", 1);
  if (error) throw new Error(error.message);
}

export async function listFeesByCompetence(competence: string): Promise<MonthlyFee[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("monthly_fees")
    .select("*")
    .eq("competence", competence)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data as FeeRow[]).map(mapFee);
}

export async function listEntriesForFees(feeIds: string[]): Promise<FeeLedgerEntry[]> {
  if (feeIds.length === 0) return [];
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("fee_ledger_entries")
    .select("*")
    .in("monthly_fee_id", feeIds)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data as EntryRow[]).map(mapEntry);
}

export async function listPlayerFees(playerId: string): Promise<MonthlyFee[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("monthly_fees")
    .select("*")
    .eq("player_id", playerId)
    .order("competence", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as FeeRow[]).map(mapFee);
}

export async function generateFeesForCompetence(input: {
  competence: string;
  playerIds: string[];
  amountCentsByPlayer: Record<string, number>;
  defaultCents: number;
}): Promise<void> {
  const supabase = getSupabaseClient();
  const rows = input.playerIds.map((playerId) => ({
    player_id: playerId,
    competence: input.competence,
    amount: centsToDbNumber(input.amountCentsByPlayer[playerId] ?? input.defaultCents),
  }));
  if (rows.length === 0) return;
  const { error } = await supabase.from("monthly_fees").upsert(rows, {
    onConflict: "player_id,competence",
    ignoreDuplicates: true,
  });
  if (error) throw new Error(error.message);
}

export async function createLedgerEntry(input: {
  monthlyFeeId: string;
  playerId: string;
  kind: FeeLedgerKind;
  amountCents: number;
  paidAt: string | null;
  method: PaymentMethod | null;
  notes: string | null;
}): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("fee_ledger_entries").insert({
    monthly_fee_id: input.monthlyFeeId,
    player_id: input.playerId,
    kind: input.kind,
    amount: centsToDbNumber(input.amountCents),
    paid_at: input.paidAt,
    method: input.method,
    notes: input.notes,
  });
  if (error) throw new Error(error.message);
}

export async function updateMonthlyFeeAmount(feeId: string, amountCents: number): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from("monthly_fees")
    .update({ amount: centsToDbNumber(amountCents) })
    .eq("id", feeId);
  if (error) throw new Error(error.message);
}
