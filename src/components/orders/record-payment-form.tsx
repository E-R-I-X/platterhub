"use client"

import { useActionState, useMemo, useState } from "react"
import { recordPaymentAction, type PaymentActionState } from "@/app/actions/orders"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  cadToNgn,
  DEFAULT_NGN_PER_CAD,
  ngnToCad,
  type PaymentCurrency,
  formatNaira,
} from "@/lib/currency"
import { formatMoney } from "@/lib/format"
import { cn } from "@/lib/utils"

const initialState: PaymentActionState = {}

export function RecordPaymentForm({
  orderId,
  balanceDueCad,
}: {
  orderId: string
  balanceDueCad: number
}) {
  const [currency, setCurrency] = useState<PaymentCurrency>("CAD")
  const [rate, setRate] = useState(String(DEFAULT_NGN_PER_CAD))
  const ngnPerCad = Math.max(1, Number(rate) || DEFAULT_NGN_PER_CAD)
  const defaultAmount =
    currency === "CAD"
      ? String(Math.round(balanceDueCad * 100) / 100)
      : String(cadToNgn(balanceDueCad, ngnPerCad))
  const [amount, setAmount] = useState(defaultAmount)
  const [state, formAction, pending] = useActionState(
    recordPaymentAction.bind(null, orderId),
    initialState
  )

  const previewCad = useMemo(() => {
    const raw = Number(amount) || 0
    return currency === "CAD" ? raw : ngnToCad(raw, ngnPerCad)
  }, [amount, currency, ngnPerCad])

  function switchCurrency(next: PaymentCurrency) {
    const current = Number(amount) || 0
    if (next === currency) return
    if (next === "NGN") {
      setAmount(String(cadToNgn(current || balanceDueCad, ngnPerCad)))
    } else {
      setAmount(
        String(
          Math.round(
            (current ? ngnToCad(current, ngnPerCad) : balanceDueCad) * 100
          ) / 100
        )
      )
    }
    setCurrency(next)
  }

  if (balanceDueCad <= 0) return null

  return (
    <section className="surface-card p-5 sm:p-6">
      <h2 className="font-semibold tracking-tight">Record payment received</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Balance due {formatMoney(balanceDueCad)}
        {" · "}
        ≈ {formatNaira(cadToNgn(balanceDueCad, ngnPerCad))}
      </p>

      <form action={formAction} className="mt-4 space-y-4">
        <input type="hidden" name="currency" value={currency} />
        <input type="hidden" name="ngn_per_cad" value={ngnPerCad} />

        <div>
          <Label>Currency received</Label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(["CAD", "NGN"] as PaymentCurrency[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => switchCurrency(code)}
                className={cn(
                  "rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors",
                  currency === code
                    ? "border-olive bg-olive text-on-olive"
                    : "border-border bg-canvas hover:bg-muted"
                )}
              >
                {code === "CAD" ? "Canadian dollars" : "Naira"}
              </button>
            ))}
          </div>
        </div>

        <div>
          <Label htmlFor="payment_amount">
            Amount ({currency === "CAD" ? "CAD" : "₦"})
          </Label>
          <Input
            id="payment_amount"
            name="amount"
            type="number"
            min="0"
            step={currency === "CAD" ? "0.01" : "1"}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            Records as {formatMoney(previewCad)} toward the CAD balance.
          </p>
        </div>

        {currency === "NGN" ? (
          <div>
            <Label htmlFor="ngn_rate">₦ per CAD (rate used)</Label>
            <Input
              id="ngn_rate"
              type="number"
              min="1"
              step="1"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
            />
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending || previewCad <= 0}>
            {pending ? "Saving…" : "Payment received"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => {
              setCurrency("CAD")
              setAmount(String(Math.round(balanceDueCad * 100) / 100))
            }}
          >
            Fill CAD balance
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => {
              setCurrency("NGN")
              setAmount(String(cadToNgn(balanceDueCad, ngnPerCad)))
            }}
          >
            Fill ₦ balance
          </Button>
        </div>

        {state.error ? (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {state.error}
          </p>
        ) : null}
      </form>
    </section>
  )
}
