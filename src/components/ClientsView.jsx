import { useState } from 'react'
import {
  loadClientes,
  upsertCliente,
  deleteCliente,
  clienteVacio,
  direccionPrincipal,
  clienteAProyecto,
} from '../lib/clientes.js'

const inputCls =
  'w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100'
const labelCls = 'text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1 block'

export default function ClientsView({ onSeleccionar, onBack }) {
  const [clientes, setClientes] = useState(() => loadClientes())
  const [editando, setEditando] = useState(null)
  const [q, setQ] = useState('')
  const [confirmar, setConfirmar] = useState(null)

  const nuevo = () => setEditando(clienteVacio())
  const editar = (c) => setEditando({ ...c, direcciones: (c.direcciones || []).map((d) => ({ ...d })) })
  const guardar = (c) => {
    const ok = upsertCliente(c)
    setEditando(null)
    setClientes(loadClientes())
    return ok
  }
  const borrar = (id) => {
    deleteCliente(id)
    setConfirmar(null)
    setClientes(loadClientes())
  }

  const filtrados = clientes.filter((c) => {
    const t = q.trim().toLowerCase()
    if (!t) return true
    return `${c.nombre} ${c.telefono} ${c.email || ''} ${c.ruc || ''}`.toLowerCase().includes(t)
  })

  if (editando) {
    return (
      <ClientEditor cliente={editando} onChange={setEditando} onGuardar={guardar} onCancelar={() => setEditando(null)} />
    )
  }

  return (
    <div className="h-dvh flex flex-col bg-[#fdeef5] dark:bg-[#171114] text-gray-800 dark:text-gray-100 select-none">
      <header className="flex items-center justify-between px-4 py-3 bg-emerald-700 text-white">
        <button onClick={onBack} className="flex items-center gap-1 font-semibold active:scale-95">
          <span className="text-lg leading-none">←</span> Volver
        </button>
        <h1 className="font-bold text-lg">Clientes</h1>
        <button onClick={nuevo} className="font-semibold bg-white/15 px-3 py-2 rounded-full active:scale-95">
          + Nuevo
        </button>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        <input className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre, teléfono, RUC…" />

        {filtrados.length === 0 && (
          <div className="text-center text-gray-400 dark:text-gray-500 py-16">
            <div className="text-4xl mb-2">👥</div>
            <p>No hay clientes todavía.</p>
            <button onClick={nuevo} className="mt-3 text-emerald-700 dark:text-emerald-400 font-semibold underline">
              Cargar el primero
            </button>
          </div>
        )}

        {filtrados.map((c) => {
          const dir = direccionPrincipal(c)
          return (
            <div key={c.id} className="rounded-2xl bg-white dark:bg-[#241c21] shadow-sm ring-1 ring-gray-200 dark:ring-gray-700 p-4 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-bold text-gray-900 dark:text-white truncate">{c.nombre || 'Sin nombre'}</h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {c.telefono || 'Sin teléfono'} {c.email ? `· ${c.email}` : ''} {c.ruc ? `· RUC ${c.ruc}` : ''}
                  </p>
                  {dir && <p className="text-xs text-gray-500 dark:text-gray-400 truncate">📍 {dir.direccion}</p>}
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => editar(c)} className="text-sm font-semibold text-emerald-700 dark:text-emerald-400" aria-label={`Editar ${c.nombre}`}>
                    ✏️
                  </button>
                  <button onClick={() => setConfirmar(c)} className="text-sm font-semibold text-red-500" aria-label={`Eliminar ${c.nombre}`}>
                    🗑️
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {c.telefono && (
                  <a href={`https://wa.me/${c.telefono.replace(/[^\d]/g, '')}`} target="_blank" rel="noreferrer" className="text-xs font-semibold bg-[#25D366]/15 text-[#128C4A] dark:text-emerald-400 px-2.5 py-1.5 rounded-full">
                    💬 WhatsApp
                  </a>
                )}
                {dir?.mapsUrl && (
                  <a href={dir.mapsUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 px-2.5 py-1.5 rounded-full">
                    🗺️ Mapa
                  </a>
                )}
                {onSeleccionar && (
                  <button
                    onClick={() => onSeleccionar(clienteAProyecto(c, dir))}
                    className="text-xs font-bold bg-emerald-600 text-white px-3 py-1.5 rounded-full active:scale-95"
                  >
                    Usar en proyecto →
                  </button>
                )}
              </div>

              {confirmar?.id === c.id && (
                <div className="rounded-xl bg-red-50 dark:bg-red-900/20 p-3 flex items-center justify-between gap-2">
                  <span className="text-sm">¿Eliminar {c.nombre}?</span>
                  <div className="flex gap-2">
                    <button onClick={() => borrar(c.id)} className="text-sm font-bold text-red-600">Sí, eliminar</button>
                    <button onClick={() => setConfirmar(null)} className="text-sm font-semibold text-gray-600 dark:text-gray-300">Cancelar</button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </main>
    </div>
  )
}

function ClientEditor({ cliente, onChange, onGuardar, onCancelar }) {
  const set = (key) => (e) => onChange({ ...cliente, [key]: e.target.value })
  const setDir = (id, key, value) =>
    onChange({
      ...cliente,
      direcciones: cliente.direcciones.map((d) => (d.id === id ? { ...d, [key]: value } : d)),
    })
  const agregarDir = () =>
    onChange({
      ...cliente,
      direcciones: [
        ...cliente.direcciones,
        { id: `dir-${Date.now()}`, etiqueta: '', direccion: '', mapsUrl: '', referencia: '', principal: cliente.direcciones.length === 0 },
      ],
    })
  const quitarDir = (id) =>
    onChange({ ...cliente, direcciones: cliente.direcciones.filter((d) => d.id !== id) })
  const hacerPrincipal = (id) =>
    onChange({
      ...cliente,
      direcciones: cliente.direcciones.map((d) => ({ ...d, principal: d.id === id })),
    })

  return (
    <div className="h-dvh flex flex-col bg-[#fdeef5] dark:bg-[#171114] text-gray-800 dark:text-gray-100 select-none">
      <header className="flex items-center justify-between px-4 py-3 bg-emerald-700 text-white">
        <button onClick={onCancelar} className="flex items-center gap-1 font-semibold">
          <span className="text-lg leading-none">←</span> Volver
        </button>
        <h1 className="font-bold text-lg">{cliente.id.startsWith('cli-') && cliente.nombre ? 'Editar cliente' : 'Nuevo cliente'}</h1>
        <div className="w-14" />
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        <section className="bg-white dark:bg-[#241c21] rounded-2xl ring-1 ring-gray-200 dark:ring-gray-700 p-4 space-y-3">
          <h2 className="font-bold text-gray-900 dark:text-white">Datos del cliente</h2>
          <div>
            <label className={labelCls}>Nombre *</label>
            <input className={inputCls} value={cliente.nombre} onChange={set('nombre')} placeholder="Ej: María López" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Teléfono</label>
              <input className={inputCls} type="tel" value={cliente.telefono} onChange={set('telefono')} placeholder="0981 123 456" />
            </div>
            <div>
              <label className={labelCls}>Correo</label>
              <input className={inputCls} type="email" value={cliente.email} onChange={set('email')} />
            </div>
            <div>
              <label className={labelCls}>RUC / CI</label>
              <input className={inputCls} value={cliente.ruc} onChange={set('ruc')} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Notas</label>
            <textarea className={inputCls} rows={2} value={cliente.notas} onChange={set('notas')} placeholder="Preferencias, datos de facturación, etc." />
          </div>
        </section>

        <section className="bg-white dark:bg-[#241c21] rounded-2xl ring-1 ring-gray-200 dark:ring-gray-700 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-900 dark:text-white">Direcciones</h2>
            <button onClick={agregarDir} className="text-sm font-bold text-emerald-700 dark:text-emerald-400">+ Agregar</button>
          </div>
          {cliente.direcciones.length === 0 && (
            <p className="text-sm text-gray-500">Cargá una dirección de obra o de casa.</p>
          )}
          {cliente.direcciones.map((d, i) => (
            <div key={d.id} className="rounded-xl border border-gray-200 dark:border-gray-700 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <input
                  className={`${inputCls} max-w-[180px]`}
                  value={d.etiqueta}
                  onChange={(e) => setDir(d.id, 'etiqueta', e.target.value)}
                  placeholder={`Dirección ${i + 1} (Casa, Obra…)`}
                />
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => hacerPrincipal(d.id)}
                    className={`text-xs font-bold px-2 py-1.5 rounded-full ${d.principal ? 'bg-emerald-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}
                  >
                    {d.principal ? 'Principal' : 'Hacer principal'}
                  </button>
                  <button onClick={() => quitarDir(d.id)} className="text-xs font-bold text-red-500" aria-label="Quitar dirección">✕</button>
                </div>
              </div>
              <input className={inputCls} value={d.direccion} onChange={(e) => setDir(d.id, 'direccion', e.target.value)} placeholder="Calle, número, barrio, ciudad" />
              <input className={inputCls} value={d.referencia} onChange={(e) => setDir(d.id, 'referencia', e.target.value)} placeholder="Referencia (opcional)" />
              <input className={inputCls} value={d.mapsUrl} onChange={(e) => setDir(d.id, 'mapsUrl', e.target.value)} placeholder="Link de Google Maps (opcional)" />
            </div>
          ))}
        </section>

        <button
          onClick={() => onGuardar(cliente)}
          disabled={!cliente.nombre.trim()}
          className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-lg py-3.5 rounded-2xl active:scale-[0.98] transition"
        >
          Guardar cliente
        </button>
      </main>
    </div>
  )
}
