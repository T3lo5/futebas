export const FEE_LEDGER_KINDS = [
  "payment",
  "waiver",
  "refund",
  "adjustment_credit",
  "adjustment_debit",
] as const;
export type FeeLedgerKind = (typeof FEE_LEDGER_KINDS)[number];

export const FEE_LEDGER_KIND_LABELS: Record<FeeLedgerKind, string> = {
  payment: "Pagamento",
  waiver: "Isenção",
  refund: "Estorno",
  adjustment_credit: "Ajuste (crédito)",
  adjustment_debit: "Ajuste (débito)",
};

export const PAYMENT_METHODS = ["pix", "cash", "transfer", "card", "other"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  pix: "PIX",
  cash: "Dinheiro",
  transfer: "Transferência",
  card: "Cartão",
  other: "Outro",
};

export type MonthlyFee = {
  id: string;
  playerId: string;
  competence: string; // YYYY-MM
  amountCents: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type FeeLedgerEntry = {
  id: string;
  monthlyFeeId: string;
  playerId: string;
  kind: FeeLedgerKind;
  amountCents: number;
  paidAt: string | null;
  method: PaymentMethod | null;
  notes: string | null;
  createdAt: string;
};

export type MonthlyFeeWithEntries = MonthlyFee & {
  entries: FeeLedgerEntry[];
  balanceCents: number;
  paidCents: number;
};
