import { api, ApiError } from '@/lib/api'

export type Pending = { key: string; summary: string; body: Record<string, unknown> }

const storageKey = (userId: number) => `pending-trx-${userId}`

export function getPending(userId: number): Pending | null {
  try {
    return JSON.parse(localStorage.getItem(storageKey(userId)) ?? 'null')
  } catch {
    return null
  }
}

export async function sendTransaction(userId: number, pending: Pending) {
  localStorage.setItem(storageKey(userId), JSON.stringify(pending))
  try {
    await api('/api/transactions', 'POST', pending.body, { 'Idempotency-Key': pending.key })
    localStorage.removeItem(storageKey(userId))
  } catch (e) {
    // Hanya hapus jika server pasti menolak
    if (e instanceof ApiError && [403, 409, 422].includes(e.status)) localStorage.removeItem(storageKey(userId))
    throw e
  }
}
