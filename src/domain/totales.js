export function calcularTotales({ items, descuentoPct = 0, ivaIncluido = true, ivaPct = 10 }) {
  const subtotal = items
    .filter((i) => !i.opcional || i.aceptado)
    .reduce((acc, i) => acc + Math.round(i.cantidad * i.precioUnit), 0)
  const descuento = Math.round((subtotal * descuentoPct) / 100)
  const base = subtotal - descuento
  const iva = ivaIncluido
    ? Math.round(base - base / (1 + ivaPct / 100)) // se "extrae" del total
    : Math.round((base * ivaPct) / 100) // se suma
  return { subtotal, descuento, iva, total: ivaIncluido ? base : base + iva }
}
