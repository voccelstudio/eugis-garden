import { useEffect, useMemo, useRef, useState } from 'react'
import { plants as plantsBase } from './data/plants'
import { trabajos as trabajosBase } from './data/trabajos'
import { accesorios as accesoriosBase } from './data/accesorios'
import { expandirTamanos } from './data/tamanos.js'
import FiltersBar from './components/FiltersBar'
import PlantCard from './components/PlantCard'
import ItemList from './components/ItemList'
import ShoppingList from './components/ShoppingList'
import ProjectView from './components/ProjectView'
import { fmt } from './data/medidas'
import { loadContacto, loadLogo, saveContacto, saveLogo, loadAjustes, saveAjustes } from './store'
import { loadPreciosOverrides, savePreciosOverrides } from './lib/precios.js'
import { aplicarOverridesPrecios } from './lib/catalogo.js'
import { useRecordatorioBackup } from './lib/backup.js'
import { loadFotosProyecto, limpiarFotosProyecto, saveFotosProyecto } from './lib/fotosProyecto.js'
import { usePersistentState } from './lib/usePersistentState'

const lazy = (loader) => {
  let p
  return (props) => {
    const C = useLazyComponent(loader, () => (p ??= loader()))
    return C ? <C {...props} /> : null
  }
}

function useLazyComponent(loader, getPromise) {
  const [Comp, setComp] = useState(() => window.__eugiLazy?.get(loader) || null)
  useEffect(() => {
    if (Comp) return
    let alive = true
    getPromise().then((m) => {
      if (!alive) return
      window.__eugiLazy = window.__eugiLazy || new Map()
      window.__eugiLazy.set(loader, m.default)
      setComp(() => m.default)
    })
    return () => { alive = false }
  }, [Comp, getPromise, loader])
  return Comp
}

const loadOrderView = () => import('./components/OrderView')
const loadSettingsView = () => import('./components/SettingsView')
const loadClientsView = () => import('./components/ClientsView.jsx')
const loadHistoryView = () => import('./components/HistoryView.jsx')
const OrderViewLazy = lazy(loadOrderView)
const SettingsViewLazy = lazy(loadSettingsView)
const ClientsViewLazy = lazy(loadClientsView)
const HistoryViewLazy = lazy(loadHistoryView)

const DARK_KEY = 'eugi_dark'

function loadDark() {
  try {
    const stored = localStorage.getItem(DARK_KEY)
    if (stored !== null) return stored === 'true'
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return true
  } catch {
    /* ignore */
  }
  return false
}

export default function App() {
  const [categoria, setCategoria] = useState('todos')
  const [luz, setLuz] = useState('todos')
  const [riego, setRiego] = useState('todos')
  const [tamano, setTamano] = useState('todos')
  const [mantenimiento, setMantenimiento] = useState('todos')
  const [busqueda, setBusqueda] = useState('')
  const [list, setList] = usePersistentState('eugi_borrador_list', {}) // id -> cantidad
  const [fotos, setFotos] = usePersistentState('eugi_borrador_fotos', {}) // id -> url de imagen
  const [observaciones, setObservaciones] = usePersistentState('eugi_borrador_obs', {}) // id -> texto
  const [listOpen, setListOpen] = useState(false)
  const [orderOpen, setOrderOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [clientsOpen, setClientsOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [documentoInicial, setDocumentoInicial] = useState(null)
  const [fotosProyecto, setFotosProyecto] = useState(() => loadFotosProyecto())
  const [contacto, setContacto] = useState(() => loadContacto())
  const [logo, setLogo] = useState(() => loadLogo())
  const [ajustes, setAjustes] = useState(() => loadAjustes())
  const [preciosOverrides, setPreciosOverrides] = useState(() => loadPreciosOverrides())
  const [dark, setDark] = useState(() => loadDark())
  const [filtersHidden, setFiltersHidden] = useState(false)
  const [tab, setTab] = useState('proyecto') // proyecto | plantas | trabajos | accesorios
  const [proyecto, setProyecto] = usePersistentState('eugi_proyecto_actual', {
    clienteId: '',
    direccionId: '',
    nombreCliente: '',
    telefono: '',
    email: '',
    ruc: '',
    nombreProyecto: '',
    ubicacion: '',
    mapsUrl: '',
    fecha: '',
    tipo: '',
    descripcion: '',
  })
  const lastScrollY = useRef(0)
  const [recordarBackup, cerrarRecordatorio] = useRecordatorioBackup()

  useEffect(() => {
    lastScrollY.current = 0
  }, [categoria, luz, riego, tamano, mantenimiento, busqueda])

  const handleCatalogScroll = (e) => {
    const y = e.currentTarget.scrollTop
    const dy = y - lastScrollY.current
    lastScrollY.current = y
    if (Math.abs(dy) < 6) return
    if (dy > 0 && y > 40) setFiltersHidden(true)
    else if (dy < 0) setFiltersHidden(false)
  }

  useEffect(() => {
    const root = document.documentElement
    if (dark) root.classList.add('dark')
    else root.classList.remove('dark')
    try {
      localStorage.setItem(DARK_KEY, String(dark))
    } catch {
      /* ignore */
    }
  }, [dark])

  const toggleDark = () => setDark((d) => !d)

  // Cuando se importa/restaura un backup desde Configuración, recargamos el estado en memoria.
  useEffect(() => {
    const onRestored = () => {
      setContacto(loadContacto())
      setLogo(loadLogo())
      setAjustes(loadAjustes())
      setPreciosOverrides(loadPreciosOverrides())
      try {
        setList(JSON.parse(localStorage.getItem('eugi_borrador_list') || '{}'))
        setFotos(JSON.parse(localStorage.getItem('eugi_borrador_fotos') || '{}'))
        setObservaciones(JSON.parse(localStorage.getItem('eugi_borrador_obs') || '{}'))
        setProyecto(JSON.parse(localStorage.getItem('eugi_proyecto_actual') || '{}'))
        setFotosProyecto(loadFotosProyecto())
      } catch {
        /* ignore */
      }
      try {
        setDark(localStorage.getItem('eugi_dark') === 'true')
      } catch {
        /* ignore */
      }
      setSettingsOpen(false)
    }
    window.addEventListener('eugi:restored', onRestored)
    return () => window.removeEventListener('eugi:restored', onRestored)
  }, [setList, setFotos, setObservaciones, setProyecto])

  const plants = useMemo(() => aplicarOverridesPrecios(plantsBase, preciosOverrides), [preciosOverrides])
  const trabajos = useMemo(() => aplicarOverridesPrecios(trabajosBase, preciosOverrides), [preciosOverrides])
  const accesorios = useMemo(
    () => aplicarOverridesPrecios(expandirTamanos(accesoriosBase), preciosOverrides),
    [preciosOverrides],
  )

  const filtered = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return plants.filter((p) => {
      if (categoria !== 'todos' && p.categoria !== categoria) return false
      if (luz !== 'todos' && p.luz !== luz) return false
      if (riego !== 'todos' && p.riego !== riego) return false
      if (tamano !== 'todos' && p.tamano !== tamano) return false
      if (mantenimiento !== 'todos' && p.mantenimiento !== mantenimiento) return false
      if (q && !`${p.nombre} ${p.cientifico}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [plants, categoria, luz, riego, tamano, mantenimiento, busqueda])

  const catalogo = useMemo(
    () => [
      ...plants.map((p) => ({ ...p, tipo: 'planta' })),
      ...trabajos.map((t) => ({ ...t, tipo: 'trabajo' })),
      ...accesorios.map((a) => ({ ...a, tipo: 'accesorio' })),
    ],
    [plants, trabajos, accesorios],
  )

  const listItems = useMemo(
    () =>
      Object.entries(list)
        .map(([id, qty]) => ({ item: catalogo.find((p) => p.id === id), qty }))
        .filter((it) => it.item && it.qty > 0),
    [list, catalogo],
  )

  const totalCount = listItems.reduce((acc, it) => acc + it.qty, 0)

  const add = (plant) => {
    setList((l) => ({ ...l, [plant.id]: (l[plant.id] || 0) + 1 }))
  }
  const sub = (plant) => {
    setList((l) => {
      const next = { ...l, [plant.id]: (l[plant.id] || 0) - 1 }
      if (next[plant.id] <= 0) delete next[plant.id]
      return next
    })
  }
  const setQty = (plant, valor) => {
    const next = Number(valor)
    setList((l) => {
      if (isNaN(next) || next <= 0) {
        const copy = { ...l }
        delete copy[plant.id]
        return copy
      }
      return { ...l, [plant.id]: next }
    })
  }
  const remove = (plant) => {
    setList((l) => {
      const next = { ...l }
      delete next[plant.id]
      return next
    })
    setFotos((f) => {
      const next = { ...f }
      delete next[plant.id]
      return next
    })
    setObservaciones((o) => {
      const next = { ...o }
      delete next[plant.id]
      return next
    })
  }
  const setFoto = (id, url) => {
    setFotos((f) => ({ ...f, [id]: url }))
  }
  const clear = () => {
    setList({})
    setFotos({})
    setObservaciones({})
  }

  const nuevoProyecto = () => {
    if (!window.confirm('¿Empezar un proyecto nuevo? Se limpiará la selección actual.')) return
    clear()
    limpiarFotosProyecto()
    setFotosProyecto([])
    setProyecto({
      clienteId: '',
      direccionId: '',
      nombreCliente: '',
      telefono: '',
      email: '',
      ruc: '',
      nombreProyecto: '',
      ubicacion: '',
      mapsUrl: '',
      fecha: '',
      tipo: '',
      descripcion: '',
    })
    setTab('proyecto')
  }

  const setObservacion = (id, texto) => {
    setObservaciones((o) => ({ ...o, [id]: texto }))
  }

  const abrirDocumento = (doc) => {
    if (!doc) return
    const nuevosItems = {}
    for (const it of doc.items || []) {
      const id = it.item?.id || it.id
      if (id) nuevosItems[id] = Number(it.qty) || 0
    }
    setList(nuevosItems)
    setFotos(doc.fotos || {})
    limpiarFotosProyecto()
    const fotosDoc = doc.fotosProyecto || []
    saveFotosProyecto(fotosDoc)
    setFotosProyecto(fotosDoc)
    setObservaciones(doc.observaciones || {})
    setProyecto({
      clienteId: doc.clienteId || '',
      direccionId: doc.cliente?.direccionId || '',
      nombreCliente: doc.cliente?.nombre || '',
      telefono: doc.cliente?.telefono || '',
      email: doc.cliente?.email || '',
      ruc: doc.cliente?.ruc || '',
      nombreProyecto: doc.proyecto?.nombreProyecto || '',
      ubicacion: doc.cliente?.direccion || '',
      mapsUrl: doc.cliente?.mapsUrl || '',
      fecha: doc.proyecto?.fecha || '',
      tipo: doc.proyecto?.tipo || '',
      descripcion: doc.proyecto?.descripcion || '',
    })
    setDocumentoInicial(doc)
    setHistoryOpen(false)
    setOrderOpen(true)
  }

  const handleSaveSettings = (nuevoContacto, nuevoLogo, nuevosAjustes) => {
    setContacto(nuevoContacto)
    setLogo(nuevoLogo)
    setAjustes(nuevosAjustes)
    saveContacto(nuevoContacto)
    saveLogo(nuevoLogo)
    saveAjustes(nuevosAjustes)
  }

  return (
    <div className="h-dvh flex flex-col bg-[#fdeef5] dark:bg-[#171114] text-gray-800 dark:text-gray-100 select-none">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-white dark:bg-[#241c21] ring-1 ring-gray-200 dark:ring-gray-700">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🌸</span>
          <div>
            <h1 className="font-bold text-lg leading-none text-gray-900 dark:text-white">El Jardín de Eugenia</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">Presupuestos y jardines</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSettingsOpen(true)}
            className="grid place-items-center w-11 h-11 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 active:scale-95 text-xl transition"
            aria-label="Opciones y respaldo"
          >
            ⚙️
          </button>
          <button
            onClick={() => setListOpen(true)}
            className="relative flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-semibold px-4 py-2.5 rounded-full transition"
          >
            <span>📋</span>
            <span className="hidden sm:inline">Selección</span>
            {totalCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-xs font-bold w-6 h-6 rounded-full grid place-items-center">
                {fmt(totalCount)}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Recordatorio amable de respaldo */}
      {recordarBackup && !settingsOpen && (
        <div className="shrink-0 bg-amber-500 text-white px-4 py-2.5 flex items-center justify-between gap-3 text-sm">
          <span>💾 Hacé una copia de respaldo para no perder tus datos.</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setSettingsOpen(true)}
              className="font-bold underline underline-offset-2"
            >
              Hacer copia
            </button>
            <button onClick={cerrarRecordatorio} aria-label="Cerrar aviso" className="text-lg leading-none">✕</button>
          </div>
        </div>
      )}

      {/* Pestañas de sección */}
      <div className="flex shrink-0 bg-white dark:bg-[#241c21] border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
        {[
          { id: 'proyecto', label: 'Proyecto', icon: '📍' },
          { id: 'plantas', label: 'Plantas', icon: '🌿' },
          { id: 'trabajos', label: 'Trabajos', icon: '🛠️' },
          { id: 'accesorios', label: 'Accesorios', icon: '🪨' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTab(t.id)
              setFiltersHidden(false)
              lastScrollY.current = 0
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-sm font-semibold transition border-b-2 ${
              tab === t.id
                ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
            }`}
          >
            <span>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Catálogo */}
      <main onScroll={handleCatalogScroll} className="flex-1 overflow-y-auto">
        {tab === 'proyecto' && (
          <ProjectView
            proyecto={proyecto}
            onChange={setProyecto}
            fotosProyecto={fotosProyecto}
            onFotosProyectoChange={setFotosProyecto}
            onOpenClients={() => setClientsOpen(true)}
            onContinue={() => {
              if (!String(proyecto.nombreCliente || '').trim()) {
                alert('Cargá al menos el nombre del cliente para continuar.')
                return
              }
              setTab('plantas')
            }}
          />
        )}

        {tab === 'plantas' && (
          <>
            {/* Filtros sticky: se deslizan hacia arriba al escrollear */}
            <div
              className={`sticky top-0 z-20 bg-white/80 dark:bg-[#1e171b]/80 backdrop-blur px-4 py-2 border-b border-gray-200 dark:border-gray-700 transition-transform duration-300 ${
                filtersHidden ? '-translate-y-full' : 'translate-y-0'
              }`}
            >
              <FiltersBar
                categoria={categoria}
                setCategoria={setCategoria}
                luz={luz}
                setLuz={setLuz}
                riego={riego}
                setRiego={setRiego}
                tamano={tamano}
                setTamano={setTamano}
                mantenimiento={mantenimiento}
                setMantenimiento={setMantenimiento}
                busqueda={busqueda}
                setBusqueda={setBusqueda}
              />
            </div>

            <div className="px-4 py-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                  {filtered.length} {filtered.length === 1 ? 'planta' : 'plantas'}
                </h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {filtered.map((p) => (
                  <PlantCard key={p.id} plant={p} qty={list[p.id] || 0} onAdd={add} onSub={sub} />
                ))}
              </div>

              {filtered.length === 0 && (
                <div className="text-center text-gray-400 dark:text-gray-500 py-16">
                  <div className="text-4xl mb-2">🔍</div>
                  <p>No se encontraron plantas con esos filtros.</p>
                </div>
              )}
            </div>
          </>
        )}

        {tab === 'trabajos' && (
          <div className="px-4 py-4">
            <h2 className="text-sm text-gray-500 dark:text-gray-400 font-medium mb-3">
              Trabajos de paisajismo y preparación del terreno
            </h2>
            <div className="flex flex-col gap-2">
              {trabajos.map((t) => (
                <ItemList key={t.id} item={t} qty={list[t.id] || 0} onAdd={add} onSub={sub} onSetQty={setQty} />
              ))}
            </div>
          </div>
        )}

        {tab === 'accesorios' && (
          <div className="px-4 py-4">
            <h2 className="text-sm text-gray-500 dark:text-gray-400 font-medium mb-3">
              Accesorios de decoración y cantos rodados
            </h2>
            <div className="flex flex-col gap-2">
              {accesorios.map((a) => (
                <ItemList key={a.id} item={a} qty={list[a.id] || 0} onAdd={add} onSub={sub} onSetQty={setQty} />
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Panel lateral de lista */}
      {listOpen && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/40" onClick={() => setListOpen(false)} />
          <div className="absolute right-0 top-0 bottom-0 w-[min(480px,92vw)] shadow-2xl">
            <ShoppingList
              items={listItems}
              onAdd={add}
              onSub={sub}
              onSetQty={setQty}
              onRemove={remove}
              onClear={clear}
              onContinue={() => {
                setListOpen(false)
                if (!String(proyecto.nombreCliente || '').trim()) {
                  setTab('proyecto')
                  alert('Antes de continuar, cargá el nombre del cliente en la sección Proyecto.')
                  return
                }
                setOrderOpen(true)
              }}
            />
          </div>
        </div>
      )}

      {/* Sección de selección final */}
      {orderOpen && (
        <OrderViewLazy
          items={listItems}
          fotos={fotos}
          observaciones={observaciones}
          onFoto={setFoto}
          onObservacion={setObservacion}
          onAdd={add}
          onSub={sub}
          onSetQty={setQty}
          onRemove={remove}
          onBack={() => setOrderOpen(false)}
          contacto={contacto}
          logo={logo}
          ajustes={ajustes}
          proyecto={proyecto}
          onProyectoChange={setProyecto}
          fotosProyecto={fotosProyecto}
          onNuevoProyecto={nuevoProyecto}
          onOpenClients={() => { setOrderOpen(false); setClientsOpen(true) }}
          onOpenHistory={() => { setOrderOpen(false); setHistoryOpen(true) }}
          documentoInicial={documentoInicial}
        />
      )}

      {/* Clientes */}
      {clientsOpen && (
        <ClientsViewLazy
          onSeleccionar={(datosProyecto) => {
            setProyecto((p) => ({ ...p, ...datosProyecto }))
            setClientsOpen(false)
            setTab('proyecto')
          }}
          onBack={() => setClientsOpen(false)}
        />
      )}

      {/* Historial */}
      {historyOpen && (
        <HistoryViewLazy
          contacto={contacto}
          logo={logo}
          ajustes={ajustes}
          onAbrir={abrirDocumento}
          onBack={() => setHistoryOpen(false)}
        />
      )}

      {/* Configuración */}
      {settingsOpen && (
        <SettingsViewLazy
          initial={contacto}
          logo={logo}
          ajustes={ajustes}
          preciosOverrides={preciosOverrides}
          catalogos={{ plantas, trabajos, accesorios }}
          onSave={handleSaveSettings}
          onSavePrecios={(next) => {
            setPreciosOverrides(next)
            savePreciosOverrides(next)
          }}
          onOpenClients={() => { setSettingsOpen(false); setClientsOpen(true) }}
          onOpenHistory={() => { setSettingsOpen(false); setHistoryOpen(true) }}
          dark={dark}
          onToggleDark={toggleDark}
          onBack={() => setSettingsOpen(false)}
        />
      )}
    </div>
  )
}
