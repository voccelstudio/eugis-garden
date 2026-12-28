import { describe, it, expect, beforeEach, vi } from 'vitest'

// localStorage mínimo para los módulos que persisten en el dispositivo.
const store = new Map()
vi.stubGlobal('localStorage', {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
})
vi.stubGlobal('window', { dispatchEvent: vi.fn() })
vi.stubGlobal('CustomEvent', class { constructor(type) { this.type = type } })

const { numeroDocumento, buscarDocumentos, upsertDocumento, cambiarEstado, duplicarDocumento } =
  await import('../src/lib/documentos.js')
const { upsertCliente, loadClientes, clienteAProyecto } = await import('../src/lib/clientes.js')
const { buildBackupPayload, applyBackupPayload, validarBackup } = await import('../src/lib/backup.js')
const { saveFotosProyecto, loadFotosProyecto } = await import('../src/lib/fotosProyecto.js')
const { expandirTamanos } = await import('../src/data/tamanos.js')

beforeEach(() => store.clear())

describe('numeración', () => {
  it('es correlativa por tipo y año', () => {
    expect(numeroDocumento('presupuesto')).toBe(`P-${new Date().getFullYear()}-0001`)
    expect(numeroDocumento('presupuesto')).toBe(`P-${new Date().getFullYear()}-0002`)
    expect(numeroDocumento('orden')).toBe(`OT-${new Date().getFullYear()}-0001`)
  })
})

describe('documentos', () => {
  it('guarda, cambia estado y duplica sin copiar número', () => {
    const doc = upsertDocumento({ tipo: 'presupuesto', numero: 'P-2026-0001', cliente: { nombre: 'Ana' }, items: [] })
    expect(buscarDocumentos({ q: 'ana' })).toHaveLength(1)
    expect(cambiarEstado(doc.id, 'aceptado').estado).toBe('aceptado')
    const copia = duplicarDocumento(doc.id)
    expect(copia.numero).toBe('')
    expect(copia.estado).toBe('borrador')
    expect(copia.id).not.toBe(doc.id)
  })
})

describe('clientes', () => {
  it('mantiene varias direcciones y pasa la principal al proyecto', () => {
    const c = upsertCliente({
      nombre: 'María',
      telefono: '0981123456',
      direcciones: [
        { id: 'casa', etiqueta: 'Casa', direccion: 'Calle 1', principal: false },
        { id: 'obra', etiqueta: 'Obra', direccion: 'Calle 2', mapsUrl: 'https://maps', principal: true },
      ],
    })
    expect(loadClientes()).toHaveLength(1)
    expect(clienteAProyecto(c)).toMatchObject({ nombreCliente: 'María', ubicacion: 'Calle 2', mapsUrl: 'https://maps' })
  })
})

describe('backup', () => {
  it('exporta e importa con schemaVersion', () => {
    upsertCliente({ nombre: 'Cliente backup', direcciones: [] })
    saveFotosProyecto([{ id: 'fp-1', dataUrl: 'data:image/jpeg;base64,AAA', nota: 'Frente' }])
    const payload = buildBackupPayload()
    expect(payload.schemaVersion).toBe(1)
    expect(payload.data.fotosProyecto).toHaveLength(1)
    store.clear()
    applyBackupPayload(payload)
    expect(loadClientes().map((c) => c.nombre)).toContain('Cliente backup')
    expect(loadFotosProyecto()[0].nota).toBe('Frente')
    expect(() => validarBackup({ schemaVersion: 99, data: {} })).toThrow(/versión más nueva/)
  })
})

describe('tamaños S/M/L', () => {
  it('conserva el id original en la primera variante', () => {
    const items = expandirTamanos([
      {
        id: 'maceta-x',
        nombre: 'Maceta',
        unidad: 'u',
        variantes: [
          { tamano: 'S', id: 'maceta-x', detalle: 'chica' },
          { tamano: 'M', detalle: 'mediana' },
          { tamano: 'L', detalle: 'grande' },
        ],
      },
    ])
    expect(items.map((i) => i.id)).toEqual(['maceta-x', 'maceta-x-m', 'maceta-x-l'])
    expect(items.map((i) => i.tamano)).toEqual(['S', 'M', 'L'])
  })
})
