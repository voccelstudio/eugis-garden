import { useRef, useState } from 'react'
import { generateOrdenPDF } from '../pdf/ordenPDF'
import { generarPresupuestoPDF } from '../pdf/presupuestoPDF'
import { compartirPDF } from '../lib/share.js'
import { construirMensajePresupuesto, waLink } from '../lib/whatsapp.js'
import { formatGs } from '../domain/dinero.js'
import { calcularTotales } from '../domain/totales.js'
import { isEditable, fmt } from '../data/medidas'
import { upsertDocumento, numeroDocumento, cambiarEstado } from '../lib/documentos.js'
import AdditionalItemsEditor from './AdditionalItemsEditor.jsx'
import { comprimirFoto } from '../lib/fotos.js'

function subtitulo(item) {
  return (item && item.cientifico) || (item && item.detalle) || ''
}

export default function OrderView({
  items,
  fotos,
  observaciones,
  onFoto,
  onObservacion,
  onAdd,
  onSub,
  onSetQty,
  onRemove,
  onBack,
  contacto,
  logo,
  ajustes,
  proyecto,
  onProyectoChange,
  fotosProyecto = [],
  onNuevoProyecto,
  onOpenClients,
  onOpenHistory,
  documentoInicial,
}) {
  const [editingId, setEditingId] = useState(null)
  const [pendingUrl, setPendingUrl] = useState('')
  const [generando, setGenerando] = useState(false)
  const [generandoPresupuesto, setGenerandoPresupuesto] = useState(false)
  const [additionalItems, setAdditionalItems] = useState(() => documentoInicial?.additionalItems || [])
  const [estadoDoc, setEstadoDoc] = useState(documentoInicial?.estado || 'borrador')
  const [numeroDoc, setNumeroDoc] = useState(documentoInicial?.numero || '')
  const [docId, setDocId] = useState(documentoInicial?.id || '')
  const [procesandoFoto, setProcesandoFoto] = useState(false)
  const fileRef = useRef(null)
  const fotoTargetId = useRef(null)
  const cliente = {
    nombre: proyecto?.nombreCliente || '',
    telefono: proyecto?.telefono || '',
    email: proyecto?.email || '',
    ruc: proyecto?.ruc || '',
    direccion: proyecto?.ubicacion || '',
    mapsUrl: proyecto?.mapsUrl || '',
    nombreProyecto: proyecto?.nombreProyecto || '',
    descripcionProyecto: proyecto?.descripcion || '',
  }

  const beginEdit = (id, current) => {
    setEditingId(id)
    setPendingUrl(current || '')
  }

  const saveFoto = (id) => {
    onFoto(id, pendingUrl.trim())
    setEditingId(null)
    setPendingUrl('')
  }

  const onPickFoto = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    const id = fotoTargetId.current
    if (!file || !id) return
    setProcesandoFoto(true)
    try {
      const dataUrl = await comprimirFoto(file, 900, 0.72)
      onFoto(id, dataUrl)
      setEditingId(null)
      setPendingUrl('')
    } catch (err) {
      console.error(err)
      alert('No se pudo procesar la foto. Probá con otra imagen.')
    } finally {
      setProcesandoFoto(false)
    }
  }

  const guardarDocumento = (tipo, datos) => {
    const id = docId || undefined
    const numero = numeroDoc || numeroDocumento(tipo)
    if (!numeroDoc) setNumeroDoc(numero)
    const doc = upsertDocumento({
      id,
      tipo,
      numero,
      estado: tipo === 'presupuesto' ? estadoDoc : 'borrador',
      clienteId: proyecto?.clienteId || '',
      cliente,
      proyecto,
      items,
      additionalItems,
      fotos,
      fotosProyecto,
      observaciones,
      ajustes,
      notas: '',
      ...datos,
    })
    setDocId(doc.id)
    return doc
  }

  const handlePdf = async () => {
    if (items.length === 0) return
    setGenerando(true)
    try {
      const numero = numeroDoc || numeroDocumento('orden')
      const doc = guardarDocumento('orden', { numero })
      await generateOrdenPDF({
        plantas: items,
        contacto,
        logo,
        numero,
        observaciones,
        fotos,
        fotosProyecto,
        cliente,
        proyecto,
      })
      alert(`Orden de trabajo ${numero} generada y guardada en el historial.`)
      return doc
    } finally {
      setGenerando(false)
    }
  }

  const handlePresupuesto = async ({ compartir = false } = {}) => {
    if (items.length === 0) return
    const sinPrecio = [
      ...items.filter((it) => !(Number(it.item?.precio) > 0)).map((it) => it.item?.nombre),
      ...additionalItems.filter((a) => !(Number(a.precioUnit) > 0)).map((a) => a.descripcion || 'Adicional'),
    ]
    if (sinPrecio.length > 0) {
      const lista = sinPrecio.slice(0, 5).join(', ') + (sinPrecio.length > 5 ? ` y ${sinPrecio.length - 5} más` : '')
      if (!window.confirm(`Falta cargar el precio de: ${lista}.\n\n¿Igual generamos el presupuesto con "A consultar"?`)) return
    }
    setGenerandoPresupuesto(true)
    try {
      const numero = numeroDoc || numeroDocumento('presupuesto')
      const totales = calcularTotales({
        items: [
          ...items.map((it) => ({ cantidad: Number(it.qty) || 0, precioUnit: Number(it.item?.precio) || 0 })),
          ...additionalItems.map((a) => ({ cantidad: Number(a.cantidad) || 0, precioUnit: Number(a.precioUnit) || 0 })),
        ],
        descuentoPct: Number(ajustes?.descuentoPct || 0),
        ivaIncluido: ajustes?.ivaIncluido !== false,
        ivaPct: Number(ajustes?.ivaPct ?? 10),
      })
      const { doc, total, validoHasta } = await generarPresupuestoPDF({
        items,
        additionalItems,
        contactoNegocio: contacto,
        cliente,
        logo,
        numero,
        observaciones,
        ajustes,
        proyecto,
      })
      guardarDocumento('presupuesto', { numero, totales })
      const slug = (cliente.nombre || 'cliente')
        .toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40) || 'cliente'
      const nombreArchivo = `presupuesto-${slug}-${numero}.pdf`
      const resumen = items
        .slice(0, 8)
        .map((it) => `- ${it.item.nombre} x ${fmt(it.qty)}${it.item.unidad ? ' ' + it.item.unidad : ''}`)
        .join('\n') + (items.length > 8 ? `\n- ...y ${items.length - 8} ítems más` : '')
      const plantilla = ajustes?.plantillaPresupuesto
      const mensaje = construirMensajePresupuesto({
        clienteNombre: cliente.nombre,
        numero,
        total: formatGs(total),
        validoHasta,
        negocio: contacto.nombre || 'El Jardín de Eugenia',
        resumen,
        plantilla,
      })
      if (compartir) {
        await compartirPDF(doc, nombreArchivo, mensaje)
      } else {
        doc.save(nombreArchivo)
      }
      return { mensaje }
    } finally {
      setGenerandoPresupuesto(false)
    }
  }

  const handleWhatsApp = async () => {
    const res = await handlePresupuesto({ compartir: false })
    if (!res) return
    const link = waLink(cliente.telefono, res.mensaje)
    if (link) window.open(link, '_blank')
    else alert('Cargá el teléfono del cliente (ej: 0981...) para abrir WhatsApp.')
  }

  return (
    <div className="h-dvh flex flex-col bg-[#fdeef5] dark:bg-[#171114] text-gray-800 dark:text-gray-100 select-none">
      <header className="flex items-center justify-between gap-2 px-4 py-3 bg-emerald-700 text-white">
        <button
          onClick={onBack}
          className="flex items-center gap-1 font-semibold active:scale-95 transition shrink-0"
        >
          <span className="text-lg leading-none">←</span> Volver
        </button>
        <h1 className="font-bold text-lg text-center leading-tight">Presupuesto / Orden</h1>
        <div className="w-16" />
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        <div className="rounded-2xl bg-emerald-600 text-white px-4 py-3 flex items-center justify-between gap-2 text-sm font-bold">
          <span>Paso 3 de 3 · Enviar presupuesto</span>
          <span className="text-emerald-100 text-xs font-medium">1 Cliente · 2 Elegir</span>
        </div>

        <section className="bg-white dark:bg-[#241c21] rounded-2xl shadow-sm ring-1 ring-gray-200 dark:ring-gray-700 p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-bold text-gray-900 dark:text-white">Proyecto / cliente</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Estos datos vienen de la sección Proyecto y se usan en el presupuesto y la orden.</p>
              {numeroDoc && (
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-1">Documento: {numeroDoc}</p>
              )}
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <button onClick={onNuevoProyecto} className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 underline underline-offset-2">
                Nuevo proyecto
              </button>
              {onOpenClients && (
                <button onClick={onOpenClients} className="text-xs font-semibold text-gray-500 dark:text-gray-400 underline">
                  👥 Clientes
                </button>
              )}
              {onOpenHistory && (
                <button onClick={onOpenHistory} className="text-xs font-semibold text-gray-500 dark:text-gray-400 underline">
                  📂 Historial
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-gray-600 dark:text-gray-300">Estado:</label>
            <select
              value={estadoDoc}
              onChange={(e) => {
                setEstadoDoc(e.target.value)
                if (docId) cambiarEstado(docId, e.target.value)
              }}
              className="text-xs border border-gray-300 dark:border-gray-600 rounded-full px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
            >
              {['borrador', 'enviado', 'aceptado', 'rechazado', 'vencido'].map((e) => (
                <option key={e} value={e}>{e}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input value={proyecto?.nombreCliente || ''} onChange={(e) => onProyectoChange({ ...proyecto, nombreCliente: e.target.value })} placeholder="Nombre del cliente *" className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" />
            <input value={proyecto?.telefono || ''} onChange={(e) => onProyectoChange({ ...proyecto, telefono: e.target.value })} placeholder="Teléfono de contacto" className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" />
            <input value={proyecto?.ubicacion || ''} onChange={(e) => onProyectoChange({ ...proyecto, ubicacion: e.target.value })} placeholder="Ubicación / dirección de obra" className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" />
            <input value={proyecto?.mapsUrl || ''} onChange={(e) => onProyectoChange({ ...proyecto, mapsUrl: e.target.value })} placeholder="Link de Google Maps" className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" />
            <input value={proyecto?.nombreProyecto || ''} onChange={(e) => onProyectoChange({ ...proyecto, nombreProyecto: e.target.value })} placeholder="Nombre del proyecto (opcional)" className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" />
            <input value={proyecto?.ruc || ''} onChange={(e) => onProyectoChange({ ...proyecto, ruc: e.target.value })} placeholder="RUC / CI (opcional)" className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" />
            <textarea value={proyecto?.descripcion || ''} onChange={(e) => onProyectoChange({ ...proyecto, descripcion: e.target.value })} placeholder="Datos del proyecto / notas" rows={2} className="w-full sm:col-span-2 border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 resize-none" />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={() => handlePresupuesto({ compartir: false })}
              disabled={items.length === 0 || generandoPresupuesto}
              className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold px-4 py-2.5 rounded-full text-sm active:scale-95 transition"
            >
              {generandoPresupuesto ? 'Generando…' : '📄 Presupuesto PDF'}
            </button>
            <button
              onClick={() => handlePresupuesto({ compartir: true })}
              disabled={items.length === 0 || generandoPresupuesto}
              className="bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-900/40 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 font-bold px-4 py-2.5 rounded-full text-sm active:scale-95 transition"
            >
              Compartir PDF
            </button>
            <button
              onClick={handleWhatsApp}
              disabled={items.length === 0 || generandoPresupuesto}
              className="bg-[#25D366] hover:bg-[#1fb85a] disabled:opacity-40 text-white font-bold px-4 py-2.5 rounded-full text-sm active:scale-95 transition"
            >
              WhatsApp
            </button>
            <button
              onClick={handlePdf}
              disabled={items.length === 0 || generando}
              className="bg-gray-800 hover:bg-gray-900 dark:bg-gray-700 dark:hover:bg-gray-600 disabled:opacity-40 text-white font-bold px-4 py-2.5 rounded-full text-sm active:scale-95 transition"
            >
              {generando ? 'Generando…' : '🛠️ Orden de trabajo (sin precios)'}
            </button>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            El presupuesto incluye precios. La orden de trabajo es para la cuadrilla y no muestra precios.
          </p>
        </section>

        <AdditionalItemsEditor items={additionalItems} onChange={setAdditionalItems} />

        {items.length === 0 ? (
          <div className="text-center text-gray-400 dark:text-gray-500 py-16">
            <div className="text-4xl mb-2">🌿</div>
            <p>No hay plantas seleccionadas.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {items.map((it) => {
              const id = it.item.id
              const foto = fotos[id] || ''
              const isEditing = editingId === id
              return (
                <div key={id} className="flex flex-col rounded-2xl bg-white dark:bg-[#241c21] shadow-sm ring-1 ring-gray-200 dark:ring-gray-700 overflow-hidden">
                  {/* Foto o input */}
                  <div className="relative aspect-[4/3] bg-gradient-to-br from-emerald-100 to-green-50 flex items-center justify-center">
                    {foto ? (
                      <img src={foto} alt={it.item.nombre} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-5xl opacity-50">🖼️</span>
                    )}
                    <button
                      onClick={() => beginEdit(id, foto)}
                      className="absolute bottom-2 right-2 bg-emerald-600 text-white text-xs font-semibold px-2.5 py-1 rounded-full"
                    >
                      {foto ? 'Cambiar foto' : '+ Subir foto'}
                    </button>
                  </div>

                  <div className="flex flex-col gap-2 p-3 flex-1">
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white leading-tight">{it.item.nombre}</h3>
                      <p className="text-[12px] italic text-gray-500 dark:text-gray-400">
                        {it.item.icono} {subtitulo(it.item)} {it.item.unidad ? `· ${it.item.unidad}` : ''}
                      </p>
                    </div>

                    {isEditing && (
                      <div className="flex flex-col gap-1.5">
                        <input
                          autoFocus
                          value={pendingUrl}
                          onChange={(e) => setPendingUrl(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveFoto(id)
                          }}
                          placeholder="Pegá el link de la foto (Imgur)"
                          className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-2.5 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-400"
                        />
                        <button
                          onClick={() => {
                            fotoTargetId.current = id
                            fileRef.current?.click()
                          }}
                          disabled={procesandoFoto}
                          className="w-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 font-semibold text-sm rounded-lg py-2 active:scale-95 disabled:opacity-50"
                        >
                          {procesandoFoto ? 'Procesando…' : '📷 Subir foto desde el dispositivo'}
                        </button>
                        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickFoto} />
                        <div className="flex gap-2">
                          <button
                            onClick={() => saveFoto(id)}
                            className="flex-1 bg-emerald-600 text-white font-semibold text-sm rounded-lg py-2 active:scale-95"
                          >
                            Guardar link
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="flex-1 bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200 font-semibold text-sm rounded-lg py-2 active:scale-95"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    )}

                    <textarea
                      value={(observaciones && observaciones[id]) || ''}
                      onChange={(e) => onObservacion(id, e.target.value)}
                      placeholder="Observaciones (opcional)"
                      rows={2}
                      className="w-full border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-2.5 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-400 resize-none"
                    />

                    <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                      {isEditable(it.item) ? (
                        <label className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                          <span>Cant.</span>
                          <input
                            type="number"
                            min="0"
                            step="0.5"
                            inputMode="decimal"
                            value={it.qty > 0 ? it.qty : ''}
                            placeholder="0"
                            onChange={(e) => onSetQty(it.item, e.target.value)}
                            className="w-20 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-2 py-1.5 text-sm font-semibold text-right outline-none focus:ring-2 focus:ring-emerald-400 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          />
                          <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">{it.item.unidad}</span>
                        </label>
                      ) : (
                        <div className="flex items-center gap-3 bg-gray-100 dark:bg-gray-800 rounded-full px-1 py-1">
                          <button
                            onClick={() => onSub(it.item)}
                            aria-label={`Disminuir cantidad de ${it.item.nombre}`}
                            className="w-9 h-9 rounded-full bg-white dark:bg-gray-700 ring-1 ring-gray-200 dark:ring-gray-600 active:scale-95 text-lg font-bold grid place-items-center text-gray-700 dark:text-gray-100"
                          >
                            −
                          </button>
                          <span className="font-bold w-7 text-center text-gray-900 dark:text-white">{fmt(it.qty)}</span>
                          <button
                            onClick={() => onAdd(it.item)}
                            aria-label={`Aumentar cantidad de ${it.item.nombre}`}
                            className="w-9 h-9 rounded-full bg-emerald-600 text-white active:scale-95 text-lg font-bold grid place-items-center"
                          >
                            +
                          </button>
                        </div>
                      )}
                      <button
                        onClick={() => onRemove(it.item)}
                        className="text-red-500 font-semibold text-sm"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
