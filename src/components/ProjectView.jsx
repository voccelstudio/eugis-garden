import { useState } from 'react'
import { loadClientes, clienteAProyecto, direccionPrincipal } from '../lib/clientes.js'

export default function ProjectView({ proyecto, onChange, onContinue, onOpenClients }) {
  const set = (key) => (e) => onChange({ ...proyecto, [key]: e.target.value })
  const [clientes] = useState(() => loadClientes())
  const [clienteId, setClienteId] = useState(proyecto?.clienteId || '')

  const inputCls =
    'w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100'
  const labelCls = 'text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1 block'

  const seleccionarCliente = (id) => {
    setClienteId(id)
    const c = clientes.find((x) => x.id === id)
    if (c) onChange({ ...proyecto, ...clienteAProyecto(c, direccionPrincipal(c)) })
  }

  const mapsHref = proyecto.mapsUrl?.trim() ||
    (proyecto.ubicacion?.trim()
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(proyecto.ubicacion)}`
      : '')

  return (
    <div className="px-4 py-4 space-y-4">
      <div className="rounded-2xl bg-emerald-600 text-white px-4 py-3 flex items-center justify-between gap-2 text-sm font-bold">
        <span>Paso 1 de 3 · Cliente y obra</span>
        <span className="text-emerald-100 text-xs font-medium">2 Elegir · 3 Enviar</span>
      </div>

      <div className="bg-white dark:bg-[#241c21] rounded-2xl shadow-sm ring-1 ring-gray-200 dark:ring-gray-700 p-4 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">¿Para quién es el trabajo?</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Cargá el cliente y la dirección de la obra. Después elegís plantas, trabajos y accesorios.
          </p>
        </div>

        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-900/20 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">Cliente guardado</span>
            {onOpenClients && (
              <button onClick={onOpenClients} className="text-xs font-bold text-emerald-700 dark:text-emerald-400 underline">
                Administrar clientes →
              </button>
            )}
          </div>
          <select className={inputCls} value={clienteId} onChange={(e) => seleccionarCliente(e.target.value)}>
            <option value="">— Nuevo / sin cliente guardado —</option>
            {clientes.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}{c.telefono ? ` · ${c.telefono}` : ''}</option>
            ))}
          </select>
          {clienteId && (
            <button
              onClick={() => {
                const c = clientes.find((x) => x.id === clienteId)
                if (!c) return
                const dirs = c.direcciones || []
                const idx = dirs.findIndex((d) => d.id === proyecto.direccionId)
                const next = dirs[(idx + 1) % dirs.length]
                if (next) onChange({ ...proyecto, ...clienteAProyecto(c, next) })
              }}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 underline"
            >
              Cambiar dirección del cliente →
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className={labelCls}>Nombre del cliente *</label>
            <input className={inputCls} value={proyecto.nombreCliente || ''} onChange={set('nombreCliente')} placeholder="Ej: María López" />
          </div>
          <div>
            <label className={labelCls}>Teléfono de contacto</label>
            <input className={inputCls} value={proyecto.telefono || ''} onChange={set('telefono')} placeholder="0981 123 456" />
          </div>
          <div>
            <label className={labelCls}>Correo (opcional)</label>
            <input className={inputCls} type="email" value={proyecto.email || ''} onChange={set('email')} placeholder="cliente@correo.com" />
          </div>
          <div>
            <label className={labelCls}>RUC / CI (opcional)</label>
            <input className={inputCls} value={proyecto.ruc || ''} onChange={set('ruc')} placeholder="80012345-6" />
          </div>
          <div>
            <label className={labelCls}>Nombre del proyecto / obra (opcional)</label>
            <input className={inputCls} value={proyecto.nombreProyecto || ''} onChange={set('nombreProyecto')} placeholder="Ej: Jardín frente casa" />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#241c21] rounded-2xl shadow-sm ring-1 ring-gray-200 dark:ring-gray-700 p-4 space-y-4">
        <h3 className="font-bold text-gray-900 dark:text-white">Ubicación de la obra</h3>
        <div>
          <label className={labelCls}>Dirección / referencia</label>
          <input className={inputCls} value={proyecto.ubicacion || ''} onChange={set('ubicacion')} placeholder="Barrio, calle, referencia..." />
        </div>
        <div>
          <label className={labelCls}>Link de Google Maps (opcional)</label>
          <input className={inputCls} value={proyecto.mapsUrl || ''} onChange={set('mapsUrl')} placeholder="https://maps.google.com/..." />
          {mapsHref && (
            <a href={mapsHref} target="_blank" rel="noreferrer" className="inline-block mt-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400 underline underline-offset-2">
              Abrir ubicación en Google Maps
            </a>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-[#241c21] rounded-2xl shadow-sm ring-1 ring-gray-200 dark:ring-gray-700 p-4 space-y-4">
        <h3 className="font-bold text-gray-900 dark:text-white">Detalles del proyecto</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Fecha prevista (opcional)</label>
            <input className={inputCls} type="date" value={proyecto.fecha || ''} onChange={set('fecha')} />
          </div>
          <div>
            <label className={labelCls}>Tipo / prioridad (opcional)</label>
            <input className={inputCls} value={proyecto.tipo || ''} onChange={set('tipo')} placeholder="Ej: mantenimiento, diseño nuevo, reforma" />
          </div>
        </div>
        <div>
          <label className={labelCls}>Descripción / notas del proyecto</label>
          <textarea className={inputCls} rows={4} value={proyecto.descripcion || ''} onChange={set('descripcion')} placeholder="Medidas, accesos, preferencias del cliente, qué incluye/no incluye..." />
        </div>
      </div>

      <button
        onClick={onContinue}
        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-lg py-3.5 rounded-2xl active:scale-[0.98] transition shadow"
      >
        Siguiente: elegir plantas →
      </button>
    </div>
  )
}
