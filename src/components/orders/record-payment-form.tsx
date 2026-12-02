"use client"

import { useActionState, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { CheckCircle2 } from "lucide-react"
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
  embedded = false,
  onSuccess,
}: {
  orderId: string
  balanceDueCad: number
  embedded?: boolean
  onSuccess?: () => void
}) {
  const router = useRouter()
  const [currency, setCurrency] = useState<PaymentCurrency>("CAD")
  const [rate, setRate] = useState(String(DEFAULT_NGN_PER_CAD))
  const ngnPerCad = Math.max(1, Number(rate) || DEFAULT_NGN_PER_CAD)
  const [draftAmount, setDraftAmount] = useState<{
    forBalance: number
    value: string
  } | null>(null)
  const [state, formAction, pending] = useActionState(
    recordPaymentAction.bind(null, orderId),
    initialState
  )

  const defaultAmount =
    currency === "CAD"
      ? String(Math.round(balanceDueCad * 100) / 100)
      : String(cadToNgn(balanceDueCad, ngnPerCad))

  const amount =
    draftAmount && draftAmount.forBalance === balanceDueCad
      ? draftAmount.value
      : defaultAmount

  useEffect(() => {
    if (!state.ok || !state.timestamp) return
    router.refresh()
    onSuccess?.()
  }, [state.ok, state.timestamp, router, onSuccess])

  const previewCad = useMemo(() => {
    const raw = Number(amount) || 0
    return currency === "CAD" ? raw : ngnToCad(raw, ngnPerCad)
  }, [amount, currency, ngnPerCad])

  function setAmount(value: string) {
    setDraftAmount({ forBalance: balanceDueCad, value })
  }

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

  const formContent = (
    <form action={formAction} className={cn("space-y-4", !embedded && "mt-4")}>
      <input type="hidden" name="currency" value={currency} />
      <input type="hidden" name="ngn_per_cad" value={ngnPerCad} />

      <div>
        <Label>Payment received in</Label>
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
              {code === "CAD" ? "Canadian dollars (CAD)" : "Naira (₦)"}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label htmlFor={`payment_amount_${orderId}`}>
          Amount received ({currency === "CAD" ? "CAD" : "₦"})
        </Label>
        <Input
          id={`payment_amount_${orderId}`}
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
          <Label htmlFor={`ngn_rate_${orderId}`}>₦ per CAD (exchange rate)</Label>
          <Input
            id={`ngn_rate_${orderId}`}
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
          {pending
            ? "Saving…"
            : currency === "CAD"
              ? "Mark paid in CAD"
              : "Mark paid in Naira"}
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

      {state.ok && state.message ? (
        <p className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{state.message}</span>
        </p>
      ) : null}
    </form>
  )

  if (embedded) {
    return (
      <div>
        <p className="mb-4 text-sm text-muted-foreground">
          Balance due <strong className="text-foreground">{formatMoney(balanceDueCad)}</strong>
          {" · "}≈ {formatNaira(cadToNgn(balanceDueCad, ngnPerCad))}
        </p>
        {formContent}
      </div>
    )
  }

  return (
    <section className="surface-card p-5 sm:p-6">
      <h2 className="font-semibold tracking-tight">Record payment received</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Balance due {formatMoney(balanceDueCad)}
        {" · "}
        ≈ {formatNaira(cadToNgn(balanceDueCad, ngnPerCad))}
      </p>
      {formContent}
    </section>
  )
}
