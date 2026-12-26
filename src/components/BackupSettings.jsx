import { useRef, useState } from 'react'
import { downloadBackup, applyBackupPayload, readBackupFile } from '../lib/backup.js'
import { loadSyncConfig, saveSyncConfig, pushBackup, pullBackup, checkServer } from '../lib/sync.js'

const inputCls =
  'w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100'
const btnCls = 'text-sm font-bold px-4 py-2.5 rounded-full active:scale-95 transition'

export default function BackupSettings() {
  const [config, setConfig] = useState(() => loadSyncConfig())
  const [estado, setEstado] = useState('')
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const fileRef = useRef(null)

  const set = (key) => (e) => {
    setConfig((c) => ({ ...c, [key]: e.target.value }))
    setError('')
  }

  const ejecutar = async (fn, mensaje) => {
    setOcupado(true)
    setError('')
    setEstado(mensaje)
    try {
      await fn()
      setEstado('Listo ✓')
    } catch (err) {
      setEstado('')
      setError(err?.message || 'Error inesperado')
    } finally {
      setOcupado(false)
    }
  }

  const exportar = () => {
    downloadBackup()
    setEstado('Backup descargado ✓')
  }

  const importar = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    await ejecutar(async () => {
      const payload = await readBackupFile(file)
      if (!window.confirm('Esto va a reemplazar los datos de este dispositivo con los del archivo. ¿Continuar?')) return
      applyBackupPayload(payload)
    }, 'Importando…')
  }

  return (
    <section className="bg-white dark:bg-[#241c21] rounded-2xl shadow-sm ring-1 ring-gray-200 dark:ring-gray-700 p-4 space-y-4">
      <div>
        <h2 className="font-bold text-gray-900 dark:text-white">Sincronización entre dispositivos (opcional)</h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Para pasar datos entre tablet y celular automáticamente. Sólo si ya configuraste un servidor.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button onClick={exportar} className={`${btnCls} bg-emerald-600 text-white`}>⬇️ Exportar JSON</button>
        <button onClick={() => fileRef.current?.click()} className={`${btnCls} bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100`}>
          ⬆️ Importar JSON
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={importar} />
      </div>

      <div className="border-t border-gray-200 dark:border-gray-700 pt-4 space-y-3">
        <div>
          <label className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1 block">URL del servidor de sync</label>
          <input
            className={inputCls}
            value={config.url}
            onChange={set('url')}
            placeholder="https://tu-servidor.ejemplo.com"
            onBlur={() => saveSyncConfig(config)}
          />
        </div>
        <div>
          <label className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1 block">Token de sincronización</label>
          <input
            className={inputCls}
            type="password"
            value={config.token}
            onChange={set('token')}
            placeholder="Clave compartida"
            onBlur={() => saveSyncConfig(config)}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => ejecutar(() => { saveSyncConfig(config); return checkServer(config) }, 'Probando conexión…')}
            disabled={ocupado}
            className={`${btnCls} bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100`}
          >
            Probar conexión
          </button>
          <button
            onClick={() => ejecutar(() => pushBackup(config), 'Subiendo backup…')}
            disabled={ocupado}
            className={`${btnCls} bg-emerald-700 text-white`}
          >
            Subir a la nube
          </button>
          <button
            onClick={() => ejecutar(() => pullBackup(config), 'Descargando…')}
            disabled={ocupado}
            className={`${btnCls} bg-amber-500 text-white`}
          >
            Descargar de la nube
          </button>
        </div>

        {estado && <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">{estado}</p>}
        {error && <p className="text-sm font-semibold text-red-600 dark:text-red-400">{error}</p>}

        <p className="text-xs text-gray-500 dark:text-gray-400">
          Si el servidor tiene un backup más reciente, subir va a fallar para no perder datos: descargá primero.
          Los cambios se guardan en este dispositivo y se suben sólo cuando apretás <b>Subir a la nube</b>.
        </p>
      </div>
    </section>
  )
}
