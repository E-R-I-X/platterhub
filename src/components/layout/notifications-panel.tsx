"use client"

import Link from "next/link"
import { Bell, CheckCheck, Trash2 } from "lucide-react"
import { useMemo, useState, useSyncExternalStore } from "react"
import { Overlay, OverlayHeader } from "@/components/ui/overlay"
import { cn } from "@/lib/utils"
import type { AppNotification } from "@/lib/types"

const READ_STORAGE_KEY = "platter-notifications-read"
const DELETED_STORAGE_KEY = "platter-notifications-deleted"
const STORAGE_CHANGE_EVENT = "platter-notifications-storage-change"

function parseStoredIds(raw: string | null): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : []
  } catch {
    return []
  }
}

function subscribeStorage(callback: () => void) {
  window.addEventListener("storage", callback)
  window.addEventListener(STORAGE_CHANGE_EVENT, callback)
  return () => {
    window.removeEventListener("storage", callback)
    window.removeEventListener(STORAGE_CHANGE_EVENT, callback)
  }
}

function getStorageSnapshot(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? "[]"
  } catch {
    return "[]"
  }
}

function getServerSnapshot(): string {
  return "[]"
}

function writeStoredIds(key: string, ids: string[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(ids))
    window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT))
  } catch {
    // ignore storage errors
  }
}

export function NotificationsButton({
  initialItems = [],
}: {
  initialItems?: AppNotification[]
}) {
  const [open, setOpen] = useState(false)
  const readRaw = useSyncExternalStore(
    subscribeStorage,
    () => getStorageSnapshot(READ_STORAGE_KEY),
    getServerSnapshot
  )
  const deletedRaw = useSyncExternalStore(
    subscribeStorage,
    () => getStorageSnapshot(DELETED_STORAGE_KEY),
    getServerSnapshot
  )

  const readIds = useMemo(() => parseStoredIds(readRaw), [readRaw])
  const deletedIds = useMemo(() => parseStoredIds(deletedRaw), [deletedRaw])

  const visibleItems = useMemo(() => {
    const deletedSet = new Set(deletedIds)
    const readSet = new Set(readIds)
    return initialItems
      .filter((item) => !deletedSet.has(item.id))
      .map((item) => ({ ...item, read: item.read || readSet.has(item.id) }))
  }, [initialItems, readIds, deletedIds])

  const unread = visibleItems.filter((n) => !n.read).length

  function markRead(id: string) {
    if (readIds.includes(id)) return
    writeStoredIds(READ_STORAGE_KEY, [...readIds, id])
  }

  function markAllRead() {
    const merged = Array.from(new Set([...readIds, ...visibleItems.map((n) => n.id)]))
    writeStoredIds(READ_STORAGE_KEY, merged)
  }

  function deleteNotification(id: string) {
    if (deletedIds.includes(id)) return
    writeStoredIds(DELETED_STORAGE_KEY, [...deletedIds, id])
  }

  function clearAllNotifications() {
    const merged = Array.from(new Set([...deletedIds, ...visibleItems.map((n) => n.id)]))
    writeStoredIds(DELETED_STORAGE_KEY, merged)
  }

  return (
    <>
      <button
        type="button"
        className="relative rounded-xl p-2.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        aria-label="Notifications"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Bell className="size-5" />
        {unread > 0 ? (
          <span className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-olive text-[10px] font-bold text-on-olive ring-2 ring-card">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>

      <Overlay
        open={open}
        onClose={() => setOpen(false)}
        placement="bottom"
        className="md:items-start md:justify-end md:p-0 md:pt-16 md:pr-6 lg:pr-10"
        panelClassName="h-[min(88dvh,36rem)] max-h-[88dvh] max-w-none md:h-auto md:max-h-[min(32rem,75vh)] md:w-[24rem] md:rounded-2xl"
      >
        <OverlayHeader
          title="Notifications"
          description="Balances due and upcoming orders"
          onClose={() => setOpen(false)}
        />
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4 py-2">
          <button
            type="button"
            disabled={visibleItems.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
            onClick={markAllRead}
          >
            <CheckCheck className="size-3.5" />
            Mark all read
          </button>
          <button
            type="button"
            disabled={visibleItems.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/50 disabled:pointer-events-none disabled:opacity-40"
            onClick={clearAllNotifications}
          >
            <Trash2 className="size-3.5" />
            Clear all
          </button>
        </div>
        <div className="min-h-[12rem] flex-1 overflow-y-auto overscroll-contain">
          {visibleItems.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">
              No notifications — you&apos;re caught up.
            </p>
          ) : (
            visibleItems.map((n) => (
              <div
                key={n.id}
                className={cn(
                  "flex items-start gap-2 border-b border-border px-4 py-3.5 transition-colors hover:bg-muted/70",
                  !n.read && "bg-olive-soft/50"
                )}
              >
                <Link
                  href={n.href || "/dashboard"}
                  onClick={() => {
                    markRead(n.id)
                    setOpen(false)
                  }}
                  className="flex min-w-0 flex-1 items-start gap-3"
                >
                  <span
                    className={cn(
                      "mt-1.5 size-2 shrink-0 rounded-full",
                      !n.read ? "bg-olive" : "bg-transparent"
                    )}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{n.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {n.body}
                    </p>
                    <p className="mt-1.5 text-[11px] text-muted-foreground/80">
                      {n.createdAt}
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => deleteNotification(n.id)}
                  aria-label={`Delete notification: ${n.title}`}
                  title="Delete notification"
                  className="shrink-0 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
        <div className="shrink-0 border-t border-border px-4 py-3 text-center">
          <Link
            href="/orders?payment=unpaid"
            className="text-xs font-medium text-olive hover:underline"
            onClick={() => setOpen(false)}
          >
            View unpaid orders
          </Link>
        </div>
      </Overlay>
    </>
  )
}
