const KEY = 'eugi_precios_overrides_v1'

export function loadPreciosOverrides() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return {}
    return parsed
  } catch {
    return {}
  }
}

export function savePreciosOverrides(overrides) {
  localStorage.setItem(KEY, JSON.stringify(overrides))
}

export function normalizarPrecioInput(valor) {
  const limpio = String(valor ?? '').replace(/[^\d]/g, '')
  if (!limpio) return null
  const n = Number(limpio)
  if (!Number.isFinite(n) || n < 0) return null
  return Math.round(n)
}
