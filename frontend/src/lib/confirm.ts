import Swal from 'sweetalert2'

export async function confirmAction(title: string, text: string, confirmButtonText = 'Ya, simpan') {
  const result = await Swal.fire({
    title,
    text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText: 'Batal',
    confirmButtonColor: '#2563eb',
    reverseButtons: true,
  })

  return result.isConfirmed
}

export async function askReason(title: string) {
  const result = await Swal.fire({
    title,
    input: 'textarea',
    inputLabel: 'Alasan',
    inputAttributes: { maxlength: '255' },
    inputValidator: (value) => (value.trim() ? undefined : 'Alasan wajib diisi.'),
    showCancelButton: true,
    confirmButtonText: 'Nonaktifkan',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#dc2626',
    reverseButtons: true,
  })

  return result.isConfirmed ? String(result.value).trim() : null
}
