const KEY = 'eugi_clientes_v1'

export function uid(prefix = 'id') {
  const rand = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
  return `${prefix}-${rand}`
}

export function clienteVacio() {
  return {
    id: uid('cli'),
    nombre: '',
    telefono: '',
    email: '',
    ruc: '',
    notas: '',
    direcciones: [],
    eliminadoEn: null,
    actualizadoEn: new Date().toISOString(),
  }
}

export function loadClientes({ incluirEliminados = false } = {}) {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed = raw ? JSON.parse(raw) : []
    const lista = Array.isArray(parsed) ? parsed : []
    const normalizados = lista.map(normalizarCliente)
    return incluirEliminados ? normalizados : normalizados.filter((c) => !c.eliminadoEn)
  } catch {
    return []
  }
}

export function normalizarCliente(c) {
  const base = clienteVacio()
  const direcciones = Array.isArray(c?.direcciones)
    ? c.direcciones
        .filter((d) => d && typeof d === 'object')
        .map((d, i) => ({
          id: d.id || `dir-${i}-${(d.etiqueta || '').toLowerCase().replace(/\s+/g, '-')}`,
          etiqueta: String(d.etiqueta || ''),
          direccion: String(d.direccion || ''),
          mapsUrl: String(d.mapsUrl || ''),
          referencia: String(d.referencia || ''),
          principal: !!d.principal,
        }))
    : []
  return {
    ...base,
    ...c,
    id: c?.id || base.id,
    direcciones,
    actualizadoEn: c?.actualizadoEn || base.actualizadoEn,
  }
}

export function saveClientes(clientes) {
  localStorage.setItem(KEY, JSON.stringify(clientes))
}

export function upsertCliente(cliente) {
  const normalizado = { ...normalizarCliente(cliente), actualizadoEn: new Date().toISOString() }
  const todos = loadClientes({ incluirEliminados: true })
  const idx = todos.findIndex((c) => c.id === normalizado.id)
  if (idx >= 0) todos[idx] = normalizado
  else todos.unshift(normalizado)
  saveClientes(todos)
  return normalizado
}

export function deleteCliente(id, { restaurar = false } = {}) {
  const todos = loadClientes({ incluirEliminados: true })
  const next = todos.map((c) =>
    c.id === id ? { ...c, eliminadoEn: restaurar ? null : new Date().toISOString() } : c,
  )
  saveClientes(next)
  return next
}

export function direccionPrincipal(cliente) {
  return cliente?.direcciones?.find((d) => d.principal) || cliente?.direcciones?.[0] || null
}

export function clienteAProyecto(cliente, direccion = null) {
  const dir = direccion || direccionPrincipal(cliente)
  return {
    clienteId: cliente?.id || '',
    nombreCliente: cliente?.nombre || '',
    telefono: cliente?.telefono || '',
    email: cliente?.email || '',
    ruc: cliente?.ruc || '',
    direccionId: dir?.id || '',
    ubicacion: dir?.direccion || '',
    mapsUrl: dir?.mapsUrl || '',
    referencia: dir?.referencia || '',
  }
}
