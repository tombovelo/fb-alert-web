export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return ''
  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} à ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function formatDateShort(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

export function timeAgo(
  iso: string | null | undefined,
  now: number = Date.now(),
): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const diff = now - date.getTime()
  if (diff < 0) return 'À venir'
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return "À l'instant"
  if (minutes < 60) return `il y a ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `il y a ${hours} h`
  const days = Math.floor(hours / 24)
  if (days < 7) return `il y a ${days} j`
  return formatDate(date)
}

export function formatPrice(value: number | null | undefined): string | null {
  if (value == null) return null
  const hasDecimals = value % 1 !== 0
  const fixed = hasDecimals
    ? Math.abs(value).toFixed(2)
    : String(Math.trunc(Math.abs(value)))
  const [intPart, decPart] = fixed.split('.')
  const spaced = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  const dec = hasDecimals && decPart ? `,${decPart}` : ''
  const sign = value < 0 ? '-' : ''
  return `${sign}${spaced}${dec} Ar`
}

export function formatAr(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
}

export function formatPercent(confidence: number | null | undefined): string | null {
  if (confidence == null) return null
  const percent = confidence <= 1 ? confidence * 100 : confidence
  return `${Math.round(percent)} %`
}

export function formatPhone(raw: string | null | undefined): string {
  if (!raw) return ''
  const digits = raw.replace(/\D/g, '')
  if (!digits) return raw.trim()
  if (digits.length === 10) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`
  }
  return digits.replace(/(\d{3})(?=\d)/g, '$1 ').trim()
}
