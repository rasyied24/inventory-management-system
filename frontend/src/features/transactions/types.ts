export type Transaction = {
  id: number
  transaction_number: string
  type: 'IN' | 'OUT' | 'ADJUSTMENT_IN' | 'ADJUSTMENT_OUT'
  quantity: string
  balance?: string
  transaction_date: string
  created_at: string
  reason: string | null
  correction_reason: string | null
  supplier_name: string | null
  destination: string | null
  notes: string | null
  item: { id: number; item_code: string; name: string; unit: string }
  user: { name: string }
  corrects: { transaction_number: string } | null
  corrections?: Transaction[]
}

export const typeInfo = {
  IN: { label: 'Masuk', sign: '+', color: 'bg-emerald-50 text-emerald-700' },
  OUT: { label: 'Keluar', sign: '−', color: 'bg-red-50 text-red-700' },
  ADJUSTMENT_IN: { label: 'Penyesuaian +', sign: '+', color: 'bg-blue-50 text-blue-700' },
  ADJUSTMENT_OUT: { label: 'Penyesuaian −', sign: '−', color: 'bg-orange-50 text-orange-700' },
}

export function uuid() {
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}
