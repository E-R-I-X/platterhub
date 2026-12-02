/** Approximate NGN per 1 CAD — editable in the payment form when recording. */
export const DEFAULT_NGN_PER_CAD = 1150

export type PaymentCurrency = "CAD" | "NGN"

export function cadToNgn(amountCad: number, ngnPerCad = DEFAULT_NGN_PER_CAD): number {
  return Math.round((amountCad || 0) * ngnPerCad)
}

export function ngnToCad(amountNgn: number, ngnPerCad = DEFAULT_NGN_PER_CAD): number {
  if (!ngnPerCad) return 0
  return Math.round(((amountNgn || 0) / ngnPerCad) * 100) / 100
}

export function formatNaira(amount: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0)
}
