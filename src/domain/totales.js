// Todos los ítems (catálogo + adicionales) entran con { cantidad, precioUnit }.
// `opcional` permite cotizar alternativas que sólo cuentan si fueron aceptadas.
export function calcularTotales({ items = [], descuentoPct = 0, ivaIncluido = true, ivaPct = 10 }) {
  const subtotal = items
    .filter((i) => !i.opcional || i.aceptado)
    .reduce((acc, i) => acc + Math.round(Number(i.cantidad || 0) * Number(i.precioUnit || 0)), 0)
  const descuento = Math.round((subtotal * Number(descuentoPct || 0)) / 100)
  const base = subtotal - descuento
  const iva = ivaIncluido
    ? Math.round(base - base / (1 + Number(ivaPct || 0) / 100)) // se "extrae" del total
    : Math.round((base * Number(ivaPct || 0)) / 100) // se suma
  return { subtotal, descuento, iva, total: ivaIncluido ? base : base + iva }
}
