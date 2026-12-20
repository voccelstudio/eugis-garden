import { getOverrideForItem } from './precios.js'

export function aplicarOverridesPrecios(items, overrides = {}) {
  return items.map((item) => {
    const ov = getOverrideForItem(overrides, item.id)
    const hasPrecio = ov.precio !== undefined
    const hasUnidad = !!ov.unidad
    if (!hasPrecio && !hasUnidad) return item
    return {
      ...item,
      ...(hasPrecio ? { precio: ov.precio === '' ? null : ov.precio } : {}),
      ...(hasUnidad ? { unidad: ov.unidad } : {}),
    }
  })
}

export function contarSinPrecio(items) {
  return items.filter((it) => !(Number(it.precio) > 0)).length
}

