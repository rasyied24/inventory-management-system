export type Item = {
  id: number
  item_code: string
  name: string
  unit: string
  minimum_stock: string
  current_stock: string
  is_active: boolean
  deactivation_reason: string | null
}

export type Paginated<T> = { data: T[]; current_page: number; last_page: number; total: number }

export const formatQty = (value: string) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(Number(value))

// null berarti ketikan ditolak
export const toDecimal = (value: string) => {
  const v = value.replace(',', '.')
  return /^\d{0,10}(\.\d{0,2})?$/.test(v) ? v : null
}
