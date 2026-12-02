import { describe, expect, it } from "vitest";
import { computeFeeBalance, computePaidCents } from "./balance";

describe("computeFeeBalance", () => {
  it("computes partial and full payment", () => {
    const amount = 10000;
    expect(computeFeeBalance(amount, [{ kind: "payment", amountCents: 4000 }])).toBe(6000);
    expect(
      computeFeeBalance(amount, [
        { kind: "payment", amountCents: 4000 },
        { kind: "payment", amountCents: 6000 },
      ]),
    ).toBe(0);
  });

  it("handles waiver, refund and adjustments", () => {
    const amount = 10000;
    expect(computeFeeBalance(amount, [{ kind: "waiver", amountCents: 10000 }])).toBe(0);
    expect(
      computeFeeBalance(amount, [
        { kind: "payment", amountCents: 10000 },
        { kind: "refund", amountCents: 2000 },
      ]),
    ).toBe(2000);
    expect(computeFeeBalance(amount, [{ kind: "adjustment_credit", amountCents: 3000 }])).toBe(
      7000,
    );
    expect(computeFeeBalance(amount, [{ kind: "adjustment_debit", amountCents: 3000 }])).toBe(
      13000,
    );
  });
});

describe("computePaidCents", () => {
  it("sums only payments", () => {
    expect(
      computePaidCents([
        { kind: "payment", amountCents: 5000 },
        { kind: "waiver", amountCents: 5000 },
      ]),
    ).toBe(5000);
  });
});
