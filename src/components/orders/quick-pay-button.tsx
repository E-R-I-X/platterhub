"use client"

import { useState } from "react"
import { Banknote } from "lucide-react"
import { RecordPaymentForm } from "@/components/orders/record-payment-form"
import { Overlay, OverlayHeader } from "@/components/ui/overlay"
import { Button } from "@/components/ui/button"

export function QuickPayButton({
  orderId,
  orderNumber,
  customerName,
  balanceDueCad,
}: {
  orderId: string
  orderNumber: string
  customerName: string
  balanceDueCad: number
}) {
  const [open, setOpen] = useState(false)

  if (balanceDueCad <= 0) return null

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          setOpen(true)
        }}
      >
        <Banknote className="size-3.5" />
        Mark paid
      </Button>

      <Overlay open={open} onClose={() => setOpen(false)}>
        <OverlayHeader
          title="Record payment received"
          description={`${orderNumber} · ${customerName}`}
          onClose={() => setOpen(false)}
        />
        <div className="overflow-y-auto px-5 py-4">
          <RecordPaymentForm
            orderId={orderId}
            balanceDueCad={balanceDueCad}
            embedded
            onSuccess={() => setOpen(false)}
          />
        </div>
      </Overlay>
    </>
  )
}
