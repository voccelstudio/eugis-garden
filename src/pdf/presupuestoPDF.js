import { fmt } from '../data/medidas'
import { formatGs } from '../domain/dinero.js'
import { calcularTotales } from '../domain/totales.js'

const MARGIN = 14
const PAGE_W = 210
const PAGE_H = 297
const CONTENT_W = PAGE_W - MARGIN * 2

const VERDE = [16, 122, 87]
const GRIS = [120, 120, 120]
const NEGRO = [40, 40, 40]

function ensurePage(doc, y, needed = 30) {
  if (y + needed > PAGE_H - MARGIN) {
    doc.addPage()
    return MARGIN
  }
  return y
}

function drawHeader(doc, logo) {
  if (!logo) return
  try {
    doc.addImage(logo, 'PNG', MARGIN, MARGIN, 28, 28)
  } catch {
    try {
      doc.addImage(logo, 'JPEG', MARGIN, MARGIN, 28, 28)
    } catch {
      /* sin logo */
    }
  }
}

function formatFecha(d = new Date()) {
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(d.getDate())}/${meses[d.getMonth()]}/${d.getFullYear()}`
}

function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + Number(days || 0))
  return d
}

// Compatibilidad: si no se pasa número, se genera uno con el formato nuevo.
export function numeroPresupuesto() {
  try {
    // import dinámico evitando circularidad con el módulo del DOM
    return globalThis.__eugiNumeroPresupuesto?.() || `P-${new Date().getFullYear()}-0001`
  } catch {
    return `P-${new Date().getFullYear()}-0001`
  }
}

export async function generarPresupuestoPDF({
  items,
  additionalItems = [],
  contactoNegocio,
  cliente,
  logo,
  numero,
  observaciones,
  ajustes,
  proyecto,
}) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  drawHeader(doc, logo)

  const name = contactoNegocio?.nombre || 'El Jardín de Eugenia'
  doc.setFontSize(20)
  doc.setTextColor(...NEGRO)
  doc.setFont('helvetica', 'bold')
  doc.text(name, MARGIN, logo ? MARGIN + 10 : MARGIN + 10)

  doc.setFontSize(9)
  doc.setTextColor(...GRIS)
  doc.setFont('helvetica', 'normal')
  let cy = logo ? MARGIN + 16 : MARGIN + 17
  ;[contactoNegocio?.email, contactoNegocio?.telefono, contactoNegocio?.direccion]
    .filter(Boolean)
    .forEach((line) => {
      doc.text(String(line), MARGIN, cy)
      cy += 4.5
    })

  let yPos = Math.max(cy + 8, 48)
  doc.setFontSize(15)
  doc.setTextColor(...VERDE)
  doc.setFont('helvetica', 'bold')
  doc.text('PRESUPUESTO', MARGIN, yPos)
  if (cliente?.nombre) {
    doc.setFontSize(9)
    doc.setTextColor(...GRIS)
    doc.setFont('helvetica', 'normal')
    doc.text(`Cliente: ${cliente.nombre}`, MARGIN, yPos + 5)
  }

  doc.setFontSize(10)
  doc.setTextColor(...NEGRO)
  doc.setFont('helvetica', 'normal')
  doc.text(`N° ${numero}`, PAGE_W - MARGIN, yPos, { align: 'right' })
  doc.text(`Fecha: ${formatFecha()}`, PAGE_W - MARGIN, yPos + 5, { align: 'right' })
  const validoHasta = addDays(new Date(), ajustes?.validezDias ?? 15)
  doc.text(`Válido hasta: ${formatFecha(validoHasta)}`, PAGE_W - MARGIN, yPos + 10, { align: 'right' })

  yPos += 14
  // Cliente / proyecto
  doc.setFontSize(9)
  doc.setTextColor(...NEGRO)
  const clienteLineas = [
    cliente?.nombre ? `Cliente: ${cliente.nombre}` : null,
    cliente?.telefono ? `Tel: ${cliente.telefono}` : null,
    cliente?.email ? `Email: ${cliente.email}` : null,
    cliente?.ruc ? `RUC/CI: ${cliente.ruc}` : null,
    cliente?.direccion ? `Ubicación/obra: ${cliente.direccion}` : null,
    cliente?.mapsUrl ? `Maps: ${cliente.mapsUrl}` : null,
    proyecto?.nombreProyecto || cliente?.nombreProyecto ? `Proyecto: ${proyecto?.nombreProyecto || cliente?.nombreProyecto}` : null,
  ].filter(Boolean)
  clienteLineas.forEach((l) => {
    doc.text(l, MARGIN, yPos)
    yPos += 5
  })
  if (clienteLineas.length === 0) yPos += 2

  doc.setDrawColor(16, 122, 87)
  doc.setLineWidth(0.6)
  doc.line(MARGIN, yPos, PAGE_W - MARGIN, yPos)
  yPos += 4

  // Tabla
  const colX = [MARGIN, MARGIN + 8, MARGIN + 86, MARGIN + 108, MARGIN + 140]
  const tableW = CONTENT_W
  doc.setFontSize(8.5)
  doc.setTextColor(255, 255, 255)
  doc.setFillColor(...VERDE)
  doc.rect(MARGIN, yPos, tableW, 8, 'F')
  ;['#', 'Artículo', 'Cant.', 'P. unit.', 'Subtotal'].forEach((h, i) => {
    const align = i >= 3 ? 'right' : 'left'
    const x = i === 3 ? colX[4] - 2 : i === 4 ? PAGE_W - MARGIN - 2 : colX[i] + 2
    doc.text(h, x, yPos + 5.5, { align })
  })
  yPos += 8

  const filas = [
    ...items.map((it) => ({
      nombre: (it.item?.nombre || 'Ítem') + (it.item?.unidad ? ` (${it.item.unidad})` : ''),
      cantidad: Number(it.qty) || 0,
      precioUnit: Number(it.item?.precio) || 0,
      observacion: observaciones?.[it.item?.id] || '',
    })),
    ...(additionalItems || []).map((a) => ({
      nombre: `${a.descripcion || 'Adicional'}${a.unidad ? ` (${a.unidad})` : ''}`,
      cantidad: Number(a.cantidad) || 0,
      precioUnit: Number(a.precioUnit) || 0,
      observacion: a.notas || '',
    })),
  ]
  const totales = calcularTotales({
    items: filas,
    descuentoPct: Number(ajustes?.descuentoPct || 0),
    ivaIncluido: ajustes?.ivaIncluido !== false,
    ivaPct: Number(ajustes?.ivaPct ?? 10),
  })

  doc.setFontSize(8.5)
  filas.forEach((fila, idx) => {
    yPos = ensurePage(doc, yPos, 8)
    const fill = idx % 2 === 0 ? [243, 245, 242] : [255, 255, 255]
    doc.setFillColor(...fill)
    doc.rect(MARGIN, yPos, tableW, 8, 'F')
    doc.setTextColor(...NEGRO)
    const sub = Math.round(fila.cantidad * fila.precioUnit)
    doc.text(String(idx + 1), colX[0] + 2, yPos + 5.5)
    doc.text(fila.nombre, colX[1] + 2, yPos + 5.5, { maxWidth: colX[2] - colX[1] - 4 })
    doc.text(fmt(fila.cantidad), colX[2] + 2, yPos + 5.5)
    doc.text(fila.precioUnit ? formatGs(fila.precioUnit) : 'A consultar', colX[4] - 2, yPos + 5.5, { align: 'right' })
    doc.text(fila.precioUnit ? formatGs(sub) : '-', PAGE_W - MARGIN - 2, yPos + 5.5, { align: 'right' })
    yPos += 8

    if (fila.observacion) {
      yPos = ensurePage(doc, yPos, 6)
      doc.setFontSize(7.5)
      doc.setTextColor(...GRIS)
      doc.text(`Obs: ${fila.observacion}`, colX[1] + 2, yPos + 4, { maxWidth: tableW - 20 })
      doc.setFontSize(8.5)
      yPos += 6
    }
  })

  // Totales
  yPos = ensurePage(doc, yPos, 40)
  yPos += 4
  const boxW = 72
  const boxX = PAGE_W - MARGIN - boxW
  const rows = [
    ['Subtotal', formatGs(totales.subtotal)],
    ...(totales.descuento > 0 ? [[`Descuento (${ajustes?.descuentoPct || 0}%)`, `- ${formatGs(totales.descuento)}`]] : []),
    [`IVA (${ajustes?.ivaPct ?? 10}%) ${ajustes?.ivaIncluido === false ? 'agregado' : 'incluido'}`, formatGs(totales.iva)],
    ['TOTAL', formatGs(totales.total)],
  ]
  rows.forEach((r, i) => {
    const isTotal = i === rows.length - 1
    doc.setFont('helvetica', isTotal ? 'bold' : 'normal')
    doc.setFontSize(isTotal ? 11 : 9)
    doc.setTextColor(...(isTotal ? VERDE : NEGRO))
    doc.text(r[0], boxX, yPos)
    doc.text(r[1], PAGE_W - MARGIN, yPos, { align: 'right' })
    yPos += isTotal ? 7 : 5.5
  })

  const notas = (ajustes?.notasPresupuesto || '').trim()
  if (notas) {
    yPos = ensurePage(doc, yPos, 16)
    yPos += 2
    doc.setFontSize(9)
    doc.setTextColor(...NEGRO)
    doc.setFont('helvetica', 'bold')
    doc.text('Notas:', MARGIN, yPos)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...GRIS)
    const lines = doc.splitTextToSize(notas, CONTENT_W)
    doc.text(lines, MARGIN, yPos + 5)
    yPos += 5 + lines.length * 4
  }

  doc.setFontSize(8)
  doc.setTextColor(...GRIS)
  doc.text(
    `Documento generado el ${new Date().toLocaleString('es-PY')} · No constituye factura legal.`,
    PAGE_W / 2,
    PAGE_H - 8,
    { align: 'center' },
  )

  return { doc, numero, total: totales.total, validoHasta: formatFecha(validoHasta) }
}
