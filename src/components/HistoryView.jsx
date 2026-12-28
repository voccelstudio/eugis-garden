import { useMemo, useState } from 'react'
import {
  buscarDocumentos,
  cambiarEstado,
  duplicarDocumento,
  deleteDocumento,
  ESTADOS,
} from '../lib/documentos.js'
import { generarPresupuestoPDF } from '../pdf/presupuestoPDF.js'
import { generateOrdenPDF } from '../pdf/ordenPDF.js'
import { formatGs } from '../domain/dinero.js'

const inputCls =
  'w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100'
const estadoColor = {
  borrador: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  enviado: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  aceptado: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  rechazado: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  vencido: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
}

export default function HistoryView({ contacto, logo, ajustes, onAbrir, onBack }) {
  const [q, setQ] = useState('')
  const [tipo, setTipo] = useState('')
  const [estado, setEstado] = useState('')
  const [generando, setGenerando] = useState('')
  const [confirmar, setConfirmar] = useState(null)
  const [docs, setDocs] = useState(() => buscarDocumentos())

  const refresh = () => setDocs(buscarDocumentos({ q, tipo, estado }))

  const filtered = useMemo(
    () => buscarDocumentos({ q, tipo, estado }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [q, tipo, estado, docs],
  )

  const setEstadoDoc = (id, nuevo) => {
    cambiarEstado(id, nuevo)
    refresh()
  }

  const regenerar = async (doc, tipoDoc = doc.tipo) => {
    setGenerando(doc.id)
    try {
      const cliente = doc.cliente || {}
      const proyecto = doc.proyecto || {}
      if (tipoDoc === 'orden') {
        await generateOrdenPDF({
          plantas: doc.items || [],
          contacto,
          logo,
          numero: doc.numero,
          observaciones: doc.observaciones || {},
          fotos: doc.fotos || {},
          fotosProyecto: doc.fotosProyecto || [],
          cliente,
          proyecto,
        })
      } else {
        const { doc: pdf } = await generarPresupuestoPDF({
          items: doc.items || [],
          additionalItems: doc.additionalItems || [],
          contactoNegocio: contacto,
          cliente,
          logo,
          numero: doc.numero,
          observaciones: doc.observaciones || {},
          ajustes: doc.ajustes || ajustes,
          proyecto,
        })
        const slug = (cliente.nombre || 'cliente')
          .toLowerCase()
          .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .slice(0, 40) || 'cliente'
        pdf.save(`presupuesto-${slug}-${doc.numero}.pdf`)
      }
    } catch (err) {
      console.error(err)
      alert('No se pudo generar el PDF. Revisá la consola.')
    } finally {
      setGenerando('')
    }
  }

  const generarOrdenDesdePresupuesto = (doc) => {
    onAbrir?.({
      ...doc,
      destino: 'orden',
      numeroNuevo: true,
    })
  }

  return (
    <div className="h-dvh flex flex-col bg-[#fdeef5] dark:bg-[#171114] text-gray-800 dark:text-gray-100 select-none">
      <header className="flex items-center justify-between px-4 py-3 bg-emerald-700 text-white">
        <button onClick={onBack} className="flex items-center gap-1 font-semibold active:scale-95">
          <span className="text-lg leading-none">←</span> Volver
        </button>
        <h1 className="font-bold text-lg">Historial</h1>
        <div className="w-14" />
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar número, cliente, proyecto…" />
          <select className={inputCls} value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="">Todos los tipos</option>
            <option value="presupuesto">Presupuestos</option>
            <option value="orden">Órdenes</option>
          </select>
          <select className={inputCls} value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="">Todos los estados</option>
            {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        </div>

        {filtered.length === 0 && (
          <div className="text-center text-gray-400 dark:text-gray-500 py-16">
            <div className="text-4xl mb-2">📂</div>
            <p>No hay documentos con esos filtros.</p>
          </div>
        )}

        {filtered.map((d) => (
          <div key={d.id} className="rounded-2xl bg-white dark:bg-[#241c21] shadow-sm ring-1 ring-gray-200 dark:ring-gray-700 p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-bold text-gray-900 dark:text-white truncate">
                  {d.tipo === 'orden' ? '🛠️' : '📄'} {d.numero || 'Sin número'}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {d.cliente?.nombre || 'Sin cliente'} {d.proyecto?.nombreProyecto ? `· ${d.proyecto.nombreProyecto}` : ''}
                </p>
                <p className="text-xs text-gray-400">
                  {new Date(d.creadoEn).toLocaleString('es-PY')} · {d.items?.length || 0} ítems
                  {d.tipo === 'presupuesto' && d.totales?.total ? ` · ${formatGs(d.totales.total)}` : ''}
                </p>
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${estadoColor[d.estado] || ''}`}>
                {d.estado}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                className="text-xs border border-gray-300 dark:border-gray-600 rounded-full px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
                value={d.estado}
                onChange={(e) => setEstadoDoc(d.id, e.target.value)}
                aria-label={`Estado de ${d.numero}`}
              >
                {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
              </select>
              <button onClick={() => regenerar(d)} disabled={!!generando} className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                {generando === d.id ? 'Generando…' : '📄 Ver PDF'}
              </button>
              <button onClick={() => onAbrir?.(d)} className="text-xs font-bold text-emerald-700 dark:text-emerald-400">✏️ Reabrir</button>
              <button onClick={() => { duplicarDocumento(d.id); refresh() }} className="text-xs font-bold text-emerald-700 dark:text-emerald-400">⧉ Duplicar</button>
              {d.tipo === 'presupuesto' && d.estado === 'aceptado' && (
                <button onClick={() => generarOrdenDesdePresupuesto(d)} className="text-xs font-bold bg-gray-800 dark:bg-gray-700 text-white px-3 py-1.5 rounded-full">
                  🛠️ Generar OT
                </button>
              )}
              {confirmar === d.id ? (
                <>
                  <button onClick={() => { deleteDocumento(d.id); setConfirmar(null); refresh() }} className="text-xs font-bold text-red-600">Sí, borrar</button>
                  <button onClick={() => setConfirmar(null)} className="text-xs text-gray-500">Cancelar</button>
                </>
              ) : (
                <button onClick={() => setConfirmar(d.id)} className="text-xs font-semibold text-red-500">🗑️</button>
              )}
            </div>
          </div>
        ))}
      </main>
    </div>
  )
}
