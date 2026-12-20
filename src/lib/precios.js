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

// Soporta formato viejo: overrides[id] = number|null
// y nuevo: overrides[id] = { precio: number|null, unidad?: string }
export function getOverrideForItem(overrides, id) {
  const raw = overrides?.[id]
  if (raw === undefined) return { precio: undefined, unidad: undefined }
  if (raw === null || typeof raw === 'number') return { precio: raw, unidad: undefined }
  if (typeof raw === 'object') {
    return {
      precio: raw.precio === undefined ? undefined : raw.precio,
      unidad: raw.unidad || undefined,
    }
  }
  return { precio: undefined, unidad: undefined }
}

export function setOverrideForItem(overrides, id, patch) {
  const prev = getOverrideForItem(overrides, id)
  const next = { ...prev, ...patch }
  // Normalizar
  const precio = next.precio === undefined ? undefined : next.precio
  const unidad = next.unidad || undefined

  // Si no hay nada que overridear, limpiar clave
  if (precio === undefined && unidad === undefined) {
    const copy = { ...(overrides || {}) }
    delete copy[id]
    return copy
  }
  return {
    ...(overrides || {}),
    [id]: {
      ...(precio !== undefined ? { precio } : {}),
      ...(unidad ? { unidad } : {}),
    },
  }
}
