// Expande ítems con `variantes` (S/M/L) en entradas independientes del catálogo.
// La primera variante conserva el id original para no romper borradores ni overrides.
export const ETIQUETAS_TAMANO = { S: 'Chico', M: 'Mediano', L: 'Grande' }

export function expandirTamanos(items) {
  return items.flatMap((item) => {
    if (!Array.isArray(item.variantes) || item.variantes.length === 0) return [item]
    return item.variantes.map((v, i) => {
      if (i === 0) {
        return {
          ...item,
          nombre: v.nombre || item.nombre,
          detalle: v.detalle || item.detalle,
          descripcion: v.descripcion || item.descripcion,
          precio: v.precio ?? item.precio,
          unidad: v.unidad || item.unidad,
          tamano: v.tamano,
          variantes: undefined,
        }
      }
      return {
        ...item,
        id: v.id || `${item.id}-${String(v.tamano || 's').toLowerCase()}`,
        nombre: v.nombre || item.nombre,
        detalle: v.detalle || item.detalle,
        descripcion: v.descripcion || item.descripcion,
        precio: v.precio ?? item.precio,
        unidad: v.unidad || item.unidad,
        tamano: v.tamano,
        editable: v.editable ?? item.editable,
        variantes: undefined,
      }
    })
  })
}
