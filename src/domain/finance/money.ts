export function brlToCents(value: string | number): number {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Valor inválido.");
    return Math.round(value * 100);
  }
  const clean = value.trim().replace(/\s/g, "").replace(/\./g, "").replace(",", ".");
  if (!/^-?\d+(\.\d{1,2})?$/.test(clean)) throw new Error("Valor inválido.");
  const sign = clean.startsWith("-") ? -1 : 1;
  const abs = clean.replace("-", "");
  const [intPart, decPart = ""] = abs.split(".");
  return sign * (Number(intPart) * 100 + Number(decPart.padEnd(2, "0").slice(0, 2)));
}

export function centsToBrl(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(Math.round(cents));
  const intPart = Math.floor(abs / 100);
  const decPart = String(abs % 100).padStart(2, "0");
  return `${sign}${intPart},${decPart}`;
}

export function formatBrl(cents: number): string {
  return `R$ ${centsToBrl(cents)}`;
}

export function numericToCents(value: string | number): number {
  if (typeof value === "number") return Math.round(value * 100);
  const trimmed = value.trim();
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) throw new Error(`Valor numérico inválido: ${value}`);
  const sign = trimmed.startsWith("-") ? -1 : 1;
  const abs = trimmed.replace("-", "");
  const [i, d = ""] = abs.split(".");
  return sign * (Number(i) * 100 + Number(d.padEnd(2, "0").slice(0, 2)));
}

export function centsToNumeric(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(Math.round(cents));
  const intPart = Math.floor(abs / 100);
  const decPart = String(abs % 100).padStart(2, "0");
  return `${sign}${intPart}.${decPart}`;
}

export function centsToDbNumber(cents: number): number {
  return Math.round(cents) / 100;
}
