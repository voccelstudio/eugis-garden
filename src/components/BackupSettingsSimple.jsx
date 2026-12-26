import { useRef, useState } from 'react'
import { downloadBackup, applyBackupPayload, readBackupFile } from '../lib/backup.js'

export default function BackupSettingsSimple({ onOpenSync }) {
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const fileRef = useRef(null)

  const exportar = () => {
    downloadBackup()
    setError('')
    setMensaje('Copia guardada ✓ Guardala en un lugar seguro (Drive, WhatsApp, etc.).')
  }

  const importar = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    try {
      const payload = await readBackupFile(file)
      if (!window.confirm('¿Traer esta copia y reemplazar los datos de este dispositivo?')) return
      applyBackupPayload(payload)
      setMensaje('Copia restaurada ✓')
    } catch (err) {
      setError(err?.message || 'No se pudo leer el archivo')
    }
  }

  return (
    <section className="bg-white dark:bg-[#241c21] rounded-2xl shadow-sm ring-1 ring-gray-200 dark:ring-gray-700 p-4 space-y-3">
      <div>
        <h2 className="font-bold text-gray-900 dark:text-white">Copia de respaldo</h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Hacé una copia seguido para no perder clientes, precios ni presupuestos.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={exportar} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-3.5 rounded-xl text-sm active:scale-95 transition">
          ⬇️ Guardar copia
        </button>
        <button onClick={() => fileRef.current?.click()} className="bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white font-bold px-3 py-3.5 rounded-xl text-sm active:scale-95 transition">
          ⬆️ Traer copia
        </button>
      </div>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={importar} />
      {mensaje && <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">{mensaje}</p>}
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      {onOpenSync && (
        <button onClick={onOpenSync} className="text-xs font-semibold text-gray-500 dark:text-gray-400 underline underline-offset-2">
          Sincronizar entre tablet y celular →
        </button>
      )}
    </section>
  )
}
