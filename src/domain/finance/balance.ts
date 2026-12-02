import type { FeeLedgerEntry, FeeLedgerKind } from "./types";

export function entryBalanceDelta(kind: FeeLedgerKind, amountCents: number): number {
  switch (kind) {
    case "payment":
    case "waiver":
    case "adjustment_credit":
      return -amountCents;
    case "refund":
    case "adjustment_debit":
      return amountCents;
  }
}

export function computeFeeBalance(
  amountCents: number,
  entries: Pick<FeeLedgerEntry, "kind" | "amountCents">[],
): number {
  return entries.reduce((acc, e) => acc + entryBalanceDelta(e.kind, e.amountCents), amountCents);
}

export function computePaidCents(entries: Pick<FeeLedgerEntry, "kind" | "amountCents">[]): number {
  return entries.reduce((acc, e) => (e.kind === "payment" ? acc + e.amountCents : acc), 0);
}
