import { formatGs, parseGs } from '../domain/dinero.js'

const inputCls =
  'w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100'

export default function AdditionalItemsEditor({ items = [], onChange }) {
  const actualizar = (id, patch) => onChange(items.map((a) => (a.id === id ? { ...a, ...patch } : a)))
  const agregar = () =>
    onChange([
      ...items,
      { id: `ad-${Date.now()}`, descripcion: '', cantidad: 1, unidad: 'global', precioUnit: 0, notas: '' },
    ])
  const quitar = (id) => onChange(items.filter((a) => a.id !== id))

  return (
    <section className="bg-white dark:bg-[#241c21] rounded-2xl shadow-sm ring-1 ring-gray-200 dark:ring-gray-700 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-bold text-gray-900 dark:text-white">Adicionales del presupuesto</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Flete, retiro extra, jornadas, etc. Se suman al total y al descuento.
          </p>
        </div>
        <button onClick={agregar} className="text-sm font-bold bg-emerald-600 text-white px-3 py-2 rounded-full active:scale-95">
          + Agregar
        </button>
      </div>

      {items.length === 0 && <p className="text-sm text-gray-500">No hay adicionales cargados.</p>}

      {items.map((a, i) => (
        <div key={a.id} className="rounded-xl border border-gray-200 dark:border-gray-700 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">Adicional {i + 1}</span>
            <button onClick={() => quitar(a.id)} className="text-xs font-bold text-red-500">Quitar</button>
          </div>
          <input
            className={inputCls}
            value={a.descripcion}
            onChange={(e) => actualizar(a.id, { descripcion: e.target.value })}
            placeholder="Ej: Flete y entrega"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              className={inputCls}
              type="number"
              min="0"
              step="0.5"
              value={a.cantidad}
              onChange={(e) => actualizar(a.id, { cantidad: Number(e.target.value) || 0 })}
              aria-label="Cantidad"
            />
            <select
              className={inputCls}
              value={a.unidad}
              onChange={(e) => actualizar(a.id, { unidad: e.target.value })}
              aria-label="Unidad"
            >
              {['global', 'u', 'm²', 'm³', 'ml', 'jornada'].map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
            <input
              className={`${inputCls} text-right font-semibold`}
              inputMode="numeric"
              value={Number(a.precioUnit) ? formatGs(Number(a.precioUnit)) : ''}
              onChange={(e) => actualizar(a.id, { precioUnit: parseGs(e.target.value) || 0 })}
              placeholder="Gs. 0"
              aria-label="Precio unitario"
            />
          </div>
          <input
            className={inputCls}
            value={a.notas || ''}
            onChange={(e) => actualizar(a.id, { notas: e.target.value })}
            placeholder="Observación (opcional)"
          />
        </div>
      ))}
    </section>
  )
}
