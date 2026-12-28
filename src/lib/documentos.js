import { uid } from './clientes.js'

const KEY = 'eugi_documentos_v1'
export const ESTADOS = ['borrador', 'enviado', 'aceptado', 'rechazado', 'vencido']

export function loadDocumentos({ incluirEliminados = false } = {}) {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed = raw ? JSON.parse(raw) : []
    const lista = (Array.isArray(parsed) ? parsed : []).map((d) => ({
      ...d,
      items: Array.isArray(d.items) ? d.items : [],
      estado: ESTADOS.includes(d.estado) ? d.estado : 'borrador',
    }))
    return incluirEliminados ? lista : lista.filter((d) => !d.eliminadoEn)
  } catch {
    return []
  }
}

export function saveDocumentos(documentos) {
  localStorage.setItem(KEY, JSON.stringify(documentos))
}

export function upsertDocumento(doc) {
  const normalizado = {
    id: doc.id || uid('doc'),
    tipo: doc.tipo === 'orden' ? 'orden' : 'presupuesto',
    numero: doc.numero || '',
    estado: ESTADOS.includes(doc.estado) ? doc.estado : 'borrador',
    clienteId: doc.clienteId || '',
    cliente: doc.cliente || {},
    proyecto: doc.proyecto || {},
    items: doc.items || [],
    additionalItems: doc.additionalItems || [],
    fotos: doc.fotos || {},
    fotosProyecto: doc.fotosProyecto || [],
    observaciones: doc.observaciones || {},
    ajustes: doc.ajustes || {},
    totales: doc.totales || {},
    notas: doc.notas || '',
    ordenId: doc.ordenId || null,
    presupuestoId: doc.presupuestoId || null,
    creadoEn: doc.creadoEn || new Date().toISOString(),
    actualizadoEn: new Date().toISOString(),
    eliminadoEn: doc.eliminadoEn || null,
  }
  const todos = loadDocumentos({ incluirEliminados: true })
  const idx = todos.findIndex((d) => d.id === normalizado.id)
  if (idx >= 0) todos[idx] = normalizado
  else todos.unshift(normalizado)
  saveDocumentos(todos)
  return normalizado
}

export function getDocumento(id) {
  return loadDocumentos({ incluirEliminados: true }).find((d) => d.id === id) || null
}

export function cambiarEstado(id, estado) {
  if (!ESTADOS.includes(estado)) throw new Error(`Estado inválido: ${estado}`)
  const doc = getDocumento(id)
  if (!doc) return null
  return upsertDocumento({ ...doc, estado })
}

export function deleteDocumento(id, { restaurar = false } = {}) {
  const todos = loadDocumentos({ incluirEliminados: true })
  const next = todos.map((d) =>
    d.id === id ? { ...d, eliminadoEn: restaurar ? null : new Date().toISOString() } : d,
  )
  saveDocumentos(next)
  return next
}

export function duplicarDocumento(id) {
  const doc = getDocumento(id)
  if (!doc) return null
  const { id: _id, numero: _numero, creadoEn: _creadoEn, actualizadoEn: _actualizadoEn, eliminadoEn: _eliminadoEn, ...resto } = doc
  return upsertDocumento({
    ...resto,
    estado: 'borrador',
    numero: '',
    notas: `${doc.notas || ''}`.trim() ? `${doc.notas}\n(Copia de ${doc.numero})` : `Copia de ${doc.numero}`,
  })
}

export function buscarDocumentos({ q = '', tipo = '', estado = '', clienteId = '' } = {}) {
  const texto = q.trim().toLowerCase()
  return loadDocumentos().filter((d) => {
    if (tipo && d.tipo !== tipo) return false
    if (estado && d.estado !== estado) return false
    if (clienteId && d.clienteId !== clienteId) return false
    if (!texto) return true
    return `${d.numero} ${d.cliente?.nombre || ''} ${d.proyecto?.nombreProyecto || ''} ${d.notas || ''}`
      .toLowerCase()
      .includes(texto)
  })
}

// Numeración correlativa por año. Se guarda en localStorage para sobrevivir recargas;
// con backend se puede centralizar más adelante sin cambiar el formato.
export function numeroDocumento(tipo) {
  const prefijo = tipo === 'orden' ? 'OT' : 'P'
  const anio = new Date().getFullYear()
  const key = `eugi_num_${prefijo}_${anio}`
  let seq = 0
  try {
    seq = Number(localStorage.getItem(key) || 0) || 0
  } catch {
    /* ignore */
  }
  seq += 1
  try {
    localStorage.setItem(key, String(seq))
  } catch {
    /* ignore */
  }
  return `${prefijo}-${anio}-${String(seq).padStart(4, '0')}`
}
