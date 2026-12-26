import { useMemo, useRef, useState } from 'react'
import { comprimirFoto } from '../lib/fotos'
import { formatGs } from '../domain/dinero.js'
import { normalizarPrecioInput, getOverrideForItem, setOverrideForItem } from '../lib/precios.js'
import BackupSettings from './BackupSettings.jsx'
import BackupSettingsSimple from './BackupSettingsSimple.jsx'

const TABS = [
  { id: 'plantas', label: 'Plantas' },
  { id: 'trabajos', label: 'Trabajos' },
  { id: 'accesorios', label: 'Accesorios' },
]

export default function SettingsView({
  initial,
  logo,
  ajustes,
  preciosOverrides,
  catalogos,
  onSave,
  onSavePrecios,
  onBack,
  onOpenClients,
  onOpenHistory,
  dark,
  onToggleDark,
}) {
  const [form, setForm] = useState({ ...initial })
  const [preview, setPreview] = useState(logo)
  const [ajustesForm, setAjustesForm] = useState({ ...ajustes })
  const [cargandoLogo, setCargandoLogo] = useState(false)
  const [tabPrecios, setTabPrecios] = useState('plantas')
  const [busquedaPrecio, setBusquedaPrecio] = useState('')
  const [soloSinPrecio, setSoloSinPrecio] = useState(false)
  const [draftPrecios, setDraftPrecios] = useState(() => ({ ...(preciosOverrides || {}) }))
  const [guardadoPrecios, setGuardadoPrecios] = useState(false)
  const fileRef = useRef(null)

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const onPickFile = async (e) => {
    const file = e.target.files && e.target.files[0]
    if (!file) return
    setCargandoLogo(true)
    try {
      const dataUrl = await comprimirFoto(file, 400, 0.85)
      setPreview(dataUrl)
    } catch (err) {
      console.error('No se pudo procesar el logo', err)
      alert('No se pudo cargar el logo. Probá con otra imagen.')
    } finally {
      setCargandoLogo(false)
      e.target.value = ''
    }
  }

  const handleSave = () => {
    onSave(
      form,
      preview,
      {
        ...ajustesForm,
        validezDias: Number(ajustesForm.validezDias) || 0,
        ivaPct: Number(ajustesForm.ivaPct) || 0,
        descuentoPct: Number(ajustesForm.descuentoPct) || 0,
      },
    )
  }

  const getPrecioActual = (it) => {
    const ov = getOverrideForItem(draftPrecios, it.id)
    return ov.precio !== undefined ? ov.precio : it.precio
  }
  const getUnidadActual = (it) => {
    const ov = getOverrideForItem(draftPrecios, it.id)
    return ov.unidad || it.unidad || 'u'
  }

  const itemsPrecio = useMemo(() => {
    const lista = catalogos?.[tabPrecios] || []
    const q = busquedaPrecio.trim().toLowerCase()
    return lista.filter((it) => {
      const ov = getOverrideForItem(draftPrecios, it.id)
      const precioActual = ov.precio !== undefined ? ov.precio : it.precio
      const sinPrecio = !(Number(precioActual) > 0)
      if (soloSinPrecio && !sinPrecio) return false
      if (!q) return true
      return `${it.nombre} ${it.cientifico || ''} ${it.detalle || ''} ${it.id}`.toLowerCase().includes(q)
    })
  }, [catalogos, tabPrecios, busquedaPrecio, soloSinPrecio, draftPrecios])

  const resumenPrecios = useMemo(() => {
    const lista = catalogos?.[tabPrecios] || []
    let sinPrecio = 0
    for (const it of lista) {
      const ov = getOverrideForItem(draftPrecios, it.id)
      const precioActual = ov.precio !== undefined ? ov.precio : it.precio
      if (!(Number(precioActual) > 0)) sinPrecio += 1
    }
    return { total: lista.length, sinPrecio }
  }, [catalogos, tabPrecios, draftPrecios])

  const setPrecioItem = (id, raw) => {
    setGuardadoPrecios(false)
    setDraftPrecios((prev) => {
      const limpio = String(raw ?? '').replace(/[^\d]/g, '')
      const precio = limpio === '' ? null : Number(limpio)
      return setOverrideForItem(prev, id, { precio })
    })
  }

  const setUnidadItem = (id, unidad) => {
    setGuardadoPrecios(false)
    setDraftPrecios((prev) => setOverrideForItem(prev, id, { unidad }))
  }

  const guardarPrecios = () => {
    const normalizado = {}
    for (const [id, valor] of Object.entries(draftPrecios || {})) {
      const ov = getOverrideForItem({ [id]: valor }, id)
      const unidad = ov.unidad || undefined
      const tienePrecio = ov.precio !== undefined
      const precio = tienePrecio ? normalizarPrecioInput(ov.precio) : undefined

      if (!tienePrecio && !unidad) continue
      normalizado[id] = {
        ...(tienePrecio ? { precio } : {}),
        ...(unidad ? { unidad } : {}),
      }
    }
    setDraftPrecios(normalizado)
    onSavePrecios(normalizado)
    setGuardadoPrecios(true)
    setTimeout(() => setGuardadoPrecios(false), 2000)
  }

  const inputCls =
    'w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100'
  const labelCls = 'text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1 block'

  return (
    <div className="h-dvh flex flex-col bg-[#fdeef5] dark:bg-[#171114] text-gray-800 dark:text-gray-100 select-none">
      <header className="flex items-center justify-between px-4 py-3 bg-emerald-700 text-white">
        <h1 className="font-bold text-lg">Configuración</h1>
        <button
          onClick={onBack}
          className="flex items-center gap-1 font-semibold active:scale-95 transition"
        >
          Listo <span className="text-lg leading-none">✓</span>
        </button>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        {/* Accesos rápidos para uso diario */}
        <section className="bg-white dark:bg-[#241c21] rounded-2xl shadow-sm ring-1 ring-gray-200 dark:ring-gray-700 p-4 space-y-3">
          <h2 className="font-bold text-gray-900 dark:text-white text-base">¿Qué querés hacer?</h2>
          <div className="grid grid-cols-2 gap-2">
            <a href="#precios" className="flex items-center gap-2 rounded-xl bg-emerald-600 text-white font-bold px-3 py-3.5 text-sm active:scale-95 transition">
              <span className="text-xl">💰</span> Cargar precios
            </a>
            <a href="#respaldo" className="flex items-center gap-2 rounded-xl bg-amber-500 text-white font-bold px-3 py-3.5 text-sm active:scale-95 transition">
              <span className="text-xl">💾</span> Guardar copia
            </a>
            {onOpenClients && (
              <button onClick={onOpenClients} className="flex items-center gap-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white font-bold px-3 py-3.5 text-sm active:scale-95 transition">
                <span className="text-xl">👥</span> Clientes
              </button>
            )}
            {onOpenHistory && (
              <button onClick={onOpenHistory} className="flex items-center gap-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white font-bold px-3 py-3.5 text-sm active:scale-95 transition">
                <span className="text-xl">📂</span> Historial
              </button>
            )}
          </div>
          {onToggleDark && (
            <button onClick={onToggleDark} className="text-sm font-semibold text-gray-600 dark:text-gray-300 underline underline-offset-2">
              {dark ? '☀️ Pasar a modo claro' : '🌙 Pasar a modo oscuro'}
            </button>
          )}
        </section>

        <div id="respaldo"><BackupSettingsSimple onOpenSync={() => document.getElementById('sync-avanzado')?.scrollIntoView({ behavior: 'smooth' })} /></div>

        {/* Logo */}
        <section className="bg-white dark:bg-[#241c21] rounded-2xl shadow-sm ring-1 ring-gray-200 dark:ring-gray-700 p-4">
          <h2 className="font-bold text-gray-900 dark:text-white mb-3">Logo del negocio</h2>
          <div className="flex items-center gap-4">
            <div className="w-28 h-28 rounded-xl bg-gradient-to-br from-emerald-100 to-green-50 ring-1 ring-gray-200 flex items-center justify-center overflow-hidden">
              {preview ? (
                <img src={preview} alt="Logo" className="w-full h-full object-contain" />
              ) : (
                <span className="text-5xl opacity-40">🏪</span>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => fileRef.current && fileRef.current.click()}
                disabled={cargandoLogo}
                className="rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold px-4 py-2.5 text-sm active:scale-95 transition"
              >
                {cargandoLogo ? 'Procesando…' : preview ? 'Cambiar logo' : 'Cargar logo'}
              </button>
              {preview && (
                <button
                  onClick={() => setPreview('')}
                  className="text-sm text-red-500 font-semibold underline underline-offset-2"
                >
                  Quitar logo
                </button>
              )}
              <p className="text-xs text-gray-500 dark:text-gray-400 max-w-[240px]">
                Se guarda en el dispositivo. Formato JPG/PNG.
              </p>
            </div>
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickFile} />
        </section>

        {/* Datos de contacto */}
        <section className="bg-white dark:bg-[#241c21] rounded-2xl shadow-sm ring-1 ring-gray-200 dark:ring-gray-700 p-4 space-y-4">
          <h2 className="font-bold text-gray-900 dark:text-white">Datos de contacto</h2>

          <div>
            <label className={labelCls}>Nombre del negocio / contacto</label>
            <input className={inputCls} value={form.nombre} onChange={set('nombre')} placeholder="Ej: El Jardín de Eugenia" />
          </div>

          <div>
            <label className={labelCls}>Correo electrónico</label>
            <input className={inputCls} type="email" value={form.email} onChange={set('email')} placeholder="ejemplo@correo.com" />
          </div>

          <div>
            <label className={labelCls}>Teléfono</label>
            <input className={inputCls} type="tel" value={form.telefono} onChange={set('telefono')} placeholder="(+595) ..." />
          </div>

          <div>
            <label className={labelCls}>Dirección</label>
            <input className={inputCls} value={form.direccion} onChange={set('direccion')} placeholder="Dirección del negocio" />
          </div>
        </section>

        {/* Presupuesto */}
        <section className="bg-white dark:bg-[#241c21] rounded-2xl shadow-sm ring-1 ring-gray-200 dark:ring-gray-700 p-4 space-y-4">
          <h2 className="font-bold text-gray-900 dark:text-white">Presupuesto</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Validez (días)</label>
              <input className={inputCls} type="number" min="0" value={ajustesForm.validezDias} onChange={(e) => setAjustesForm((a) => ({ ...a, validezDias: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Descuento (%)</label>
              <input className={inputCls} type="number" min="0" max="100" value={ajustesForm.descuentoPct} onChange={(e) => setAjustesForm((a) => ({ ...a, descuentoPct: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>IVA (%)</label>
              <input className={inputCls} type="number" min="0" value={ajustesForm.ivaPct} onChange={(e) => setAjustesForm((a) => ({ ...a, ivaPct: e.target.value }))} />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
                <input type="checkbox" checked={!!ajustesForm.ivaIncluido} onChange={(e) => setAjustesForm((a) => ({ ...a, ivaIncluido: e.target.checked }))} />
                IVA incluido en precios
              </label>
            </div>
          </div>
          <div>
            <label className={labelCls}>Notas del presupuesto (opcional)</label>
            <textarea className={inputCls} rows={2} value={ajustesForm.notasPresupuesto || ''} onChange={(e) => setAjustesForm((a) => ({ ...a, notasPresupuesto: e.target.value }))} placeholder="Ej: Transporte no incluido / mantenimiento mensual opcional" />
          </div>
          <div>
            <label className={labelCls}>Plantilla WhatsApp (variables: {'{{nombre}} {{numero}} {{resumen}} {{total}} {{validoHasta}} {{negocio}}'})</label>
            <textarea className={inputCls} rows={5} value={ajustesForm.plantillaPresupuesto || ''} onChange={(e) => setAjustesForm((a) => ({ ...a, plantillaPresupuesto: e.target.value }))} />
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            El IVA es informativo en el presupuesto (no es factura legal).
          </p>
        </section>

        <button
          onClick={handleSave}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-lg py-3.5 rounded-2xl active:scale-[0.98] transition shadow"
        >
          Guardar cambios
        </button>

        {/* Precios */}
        <section id="precios" className="bg-white dark:bg-[#241c21] rounded-2xl shadow-sm ring-1 ring-gray-200 dark:ring-gray-700 p-4 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-bold text-gray-900 dark:text-white">Precios del catálogo</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Cargá los precios de venta (ya incluyen IVA). Se guardan en este dispositivo.
              </p>
            </div>
            <div className="text-right text-xs text-gray-500 dark:text-gray-400 shrink-0">
              <div>{resumenPrecios.total} ítems</div>
              <div className={resumenPrecios.sinPrecio > 0 ? 'text-amber-600 dark:text-amber-400 font-semibold' : 'text-emerald-600'}>
                {resumenPrecios.sinPrecio} sin precio
              </div>
            </div>
          </div>

          <div className="flex gap-2 flex-wrap">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTabPrecios(t.id)}
                className={`px-3 py-2 rounded-full text-sm font-semibold transition ${tabPrecios === t.id ? 'bg-emerald-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200'}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-center">
            <input
              className={inputCls}
              value={busquedaPrecio}
              onChange={(e) => setBusquedaPrecio(e.target.value)}
              placeholder="Buscar por nombre..."
            />
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
              <input type="checkbox" checked={soloSinPrecio} onChange={(e) => setSoloSinPrecio(e.target.checked)} />
              Solo sin precio
            </label>
          </div>

          <div className="max-h-[50vh] overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700 border border-gray-100 dark:border-gray-700 rounded-xl">
            {itemsPrecio.map((it) => {
              const precioActual = getPrecioActual(it)
              const unidadActual = getUnidadActual(it)
              const valorInput = precioActual === null || precioActual === undefined ? '' : String(precioActual)
              return (
                <div key={it.id} className="flex flex-col sm:flex-row sm:items-center gap-2 p-3">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm text-gray-900 dark:text-white truncate">{it.nombre}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                      {it.detalle || it.cientifico || '—'}
                      {Number(precioActual) > 0 ? <span className="ml-2 text-emerald-700 dark:text-emerald-400">{formatGs(precioActual)}</span> : <span className="ml-2 text-amber-600">Sin precio</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-gray-500">Gs.</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={valorInput}
                      onChange={(e) => setPrecioItem(it.id, e.target.value)}
                      placeholder="0"
                      className="w-28 border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-2 text-sm font-semibold text-right outline-none focus:ring-2 focus:ring-emerald-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                    />
                    <select
                      value={unidadActual}
                      onChange={(e) => setUnidadItem(it.id, e.target.value)}
                      className="border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                      aria-label={`Unidad para ${it.nombre}`}
                    >
                      <option value="u">u</option>
                      <option value="m²">m²</option>
                      <option value="m³">m³</option>
                      <option value="ml">ml</option>
                      <option value="jornada">jornada</option>
                      <option value="global">global</option>
                    </select>
                  </div>
                </div>
              )
            })}
            {itemsPrecio.length === 0 && (
              <div className="p-6 text-center text-sm text-gray-500 dark:text-gray-400">No hay ítems para mostrar.</div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={guardarPrecios}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-3 rounded-full active:scale-95 transition shadow"
            >
              Guardar precios
            </button>
            {guardadoPrecios && <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Guardado ✓</span>}
          </div>
        </section>

        <div id="sync-avanzado"><BackupSettings /></div>
      </main>
    </div>
  )
}
