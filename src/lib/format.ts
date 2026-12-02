import { format, parseISO, isValid } from "date-fns"
import type { OrderType, PaymentStatus, OrderStatus, MenuVariant } from "@/lib/types"

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0)
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  const diffMs = date.getTime() - Date.now()
  const abs = Math.abs(diffMs)
  const minutes = Math.round(abs / 60000)
  const hours = Math.round(abs / 3600000)
  const days = Math.round(abs / 86400000)
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" })
  if (minutes < 60) return rtf.format(Math.sign(diffMs) * Math.max(minutes, 1), "minute")
  if (hours < 48) return rtf.format(Math.sign(diffMs) * hours, "hour")
  return rtf.format(Math.sign(diffMs) * days, "day")
}

export function formatDate(value: string | Date, pattern = "MMM d, yyyy"): string {
  const date = typeof value === "string" ? parseISO(value) : value
  if (!isValid(date)) return "—"
  return format(date, pattern)
}

export function formatDateLong(value: string | Date): string {
  return formatDate(value, "EEEE, MMMM d, yyyy")
}

export function formatOrderType(type: OrderType): string {
  return type === "food_delivery" ? "Food Delivery" : "Event Catering"
}

export function formatPaymentStatus(status: PaymentStatus): string {
  switch (status) {
    case "paid":
      return "Paid"
    case "partial":
      return "Partial"
    case "failed":
      return "Failed"
    default:
      return "Pending"
  }
}

export function formatOrderStatus(status: OrderStatus): string {
  return status.charAt(0).toUpperCase() + status.slice(1)
}

export function formatVariant(variant: MenuVariant | null | undefined): string {
  if (!variant) return "—"
  return variant.charAt(0).toUpperCase() + variant.slice(1)
}

export function isPreferredDeliveryDay(dateStr: string): boolean {
  const date = parseISO(dateStr)
  if (!isValid(date)) return true
  const day = date.getDay()
  // Thursday (4) through Sunday (0)
  return day === 4 || day === 5 || day === 6 || day === 0
}

export function customerInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

export function balanceDue(total: number, paid: number): number {
  return Math.max(0, (total || 0) - (paid || 0))
}

export function isUnpaidOrder(order: {
  total_price: number
  amount_paid: number
  payment_status: PaymentStatus
  status: OrderStatus
}): boolean {
  if (order.status === "cancelled") return false
  if (balanceDue(order.total_price, order.amount_paid) > 0) return true
  return (
    order.payment_status === "pending" ||
    order.payment_status === "partial" ||
    order.payment_status === "failed"
  )
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`
}
