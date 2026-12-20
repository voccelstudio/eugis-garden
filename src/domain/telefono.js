/** "0981 123 456" | "+595 981 123456" | "981123456" -> "595981123456" | null */
export function aWaNumero(raw) {
  const d = String(raw ?? '').replace(/\D/g, '')
  if (d.startsWith('595')) return d.length === 12 ? d : null
  if (d.startsWith('0') && d.length === 10) return '595' + d.slice(1)
  if (d.length === 9 && d.startsWith('9')) return '595' + d
  return null
}
