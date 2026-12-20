import { aWaNumero } from '../domain/telefono.js'

export const waLink = (telefono, mensaje) => {
  const n = aWaNumero(telefono)
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(mensaje)}` : null
}

export function construirMensajePresupuesto({ clienteNombre, numero, total, validoHasta, negocio, resumen, plantilla }) {
  const base =
    plantilla && plantilla.trim()
      ? plantilla
      : `Hola {{nombre}}! 🌿 Te paso el presupuesto {{numero}}:\n\n{{resumen}}\n\n💰 Total: {{total}}\n📅 Válido hasta el {{validoHasta}}\n\nCualquier consulta me escribís. ¡Gracias!\n— {{negocio}}`
  return base
    .replaceAll('{{nombre}}', clienteNombre || '')
    .replaceAll('{{numero}}', numero || '')
    .replaceAll('{{resumen}}', resumen || '')
    .replaceAll('{{total}}', total || '')
    .replaceAll('{{validoHasta}}', validoHasta || '')
    .replaceAll('{{negocio}}', negocio || "El Jardín de Eugenia")
}
