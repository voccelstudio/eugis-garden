import { aWaNumero } from '../domain/telefono.js'

export const waLink = (telefono, mensaje) => {
  const n = aWaNumero(telefono)
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(mensaje)}` : null
}

export function construirMensajePresupuesto({ clienteNombre, numero, total, validoHasta, negocio, resumen }) {
  return `Hola ${clienteNombre || ''}! 🌿 Te paso el presupuesto ${numero}:\n\n${resumen}\n\n💰 Total: ${total}\n📅 Válido hasta el ${validoHasta}\n\nCualquier consulta me escribís. ¡Gracias!\n— ${negocio || "El Jardín de Eugenia"}`
}
