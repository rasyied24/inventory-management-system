export class ApiError extends Error {
  status: number
  errors: Record<string, string[]>

  constructor(status: number, message: string, errors: Record<string, string[]> = {}) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

function csrfToken(): string {
  const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/)
  return match ? decodeURIComponent(match[1]) : ''
}

export async function api<T>(url: string, method = 'GET', body?: unknown, extra: Record<string, string> = {}): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-XSRF-TOKEN': csrfToken(), ...extra },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => {
    throw new ApiError(0, 'Koneksi terputus. Periksa jaringan lalu coba lagi.')
  })

  if (response.status === 204) return undefined as T

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    // Sesi habis atau akun dinonaktifkan: kembali ke halaman login
    const expired = [401, 419].includes(response.status) || data?.message === 'Akun Anda tidak aktif.'
    if (expired && !['/api/user', '/api/login'].includes(url)) window.location.assign('/login')

    const message = response.status >= 500 ? 'Server sedang bermasalah. Coba lagi.' : data?.message
    throw new ApiError(response.status, message ?? 'Terjadi kesalahan.', data?.errors)
  }

  return data as T
}
